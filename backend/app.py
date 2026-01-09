import json
from flask import Flask, request, jsonify, send_from_directory
import os
import mysql.connector
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from flask_cors import CORS


app = Flask(__name__)
CORS(app)

print("THIS app.py IS RUNNING ")

# ==============================
# ADMIN CREDENTIALS (HARDCODED)
# ==============================
ADMIN_EMAIL = "admin@farm2home.com"
ADMIN_PASSWORD = "admin123"

# ==============================
# FILE UPLOAD CONFIG
# ==============================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "..", "uploads")

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}
MAX_IMAGE_SIZE = 2 * 1024 * 1024  # 2MB


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


# ==============================
# SERVE UPLOADED IMAGES
# ==============================
@app.route("/uploads/<path:filename>")
def serve_uploads(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)


# ==============================
# CORS FIX
# ==============================
# @app.after_request
# def add_cors_headers(response):
#     response.headers["Access-Control-Allow-Origin"] = "*"
#     response.headers["Access-Control-Allow-Headers"] = "Content-Type"
#     response.headers["Access-Control-Allow-Methods"] = "POST, GET, PUT, DELETE, OPTIONS"
#     return response


# ==============================
# DATABASE CONNECTION
# ==============================
def get_db():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="root",
        database="farm2home"
    )


# ==============================
# REGISTER
# ==============================
@app.route("/register", methods=["POST", "OPTIONS"])
def register():
    if request.method == "OPTIONS":
        return jsonify({}), 200

    try:
        data = request.get_json()

        name = data.get("name")
        email_phone = data.get("emailPhone")
        role = data.get("role")
        password = data.get("password")
        confirm = data.get("confirmPassword")

        if not all([name, email_phone, role, password, confirm]):
            return jsonify({"message": "Missing fields"}), 400

        if password != confirm:
            return jsonify({"message": "Passwords do not match"}), 400

        hashed = generate_password_hash(password)

        db = get_db()
        cursor = db.cursor()

        cursor.execute(
            "INSERT INTO users (name, email_phone, role, password) VALUES (%s,%s,%s,%s)",
            (name, email_phone, role, hashed)
        )

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"message": "Registration successful"}), 201

    except mysql.connector.IntegrityError:
        return jsonify({"message": "Email or phone already exists"}), 409
    except Exception as e:
        print("REGISTER ERROR:", e)
        return jsonify({"message": "Server error"}), 500


@app.route("/login", methods=["POST", "OPTIONS"])
def login():
    if request.method == "OPTIONS":
        return jsonify({}), 200

    try:
        data = request.get_json(silent=True)

        if not data:
            return jsonify({"message": "Invalid request body"}), 400

        email_phone = data.get("emailPhone")
        password = data.get("password")
        role = data.get("role")

        if not email_phone or not password or not role:
            return jsonify({"message": "Missing login fields"}), 400

        role = role.lower()

        # ADMIN LOGIN
        if role == "admin":
            if email_phone == ADMIN_EMAIL and password == ADMIN_PASSWORD:
                return jsonify({
                    "message": "Admin login successful",
                    "user": {
                        "id": 0,
                        "name": "Admin",
                        "emailPhone": ADMIN_EMAIL,
                        "role": "admin",
                        "profileImage": None
                    }
                })
            return jsonify({"message": "Invalid admin credentials"}), 401

        # USER LOGIN (customer / seller / officer)
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute(
            "SELECT id, name, email_phone, role, password, profile_image FROM users WHERE email_phone=%s",
            (email_phone,)
        )
        user = cursor.fetchone()

        cursor.close()
        db.close()

        if not user:
            return jsonify({"message": "User not found"}), 404

        # SAFE PASSWORD CHECK (NO CRASH POSSIBLE)
        try:
            is_valid = check_password_hash(user["password"], password)
        except Exception as e:
            print("PASSWORD HASH ERROR:", e)
            return jsonify({"message": "Invalid password"}), 401

        if not is_valid:
            return jsonify({"message": "Invalid password"}), 401

        if user["role"] != role:
            return jsonify({"message": f"You are registered as {user['role']}"}), 403

        return jsonify({
            "message": "Login successful",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "emailPhone": user["email_phone"],
                "role": user["role"],
                "profileImage": user["profile_image"]
            }
        })

    except Exception as e:
        print("LOGIN FATAL ERROR:", e)
        return jsonify({"message": "Server error"}), 500

