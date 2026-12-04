import hashlib
from datetime import datetime, timedelta
from database import SessionLocal, engine, Base
import models

def hash_pw(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Check if admin exists
    admin = db.query(models.Admin).filter_by(username="admin").first()
    if not admin:
        admin = models.Admin(
            username="admin",
            password_hash=hash_pw("vasthralok123"),
            role="owner"
        )
        db.add(admin)

    # Check if products exist
    existing_count = db.query(models.Product).count()
    if existing_count == 0:
        sample_products = [
            {
                "name": "Heavyweight Oversized Tee - Vintage Jet Black",
                "category": "T-shirts",
                "description": "240 GSM French Terry 100% combed cotton. Dropped shoulders, relaxed modern silhouette with ribbed collar that never sags.",
                "price": 549.0,
                "original_price": 899.0,
                "image_url": "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80",
                "fabric": "240 GSM Combed Cotton",
                "fit": "Oversized Fit",
                "is_featured": True,
                "is_new_arrival": True,
                "sizes": [("S", 6), ("M", 10), ("L", 12), ("XL", 8), ("XXL", 4)]
            },
            {
                "name": "Pure Linen Casual Shirt - Earth Beige",
                "category": "Shirts",
                "description": "Breathable 100% organic linen crafted for Indian climate. Naturally textured with coconut shell buttons and relaxed spread collar.",
                "price": 899.0,
                "original_price": 1499.0,
                "image_url": "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80",
                "fabric": "100% Pure Organic Linen",
                "fit": "Relaxed Regular Fit",
                "is_featured": True,
                "is_new_arrival": True,
                "sizes": [("M", 8), ("L", 10), ("XL", 6)]
            },
            {
                "name": "Tactical Multi-Pocket Cargo Pants - Olive Green",
                "category": "Cargo & Trousers",
                "description": "Heavy-duty ripstop stretch cotton with 6 ergonomic utility pockets, reinforced knee stitching, and adjustable ankle cinch cords.",
                "price": 999.0,
                "original_price": 1699.0,
                "image_url": "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&auto=format&fit=crop&q=80",
                "fabric": "98% Cotton, 2% Spandex Ripstop",
                "fit": "Relaxed Tapered Fit",
                "is_featured": True,
                "is_new_arrival": True,
                "sizes": [("30", 5), ("32", 8), ("34", 10), ("36", 4)]
            },
            {
                "name": "Raw Indigo Selvedge Wash Jeans",
                "category": "Jeans",
                "description": "Classic 13.5 oz denim with authentic whisker wash and durable double chain stitching. Sits comfortably below the waist with a tapered leg.",
                "price": 1099.0,
                "original_price": 1799.0,
                "image_url": "https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&auto=format&fit=crop&q=80",
                "fabric": "13.5 oz Ringspun Cotton Denim",
                "fit": "Slim Tapered",
                "is_featured": True,
                "is_new_arrival": False,
                "sizes": [("30", 6), ("32", 12), ("34", 8), ("36", 4)]
            },
            {
                "name": "Textured Waffle Knit Polo - Olive Sage",
                "category": "T-shirts",
                "description": "Subtle waffle micro-texture with ribbed tipped collar and open hem sleeves. Perfect smart-casual look for daytime outings and evening meetups.",
                "price": 649.0,
                "original_price": 999.0,
                "image_url": "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&auto=format&fit=crop&q=80",
                "fabric": "100% Breathable Waffle Cotton",
                "fit": "Custom Athletic Fit",
                "is_featured": False,
                "is_new_arrival": True,
                "sizes": [("S", 4), ("M", 9), ("L", 11), ("XL", 5)]
            },
            {
                "name": "Relaxed Oxford Button-Down - Sky Blue",
                "category": "Shirts",
                "description": "Timeless heavy Oxford cotton weave. Features button-down collar, chest pocket, and garment-washed finish for immediate soft comfort.",
                "price": 799.0,
                "original_price": 1299.0,
                "image_url": "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80",
                "fabric": "100% Oxford Weave Cotton",
                "fit": "Regular Comfort Fit",
                "is_featured": False,
                "is_new_arrival": False,
                "sizes": [("M", 7), ("L", 9), ("XL", 6), ("XXL", 3)]
            },
            {
                "name": "Tailored Everyday Chino Trousers - Warm Khaki",
                "category": "Cargo & Trousers",
                "description": "Smart flat-front trousers with inner elasticated waistband expander for all-day comfort. Works seamlessly with polos, shirts, or tees.",
                "price": 899.0,
                "original_price": 1499.0,
                "image_url": "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800&auto=format&fit=crop&q=80",
                "fabric": "Cotton Twill with 3% Stretch",
                "fit": "Straight Slim Fit",
                "is_featured": False,
                "is_new_arrival": True,
                "sizes": [("30", 5), ("32", 10), ("34", 7), ("36", 5)]
            },
            {
                "name": "Acid Wash Graphic Tee - Tokyo Night Drift",
                "category": "T-shirts",
                "description": "Vintage mineral wash treatment with high-density distressed screen print. Heavyweight 220 GSM construction for effortless street style.",
                "price": 599.0,
                "original_price": 949.0,
                "image_url": "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80",
                "fabric": "220 GSM Acid Washed Cotton",
                "fit": "Boxy Oversized Fit",
                "is_featured": True,
                "is_new_arrival": True,
                "sizes": [("M", 8), ("L", 12), ("XL", 6)]
            }
        ]

        for p_data in sample_products:
            sizes_data = p_data.pop("sizes")
            product = models.Product(**p_data)
            db.add(product)
            db.flush()

            for size_str, qty in sizes_data:
                size_obj = models.ProductSize(
                    product_id=product.id,
                    size=size_str,
                    stock_quantity=qty
                )
                db.add(size_obj)

        db.commit()

    # Seed sample customer and bookings if none
    if db.query(models.Booking).count() == 0:
        user1 = models.User(mobile_number="9876543210", name="Rahul Sharma")
        user2 = models.User(mobile_number="9845123456", name="Vikram Nair")
        db.add_all([user1, user2])
        db.flush()

        # Sample booking 1
        booking1 = models.Booking(
            booking_code="VLK-2026-1001",
            user_id=user1.id,
            customer_name="Suresh Kumar",
            customer_phone="9876543210",
            total_amount=1448.0,
            status="NEW",
            delivery_notes="Please deliver near Ashoka Circle, Koppal between 4 PM to 7 PM."
        )
        db.add(booking1)
        db.flush()

        item1 = models.BookingItem(
            booking_id=booking1.id,
            product_id=1,
            product_name="Heavyweight Oversized Tee - Vintage Jet Black",
            product_image="https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80",
            size="L",
            quantity=1,
            unit_price=549.0
        )
        item2 = models.BookingItem(
            booking_id=booking1.id,
            product_id=2,
            product_name="Pure Linen Casual Shirt - Earth Beige",
            product_image="https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80",
            size="L",
            quantity=1,
            unit_price=899.0
        )
        db.add_all([item1, item2])

        loc1 = models.Location(
            booking_id=booking1.id,
            latitude=15.3437,
            longitude=76.1557,
            accuracy_meters=15.0,
            address="Station Road, Near Ashoka Circle, Koppal, Karnataka",
            landmark="Near Ashoka Circle",
            area_name="Koppal Town",
            maps_url="https://maps.google.com/?q=15.3437,76.1557"
        )
        db.add(loc1)

        # Sample booking 2
        booking2 = models.Booking(
            booking_code="VLK-2026-1002",
            user_id=user2.id,
            customer_name="Manjunath Patil",
            customer_phone="9845123456",
            total_amount=999.0,
            status="CONTACTED",
            delivery_notes="Call me 10 mins before reaching the market road."
        )
        db.add(booking2)
        db.flush()

        item3 = models.BookingItem(
            booking_id=booking2.id,
            product_id=3,
            product_name="Tactical Multi-Pocket Cargo Pants - Olive Green",
            product_image="https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&auto=format&fit=crop&q=80",
            size="32",
            quantity=1,
            unit_price=999.0
        )
        db.add(item3)

        loc2 = models.Location(
            booking_id=booking2.id,
            latitude=15.4326,
            longitude=76.5317,
            accuracy_meters=20.0,
            address="Main Bazar Road, Gangavathi, Koppal District, Karnataka",
            landmark="Near CBS Bus Stand",
            area_name="Gangavathi",
            maps_url="https://maps.google.com/?q=15.4326,76.5317"
        )
        db.add(loc2)

        db.commit()

    # Seed initial customer reviews if table empty
    if db.query(models.CustomerReview).count() == 0:
        sample_reviews = [
            models.CustomerReview(
                customer_name="Praveen K.",
                mobile_number="9845112233",
                rating=5,
                review_text="Booked two 240 GSM oversized tees online. The fabric thickness and collar ribbing are top tier — far better than mainstream mall brands. Delivered right to my door in Koppal with smooth UPI payment!",
                location_area="Ashoka Circle, Koppal Town",
                photo_url="https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800",
                is_approved=True,
                created_at=datetime.utcnow() - timedelta(days=3)
            ),
            models.CustomerReview(
                customer_name="Manjunath G.",
                mobile_number="9845223344",
                rating=5,
                review_text="The organic linen shirt in olive green is amazing for Gangavathi's sunny weather. Owner messaged me immediately on WhatsApp to confirm size and drop-off time. Highly recommended!",
                location_area="Main Bazar Road, Gangavathi",
                photo_url="https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800",
                is_approved=True,
                created_at=datetime.utcnow() - timedelta(days=7)
            ),
            models.CustomerReview(
                customer_name="Vikram Desai",
                mobile_number="9845334455",
                rating=5,
                review_text="Finally a quality menswear brand serving our Koppal district. The tactical cargos have deep utility pockets and durable stitching. Direct WhatsApp coordination made the whole experience risk-free.",
                location_area="Near Bus Stand, Kushtagi",
                photo_url=None,
                is_approved=True,
                created_at=datetime.utcnow() - timedelta(days=12)
            ),
            models.CustomerReview(
                customer_name="Suresh Patil",
                mobile_number="9845445566",
                rating=5,
                review_text="Excellent fitting on the raw indigo selvedge jeans. Pure denim quality with sturdy stitches. Delivered on time in Yelburga.",
                location_area="Yelburga, Koppal",
                photo_url=None,
                is_approved=True,
                created_at=datetime.utcnow() - timedelta(days=16)
            ),
            models.CustomerReview(
                customer_name="Anand B.",
                mobile_number="9845556677",
                rating=4,
                review_text="Good quality waffle polo. Fabric feels soft and breathable. Delivery took 1 extra day but owner kept me updated on WhatsApp.",
                location_area="Koppal Town",
                photo_url=None,
                is_approved=True,
                created_at=datetime.utcnow() - timedelta(days=20)
            )
        ]
        db.add_all(sample_reviews)
        db.commit()

    db.close()
    print("Vastraloka database initialized and seeded successfully!")

if __name__ == "__main__":
    seed_database()
