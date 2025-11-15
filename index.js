import express from "express";
import bodyParser from "body-parser";
import mysql from "mysql2";
import cors from "cors";
const app = express();
const port = 3000;

app.use(bodyParser.json());

// ================= MYSQL 5.7 CONNECTION =================

const db = mysql.createConnection({
    host: "127.0.0.1",
    port: 3307,          // Docker MySQL 5.7 port
    user: "root",
    password: "12345",
});


app.use(cors());
app.use(express.static("public"));
app.get("/trips-page", (req, res) => {
    res.sendFile("trip.html", { root: "public" });
});



db.connect((err) => {
    if (err) {
        console.error("❌ DB connection failed:", err.message);
    } else {
        console.log("✅ Connected to MySQL 5.7 Docker");

        // Create database if not exists
        db.query("CREATE DATABASE IF NOT EXISTS travel_agency", (err) => {
            if (err) {
                console.error("❌ Failed to create DB:", err.message);
            } else {
                // Select the database
                db.query("USE travel_agency", (err) => {
                    if (err) {
                        console.error("❌ Failed to select DB:", err.message);
                    } else {
                        console.log("📂 Using database: travel_agency");

                        // Create trips table
                        db.query(`
                            CREATE TABLE IF NOT EXISTS trips (
                                id INT AUTO_INCREMENT PRIMARY KEY,
                                title VARCHAR(100) NOT NULL,
                                destination VARCHAR(100) NOT NULL,
                                price DECIMAL(10,2) NOT NULL
                            )
                        `);

                        // Create customers table
                        db.query(`
                            CREATE TABLE IF NOT EXISTS customers (
                                id INT AUTO_INCREMENT PRIMARY KEY,
                                name VARCHAR(100) NOT NULL,
                                email VARCHAR(100),
                                phone VARCHAR(20)
                            )
                        `);

                        // Create bookings table
                        db.query(`
                            CREATE TABLE IF NOT EXISTS bookings (
                                id INT AUTO_INCREMENT PRIMARY KEY,
                                customer_id INT NOT NULL,
                                trip_id INT NOT NULL,
                                booking_date DATE NOT NULL,
                                FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
                                FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
                            )
                        `);

                        console.log("🛠️ All tables created (if not already).");
                    }
                });
            }
        });
    }
});


// =======================================================
// --------------- ✈️ TRIPS CRUD ROUTES ------------------
// =======================================================

// Create Trip
app.post("/trips", (req, res) => {
    const { title, destination, price } = req.body;

    db.query(
        "INSERT INTO trips (title, destination, price) VALUES (?, ?, ?)",
        [title, destination, price],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "✈️ Trip added successfully" });
        }
    );
});

// Get all trips
app.get("/trips", (req, res) => {
    db.query("SELECT * FROM trips", (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Update trip
app.put("/trips/:id", (req, res) => {
    const { id } = req.params;
    const { title, destination, price } = req.body;

    db.query(
        "UPDATE trips SET title=?, destination=?, price=? WHERE id=?",
        [title, destination, price, id],
        (err, result) => {
            if (err) return res.status(500).json({ error: err.message });

            if (result.affectedRows === 0)
                return res.status(404).json({ message: "❌ Trip not found" });

            res.json({ message: "✈️ Trip updated successfully" });
        }
    );
});

// Delete trip
app.delete("/trips/:id", (req, res) => {
    const { id } = req.params;

    db.query("DELETE FROM trips WHERE id = ?", [id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        if (result.affectedRows === 0)
            return res.status(404).json({ message: "❌ Trip not found" });

        res.json({ message: "🗑️ Trip deleted successfully" });
    });
});


// =======================================================
// ---------- 👤 CUSTOMERS CRUD ROUTES -------------------
// =======================================================

// Create customer
app.post("/customers", (req, res) => {
    const { name, email, phone } = req.body;

    db.query(
        "INSERT INTO customers (name, email, phone) VALUES (?, ?, ?)",
        [name, email, phone],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "👤 Customer added successfully" });
        }
    );
});

// Get all customers
app.get("/customers", (req, res) => {
    db.query("SELECT * FROM customers", (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Update customer
app.put("/customers/:id", (req, res) => {
    const { id } = req.params;
    const { name, email, phone } = req.body;

    db.query(
        "UPDATE customers SET name=?, email=?, phone=? WHERE id=?",
        [name, email, phone, id],
        (err, result) => {
            if (err) return res.status(500).json({ error: err.message });

            if (result.affectedRows === 0)
                return res.status(404).json({ message: "❌ Customer not found" });

            res.json({ message: "👤 Customer updated successfully" });
        }
    );
});

// Delete customer
app.delete("/customers/:id", (req, res) => {
    const { id } = req.params;

    db.query("DELETE FROM customers WHERE id=?", [id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        if (result.affectedRows === 0)
            return res.status(404).json({ message: "❌ Customer not found" });

        res.json({ message: "🗑️ Customer deleted" });
    });
});


// =======================================================
// --------- 📦 BOOKINGS CRUD ROUTES (Trip + Customer) ----
// =======================================================

// Create booking
app.post("/bookings", (req, res) => {
    const { customer_id, trip_id, booking_date } = req.body;

    db.query(
        "INSERT INTO bookings (customer_id, trip_id, booking_date) VALUES (?, ?, ?)",
        [customer_id, trip_id, booking_date],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "📦 Booking created successfully" });
        }
    );
});

// Get all bookings with joined data
app.get("/bookings", (req, res) => {
    const sql = `
        SELECT b.id, c.name AS customer, t.title AS trip, 
               t.destination, b.booking_date
        FROM bookings b
        JOIN customers c ON b.customer_id = c.id
        JOIN trips t ON b.trip_id = t.id
    `;

    db.query(sql, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Delete booking
app.delete("/bookings/:id", (req, res) => {
    const { id } = req.params;

    db.query("DELETE FROM bookings WHERE id=?", [id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        if (result.affectedRows === 0)
            return res.status(404).json({ message: "❌ Booking not found" });

        res.json({ message: "🗑️ Booking deleted" });
    });
});


// ======================= START SERVER =======================
app.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
});