# ==============================
# GET USER PROFILE
# ==============================
@app.route("/profile/<int:user_id>", methods=["GET"])
def get_profile(user_id):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute(
            "SELECT id, name, email_phone, role, profile_image FROM users WHERE id=%s",
            (user_id,)
        )
        user = cursor.fetchone()

        cursor.close()
        db.close()

        if not user:
            return jsonify({"message": "User not found"}), 404

        return jsonify({
            "id": user["id"],
            "name": user["name"],
            "emailPhone": user["email_phone"],
            "role": user["role"],
            "profileImage": user["profile_image"]
        })

    except Exception as e:
        print("GET PROFILE ERROR:", e)
        return jsonify({"message": "Server error"}), 500


# ==============================
# UPDATE PROFILE (NAME + IMAGE)
# ==============================
@app.route("/update-profile", methods=["POST"])
def update_profile():
    try:
        user_id = request.form.get("userId")
        name = request.form.get("name")
        image = request.files.get("profileImage")
        remove_image = request.form.get("removeImage")

        if not user_id or not name:
            return jsonify({"message": "Missing fields"}), 400

        db = get_db()
        cursor = db.cursor()

        # REMOVE IMAGE
        if remove_image == "true":
            cursor.execute("SELECT profile_image FROM users WHERE id=%s", (user_id,))
            old = cursor.fetchone()

            if old and old[0]:
                path = os.path.join(app.config["UPLOAD_FOLDER"], old[0])
                if os.path.exists(path):
                    os.remove(path)

            cursor.execute(
                "UPDATE users SET name=%s, profile_image=NULL WHERE id=%s",
                (name, user_id)
            )

        # UPLOAD NEW IMAGE
        elif image:
            if not allowed_file(image.filename):
                return jsonify({"message": "Only JPG, PNG, WEBP allowed"}), 400

            image.seek(0, os.SEEK_END)
            size = image.tell()
            image.seek(0)

            if size > MAX_IMAGE_SIZE:
                return jsonify({"message": "Image must be under 2MB"}), 400

            # SAVE IMAGE
            filename = secure_filename(image.filename)
            filename = f"user_{user_id}_{filename}"
            image.save(os.path.join(app.config["UPLOAD_FOLDER"], filename))

            cursor.execute(
               "UPDATE users SET name=%s, profile_image=%s WHERE id=%s",
               (name, filename, user_id)
            )


        # NAME ONLY
        else:
            cursor.execute(
                "UPDATE users SET name=%s WHERE id=%s",
                (name, user_id)
            )

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"message": "Profile updated successfully"})

    except Exception as e:
        print("UPDATE PROFILE ERROR:", e)
        return jsonify({"message": "Server error"}), 500


