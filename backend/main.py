import urllib.parse
import random
import secrets
import io
import hashlib
import hmac
import time
import json
import os
import shutil
import uuid
import html
import re
import httpx
from PIL import Image, ImageOps, UnidentifiedImageError
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, Query, Path, Request, status, UploadFile, File, Header
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.base import BaseHTTPMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, func, text, inspect

import models
import schemas
from database import engine, get_db, Base, DATA_DIR, SessionLocal
from seed_data import seed_database

# Make sure tables exist & seeded
Base.metadata.create_all(bind=engine)
insp = inspect(engine)
user_cols = [c["name"] for c in insp.get_columns("users")]
if "password_hash" not in user_cols:
    with engine.connect() as conn:
        conn.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(200)"))
        conn.commit()
seed_database()

def sync_env_admin():
    """Initialize admin from environment variables unless already updated via Admin UI."""
    env_pw = os.environ.get("ADMIN_PASSWORD", "").strip()
    if not env_pw:
        return
    if len(env_pw) < 10 or env_pw.lower() in {"vasthralok123", "admin123", "password123", "vastraloka123"}:
        return
    env_user = (os.environ.get("ADMIN_USERNAME") or "Ningu").strip() or "Ningu"
    force_reset = os.environ.get("ADMIN_FORCE_RESET", "").lower() == "true"
    salt = os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", env_pw.encode(), salt.encode(), 150000).hex()
    new_hash = f"pbkdf2:{salt}:{dk}"
    db = SessionLocal()
    try:
        ui_updated = db.query(models.StoreSetting).filter_by(key="admin_ui_password_updated").first()
        admin_count = db.query(models.Admin).count()
        if admin_count > 0 and ui_updated and ui_updated.value == "true" and not force_reset:
            return
        admin = db.query(models.Admin).filter(func.lower(models.Admin.username) == env_user.lower()).first()
        if not admin:
            admin = db.query(models.Admin).first()
        if admin:
            admin.username = env_user
            admin.password_hash = new_hash
        else:
            db.add(models.Admin(username=env_user, password_hash=new_hash, role="owner"))
        db.commit()
    finally:
        db.close()

sync_env_admin()

# Production Hardening: Disable OpenAPI, Swagger docs, and Redoc endpoints publicly (LF-08)
app = FastAPI(
    title="VASTRALOKA API",
    description="Hardened Backend API for VASTRALOKA Men's Fashion Online Booking",
    version="2.0.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None
)

# --- SECURITY FIX 1: STRICT CORS ALLOWLIST (NO CREDENTIALS, NO ARBITRARY ORIGIN REFLECTION) ---
ALLOWED_ORIGINS = [
    "https://vastralokacloth-storepage.vercel.app",
    "https://vastralokacloth-adminpage.vercel.app",
    "https://vastraloka-cloth.vercel.app",
    "https://vastraloka-store.vercel.app",
    "https://vastraloka-admin.vercel.app",
    "https://vastraloka-backend.onrender.com",
    "https://vastraloka.in",
    "https://www.vastraloka.in",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]
extra_origins = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()]
ALLOWED_ORIGINS.extend(extra_origins)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"^https://(vastraloka[a-z0-9-]*|ningu[a-z0-9-]*)\.vercel\.app$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)

# --- SECURITY FIX 2: COMPREHENSIVE SECURITY HEADERS ---
# CSP, HSTS, NoSniff, SameOrigin, Cache-Control (VULN-12). Removed legacy X-XSS-Protection.
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response = await call_next(request)
        response.headers["Content-Security-Policy"] = (
            "default-src 'self' 'unsafe-inline' https: data: blob:; "
            "img-src 'self' https: data: blob:; "
            "connect-src 'self' https:; "
            "font-src 'self' https: data:; "
            "frame-ancestors 'self';"
        )
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(self), microphone=()"
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
        return response

app.add_middleware(SecurityHeadersMiddleware)

# --- SECURITY FIX 3: CRYPTOGRAPHIC AUTHENTICATION ---
SECRET_FILE = os.path.join(os.path.dirname(__file__), ".secret_key")
if "ADMIN_SECRET_KEY" in os.environ:
    ADMIN_SECRET_KEY = os.environ["ADMIN_SECRET_KEY"]
elif os.path.exists(SECRET_FILE):
    with open(SECRET_FILE, "r") as f:
        ADMIN_SECRET_KEY = f.read().strip()
else:
    ADMIN_SECRET_KEY = hashlib.sha256(os.urandom(32)).hexdigest()
    try:
        with open(SECRET_FILE, "w") as f:
            f.write(ADMIN_SECRET_KEY)
    except Exception:
        pass

security = HTTPBearer(auto_error=False)

def hash_pw(pw: str) -> str:
    salt = os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 150000).hex()
    return f"pbkdf2:{salt}:{dk}"

def verify_admin_pw(pw: str, stored_hash: Optional[str]) -> bool:
    if not stored_hash:
        return False
    if stored_hash.startswith("pbkdf2:"):
        parts = stored_hash.split(":")
        if len(parts) != 3:
            return False
        _, salt, expected_dk = parts
        dk = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 150000).hex()
        return hmac.compare_digest(dk, expected_dk)
    # Backwards compatibility for legacy SHA-256 hashes (upgraded on next login)
    legacy_hash = hashlib.sha256(pw.encode()).hexdigest()
    return hmac.compare_digest(legacy_hash, stored_hash)

def admin_pwd_fingerprint(pwd_hash: str) -> str:
    return hashlib.sha256(pwd_hash.encode()).hexdigest()[:12]

def generate_admin_token(admin_id: int, username: str, pwd_hash: str) -> str:
    issued_at = int(time.time())
    fp = admin_pwd_fingerprint(pwd_hash)
    payload = f"admin2:{admin_id}:{username}:{issued_at}:{fp}"
    sig = hmac.new(ADMIN_SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}:{sig}"

def verify_admin_token_str(token: str, db: Session) -> models.Admin:
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token required"
        )
    parts = token.split(":")
    if len(parts) != 6 or parts[0] != "admin2":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization token format"
        )

    _, admin_id_str, username, issued_at_str, token_fp, sig = parts
    payload = f"admin2:{admin_id_str}:{username}:{issued_at_str}:{token_fp}"

    expected_sig = hmac.new(ADMIN_SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token signature"
        )

    # 24-hour expiration check
    try:
        issued_at = int(issued_at_str)
        if time.time() - issued_at > 86400:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Admin session expired. Please log in again."
            )
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token timestamp"
        )

    try:
        admin_id = int(admin_id_str)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin ID in token"
        )

    admin = db.query(models.Admin).filter_by(id=admin_id, username=username).first()
    if not admin:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin account not found"
        )

    # Invalidate token immediately whenever password is rotated
    if not hmac.compare_digest(token_fp, admin_pwd_fingerprint(admin.password_hash)):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin session invalidated due to credential change. Please log in again."
        )
    return admin

def generate_customer_token(user_id: int, mobile_number: str) -> str:
    issued_at = int(time.time())
    payload = f"cust:{user_id}:{mobile_number}:{issued_at}"
    sig = hmac.new(ADMIN_SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}:{sig}"

