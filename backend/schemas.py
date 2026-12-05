from pydantic import BaseModel, Field, validator
from typing import List, Optional
from datetime import datetime

# --- Auth Schemas ---
class SendOTPRequest(BaseModel):
    mobile_number: str

class SendOTPResponse(BaseModel):
    success: bool
    message: str
    # Security fix: demo_otp field removed permanently to prevent account takeover

class VerifyOTPRequest(BaseModel):
    mobile_number: str
    otp: str
    name: Optional[str] = None

class CustomerRegisterRequest(BaseModel):
    mobile_number: str
    password: str = Field(..., min_length=8, max_length=100)
    name: str = Field(..., min_length=2, max_length=100)
    booking_code: Optional[str] = Field(None, max_length=40)

    @validator('password')
    def validate_customer_password(cls, v, values):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long.')
        if not any(c.isalpha() for c in v) or not any(c.isdigit() for c in v):
            raise ValueError('Password must contain both letters and numbers.')
        common = {
            'password', 'password1', 'password123', '12345678', '123456789',
            '1234567890', 'qwerty123', 'abc12345', 'letmein1', 'admin123',
            'vasthralok123', 'vastraloka123', 'welcome1', 'iloveyou1'
        }
        if v.strip().lower() in common:
            raise ValueError('This password is too common. Please choose a stronger password.')
        mob = ''.join(filter(str.isdigit, values.get('mobile_number', '')))
        if mob and len(mob) >= 6 and mob[-10:] in v:
            raise ValueError('Password must not contain your mobile number.')
        return v

class CustomerLoginRequest(BaseModel):
    mobile_number: str
    password: str = Field(..., min_length=1, max_length=100)

class TrackBookingRequest(BaseModel):
    mobile_number: str
    booking_code: str = Field(..., min_length=4, max_length=40)

class UserResponse(BaseModel):
    id: int
    mobile_number: str
    name: str
    token: Optional[str] = None

    class Config:
        from_attributes = True

class AdminLoginRequest(BaseModel):
    username: str
    password: str

class AdminLoginResponse(BaseModel):
    token: str
    username: str
    role: str

class ChangeAdminCredentialsRequest(BaseModel):
    current_username: str
    current_password: str
    new_username: str
    new_password: str

# --- Product Schemas ---
class SizeSchema(BaseModel):
    id: Optional[int] = None
    size: str = Field(..., min_length=1, max_length=20)
    stock_quantity: int = Field(5, ge=0, le=10000)

    class Config:
        from_attributes = True

class ProductCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    category: str = Field("T-shirts", min_length=2, max_length=50)
    description: str = Field("", max_length=5000)
    price: float = Field(..., gt=0, le=1000000, description="Product price must be strictly positive")
    original_price: Optional[float] = Field(None, gt=0, le=1000000)
    image_url: Optional[str] = Field("", max_length=500)
    additional_images: Optional[List[str]] = []
    fabric: Optional[str] = Field("Cotton", max_length=100)
    fit: Optional[str] = Field("Regular Fit", max_length=100)
    is_featured: Optional[bool] = False
    is_new_arrival: Optional[bool] = True
    in_stock: Optional[bool] = True
    sizes: Optional[List[SizeSchema]] = []

    @validator('original_price')
    def validate_original_price(cls, v, values):
        if v is not None and 'price' in values and values['price'] is not None:
            if v < values['price']:
                raise ValueError('original_price cannot be lower than selling price')
        return v

class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=150)
    category: Optional[str] = Field(None, min_length=2, max_length=50)
    description: Optional[str] = Field(None, max_length=5000)
    price: Optional[float] = Field(None, gt=0, le=1000000)
    original_price: Optional[float] = Field(None, gt=0, le=1000000)
    image_url: Optional[str] = Field(None, max_length=500)
    additional_images: Optional[List[str]] = None
    fabric: Optional[str] = Field(None, max_length=100)
    fit: Optional[str] = Field(None, max_length=100)
    is_featured: Optional[bool] = None
    is_new_arrival: Optional[bool] = None
    in_stock: Optional[bool] = None
    sizes: Optional[List[SizeSchema]] = None

class StockAdjustSchema(BaseModel):
    delta: Optional[int] = Field(None, ge=-1000, le=1000)
    new_quantity: Optional[int] = Field(None, ge=0, le=10000)

class ProductResponse(BaseModel):
    id: int
    name: str
    category: str
    description: str
    price: float
    original_price: Optional[float] = None
    image_url: str
    additional_images: Optional[str] = "[]"
    fabric: str
    fit: str
    is_featured: bool
    is_new_arrival: bool
    in_stock: bool
    sizes: List[SizeSchema] = []
    created_at: datetime

    class Config:
        from_attributes = True

# --- Booking Schemas ---
class BookingItemCreate(BaseModel):
    product_id: int = Field(..., ge=1, le=2147483647)
    size: str = Field(..., min_length=1, max_length=20)
    quantity: int = Field(1, gt=0, le=50)

class LocationCreate(BaseModel):
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy_meters: Optional[float] = None
    address: str = Field(..., min_length=3, max_length=1000)
    landmark: Optional[str] = Field(None, max_length=200)
    area_name: Optional[str] = Field(None, max_length=100)

class BookingCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=100)
    customer_phone: str = Field(..., min_length=10, max_length=15)
    items: List[BookingItemCreate] = Field(..., min_items=1, max_items=25)
    location: LocationCreate
    delivery_notes: Optional[str] = Field(None, max_length=1000)

class OnlinePaymentRequest(BaseModel):
    payment_method: str = Field(..., max_length=50) # 'UPI', 'CARD', 'NETBANKING'
    transaction_id: Optional[str] = Field(None, max_length=100)
    upi_app: Optional[str] = Field(None, max_length=50)
    amount: float = Field(..., gt=0)

class BookingItemResponse(BaseModel):
    id: int
    product_id: Optional[int]
    product_name: str
    product_image: Optional[str]
    size: str
    quantity: int
    unit_price: float

    class Config:
        from_attributes = True

class LocationResponse(BaseModel):
    id: int
    latitude: Optional[float]
    longitude: Optional[float]
    accuracy_meters: Optional[float]
    address: str
    landmark: Optional[str]
    area_name: Optional[str]
    maps_url: Optional[str]

    class Config:
        from_attributes = True

class BookingResponse(BaseModel):
    id: int
    booking_code: str
    customer_name: str
    customer_phone: str
    total_amount: float
    status: str
    delivery_notes: Optional[str]
    created_at: datetime
    updated_at: datetime
    items: List[BookingItemResponse] = []
    location: Optional[LocationResponse] = None
    whatsapp_url: Optional[str] = None

    class Config:
        from_attributes = True

class PublicOrderItemResponse(BaseModel):
    product_name: str
    size: str
    quantity: int
    unit_price: float

    class Config:
        from_attributes = True

class PublicOrderTrackResponse(BaseModel):
    booking_code: str
    status: str
    total_amount: float
    created_at: datetime
    updated_at: datetime
    items: List[PublicOrderItemResponse] = []

class StatusUpdateRequest(BaseModel):
    status: str = Field(..., min_length=3, max_length=30)

class PublicStoreInfoSchema(BaseModel):
    owner_phone: str
    business_name: str
    contact_email: str
    store_address: str
    store_landmark: str
    store_timings: str
    maps_url: str
    delivery_areas: str
    upi_id: str
    upi_number: str
    upi_name: str
    qr_image_url: Optional[str] = ""


class StoreSettingsSchema(BaseModel):
    owner_phone: str = Field(..., min_length=10, max_length=20)
    business_name: Optional[str] = Field("VASTRALOKA", max_length=100)
    contact_email: Optional[str] = Field("contact@vastraloka.in", max_length=120)
    store_address: Optional[str] = Field("Main Bazaar Road, Near City Bus Stand", max_length=250)
    store_landmark: Optional[str] = Field("Koppal District, Karnataka 583231", max_length=200)
    store_timings: Optional[str] = Field("Mon - Sun: 9:00 AM - 9:30 PM", max_length=150)
    maps_url: Optional[str] = Field("https://maps.google.com/?q=Koppal+Karnataka", max_length=500)
    delivery_areas: Optional[str] = Field("Koppal, Gangavathi, Kushtagi, Yelburga & surrounding taluks", max_length=250)
    upi_id: Optional[str] = Field("9019673990@ybl", max_length=100)
    upi_number: Optional[str] = Field("9019673990", max_length=20)
    upi_name: Optional[str] = Field("VASTRALOKA MENSWEAR", max_length=100)
    qr_image_url: Optional[str] = Field(None, max_length=500)
    fast2sms_api_key: Optional[str] = Field(None, max_length=250)
    sms_otp_enabled: Optional[bool] = False


# --- Review Schemas ---
class ReviewCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=100)
    mobile_number: Optional[str] = Field(None, max_length=20)
    rating: int = Field(..., ge=1, le=5)
    review_text: str = Field(..., min_length=5, max_length=2000)
    location_area: Optional[str] = Field(None, max_length=100)
    photo_url: Optional[str] = Field(None, max_length=500)

    @validator('review_text', 'customer_name', 'location_area')
    def validate_no_nul_bytes(cls, v):
        if v is not None and '\x00' in v:
            raise ValueError("Input text must not contain NUL (\\x00) characters.")
        return v

    @validator('photo_url')
    def validate_photo_path(cls, v):
        if v is not None and v.strip() != "":
            clean_v = v.strip()
            if not clean_v.startswith("/uploads/") or ".." in clean_v:
                raise ValueError("photo_url must be a valid uploaded file path starting with /uploads/")
            ext = clean_v.rsplit(".", 1)[-1].lower()
            if ext not in ["jpg", "jpeg", "png", "webp"]:
                raise ValueError("photo_url must point to a valid image format (.jpg, .png, .webp)")
        return v

class ReviewResponse(BaseModel):
    id: int
    customer_name: str
    mobile_number: Optional[str] = None
    rating: int
    review_text: str
    location_area: Optional[str] = None
    photo_url: Optional[str] = None
    is_approved: bool
    created_at: datetime

    class Config:
        from_attributes = True