# ==============================
# ADDRESS APIs
# ==============================
@app.route("/add-address", methods=["POST"])
def add_address():
    try:
        data = request.get_json()

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            INSERT INTO addresses (user_id, full_name, phone, address, city, state, pincode)
            VALUES (%s,%s,%s,%s,%s,%s,%s)
        """, (
            data["userId"],
            data["fullName"],
            data["phone"],
            data["address"],
            data["city"],
            data["state"],
            data["pincode"]
        ))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"message": "Address added successfully"})

    except Exception as e:
        print("ADD ADDRESS ERROR:", e)
        return jsonify({"message": "Server error"}), 500


@app.route("/addresses/<int:user_id>", methods=["GET"])
def get_addresses(user_id):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("SELECT * FROM addresses WHERE user_id=%s", (user_id,))
        addresses = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify(addresses)

    except Exception as e:
        print("GET ADDRESSES ERROR:", e)
        return jsonify({"message": "Server error"}), 500


@app.route("/delete-address/<int:address_id>", methods=["DELETE"])
def delete_address(address_id):
    try:
        db = get_db()
        cursor = db.cursor()

        cursor.execute("DELETE FROM addresses WHERE id=%s", (address_id,))
        db.commit()

        cursor.close()
        db.close()

        return jsonify({"message": "Address deleted successfully"})

    except Exception as e:
        print("DELETE ADDRESS ERROR:", e)
        return jsonify({"message": "Server error"}), 500


@app.route("/update-address/<int:address_id>", methods=["PUT"])
def update_address(address_id):
    try:
        data = request.get_json()

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            UPDATE addresses
            SET full_name=%s, phone=%s, address=%s, city=%s, state=%s, pincode=%s
            WHERE id=%s
        """, (
            data["fullName"],
            data["phone"],
            data["address"],
            data["city"],
            data["state"],
            data["pincode"],
            address_id
        ))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"message": "Address updated successfully"})

    except Exception as e:
        print("UPDATE ADDRESS ERROR:", e)
        return jsonify({"message": "Server error"}), 500

@app.route("/place-order", methods=["POST"])
def place_order():
    try:
        data = request.get_json()

        order_id = data.get("order_id")
        user_id = data.get("user_id")
        address_obj = data.get("address")
        items_obj = data.get("items")
        total = data.get("total")
        payment_mode = data.get("payment_mode")

        if not all([order_id, user_id, address_obj, items_obj, total, payment_mode]):
            return jsonify({"success": False, "message": "Missing fields"}), 400

        # ✅ CONVERT JS OBJECTS → STRINGS
        address_str = json.dumps(address_obj)   # for TEXT column
        items_json = json.dumps(items_obj)      # for JSON column

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            INSERT INTO orders
            (order_id, user_id, address, items, total, payment_mode, status)
            VALUES (%s,%s,%s,%s,%s,%s,%s)
        """, (
            order_id,
            user_id,
            address_str,
            items_json,
            total,
            payment_mode,
            "Pending"
        ))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({
            "success": True,
            "message": "Order placed successfully"
        })

    except Exception as e:
        print("ORDER ERROR:", e)
        return jsonify({
            "success": False,
            "message": "Server error"
        }), 500
@app.route("/my-orders/<int:user_id>", methods=["GET"])
def my_orders(user_id):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT order_id, items, total, payment_mode, status, created_at
            FROM orders
            WHERE user_id = %s
            ORDER BY created_at DESC
        """, (user_id,))

        orders = cursor.fetchall()
        cursor.close()
        db.close()

        # Convert JSON string → object
        for o in orders:
            o["items"] = json.loads(o["items"])

        return jsonify(orders)

    except Exception as e:
        print("MY ORDERS ERROR:", e)
        return jsonify([]), 500
@app.route("/cancel-order/<order_id>", methods=["PUT"])
def cancel_order(order_id):
    try:
        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            UPDATE orders
            SET status = 'Cancelled'
            WHERE order_id = %s AND status = 'Pending'
        """, (order_id,))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"success": True, "message": "Order cancelled"})

    except Exception as e:
        print("CANCEL ORDER ERROR:", e)
        return jsonify({"success": False}), 500
@app.route("/order/<order_id>", methods=["GET"])
def order_details(order_id):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT order_id, address, items, total, payment_mode, status, created_at
            FROM orders
            WHERE order_id = %s
        """, (order_id,))

        order = cursor.fetchone()
        cursor.close()
        db.close()

        if not order:
            return jsonify({"error": "Order not found"}), 404

        order["items"] = json.loads(order["items"])
        return jsonify(order)

    except Exception as e:
        print("ORDER DETAILS ERROR:", e)
        return jsonify({"error": "Server error"}), 500