def verify_customer_token_str(token: str) -> dict:
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Customer authentication token required")
    parts = token.split(":")
    if len(parts) != 5 or parts[0] != "cust":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid customer token format")
    _, user_id_str, mobile_number, issued_at_str, sig = parts
    payload = f"cust:{user_id_str}:{mobile_number}:{issued_at_str}"
    expected_sig = hmac.new(ADMIN_SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid customer token signature")
    try:
        issued_at = int(issued_at_str)
        if time.time() - issued_at > 30 * 86400:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired. Please log in again with OTP.")
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token timestamp")
    return {"user_id": int(user_id_str), "mobile_number": mobile_number}

def get_current_admin(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> models.Admin:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin authentication required. Please provide Authorization: Bearer <token>",
            headers={"WWW-Authenticate": "Bearer"}
        )
    return verify_admin_token_str(credentials.credentials, db)

# --- SECURITY FIX 4: INPUT SANITIZATION (PREVENT STORED XSS & CONTROL CHARS - LF-05) ---
def sanitize_input(text: Optional[str], max_len: int = 5000) -> Optional[str]:
    if not text:
        return text
    text = str(text)[:max_len]
    # Strip NUL bytes and C0 control characters (except newline \n and carriage return \r)
    text = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', text)
    # Strip script tags and content
    text = re.sub(r'<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>', '', text, flags=re.IGNORECASE)
    # Strip dangerous HTML elements
    text = re.sub(r'<\/?(iframe|embed|object|link|style|meta|svg|applet|form)\b[^>]*>', '', text, flags=re.IGNORECASE)
    # Strip javascript: and data: URIs
    text = re.sub(r'(javascript|vbscript|data):', '', text, flags=re.IGNORECASE)
    # Strip on* event handlers (e.g. onerror, onload, onclick)
    text = re.sub(r'on\w+\s*=', '', text, flags=re.IGNORECASE)
    # HTML escape any remaining raw markup
    return html.escape(text.strip())

# --- SECURITY FIX 5: SECURE FILE UPLOAD & PROHIBIT SVG ---
BUNDLED_UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "uploads"))
UPLOAD_DIR = os.path.abspath(os.environ.get("UPLOAD_DIR") or os.path.join(DATA_DIR, "uploads"))
os.makedirs(UPLOAD_DIR, exist_ok=True)
if UPLOAD_DIR != BUNDLED_UPLOAD_DIR and os.path.exists(BUNDLED_UPLOAD_DIR):
    for fname in os.listdir(BUNDLED_UPLOAD_DIR):
        src = os.path.join(BUNDLED_UPLOAD_DIR, fname)
        dst = os.path.join(UPLOAD_DIR, fname)
        if os.path.isfile(src) and not os.path.exists(dst):
            try:
                shutil.copy2(src, dst)
            except Exception:
                pass
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
Image.MAX_IMAGE_PIXELS = 40_000_000  # Protect against image decompression bombs
review_upload_tracker = {}
review_submit_tracker = {}

def validate_and_sanitize_image(file: UploadFile) -> tuple[bytes, str]:
    # 1. Reject missing or dangerous extensions
    if not file.filename or "." not in file.filename:
        raise HTTPException(status_code=400, detail="Filename missing extension. Only JPG, PNG, WEBP allowed.")
    ext = file.filename.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Security violation: File type '.{ext}' is strictly prohibited. Only JPG, PNG, and WEBP images are allowed."
        )

    # 2. Check declared content-type
    if file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid MIME type: {file.content_type}. Only safe image formats are allowed."
        )

    # 3. Strict File Size Limit (Max 5 MB before reading)
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)
    if file_size > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File too large. Maximum permitted image size is 5 MB."
        )
    if file_size == 0:
        raise HTTPException(
            status_code=400,
            detail="Empty file upload is not permitted."
        )

    raw_bytes = file.file.read()
    # 4. Magic Bytes verification
    is_valid_magic = (
        raw_bytes.startswith(b"\xff\xd8\xff")
        or raw_bytes.startswith(b"\x89PNG\r\n\x1a\n")
        or (raw_bytes.startswith(b"RIFF") and b"WEBP" in raw_bytes[:16])
    )
    if not is_valid_magic:
        raise HTTPException(
            status_code=400,
            detail="Security violation: File content does not match genuine image magic bytes."
        )

    # 5. Genuine Image Decoding, Verification, and Clean Re-encoding (strips metadata/polyglots)
    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img = ImageOps.exif_transpose(img)
            img.load()
            if img.width <= 0 or img.height <= 0 or img.width > 8000 or img.height > 8000:
                raise HTTPException(status_code=400, detail="Image dimensions exceed permitted bounds.")
            out_buf = io.BytesIO()
            if ext in ("jpg", "jpeg"):
                if img.mode not in ("RGB", "L"):
                    img = img.convert("RGB")
                img.save(out_buf, format="JPEG", quality=88, optimize=True)
                out_ext = "jpg"
            elif ext == "png":
                if img.mode not in ("RGB", "RGBA", "L", "LA"):
                    img = img.convert("RGBA")
                img.save(out_buf, format="PNG", optimize=True)
                out_ext = "png"
            else:
                if img.mode not in ("RGB", "RGBA"):
                    img = img.convert("RGBA")
                img.save(out_buf, format="WEBP", quality=88)
                out_ext = "webp"
            return out_buf.getvalue(), out_ext
    except HTTPException:
        raise
    except (UnidentifiedImageError, Exception):
        raise HTTPException(
            status_code=400,
            detail="Security violation: File is corrupted or not a valid JPG, PNG, or WEBP image."
        )

@app.post("/api/upload")
async def upload_image(
    file: UploadFile = File(...),
    current_admin: models.Admin = Depends(get_current_admin)
):
    """Admin-only upload for product catalog photos with strict image decode & re-encoding"""
    clean_bytes, out_ext = validate_and_sanitize_image(file)
    filename = f"{uuid.uuid4().hex}.{out_ext}"
    file_path = os.path.join(UPLOAD_DIR, filename)
    with open(file_path, "wb") as buffer:
        buffer.write(clean_bytes)
    return {"url": f"/uploads/{filename}"}

@app.post("/api/reviews/upload-photo")
async def upload_review_photo(request: Request, file: UploadFile = File(...)):
    """Rate-limited customer review photo upload with Pillow verification & safe re-encoding"""
    client_ip = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()

    if not check_rate_limit(review_upload_tracker, client_ip, max_attempts=5, window_seconds=600):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many photo uploads from your network. Please try again in 10 minutes."
        )

    clean_bytes, out_ext = validate_and_sanitize_image(file)
    record_failure(review_upload_tracker, client_ip)
    filename = f"review_{uuid.uuid4().hex}.{out_ext}"
    file_path = os.path.join(UPLOAD_DIR, filename)
    with open(file_path, "wb") as buffer:
        buffer.write(clean_bytes)
    return {"url": f"/uploads/{filename}"}


# --- STORE CONFIGURATION HELPERS ---
FAST2SMS_API_KEY = os.environ.get("FAST2SMS_API_KEY", "")

def get_owner_phone(db: Session) -> str:
    setting = db.query(models.StoreSetting).filter_by(key="owner_phone").first()
    if setting and setting.value:
        return setting.value
    return "919876543210"

