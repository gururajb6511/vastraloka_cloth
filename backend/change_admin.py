#!/usr/bin/env python3
"""
VASTRALOKA Admin Password Reset / Change Utility
Usage:
    python change_admin.py [new_username] [new_password]

Example:
    python change_admin.py myadmin secretpass123
"""

import sys
import os
import hashlib

# Ensure backend dir is in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal, engine, Base
import models

def hash_pw(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()

def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if len(sys.argv) >= 3:
        new_user = sys.argv[1].strip()
        new_pass = sys.argv[2]
    else:
        print("--- VASTRALOKA Admin Credentials Manager ---")
        new_user = input("Enter new Admin username (press Enter for 'admin'): ").strip() or "admin"
        new_pass = input("Enter new Admin password: ").strip()

    if len(new_pass) < 6:
        print("Error: Password must be at least 6 characters.")
        sys.exit(1)

    # Find existing admin
    admin = db.query(models.Admin).first()
    if not admin:
        admin = models.Admin(
            username=new_user,
            password_hash=hash_pw(new_pass),
            role="owner"
        )
        db.add(admin)
        print(f"Created new admin: {new_user}")
    else:
        admin.username = new_user
        admin.password_hash = hash_pw(new_pass)
        print(f"Updated existing admin to: {new_user}")

    db.commit()
    print("SUCCESS: Admin credentials updated in database!")
    print(f"Username: {new_user}")
    print("Password: [HIDDEN]")

if __name__ == "__main__":
    main()