@app.route("/admin/stats", methods=["GET"])
def admin_stats():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("SELECT COUNT(*) AS totalOrders FROM orders")
        totalOrders = cursor.fetchone()["totalOrders"]

        cursor.execute("SELECT COUNT(*) AS pendingOrders FROM orders WHERE status='Pending'")
        pendingOrders = cursor.fetchone()["pendingOrders"]

        cursor.execute("SELECT IFNULL(SUM(total),0) AS totalRevenue FROM orders")
        totalRevenue = cursor.fetchone()["totalRevenue"]

        cursor.execute("SELECT COUNT(*) AS totalUsers FROM users")
        totalUsers = cursor.fetchone()["totalUsers"]

        cursor.close()
        db.close()

        return jsonify({
            "totalOrders": totalOrders,
            "pendingOrders": pendingOrders,
            "totalRevenue": float(totalRevenue),
            "totalUsers": totalUsers
        })

    except Exception as e:
        print("ADMIN STATS ERROR:", e)
        return jsonify({"message": "Server error"}), 500



@app.route("/admin/orders", methods=["GET"])
def admin_orders():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
              o.order_id,
              o.total,
              o.payment_mode,
              o.status,
              o.created_at,
              u.name,
              u.email_phone
            FROM orders o
            JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
        """)

        orders = cursor.fetchall()
        cursor.close()
        db.close()

        return jsonify(orders)

    except Exception as e:
        print("ADMIN ORDERS ERROR:", e)
        return jsonify({"message": "Server error"}), 500


@app.route("/admin/update-order-status/<order_id>", methods=["PUT"])
def update_order_status(order_id):
    try:
        data = request.get_json()
        status = data.get("status")

        if status not in ["Pending", "Delivered", "Cancelled"]:
            return jsonify({"success": False}), 400

        db = get_db()
        cursor = db.cursor()

        cursor.execute(
            "UPDATE orders SET status=%s WHERE order_id=%s",
            (status, order_id)
        )

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"success": True})

    except Exception as e:
        print("ORDER STATUS ERROR:", e)
        return jsonify({"success": False}), 500


@app.route("/admin/users", methods=["GET"])
def admin_users():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT id, name, email_phone, role, created_at
            FROM users
            ORDER BY created_at DESC
        """)

        users = cursor.fetchall()
        cursor.close()
        db.close()

        return jsonify(users)

    except Exception as e:
        print("ADMIN USERS ERROR:", e)
        return jsonify({"message": "Server error"}), 500

# ==============================
# ADMIN PRODUCTS
# ==============================
# @app.route("/admin/products", methods=["GET"])
# def admin_products():
#     try:
#         db = get_db()
#         cursor = db.cursor(dictionary=True)

#         cursor.execute("""
#             SELECT p.id, p.name, p.price, p.stock, p.category, p.status,
#                    u.name AS seller_name
#             FROM products p
#             JOIN users u ON p.seller_id = u.id
#             ORDER BY p.created_at DESC
#         """)

#         products = cursor.fetchall()
#         cursor.close()
#         db.close()

#         return jsonify(products)

#     except Exception as e:
#         print("ADMIN PRODUCTS ERROR:", e)
#         return jsonify([]), 500

# @app.route("/seller/add-product", methods=["POST"])
# def seller_add_product():
#     try:
#         data = request.get_json()

#         seller_id = data.get("seller_id")
#         master_product_id = data.get("master_product_id")
#         stock = data.get("stock")
#         unit = data.get("unit")
#         mobile = data.get("mobile")
#         pickup_address = data.get("pickup_address")

#         if not all([seller_id, master_product_id, stock, unit, mobile, pickup_address]):
#             return jsonify({"success": False, "message": "Missing fields"}), 400

#         db = get_db()
#         cursor = db.cursor(dictionary=True)

#         # 🔥 Get product + price from master_products
#         cursor.execute("""
#             SELECT name, category, market_price
#             FROM master_products
#             WHERE id = %s AND status = 'Active'
#         """, (master_product_id,))