def set_owner_phone(db: Session, phone: str) -> str:
    clean = "".join(filter(str.isdigit, phone))
    if len(clean) == 10:
        clean = "91" + clean
    setting = db.query(models.StoreSetting).filter_by(key="owner_phone").first()
    if not setting:
        setting = models.StoreSetting(key="owner_phone", value=clean)
        db.add(setting)
    else:
        setting.value = clean
    db.commit()
    return clean

def build_customer_whatsapp_url(booking: models.Booking, location: Optional[models.Location], owner_phone: str = "+91 90196 73990") -> str:
    items_text = ", ".join([f"{it.product_name} ({it.size} x{it.quantity})" for it in booking.items])
    loc_text = location.address if location else "Area to be shared"
    maps_link = location.maps_url if location and location.maps_url else ""

    msg = (
        f"Hello VASTRALOKA! 👔\n"
        f"I just placed a booking on your website.\n\n"
        f"🔖 *Booking ID:* {booking.booking_code}\n"
        f"👤 *Name:* {booking.customer_name}\n"
        f"📱 *Phone:* {booking.customer_phone}\n"
        f"🛍️ *Items:* {items_text}\n"
        f"💰 *Total:* ₹{booking.total_amount:.0f} (UPI Only)\n"
        f"📍 *Location:* {loc_text}\n"
    )
    if maps_link:
        msg += f"🗺️ *Map Pin:* {maps_link}\n"
    if booking.delivery_notes:
        msg += f"📝 *Note:* {booking.delivery_notes}\n"

    msg += "\nPlease confirm my booking and let me know the delivery details! Thank you."
    encoded = urllib.parse.quote(msg)
    clean_target = "".join(filter(str.isdigit, owner_phone))
    if len(clean_target) == 10:
        clean_target = "91" + clean_target
    return f"https://wa.me/{clean_target}?text={encoded}"

def build_owner_reply_whatsapp_url(booking: models.Booking) -> str:
    msg = (
        f"Hi {booking.customer_name}! This is from *VASTRALOKA Men's Clothing* 👔.\n"
        f"Regarding your booking *{booking.booking_code}* for {len(booking.items)} item(s) (Total ₹{booking.total_amount:.0f}).\n"
        f"We are preparing your order. When would be the best time to deliver to your location?"
    )
    encoded = urllib.parse.quote(msg)
    clean_phone = "".join(filter(str.isdigit, booking.customer_phone))
    if len(clean_phone) == 10:
        clean_phone = "91" + clean_phone
    return f"https://wa.me/{clean_phone}?text={encoded}"


# --- AUTH ENDPOINTS ---

# In-memory trackers for failed verification & login attempts (LF-01, LF-07)
admin_login_failures = {}
otp_verify_failures = {}
customer_login_failures = {}

def hash_customer_pw(pw: str) -> str:
    salt = os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 100000).hex()
    return f"pbkdf2:{salt}:{dk}"

def verify_customer_pw(pw: str, stored_hash: Optional[str]) -> bool:
    if not stored_hash or not stored_hash.startswith("pbkdf2:"):
        return False
    parts = stored_hash.split(":")
    if len(parts) != 3:
        return False
    _, salt, expected_dk = parts
    dk = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 100000).hex()
    return hmac.compare_digest(dk, expected_dk)

def get_fast2sms_key(db: Session) -> str:
    if FAST2SMS_API_KEY and FAST2SMS_API_KEY.strip():
        return FAST2SMS_API_KEY.strip()
    api_key_setting = db.query(models.StoreSetting).filter_by(key="fast2sms_api_key").first()
    if api_key_setting and api_key_setting.value:
        return api_key_setting.value.strip()
    return ""

@app.get("/api/auth/otp-status")
def get_otp_status(db: Session = Depends(get_db)):
    return {"sms_otp_enabled": bool(get_fast2sms_key(db))}

@app.post("/api/auth/register", response_model=schemas.UserResponse)
def register_customer(req: schemas.CustomerRegisterRequest, db: Session = Depends(get_db)):
    clean_number = "".join(filter(str.isdigit, req.mobile_number))
    if len(clean_number) < 10:
        raise HTTPException(status_code=400, detail="Please enter a valid 10-digit Indian mobile number")
    if len(clean_number) > 10:
        clean_number = clean_number[-10:]

    sanitized_name = sanitize_input(req.name)
    if not sanitized_name or len(sanitized_name) < 2:
        raise HTTPException(status_code=400, detail="Please enter your full name (at least 2 characters)")

    pw_hash = hash_customer_pw(req.password)
    user = db.query(models.User).filter_by(mobile_number=clean_number).first()
    if user:
        if user.password_hash:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account already exists for this mobile number. Please sign in with your password."
            )
        # Security: prevent claiming existing guest booking history without verifying ownership
        prior_bookings = db.query(models.Booking).filter_by(customer_phone=clean_number).all()
        if prior_bookings:
            provided_code = (req.booking_code or "").strip().upper()
            matching_codes = {b.booking_code.upper() for b in prior_bookings}
            if not provided_code or provided_code not in matching_codes:
                raise HTTPException(
                    status_code=400,
                    detail="This number has existing orders. Please enter one of your Booking IDs (e.g. VLK-...) to verify ownership and set your password."
                )
        user.name = sanitized_name
        user.password_hash = pw_hash
    else:
        user = models.User(
            mobile_number=clean_number,
            name=sanitized_name,
            password_hash=pw_hash
        )
        db.add(user)

    db.commit()
    db.refresh(user)
    token = generate_customer_token(user.id, user.mobile_number)
    return schemas.UserResponse(
        id=user.id,
        mobile_number=user.mobile_number,
        name=user.name,
        token=token
    )

@app.post("/api/auth/login", response_model=schemas.UserResponse)
def login_customer(req: schemas.CustomerLoginRequest, request: Request, db: Session = Depends(get_db)):
    clean_number = "".join(filter(str.isdigit, req.mobile_number))
    if len(clean_number) < 10:
        raise HTTPException(status_code=400, detail="Please enter a valid 10-digit mobile number")
    if len(clean_number) > 10:
        clean_number = clean_number[-10:]

    client_ip = request.client.host if request.client else "unknown"
    rate_key = f"{client_ip}:{clean_number}"
    if not check_rate_limit(customer_login_failures, rate_key, max_attempts=10, window_seconds=600):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please wait 10 minutes before trying again."
        )

    user = db.query(models.User).filter_by(mobile_number=clean_number).first()
    if not user:
        record_failure(customer_login_failures, rate_key)
        raise HTTPException(status_code=401, detail="No account found for this mobile number. Please switch to Create Account.")

    if not user.password_hash:
        raise HTTPException(
            status_code=400,
            detail="No password set yet for this number. Please switch to Create Account to set your password."
        )

    if not verify_customer_pw(req.password, user.password_hash):
        record_failure(customer_login_failures, rate_key)
        raise HTTPException(status_code=401, detail="Incorrect password. Please try again.")

    clear_failures(customer_login_failures, rate_key)
    token = generate_customer_token(user.id, user.mobile_number)
    return schemas.UserResponse(
        id=user.id,
        mobile_number=user.mobile_number,
        name=user.name,
        token=token
    )

def check_rate_limit(store: dict, key: str, max_attempts: int, window_seconds: int) -> bool:
    now = time.time()
    cutoff = now - window_seconds
    attempts = [t for t in store.get(key, []) if t > cutoff]
    store[key] = attempts
    return len(attempts) < max_attempts

