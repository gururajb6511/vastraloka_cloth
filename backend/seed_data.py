from datetime import datetime
from database import SessionLocal, engine, Base
import models

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Check if products exist (Admin credentials are never hardcoded in source)
    existing_count = db.query(models.Product).count()
    if existing_count == 0:
        sample_products = [
            {
                "name": "Heavyweight Oversized Tee - Vintage Jet Black",
                "category": "T-shirts",
                "description": "240 GSM French Terry 100% combed cotton. Dropped shoulders, relaxed modern silhouette with ribbed collar that never sags.",
                "price": 799.0,
                "original_price": 1299.0,
                "image_url": "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80",
                "fabric": "240 GSM Heavy Combed Cotton",
                "fit": "Oversized Boxy Fit",
                "is_featured": True,
                "is_new_arrival": True,
                "sizes": {"S": 6, "M": 12, "L": 10, "XL": 8}
            },
            {
                "name": "Pure Linen Casual Shirt - Earth Beige",
                "category": "Shirts",
                "description": "Breathable 100% natural European linen weave tailored for Indian weather. Features genuine mother-of-pearl buttons.",
                "price": 1399.0,
                "original_price": 1999.0,
                "image_url": "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80",
                "fabric": "100% Pure Linen",
                "fit": "Relaxed Tailored Fit",
                "is_featured": True,
                "is_new_arrival": True,
                "sizes": {"M": 8, "L": 12, "XL": 6, "XXL": 4}
            },
            {
                "name": "Tactical Multi-Pocket Cargo Pants - Olive Green",
                "category": "Cargo & Trousers",
                "description": "Structured cotton ripstop twill cargos with articulated knees, 6 utility pockets, and adjustable ankle toggles.",
                "price": 1499.0,
                "original_price": 2299.0,
                "image_url": "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&auto=format&fit=crop&q=80",
                "fabric": "Cotton Twill Ripstop",
                "fit": "Relaxed Tapered Fit",
                "is_featured": True,
                "is_new_arrival": True,
                "sizes": {"30": 5, "32": 9, "34": 7, "36": 4}
            },
            {
                "name": "Raw Indigo Selvedge Wash Jeans",
                "category": "Jeans",
                "description": "13 oz comfort stretch raw-look denim with classic vintage whiskers and copper rivets. Built to last years.",
                "price": 1599.0,
                "original_price": 2499.0,
                "image_url": "https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&auto=format&fit=crop&q=80",
                "fabric": "13oz Cotton Elastane Denim",
                "fit": "Slim Straight Fit",
                "is_featured": True,
                "is_new_arrival": False,
                "sizes": {"30": 4, "32": 8, "34": 8, "36": 5}
            },
            {
                "name": "Textured Waffle Knit Polo - Olive Sage",
                "category": "T-shirts",
                "description": "Luxurious breathable honeycomb waffle-knit polo with open collar placket. Elevates smart-casual outfits instantly.",
                "price": 999.0,
                "original_price": 1599.0,
                "image_url": "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&auto=format&fit=crop&q=80",
                "fabric": "Mercerized Cotton Knit",
                "fit": "Regular Fit",
                "is_featured": False,
                "is_new_arrival": True,
                "sizes": {"S": 4, "M": 10, "L": 10, "XL": 6}
            },
            {
                "name": "Relaxed Oxford Button-Down - Sky Blue",
                "category": "Shirts",
                "description": "Garment-washed soft oxford cotton shirt that resists wrinkling while feeling velvety soft on skin.",
                "price": 1199.0,
                "original_price": 1799.0,
                "image_url": "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&auto=format&fit=crop&q=80",
                "fabric": "100% Egyptian Cotton Oxford",
                "fit": "Modern Slim Fit",
                "is_featured": False,
                "is_new_arrival": False,
                "sizes": {"M": 7, "L": 9, "XL": 5}
            },
            {
                "name": "Tailored Everyday Chino Trousers - Warm Khaki",
                "category": "Cargo & Trousers",
                "description": "High-density peached cotton stretch chinos perfect for both office hours and evening outings.",
                "price": 1299.0,
                "original_price": 1899.0,
                "image_url": "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800&auto=format&fit=crop&q=80",
                "fabric": "Stretch Cotton Gabardine",
                "fit": "Tailored Slim Fit",
                "is_featured": False,
                "is_new_arrival": True,
                "sizes": {"30": 6, "32": 10, "34": 8, "36": 4}
            },
            {
                "name": "Acid Wash Graphic Tee - Tokyo Night Drift",
                "category": "T-shirts",
                "description": "Vintage stone-washed finish with high-density puff screen print on chest and back.",
                "price": 849.0,
                "original_price": 1399.0,
                "image_url": "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80",
                "fabric": "220 GSM Washed Cotton",
                "fit": "Streetwear Oversized",
                "is_featured": True,
                "is_new_arrival": True,
                "sizes": {"S": 5, "M": 9, "L": 11, "XL": 7}
            }
        ]

        for p_data in sample_products:
            sizes_dict = p_data.pop("sizes")
            product = models.Product(**p_data)
            db.add(product)
            db.flush()

            for s_name, qty in sizes_dict.items():
                size_obj = models.ProductSize(
                    product_id=product.id,
                    size=s_name,
                    stock_quantity=qty
                )
                db.add(size_obj)

    db.commit()
    db.close()
    print("Vastraloka database initialized successfully!")

if __name__ == "__main__":
    seed_database()