#         mp = cursor.fetchone()
#         if not mp:
#             return jsonify({"success": False, "message": "Invalid product"}), 400

#         # ✅ Insert into products table
#         cursor.execute("""
#             INSERT INTO products
#             (seller_id, name, price, unit, mobile, pickup_address, stock, category, status)
#             VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
#         """, (
#             seller_id,
#             mp["name"],
#             mp["market_price"],   # 🔐 PRICE FROM ADMIN
#             unit,
#             mobile,
#             pickup_address,
#             stock,
#             mp["category"],
#             "Pending"
#         ))

#         db.commit()
#         cursor.close()
#         db.close()

#         return jsonify({"success": True, "message": "Product submitted for approval"})

#     except Exception as e:
#         print("SELLER ADD PRODUCT ERROR:", e)
#         return jsonify({"success": False, "message": "Server error"}), 500



@app.route("/seller/products/<int:seller_id>", methods=["GET"])
def seller_products(seller_id):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                id,
                name,
                category,
                price,
                stock,
                unit,
                status,
                inspection_report,
                inspected_at
            FROM products
            WHERE seller_id = %s
            ORDER BY created_at DESC
        """, (seller_id,))

        rows = cursor.fetchall()
        cursor.close()
        db.close()

        return jsonify(rows)

    except Exception as e:
        print("SELLER PRODUCTS ERROR:", e)
        return jsonify([]), 500


# @app.route("/master-products/<category>", methods=["GET"])
# def get_products_by_category(category):
#     try:
#         db = get_db()
#         cursor = db.cursor(dictionary=True)

#         cursor.execute("""
#             SELECT name, market_price
#             FROM master_products
#             WHERE category=%s AND status='Active'
#         """, (category,))

#         products = cursor.fetchall()

#         cursor.close()
#         db.close()

#         return jsonify(products)

#     except Exception as e:
#         print("MASTER PRODUCTS ERROR:", e)
#         return jsonify([]), 500

# @app.route("/seller/categories", methods=["GET"])
# def seller_categories():
#     try:
#         db = get_db()
#         cursor = db.cursor()

#         cursor.execute("""
#             SELECT DISTINCT category
#             FROM master_products
#             WHERE status = 'Active'
#         """)

#         categories = [row[0] for row in cursor.fetchall()]
#         cursor.close()
#         db.close()

#         return jsonify(categories)

#     except Exception as e:
#         print("SELLER CATEGORIES ERROR:", e)
#         return jsonify([]), 500


# @app.route("/seller/master-products/<category>", methods=["GET"])
# def seller_master_products(category):
#     try:
#         db = get_db()
#         cursor = db.cursor(dictionary=True)

#         cursor.execute("""
#             SELECT id, name, market_price
#             FROM master_products
#             WHERE category = %s AND status = 'Active'
#             ORDER BY name
#         """, (category,))

#         products = cursor.fetchall()

#         cursor.close()
#         db.close()

#         return jsonify(products)

#     except Exception as e:
#         print("MASTER PRODUCTS ERROR:", e)
#         return jsonify([]), 500

# @app.route("/admin/update-product-status/<int:product_id>", methods=["PUT"])
# def update_product_status(product_id):
#     try:
#         data = request.get_json()
#         status = data.get("status")

#         db = get_db()
#         cursor = db.cursor()

#         cursor.execute(
#             "UPDATE master_products SET status=%s WHERE id=%s",
#             (status, product_id)
#         )

#         db.commit()
#         cursor.close()
#         db.close()

#         return jsonify({"success": True})

#     except Exception as e:
#         print("PRODUCT STATUS ERROR:", e)
#         return jsonify({"success": False}), 500

# ==============================
# ADMIN → MARKET PRODUCTS (SELLER PROCUREMENT)
# ==============================