def record_failure(store: dict, key: str):
    now = time.time()
    if key not in store:
        store[key] = []
    store[key].append(now)

def clear_failures(store: dict, key: str):
    store.pop(key, None)

# --- SECURITY FIX 6: OTP DISCLOSURE PREVENTED ---
# OTP is NEVER disclosed in API responses or logs. Strict rate-limiting applied.
@app.post("/api/auth/send-otp", response_model=schemas.SendOTPResponse)
def send_otp(req: schemas.SendOTPRequest, db: Session = Depends(get_db)):
    clean_number = "".join(filter(str.isdigit, req.mobile_number))
    if len(clean_number) < 10:
        raise HTTPException(status_code=400, detail="Please enter a valid 10-digit mobile number")
    if len(clean_number) > 10:
        clean_number = clean_number[-10:]

    # Rate limiting: max 5 requests per 10 minutes per mobile number
    ten_mins_ago = datetime.utcnow() - timedelta(minutes=10)
    recent_otps = db.query(models.OTPRecord).filter(
        models.OTPRecord.mobile_number == clean_number,
        models.OTPRecord.expires_at >= ten_mins_ago
    ).count()
    if recent_otps >= 5:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many verification attempts. Please wait 10 minutes before requesting another OTP."
        )

    # Check SMS gateway configuration BEFORE claiming SMS was sent
    api_key = get_fast2sms_key(db)
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="SMS OTP is not configured by the store yet. Please use Mobile + Password Sign In instead."
        )

    # Generate secure 6-digit OTP
    otp = f"{random.SystemRandom().randint(100000, 999999)}"
    expires_at = datetime.utcnow() + timedelta(minutes=5)

    record = models.OTPRecord(
        mobile_number=clean_number,
        otp_code=otp,
        expires_at=expires_at,
        is_used=False
    )
    db.add(record)
    db.commit()

    # Send SMS via Fast2SMS and verify gateway acceptance
    try:
        sms_resp = httpx.post(
            "https://www.fast2sms.com/dev/bulkV2",
            headers={"authorization": api_key},
            data={
                "route": "otp",
                "variables_values": otp,
                "flash": "0",
                "numbers": clean_number
            },
            timeout=8
        )
        sms_data = {}
        try:
            sms_data = sms_resp.json()
        except Exception:
            pass
        if sms_resp.status_code != 200 or not sms_data.get("return"):
            err_msg = sms_data.get("message") or "SMS provider rejected the OTP request."
            raise HTTPException(status_code=502, detail=f"Could not deliver SMS OTP: {err_msg}")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=502, detail="Could not connect to SMS OTP provider. Please try Password Sign In.")

    # ZERO OTP DISCLOSURE in HTTP response
    return schemas.SendOTPResponse(
        success=True,
        message=f"Verification code sent to registered number +91 {clean_number}."
    )