@app.route("/admin/master-products", methods=["POST"])
def admin_add_market_product():
    data = request.get_json()

    db = get_db()
    cursor = db.cursor()

    cursor.execute("""
        INSERT INTO master_products (category, name, market_price, status)
        VALUES (%s, %s, %s, 'Active')
    """, (
        data["category"],
        data["name"],
        data["market_price"]
    ))

    db.commit()
    cursor.close()
    db.close()

    return jsonify({"success": True, "message": "Market product added"})


@app.route("/seller/master-products", methods=["GET"])
def seller_get_market_products():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT id, category, name, market_price
        FROM master_products
        WHERE status = 'Active'
    """)

    rows = cursor.fetchall()
    cursor.close()
    db.close()

    return jsonify(rows)

# ==============================
# SELLER → SUBMIT PRODUCT TO COMPANY
# ==============================

@app.route("/seller/submit-product", methods=["POST"])
def seller_submit_product():
    print("SELLER SUBMIT API HIT")
    print(request.get_json())

    try:
        data = request.get_json()

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            INSERT INTO products
            (seller_id, name, category, price, stock, unit, mobile, pickup_address, status)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,'Pending')
        """, (
            data["seller_id"],
            data["name"],
            data["category"],
            data["price"],
            data["stock"],
            data["unit"],
            data["mobile"],
            data["pickup_address"]
        ))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"success": True, "message": "Submitted for approval"})

    except Exception as e:
        print("SELLER SUBMIT ERROR:", e)
        return jsonify({"success": False, "message": "Server error"}), 500

# ==============================
# ADMIN → SELLER APPROVAL WORKFLOW
# ==============================

@app.route("/admin/seller-submissions", methods=["GET"])
def admin_get_seller_submissions():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT p.id, u.name AS seller_name,
               mp.name AS product_name,
               p.stock, p.unit, p.status
        FROM products p
        JOIN users u ON p.seller_id = u.id
        JOIN market_products mp ON p.market_product_id = mp.id
        ORDER BY p.created_at DESC
    """)

    rows = cursor.fetchall()
    cursor.close()
    db.close()

    return jsonify(rows)


@app.route("/admin/update-submission-status/<int:pid>", methods=["PUT"])
def admin_update_submission_status(pid):
    data = request.get_json()

    db = get_db()
    cursor = db.cursor()

    cursor.execute("""
        UPDATE products
        SET status = %s
        WHERE id = %s
    """, (data["status"], pid))

    db.commit()
    cursor.close()
    db.close()

    return jsonify({"success": True})

# ==============================
# ADMIN → CUSTOMER PRODUCTS
# ==============================

@app.route("/admin/customer-products", methods=["POST"])
def admin_add_customer_product():
    try:
        category = request.form.get("category")
        name = request.form.get("name")
        price = request.form.get("price")
        image = request.files.get("image")

        if not all([category, name, price, image]):
            return jsonify({"success": False, "message": "Missing fields"}), 400

        # ✅ Save image
        filename = secure_filename(image.filename)
        filename = f"product_{name}_{filename}"
        image.save(os.path.join(app.config["UPLOAD_FOLDER"], filename))

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            INSERT INTO customer_products (category, name, price, image, status)
            VALUES (%s, %s, %s, %s, 'Active')
        """, (category, name, price, filename))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"success": True})

    except Exception as e:
        print("ADD CUSTOMER PRODUCT ERROR:", e)
        return jsonify({"success": False}), 500


@app.route("/customer/products", methods=["GET"])
def customer_get_products():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT id, category, name, price,image
        FROM customer_products
        WHERE status = 'Active'
    """)

    rows = cursor.fetchall()
    cursor.close()
    db.close()

    return jsonify(rows)

@app.route("/admin/seller-products", methods=["GET"])
def admin_seller_products():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                p.id,
                p.name,
                p.category,
                p.price,
                p.stock,
                p.unit,
                p.status,
                p.created_at,
                u.name AS seller_name,
                u.email_phone AS seller_contact
            FROM products p
            JOIN users u ON p.seller_id = u.id
            ORDER BY p.created_at DESC
        """)

        rows = cursor.fetchall()
        cursor.close()
        db.close()

        return jsonify(rows)

    except Exception as e:
        print("ADMIN SELLER PRODUCTS ERROR:", e)
        return jsonify([]), 500

@app.route("/admin/update-product-status/<int:product_id>", methods=["PUT"])
def admin_update_product_status(product_id):
    try:
        data = request.get_json()
        status = data.get("status")

        if status not in [
            "Inspection",
            "Inspection Completed",
            "Quality Approved",
            "Rejected",
            "Paid"
        ]:
            return jsonify({"success": False}), 400


        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            UPDATE products
            SET status = %s
            WHERE id = %s
        """, (status, product_id))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"success": True})

    except Exception as e:
        print("UPDATE PRODUCT STATUS ERROR:", e)
        return jsonify({"success": False}), 500

@app.route("/officer/submit-report/<int:product_id>", methods=["POST"])
def officer_submit_report(product_id):
    try:
        data = request.get_json()

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            UPDATE products
            SET inspection_report = %s,
                inspected_by = %s,
                inspected_at = NOW(),
                status = 'Inspection Completed'
            WHERE id = %s
        """, (
            data["report"],
            data["officer_id"],
            product_id
        ))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"success": True})

    except Exception as e:
        print("OFFICER REPORT ERROR:", e)
        return jsonify({"success": False}), 500

@app.route("/admin/inspection-reports", methods=["GET"])
def admin_inspection_reports():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                p.id,
                p.name,
                p.category,
                p.stock,
                p.inspection_report,
                p.inspected_at,
                u.name AS seller_name,
                o.name AS officer_name
            FROM products p
            JOIN users u ON p.seller_id = u.id
            LEFT JOIN users o ON p.inspected_by = o.id
            WHERE p.inspection_report IS NOT NULL
            ORDER BY p.inspected_at DESC
        """)

        rows = cursor.fetchall()
        cursor.close()
        db.close()

        return jsonify(rows)

    except Exception as e:
        print("ADMIN REPORT VIEW ERROR:", e)
        return jsonify([]), 500

@app.route("/officer/inspection-products", methods=["GET"])
def officer_inspection_products():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                p.id,
                p.name,
                p.category,
                p.stock,
                p.unit,
                p.pickup_address,
                p.status,
                u.name AS seller_name,
                u.email_phone AS seller_contact
            FROM products p
            JOIN users u ON p.seller_id = u.id
            WHERE p.status = 'Inspection'
            ORDER BY p.created_at DESC
        """)

        rows = cursor.fetchall()
        cursor.close()
        db.close()

        return jsonify(rows)

    except Exception as e:
        print("OFFICER INSPECTION ERROR:", e)
        return jsonify([]), 500