@app.post("/api/auth/verify-otp", response_model=schemas.UserResponse)
def verify_otp(req: schemas.VerifyOTPRequest, db: Session = Depends(get_db)):
    clean_number = "".join(filter(str.isdigit, req.mobile_number))
    if len(clean_number) > 10:
        clean_number = clean_number[-10:]
    clean_otp = req.otp.strip()

    # Rate limiting: max 5 failed attempts per 10 minutes (LF-01)
    if not check_rate_limit(otp_verify_failures, clean_number, max_attempts=5, window_seconds=600):
        db.query(models.OTPRecord).filter(
            models.OTPRecord.mobile_number == clean_number,
            models.OTPRecord.is_used == False
        ).update({"is_used": True})
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed verification attempts. All active codes invalidated. Please wait 10 minutes before requesting a new OTP."
        )

    # Strict check: Must match unexpired, unused record in database (NO demo bypass)
    record = db.query(models.OTPRecord).filter(
        models.OTPRecord.mobile_number == clean_number,
        models.OTPRecord.otp_code == clean_otp,
        models.OTPRecord.is_used == False,
        models.OTPRecord.expires_at >= datetime.utcnow()
    ).order_by(desc(models.OTPRecord.expires_at)).first()

    if not record:
        record_failure(otp_verify_failures, clean_number)
        if len(otp_verify_failures.get(clean_number, [])) >= 5:
            db.query(models.OTPRecord).filter(
                models.OTPRecord.mobile_number == clean_number,
                models.OTPRecord.is_used == False
            ).update({"is_used": True})
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed verification attempts. All active codes invalidated. Please wait 10 minutes before requesting a new OTP."
            )
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired OTP code. Please request a new code."
        )

    # Invalidate immediately to prevent replay and clear failure tracker
    clear_failures(otp_verify_failures, clean_number)
    record.is_used = True
    db.commit()

    user = db.query(models.User).filter_by(mobile_number=clean_number).first()
    sanitized_name = sanitize_input(req.name) if req.name else None
    if not user:
        user = models.User(
            mobile_number=clean_number,
            name=sanitized_name if sanitized_name else f"Customer {clean_number[-4:]}"
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    elif sanitized_name:
        user.name = sanitized_name
        db.commit()
        db.refresh(user)

    token = generate_customer_token(user.id, user.mobile_number)
    return schemas.UserResponse(
        id=user.id,
        mobile_number=user.mobile_number,
        name=user.name,
        token=token
    )

@app.post("/api/auth/admin-login", response_model=schemas.AdminLoginResponse)
def admin_login(req: schemas.AdminLoginRequest, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()

    rate_key = f"{client_ip}:{req.username.strip()}"
    if not check_rate_limit(admin_login_failures, rate_key, max_attempts=15, window_seconds=600):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please wait a moment before trying again."
        )

    clean_user = req.username.strip()
    admin = db.query(models.Admin).filter(
        func.lower(models.Admin.username) == clean_user.lower()
    ).first()

    if admin and verify_admin_pw(req.password, admin.password_hash):
        clear_failures(admin_login_failures, rate_key)
        # Transparently upgrade legacy SHA-256 hash to PBKDF2-HMAC-SHA256 on successful login
        if not admin.password_hash.startswith("pbkdf2:"):
            admin.password_hash = hash_pw(req.password)
            db.commit()
            db.refresh(admin)
        token = generate_admin_token(admin.id, admin.username, admin.password_hash)
        return schemas.AdminLoginResponse(
            token=token,
            username=admin.username,
            role=admin.role
        )

    record_failure(admin_login_failures, rate_key)
    raise HTTPException(status_code=401, detail="Invalid admin credentials")

@app.post("/api/admin/change-credentials")
def change_admin_credentials(
    req: schemas.ChangeAdminCredentialsRequest,
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Protected admin endpoint to rotate credentials with strict password policy"""
    if not verify_admin_pw(req.current_password, current_admin.password_hash):
        raise HTTPException(status_code=401, detail="Current password is incorrect")

    clean_username = req.new_username.strip() if req.new_username else current_admin.username
    if not clean_username or len(clean_username) < 3:
        raise HTTPException(status_code=400, detail="Username must be at least 3 characters")

    new_pw = req.new_password
    if len(new_pw) < 10:
        raise HTTPException(status_code=400, detail="New admin password must be at least 10 characters long")
    if (
        not any(c.isupper() for c in new_pw)
        or not any(c.islower() for c in new_pw)
        or not any(c.isdigit() for c in new_pw)
        or not any(not c.isalnum() for c in new_pw)
    ):
        raise HTTPException(
            status_code=400,
            detail="New admin password must include uppercase, lowercase, number, and special character"
        )
    if new_pw.strip().lower() in {"vasthralok123", "admin123", "password123", "vastraloka123"}:
        raise HTTPException(status_code=400, detail="Default or common passwords are not permitted")

    if clean_username.lower() != current_admin.username.lower():
        existing = db.query(models.Admin).filter(
            func.lower(models.Admin.username) == clean_username.lower()
        ).first()
        if existing and existing.id != current_admin.id:
            raise HTTPException(status_code=400, detail="Username already taken by another account")

    current_admin.username = clean_username
    current_admin.password_hash = hash_pw(new_pw)
    flag = db.query(models.StoreSetting).filter_by(key="admin_ui_password_updated").first()
    if not flag:
        db.add(models.StoreSetting(key="admin_ui_password_updated", value="true"))
    else:
        flag.value = "true"
    db.commit()
    db.refresh(current_admin)

    new_token = generate_admin_token(current_admin.id, current_admin.username, current_admin.password_hash)
    return {
        "status": "success",
        "message": "Admin credentials updated successfully. Previous sessions have been invalidated.",
        "username": current_admin.username,
        "token": new_token
    }


# --- PRODUCT ENDPOINTS ---

@app.get("/api/products", response_model=List[schemas.ProductResponse])
def get_products(
    category: Optional[str] = None,
    q: Optional[str] = None,
    in_stock_only: bool = False,
    sort_by: str = "newest",
    limit: int = Query(50, ge=1, le=100),
    skip: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    query = db.query(models.Product).filter(models.Product.price > 0)
    if category and category != "All":
        query = query.filter(models.Product.category == category)
    if q:
        search_filter = or_(
            models.Product.name.ilike(f"%{q}%"),
            models.Product.description.ilike(f"%{q}%"),
            models.Product.fabric.ilike(f"%{q}%"),
            models.Product.fit.ilike(f"%{q}%")
        )
        query = query.filter(search_filter)
    if in_stock_only:
        query = query.filter(models.Product.in_stock == True)

    if sort_by == "price_asc":
        query = query.order_by(models.Product.price.asc())
    elif sort_by == "price_desc":
        query = query.order_by(models.Product.price.desc())
    else:
        query = query.order_by(desc(models.Product.created_at))

    return query.offset(skip).limit(limit).all()

@app.get("/api/products/{product_id}", response_model=schemas.ProductResponse)
def get_product(product_id: int = Path(..., ge=1, le=2147483647), db: Session = Depends(get_db)):
    product = db.query(models.Product).filter_by(id=product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

# --- SECURITY FIX 7: STATE-CHANGING PRODUCT ENDPOINTS REQUIRE AUTH & VALIDATION ---
@app.post("/api/products", response_model=schemas.ProductResponse)
def create_product(
    product_in: schemas.ProductCreate,
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Create product with strict positive price check and input sanitization"""
    if product_in.price <= 0:
        raise HTTPException(status_code=400, detail="Product price must be strictly greater than 0")

    sanitized_name = sanitize_input(product_in.name) or "New Clothing Item"
    sanitized_desc = sanitize_input(product_in.description) or ""
    sanitized_fabric = sanitize_input(product_in.fabric) or "Cotton"
    sanitized_fit = sanitize_input(product_in.fit) or "Regular Fit"

    img_url = product_in.image_url
    if not img_url and product_in.additional_images and len(product_in.additional_images) > 0:
        img_url = product_in.additional_images[0]
    if not img_url:
        img_url = "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800"

    add_imgs_json = json.dumps(product_in.additional_images or [])
    total_qty = sum(s.stock_quantity for s in (product_in.sizes or []))
    in_stock_val = (total_qty > 0) if product_in.sizes else True

    product = models.Product(
        name=sanitized_name,
        category=product_in.category or "T-shirts",
        description=sanitized_desc,
        price=product_in.price,
        original_price=product_in.original_price,
        image_url=img_url,
        additional_images=add_imgs_json,
        fabric=sanitized_fabric,
        fit=sanitized_fit,
        is_featured=product_in.is_featured or False,
        is_new_arrival=product_in.is_new_arrival or True,
        in_stock=in_stock_val
    )
    db.add(product)
    db.flush()

    if product_in.sizes:
        for s in product_in.sizes:
            size_obj = models.ProductSize(
                product_id=product.id,
                size=sanitize_input(s.size) or "M",
                stock_quantity=max(0, s.stock_quantity)
            )
            db.add(size_obj)

    db.commit()
    db.refresh(product)
    return product

@app.put("/api/products/{product_id}", response_model=schemas.ProductResponse)
def update_product(
    product_in: schemas.ProductUpdate,
    product_id: int = Path(..., ge=1, le=2147483647),
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Update product"""
    product = db.query(models.Product).filter_by(id=product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if product_in.price is not None:
        if product_in.price <= 0:
            raise HTTPException(status_code=400, detail="Product price must be greater than 0")
        product.price = product_in.price

    if product_in.name is not None:
        product.name = sanitize_input(product_in.name) or product.name
    if product_in.category is not None:
        product.category = product_in.category
    if product_in.description is not None:
        product.description = sanitize_input(product_in.description) or ""
    if product_in.original_price is not None:
        if product_in.original_price <= 0:
            raise HTTPException(status_code=400, detail="Original price must be positive")
        product.original_price = product_in.original_price
    if product_in.image_url is not None:
        product.image_url = product_in.image_url
    if product_in.additional_images is not None:
        product.additional_images = json.dumps(product_in.additional_images)
    if product_in.fabric is not None:
        product.fabric = sanitize_input(product_in.fabric) or product.fabric
    if product_in.fit is not None:
        product.fit = sanitize_input(product_in.fit) or product.fit
    if product_in.is_featured is not None:
        product.is_featured = product_in.is_featured

    if product_in.sizes is not None:
        db.query(models.ProductSize).filter_by(product_id=product.id).delete()
        for s in product_in.sizes:
            size_obj = models.ProductSize(
                product_id=product.id,
                size=sanitize_input(s.size) or "M",
                stock_quantity=max(0, s.stock_quantity)
            )
            db.add(size_obj)
        db.flush()

    all_sizes = db.query(models.ProductSize).filter_by(product_id=product.id).all()
    if all_sizes:
        total_stock = sum(s.stock_quantity for s in all_sizes)
        product.in_stock = (total_stock > 0)

    db.commit()
    db.refresh(product)
    return product

@app.patch("/api/products/{product_id}/sizes/{size_id}/stock")
def adjust_stock(
    req: schemas.StockAdjustSchema,
    product_id: int = Path(..., ge=1, le=2147483647),
    size_id: int = Path(..., ge=1, le=2147483647),
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Stock modification"""
    size_obj = db.query(models.ProductSize).filter_by(id=size_id, product_id=product_id).first()
    if not size_obj:
        raise HTTPException(status_code=404, detail="Size not found")

    if req.new_quantity is not None:
        size_obj.stock_quantity = max(0, req.new_quantity)
    elif req.delta is not None:
        size_obj.stock_quantity = max(0, size_obj.stock_quantity + req.delta)

    all_sizes = db.query(models.ProductSize).filter_by(product_id=product_id).all()
    total_stock = sum(s.stock_quantity for s in all_sizes)
    product = db.query(models.Product).filter_by(id=product_id).first()
    if product:
        product.in_stock = (total_stock > 0)

    db.commit()
    return {"status": "success", "size_id": size_id, "new_stock": size_obj.stock_quantity}

@app.delete("/api/products/{product_id}")
def delete_product(
    product_id: int = Path(..., ge=1, le=2147483647),
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Delete product"""
    product = db.query(models.Product).filter_by(id=product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    db.delete(product)
    db.commit()
    return {"success": True, "message": "Product removed successfully"}


# --- BOOKING ENDPOINTS ---

@app.post("/api/bookings", response_model=schemas.BookingResponse)
def create_booking(booking_in: schemas.BookingCreate, db: Session = Depends(get_db)):
    if not booking_in.items:
        raise HTTPException(status_code=400, detail="Cannot create booking without items")

    clean_phone = "".join(filter(str.isdigit, booking_in.customer_phone))
    if len(clean_phone) < 10:
        raise HTTPException(status_code=400, detail="Valid 10-digit phone number is required")
    if len(clean_phone) > 10:
        clean_phone = clean_phone[-10:]

    sanitized_name = sanitize_input(booking_in.customer_name) or f"Customer {clean_phone[-4:]}"
    sanitized_notes = sanitize_input(booking_in.delivery_notes)

    user = db.query(models.User).filter_by(mobile_number=clean_phone).first()
    if not user:
        user = models.User(mobile_number=clean_phone, name=sanitized_name)
        db.add(user)
        db.flush()
    else:
        user.name = sanitized_name

    timestamp_code = datetime.utcnow().strftime("%y%m%d")
    random_suffix = secrets.token_hex(4).upper()
    booking_code = f"VLK-{timestamp_code}-{random_suffix}"

    total_amount = 0.0
    items_to_add = []

    for item_in in booking_in.items:
        product = db.query(models.Product).filter_by(id=item_in.product_id).first()
        if not product:
            raise HTTPException(
                status_code=400,
                detail=f"Product with ID {item_in.product_id} was not found."
            )
        if product.price <= 0:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid price configuration for '{product.name}'."
            )

        size_obj = db.query(models.ProductSize).filter_by(
            product_id=product.id,
            size=item_in.size
        ).first()
        if not size_obj:
            raise HTTPException(
                status_code=400,
                detail=f"Size '{item_in.size}' is not available for '{product.name}'."
            )

        if size_obj.stock_quantity < item_in.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Only {size_obj.stock_quantity} item(s) available in size {item_in.size} for '{product.name}'. Please reduce quantity."
            )
        size_obj.stock_quantity -= item_in.quantity

        all_sizes = db.query(models.ProductSize).filter_by(product_id=product.id).all()
        if all_sizes and sum(s.stock_quantity for s in all_sizes) == 0:
            product.in_stock = False

        # Recalculate price strictly from DB (no client tampering)
        item_total = product.price * item_in.quantity
        total_amount += item_total

        b_item = models.BookingItem(
            product_id=product.id,
            product_name=product.name,
            product_image=product.image_url,
            size=item_in.size,
            quantity=item_in.quantity,
            unit_price=product.price
        )
        items_to_add.append(b_item)

    if not items_to_add or total_amount <= 0:
        raise HTTPException(
            status_code=400,
            detail="Cannot create empty booking or booking with zero total."
        )

    booking = models.Booking(
        booking_code=booking_code,
        user_id=user.id,
        customer_name=sanitized_name,
        customer_phone=clean_phone,
        total_amount=total_amount,
        status="NEW",
        delivery_notes=sanitized_notes
    )
    db.add(booking)
    db.flush()

    for item in items_to_add:
        item.booking_id = booking.id
        db.add(item)

    loc_in = booking_in.location
    maps_url = None
    if loc_in.latitude and loc_in.longitude:
        maps_url = f"https://maps.google.com/?q={loc_in.latitude},{loc_in.longitude}"

    location_obj = models.Location(
        booking_id=booking.id,
        latitude=loc_in.latitude,
        longitude=loc_in.longitude,
        accuracy_meters=loc_in.accuracy_meters,
        address=sanitize_input(loc_in.address) or "Area shared",
        landmark=sanitize_input(loc_in.landmark),
        area_name=sanitize_input(loc_in.area_name) or (loc_in.address.split(",")[0] if loc_in.address else "General Area"),
        maps_url=maps_url
    )
    db.add(location_obj)

    db.commit()
    db.refresh(booking)

    response = schemas.BookingResponse.model_validate(booking)
    response.whatsapp_url = build_customer_whatsapp_url(booking, location_obj, get_owner_phone(db))
    return response


@app.post("/api/bookings/{booking_id}/pay-online", response_model=schemas.BookingResponse)
def pay_booking_online(
    booking_id: int = Path(..., ge=1, le=2147483647),
    payment_in: schemas.OnlinePaymentRequest = ...,
    db: Session = Depends(get_db)
):
    """Confirm and record instant online payment (Dominos style Pay Amount) with strict security validation"""
    booking = db.query(models.Booking).filter_by(id=booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking.status in ["CANCELLED", "DELIVERED"]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot process payment for an order with status '{booking.status}'."
        )

    # Security check: Prevent client-side payment amount tampering
    if abs(payment_in.amount - booking.total_amount) > 0.01:
        raise HTTPException(
            status_code=400,
            detail=f"Payment amount mismatch. Expected order total is ₹{booking.total_amount:.2f}, but received ₹{payment_in.amount:.2f}."
        )

    # Strictly sanitize and require a genuine UPI Transaction / UTR ID submitted by customer
    clean_method = re.sub(r'[^A-Z0-9_\- ]', '', payment_in.payment_method.upper())[:30] or "UPI"
    clean_app = re.sub(r'[^A-Za-z0-9_\- ]', '', payment_in.upi_app or '')[:30]
    clean_txn = re.sub(r'[^A-Za-z0-9_\-]', '', payment_in.transaction_id or '')[:50]
    if not clean_txn or len(clean_txn) < 8:
        raise HTTPException(
            status_code=400,
            detail="Please complete payment in your UPI app using your UPI PIN and enter your valid UPI Reference / 12-digit UTR ID."
        )

    app_info = f" ({clean_app})" if clean_app else ""
    payment_record = f"[UPI Payment Submitted: {clean_method}{app_info} | UTR/Ref: {clean_txn} | ₹{booking.total_amount:.2f} | Pending Verification]"

    booking.status = "NEW"
    booking.updated_at = datetime.utcnow()
    if booking.delivery_notes:
        booking.delivery_notes = f"{booking.delivery_notes} | {payment_record}"
    else:
        booking.delivery_notes = payment_record

    db.commit()
    db.refresh(booking)

    response = schemas.BookingResponse.model_validate(booking)
    if booking.location:
        response.whatsapp_url = build_customer_whatsapp_url(booking, booking.location, get_owner_phone(db))
    return response

@app.post("/api/bookings/track", response_model=schemas.PublicOrderTrackResponse)
def track_booking_by_code(req: schemas.TrackBookingRequest, request: Request, db: Session = Depends(get_db)):
    """Track non-PII order status using exact Booking Code + Mobile Number with strict rate limiting"""
    clean_phone = "".join(filter(str.isdigit, req.mobile_number))
    if len(clean_phone) < 10:
        raise HTTPException(status_code=400, detail="Please enter a valid 10-digit mobile number")
    if len(clean_phone) > 10:
        clean_phone = clean_phone[-10:]

    clean_code = req.booking_code.strip().upper()
    client_ip = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()

    ip_rate_key = f"track_ip:{client_ip}"
    pair_rate_key = f"track_pair:{client_ip}:{clean_phone}"
    if (
        not check_rate_limit(customer_login_failures, ip_rate_key, max_attempts=5, window_seconds=900)
        or not check_rate_limit(customer_login_failures, pair_rate_key, max_attempts=5, window_seconds=900)
    ):
        raise HTTPException(status_code=429, detail="Too many order lookup attempts. Please wait 15 minutes.")

    booking = db.query(models.Booking).filter(
        func.upper(models.Booking.booking_code) == clean_code,
        models.Booking.customer_phone == clean_phone
    ).first()
    if not booking:
        record_failure(customer_login_failures, ip_rate_key)
        record_failure(customer_login_failures, pair_rate_key)
        raise HTTPException(status_code=404, detail="No order found matching this Booking ID and mobile number.")

    clear_failures(customer_login_failures, pair_rate_key)
    return schemas.PublicOrderTrackResponse(
        booking_code=booking.booking_code,
        status=booking.status,
        total_amount=booking.total_amount,
        created_at=booking.created_at,
        updated_at=booking.updated_at,
        items=[schemas.PublicOrderItemResponse.model_validate(it) for it in booking.items]
    )

@app.get("/api/bookings", response_model=List[schemas.BookingResponse])
def get_user_bookings(
    phone: str,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
):
    """Secure customer lookup: Requires authenticated session matching phone or admin token"""
    clean_phone = "".join(filter(str.isdigit, phone))
    if len(clean_phone) > 10:
        clean_phone = clean_phone[-10:]

    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in with OTP to view your orders."
        )

    # 1. Allow if verified Admin
    is_admin = False
    try:
        verify_admin_token_str(credentials.credentials, db)
        is_admin = True
    except HTTPException:
        pass

    # 2. If not admin, must be verified Customer with matching mobile number
    if not is_admin:
        cust = verify_customer_token_str(credentials.credentials)
        if cust.get("mobile_number") != clean_phone:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: You can only view bookings associated with your verified phone number."
            )

    bookings = db.query(models.Booking).filter_by(customer_phone=clean_phone).order_by(desc(models.Booking.created_at)).all()
    owner_phone = get_owner_phone(db)
    results = []
    for b in bookings:
        res = schemas.BookingResponse.model_validate(b)
        res.whatsapp_url = build_customer_whatsapp_url(b, b.location, owner_phone)
        results.append(res)
    return results

# --- SECURITY FIX 8: PROTECT ADMIN BOOKINGS & METRICS FROM UNAUTHENTICATED EXPOSURE ---
@app.get("/api/admin/bookings", response_model=List[schemas.BookingResponse])
def get_admin_bookings(
    status: Optional[str] = None,
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: View all customer bookings and PII"""
    query = db.query(models.Booking)
    if status and status.upper() != "ALL":
        query = query.filter_by(status=status.upper())
    bookings = query.order_by(desc(models.Booking.created_at)).all()
    results = []
    for b in bookings:
        res = schemas.BookingResponse.model_validate(b)
        res.whatsapp_url = build_owner_reply_whatsapp_url(b)
        results.append(res)
    return results

@app.patch("/api/bookings/{booking_id}/status", response_model=schemas.BookingResponse)
def update_booking_status(
    req: schemas.StatusUpdateRequest,
    booking_id: int = Path(..., ge=1, le=2147483647),
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Change booking status"""
    booking = db.query(models.Booking).filter_by(id=booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    valid_statuses = ["NEW", "CONTACTED", "CONFIRMED", "DELIVERED", "CANCELLED"]
    new_status = req.status.upper()
    if new_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Status must be one of: {valid_statuses}")

    booking.status = new_status
    booking.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(booking)

    res = schemas.BookingResponse.model_validate(booking)
    res.whatsapp_url = build_owner_reply_whatsapp_url(booking)
    return res

@app.get("/api/admin/metrics")
def get_admin_metrics(
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Store metrics and pipeline statistics"""
    total_bookings = db.query(models.Booking).count()
    new_bookings = db.query(models.Booking).filter_by(status="NEW").count()
    contacted_bookings = db.query(models.Booking).filter_by(status="CONTACTED").count()
    confirmed_bookings = db.query(models.Booking).filter_by(status="CONFIRMED").count()
    delivered_bookings = db.query(models.Booking).filter_by(status="DELIVERED").count()
    total_products = db.query(models.Product).count()

    total_value = db.query(func.sum(models.Booking.total_amount)).scalar() or 0.0

    locations = db.query(models.Location).join(models.Booking).filter(
        models.Booking.status.in_(["NEW", "CONTACTED", "CONFIRMED"])
    ).all()

    area_clusters = {}
    for loc in locations:
        area = loc.area_name or "Nearby"
        area_clusters[area] = area_clusters.get(area, 0) + 1

    return {
        "total_bookings": total_bookings,
        "new_bookings": new_bookings,
        "contacted_bookings": contacted_bookings,
        "confirmed_bookings": confirmed_bookings,
        "delivered_bookings": delivered_bookings,
        "total_products": total_products,
        "total_pipeline_value": total_value,
        "area_clusters": area_clusters
    }

# --- SETTINGS & PUBLIC STORE INFO ENDPOINTS ---
def get_all_store_settings(db: Session, include_secrets: bool = False) -> schemas.StoreSettingsSchema:
    def get_val(key: str, default: str) -> str:
        s = db.query(models.StoreSetting).filter_by(key=key).first()
        return s.value if s and s.value else default

    sms_key = get_fast2sms_key(db)
    return schemas.StoreSettingsSchema(
        owner_phone=get_val("owner_phone", "919019673990"),
        business_name=get_val("business_name", "VASTRALOKA"),
        contact_email=get_val("contact_email", "contact@vastraloka.in"),
        store_address=get_val("store_address", "Main Bazaar Road, Near City Bus Stand"),
        store_landmark=get_val("store_landmark", "Koppal District, Karnataka 583231"),
        store_timings=get_val("store_timings", "Mon - Sun: 9:00 AM - 9:30 PM"),
        maps_url=get_val("maps_url", "https://maps.google.com/?q=Koppal+Karnataka"),
        delivery_areas=get_val("delivery_areas", "Koppal, Gangavathi, Kushtagi, Yelburga & surrounding taluks"),
        upi_id=get_val("upi_id", "9019673990@ybl"),
        upi_number=get_val("upi_number", "9019673990"),
        upi_name=get_val("upi_name", "VASTRALOKA MENSWEAR"),
        qr_image_url=get_val("qr_image_url", ""),
        fast2sms_api_key=("••••" + sms_key[-4:]) if (include_secrets and len(sms_key) > 4) else "",
        sms_otp_enabled=bool(sms_key)
    )

@app.get("/api/store-info", response_model=schemas.PublicStoreInfoSchema)
def get_public_store_info(db: Session = Depends(get_db)):
    """Public store location, timings, and contact details (no internal/secret config keys)"""
    s = get_all_store_settings(db, include_secrets=False)
    return schemas.PublicStoreInfoSchema(
        owner_phone=s.owner_phone,
        business_name=s.business_name,
        contact_email=s.contact_email,
        store_address=s.store_address,
        store_landmark=s.store_landmark,
        store_timings=s.store_timings,
        maps_url=s.maps_url,
        delivery_areas=s.delivery_areas,
        upi_id=s.upi_id,
        upi_number=s.upi_number,
        upi_name=s.upi_name,
        qr_image_url=s.qr_image_url or ""
    )

@app.get("/api/settings", response_model=schemas.StoreSettingsSchema)
def get_settings(
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: store configuration"""
    return get_all_store_settings(db, include_secrets=True)

@app.post("/api/settings", response_model=schemas.StoreSettingsSchema)
def update_settings(
    req: schemas.StoreSettingsSchema,
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Update store contact & location configuration"""
    def set_val(key: str, val: Optional[str], default: str = ""):
        sanitized = sanitize_input(val) if val else default
        setting = db.query(models.StoreSetting).filter_by(key=key).first()
        if not setting:
            setting = models.StoreSetting(key=key, value=sanitized)
            db.add(setting)
        else:
            setting.value = sanitized

    clean_phone = set_owner_phone(db, req.owner_phone)
    set_val("business_name", req.business_name, "VASTRALOKA")
    set_val("contact_email", req.contact_email, "contact@vastraloka.in")
    set_val("store_address", req.store_address, "Main Bazaar Road, Near City Bus Stand")
    set_val("store_landmark", req.store_landmark, "Koppal District, Karnataka 583231")
    set_val("store_timings", req.store_timings, "Mon - Sun: 9:00 AM - 9:30 PM")
    set_val("maps_url", req.maps_url, "https://maps.google.com/?q=Koppal+Karnataka")
    set_val("delivery_areas", req.delivery_areas, "Koppal, Gangavathi, Kushtagi, Yelburga & surrounding taluks")
    # QR Image URL validation: strictly prohibit javascript: or non-standard protocols
    clean_qr = ""
    if req.qr_image_url and req.qr_image_url.strip():
        qr_stripped = req.qr_image_url.strip()
        if not (qr_stripped.startswith("/uploads/") or qr_stripped.startswith("https://")):
            raise HTTPException(
                status_code=400,
                detail="Security violation: QR Image must be an uploaded file path (/uploads/...) or a secure HTTPS URL."
            )
        clean_qr = qr_stripped

    clean_upi_id = sanitize_input(req.upi_id) or "9019673990@ybl"
    clean_upi_num = "".join(filter(str.isdigit, req.upi_number or ""))
    clean_upi_name = sanitize_input(req.upi_name) or "VASTRALOKA MENSWEAR"

    set_val("upi_id", clean_upi_id)
    set_val("upi_number", clean_upi_num)
    set_val("upi_name", clean_upi_name)
    set_val("qr_image_url", clean_qr)
    if req.fast2sms_api_key and not req.fast2sms_api_key.startswith("••••"):
        set_val("fast2sms_api_key", req.fast2sms_api_key.strip())
    db.commit()

    return get_all_store_settings(db, include_secrets=True)

@app.get("/api/health")
def health():
    return {"status": "ok", "brand": "VASTRALOKA", "service": "Online Booking & Delivery", "security": "Hardened"}


# --- CUSTOMER REVIEWS ENDPOINTS ---

@app.get("/api/reviews", response_model=List[schemas.ReviewResponse])
def get_reviews(db: Session = Depends(get_db)):
    """Public reviews list: ONLY shows approved reviews"""
    reviews = db.query(models.CustomerReview).filter_by(is_approved=True).order_by(
        models.CustomerReview.created_at.desc()
    ).limit(50).all()
    return reviews

@app.post("/api/reviews", response_model=schemas.ReviewResponse)
def create_review(req: schemas.ReviewCreate, request: Request, db: Session = Depends(get_db)):
    """Create review with strict sanitization, rate limits, and rating limits"""
    client_ip = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()
    if not check_rate_limit(review_submit_tracker, client_ip, max_attempts=5, window_seconds=600):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many reviews submitted from your network. Please try again later."
        )
    if not req.review_text or len(req.review_text.strip()) < 5:
        raise HTTPException(status_code=400, detail="Please write a review (at least 5 characters).")
    if not req.customer_name or not req.customer_name.strip():
        raise HTTPException(status_code=400, detail="Name is required.")
    if req.rating < 1 or req.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5.")

    sanitized_name = sanitize_input(req.customer_name)
    sanitized_text = sanitize_input(req.review_text)
    sanitized_area = sanitize_input(req.location_area) if req.location_area else None

    review = models.CustomerReview(
        customer_name=sanitized_name,
        mobile_number=req.mobile_number,
        rating=req.rating,
        review_text=sanitized_text,
        location_area=sanitized_area,
        photo_url=req.photo_url,
        is_approved=True
    )
    record_failure(review_submit_tracker, client_ip)
    db.add(review)
    db.commit()
    db.refresh(review)
    return review

# --- SECURITY FIX 9: ADMIN-ONLY REVIEWS MANAGEMENT ---
@app.get("/api/admin/reviews", response_model=List[schemas.ReviewResponse])
def get_admin_reviews(
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: See all reviews including hidden/flagged ones"""
    reviews = db.query(models.CustomerReview).order_by(
        models.CustomerReview.created_at.desc()
    ).all()
    return reviews

@app.patch("/api/admin/reviews/{review_id}/toggle-hide", response_model=schemas.ReviewResponse)
def toggle_review_visibility(
    review_id: int = Path(..., ge=1, le=2147483647),
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Hide or unhide a review for conflict prevention"""
    review = db.query(models.CustomerReview).filter_by(id=review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    review.is_approved = not review.is_approved
    db.commit()
    db.refresh(review)
    return review

@app.delete("/api/admin/reviews/{review_id}")
def delete_review(
    review_id: int = Path(..., ge=1, le=2147483647),
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Delete review permanently"""
    review = db.query(models.CustomerReview).filter_by(id=review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    db.delete(review)
    db.commit()
    return {"success": True, "message": "Review deleted successfully"}


# --- FRONTEND STATIC MOUNT ---
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))

@app.get("/admin")
@app.get("/admin/")
@app.get("/admin.html")
@app.get("/owner-portal")
@app.get("/owner-portal/")
async def serve_admin_portal():
    admin_path = os.path.join(frontend_dist, "admin.html")
    headers = {"Cache-Control": "no-cache, no-store, must-revalidate"}
    if os.path.exists(admin_path):
        return FileResponse(admin_path, headers=headers)
    index_path = os.path.join(frontend_dist, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path, headers=headers)
    return {"message": "VASTRALOKA Owner Admin Portal"}

if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="static_frontend")
else:
    @app.get("/")
    def root_status():
        return {
            "status": "ok",
            "brand": "VASTRALOKA",
            "service": "Backend API is Live",
            "health": "/api/health"
        }