@app.route("/admin/mark-paid/<int:product_id>", methods=["PUT"])
def admin_mark_paid(product_id):
    try:
        data = request.get_json()
        amount = data.get("amount")

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            UPDATE products
            SET status = 'Paid',
                paid_amount = %s,
                paid_at = NOW()
            WHERE id = %s AND status = 'Quality Approved'
        """, (amount, product_id))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"success": True})

    except Exception as e:
        print("PAYMENT ERROR:", e)
        return jsonify({"success": False}), 500

@app.route("/seller/revenue/<int:seller_id>", methods=["GET"])
def seller_revenue(seller_id):
    try:
        month = request.args.get("month")  # YYYY-MM

        db = get_db()
        cursor = db.cursor(dictionary=True)

        condition = ""
        params = [seller_id]

        if month:
            condition = "AND DATE_FORMAT(paid_at, '%Y-%m') = %s"
            params.append(month)

        cursor.execute(f"""
            SELECT 
                COUNT(*) AS total_products,
                SUM(CASE WHEN status='Paid' THEN paid_amount ELSE 0 END) AS total_earned,
                COUNT(CASE WHEN status='Paid' THEN 1 END) AS paid_products
            FROM products
            WHERE seller_id = %s {condition}
        """, params)

        summary = cursor.fetchone()

        cursor.execute(f"""
            SELECT name, category, paid_amount, paid_at
            FROM products
            WHERE seller_id = %s AND status='Paid' {condition}
            ORDER BY paid_at DESC
        """, params)

        history = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify({
            "summary": summary,
            "history": history
        })

    except Exception as e:
        print("SELLER REVENUE ERROR:", e)
        return jsonify({}), 500

@app.route("/seller/revenue-yearly/<int:seller_id>", methods=["GET"])
def seller_revenue_yearly(seller_id):
    try:
        year = request.args.get("year")

        db = get_db()
        cursor = db.cursor(dictionary=True)

        condition = ""
        params = [seller_id]

        if year:
            condition = "AND YEAR(paid_at) = %s"
            params.append(year)

        cursor.execute(f"""
            SELECT 
                MONTH(paid_at) AS month,
                SUM(paid_amount) AS total
            FROM products
            WHERE seller_id = %s
              AND status = 'Paid'
              {condition}
            GROUP BY MONTH(paid_at)
            ORDER BY MONTH(paid_at)
        """, params)

        rows = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify(rows)

    except Exception as e:
        print("YEARLY REVENUE ERROR:", e)
        return jsonify([]), 500

@app.route("/customer/products/<category>", methods=["GET"])
def customer_products_by_category(category):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT id, name, price, image
        FROM customer_products
        WHERE status='Active'
          AND LOWER(category) = LOWER(%s)
    """, (category.rstrip("s"),))  # removes plural 's'

    rows = cursor.fetchall()
    cursor.close()
    db.close()

    return jsonify(rows)

@app.route("/admin/update-customer-product/<int:product_id>", methods=["PUT"])
def update_customer_product(product_id):
    try:
        name = request.form.get("name")
        category = request.form.get("category")
        price = request.form.get("price")
        image = request.files.get("image")

        db = get_db()
        cursor = db.cursor()

        if image:
            filename = secure_filename(image.filename)
            filename = f"customer_{filename}"
            image.save(os.path.join(app.config["UPLOAD_FOLDER"], filename))

            cursor.execute("""
                UPDATE customer_products
                SET name=%s, category=%s, price=%s, image=%s
                WHERE id=%s
            """, (name, category, price, filename, product_id))
        else:
            cursor.execute("""
                UPDATE customer_products
                SET name=%s, category=%s, price=%s
                WHERE id=%s
            """, (name, category, price, product_id))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"success": True})

    except Exception as e:
        print("UPDATE CUSTOMER PRODUCT ERROR:", e)
        return jsonify({"success": False})

@app.route("/admin/delete-customer-product/<int:product_id>", methods=["DELETE"])
def delete_customer_product(product_id):
    try:
        db = get_db()
        cursor = db.cursor()

        # Delete product
        cursor.execute("DELETE FROM customer_products WHERE id=%s", (product_id,))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"success": True})

    except Exception as e:
        print("DELETE CUSTOMER PRODUCT ERROR:", e)
        return jsonify({"success": False})

@app.route("/admin/settings", methods=["GET"])
def get_admin_settings():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("SELECT delivery_charge, discount FROM admin_settings WHERE id=1")
    row = cursor.fetchone()

    cursor.close()
    db.close()

    return jsonify(row)

@app.route("/admin/settings", methods=["POST"])
def update_admin_settings():
    data = request.json
    delivery = data.get("delivery_charge", 0)
    discount = data.get("discount", 0)

    db = get_db()
    cursor = db.cursor()

    cursor.execute("""
        UPDATE admin_settings
        SET delivery_charge=%s, discount=%s
        WHERE id=1
    """, (delivery, discount))

    db.commit()
    cursor.close()
    db.close()

    return jsonify({"success": True})


# ==============================
# RUN SERVER
# ==============================
if __name__ == "__main__":
    app.run(debug=True)
