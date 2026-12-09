const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const adminMiddleware = require("./adminMiddleware");
const customerMiddleware = require("./customerMiddleware");

const app = express();
console.log("RUNNING FILE:",__filename);
console.log("SERVER PROCESS ID:",process.pid);
console.log("WORKING FOLDER:",process.cwd());

app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log("Request received:",req.method,req.url);
  next();
});

// ================= DATABASE CONNECTION =================

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

db.connect((err) => {
  if (err) {
    console.error("MySQL connection failed:", err.message);
    return;
  }

  console.log("MySQL connected successfully!");
});

// ================= HOME ROUTE =================

app.get("/", (req, res) => {
  console.log("HOME ROUTE HIT");
  res.send("RentEase backend is running!");
});

// ================= TEST DATABASE =================

app.get("/test-db", (req, res) => {
  db.query("SELECT 1 AS result", (err, results) => {
    if (err) {
      return res.status(500).json({
        error: "Database test failed",
      });
    }

    res.json({
      message: "Database connected successfully!",
      result: results[0].result,
    });
  });
});

// ================= USER REGISTER API =================

app.post("/register", async (req, res) => {
  const { name, mobile, password } = req.body;
  console.log("REGISTER MOBILE RECEIVED:",mobile);

  if (!name || !mobile || !password) {
    return res.status(400).json({
      message: "Please fill all fields.",
    });
  }

  if (!/^[0-9]{10}$/.test(mobile)) {
    return res.status(400).json({
      message: "Enter a valid 10-digit mobile number.",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      message: "Password must be at least 6 characters.",
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    db.query(
      "INSERT INTO users (name, mobile, password) VALUES (?, ?, ?)",
      [name, mobile, hashedPassword],
      (err) => {
        if (err) {
          if (err.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
              message: "This mobile number is already registered.",
            });
          }

          console.error("Registration error:", err.message);

          return res.status(500).json({
            message: "Registration failed.",
          });
        }

        res.status(201).json({
          message: "Registration successful!",
        });
      }
    );
  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: "Something went wrong.",
    });
  }
});

// ================= USER LOGIN API =================

app.post("/login", (req, res) => {
  const { mobile, password } = req.body;

  if (!mobile || !password) {
    return res.status(400).json({
      message: "Please enter mobile number and password.",
    });
  }

  db.query(
    "SELECT * FROM users WHERE mobile = ?",
    [mobile],
    async (err, results) => {
      if (err) {
        console.error("Login error:", err.message);

        return res.status(500).json({
          message: "Login failed.",
        });
      }

      if (results.length === 0) {
        return res.status(401).json({
          message: "User not registered.",
        });
      }

      const user = results[0];

      const isMatch = await bcrypt.compare(
        password,
        user.password
      );

      if (!isMatch) {
        return res.status(401).json({
          message: "Incorrect password.",
        });
      }

      const token = jwt.sign(
        {
          id: user.id,
          name: user.name,
          mobile: user.mobile,
          role: "customer"
        },
        process.env.JWT_SECRET,
        { expiresIn: "2h"}
      );

      res.json({
        message: "Login successful!",
        token: token,
        user: {
          id: user.id,
          name: user.name,
          mobile: user.mobile,
        },
      });
    }
  );
});



 // ================= RENTAL REQUEST API =================

app.post("/rental-request", customerMiddleware, (req, res) => {
  const {
    product_name,
    monthly_price,
    security_deposit,
    tenure,
    total_amount,
    payment_method,
    delivery_date,
    delivery_address,
  } = req.body;

  const name = req.customer.name;
  const mobile = req.customer.mobile;

  // Validate required fields
  if (
    !product_name ||
    monthly_price == null ||
    !tenure ||
    !payment_method ||
    !delivery_date ||
    !delivery_address
  ) {
    return res.status(400).json({
      message: "Please fill all rental details.",
    });
  }

  // Validate payment method
  const allowedMethods = ["COD", "UPI_DEMO", "CARD_DEMO"];

  if (!allowedMethods.includes(payment_method)) {
    return res.status(400).json({
      message: "Invalid payment method.",
    });
  }

  // Payment status
  const payment_status =
    payment_method === "COD" ? "Pending" : "Paid (Demo)";

  // Database insertion
  db.query(
    `INSERT INTO rental_requests
    (user_name, mobile, product_name, monthly_price, security_deposit,
     tenure, total_amount, payment_method, payment_status,
     delivery_date, delivery_address)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      name,
      mobile,
      product_name,
      monthly_price,
      security_deposit || 0,
      tenure,
      total_amount || 0,
      payment_method,
      payment_status,
      delivery_date,
      delivery_address,
    ],
    (err, result) => {
      if (err) {
        console.error("Rental request error:", err.message);
        return res.status(500).json({
          message: "Rental request could not be saved.",
        });
      }

      res.status(201).json({
        message: "Rental request submitted successfully!",
        requestId: result.insertId,
        payment_method,
        payment_status,
      });
    }
  );
});
 

// ================= MY RENTAL REQUESTS =================

app.get(
  "/my-rental-requests/:mobile",
  customerMiddleware,
  (req, res) => {
    const mobile = req.customer.mobile;

    db.query(
      `SELECT
        id,
        user_name,
        mobile,
        product_name,
        monthly_price,
        security_deposit,
        tenure,
        total_amount,
        payment_method,
        payment_status,
        delivery_date,
        delivery_address,
        delivery_status,
        actual_delivery_date,
        pickup_date,
        pickup_status,
        status,
        created_at
      FROM rental_requests
      WHERE mobile = ?
      ORDER BY created_at DESC`,
      [mobile],
      (err, results) => {
        if (err) {
          console.error("Fetch requests error:", err.message);

          return res.status(500).json({
            message: "Could not fetch rental requests.",
          });
        }

        res.json(results);
      }
    );
  }
);


// ================= ADMIN: ALL RENTAL REQUESTS =================

app.get("/admin/rental-requests",
  adminMiddleware, (req, res) => {
  db.query(
    "SELECT * FROM rental_requests ORDER BY created_at DESC",
    (err, results) => {
      if (err) {
        console.error("Admin requests error:", err.message);

        return res.status(500).json({
          message: "Could not fetch rental requests.",
        });
      }

      res.json(results);
    }
  );
});



// ================= ADMIN: UPDATE DELIVERY & PICKUP =================

app.put(
  "/admin/rental-requests/:id/delivery-pickup",
  adminMiddleware,
  (req, res) => {
    const requestId = req.params.id;

    const {
      delivery_status,
      actual_delivery_date,
      pickup_date,
      pickup_status,
    } = req.body;

    const allowedDeliveryStatuses = [
      "Not Scheduled",
      "Scheduled",
      "Dispatched",
      "Delivered",
    ];

    const allowedPickupStatuses = [
      "Pending",
      "Scheduled",
      "Picked Up",
    ];

    if (
      !allowedDeliveryStatuses.includes(delivery_status) ||
      !allowedPickupStatuses.includes(pickup_status)
    ) {
      return res.status(400).json({
        message: "Invalid delivery or pickup status.",
      });
    }

    db.query(
      `UPDATE rental_requests
       SET delivery_status = ?,
           actual_delivery_date = ?,
           pickup_date = ?,
           pickup_status = ?
       WHERE id = ?`,
      [
        delivery_status,
        actual_delivery_date || null,
        pickup_date || null,
        pickup_status,
        requestId,
      ],
      (err, result) => {
        if (err) {
          console.error("Delivery update error:", err.message);

          return res.status(500).json({
            message: "Could not update delivery details.",
          });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({
            message: "Rental request not found.",
          });
        }

        res.json({
          message: "Delivery and pickup details updated successfully!",
        });
      }
    );
  }
);


// ================= CANCEL RENTAL API =================

app.put(
  "/cancel-rental-request/:id",
  customerMiddleware,
  (req, res) => {
    const requestId = req.params.id;
    const mobile = req.customer.mobile;

    db.query(
      `UPDATE rental_requests
       SET status = 'Cancelled'
       WHERE id = ? AND mobile = ? AND status = 'Pending'`,
      [requestId, mobile],
      (err, result) => {
        if (err) {
          console.error("Cancel request error:", err.message);

          return res.status(500).json({
            message: "Could not cancel rental request.",
          });
        }

        if (result.affectedRows === 0) {
          return res.status(400).json({
            message: "Request cannot be cancelled.",
          });
        }

        res.json({
          message: "Rental request cancelled successfully!",
        });
      }
    );
  }
);


 // ================= ORDER TRACKING APIs =================

// ADMIN: ADD TRACKING UPDATE
app.post(
  "/admin/rental-requests/:id/tracking",
  adminMiddleware,
  (req, res) => {
    const rentalId = req.params.id;
    const { tracking_status, tracking_message } = req.body;

    const allowedStatuses = [
      "Order Placed",
      "Approved",
      "Delivery Scheduled",
      "Out for Delivery",
      "Delivered",
      "Pickup Scheduled",
      "Picked Up",
      "Rental Completed",
      "Cancelled"
    ];

    if (!allowedStatuses.includes(tracking_status)) {
      return res.status(400).json({
        message: "Invalid tracking status."
      });
    }

    db.query(
      "SELECT id FROM rental_requests WHERE id = ?",
      [rentalId],
      (err, results) => {
        if (err) {
          return res.status(500).json({
            message: "Could not verify rental request."
          });
        }

        if (results.length === 0) {
          return res.status(404).json({
            message: "Rental request not found."
          });
        }

        db.query(
          `INSERT INTO rental_tracking
          (rental_request_id, tracking_status, tracking_message)
          VALUES (?, ?, ?)`,
          [
            rentalId,
            tracking_status,
            tracking_message || ""
          ],
          (insertErr, result) => {
            if (insertErr) {
              console.error("Tracking error:", insertErr.message);

              return res.status(500).json({
                message: "Could not save tracking update."
              });
            }

            res.status(201).json({
              message: "Tracking updated successfully!",
              trackingId: result.insertId
            });
          }
        );
      }
    );
  }
);


// CUSTOMER: VIEW OWN ORDER TRACKING
app.get(
  "/rental-requests/:id/tracking",
  customerMiddleware,
  (req, res) => {
    const rentalId = req.params.id;
    const mobile = req.customer.mobile;

    db.query(
      `SELECT
        t.id,
        t.rental_request_id,
        t.tracking_status,
        t.tracking_message,
        t.updated_at
       FROM rental_tracking t
       INNER JOIN rental_requests r
       ON t.rental_request_id = r.id
       WHERE r.id = ? AND r.mobile = ?
       ORDER BY t.updated_at ASC, t.id ASC`,
      [rentalId, mobile],
      (err, results) => {
        if (err) {
          console.error("Tracking fetch error:", err.message);

          return res.status(500).json({
            message: "Could not fetch tracking history."
          });
        }

        res.json(results);
      }
    );
  }
);


// ================= ADMIN LOGIN API =================

app.post("/admin/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      message: "Please enter username and password.",
    });
  }

  db.query(
    "SELECT * FROM admin_credentials WHERE username = ?",
    [username],
    async (err, results) => {
      if (err) {
        console.error("Admin login error:", err.message);

        return res.status(500).json({
          message: "Admin login failed.",
        });
      }

      if (results.length === 0) {
        return res.status(401).json({
          message: "Invalid admin username or password.",
        });
      }

      const admin = results[0];
      console.log("Admin found:",results.length > 0);

      const isMatch = await bcrypt.compare(
        password,
        admin.password_hash
      );
      console.log("Password matched:",isMatch);

      if (!isMatch) {
        return res.status(401).json({
          message: "Invalid admin username or password.",
        });
      }
      console.log("JWT Secret Loaded:",
        Boolean(process.env.JWT_SECRET));
      const token = jwt.sign(
        { username: admin.username, role:"admin" },
        process.env.JWT_SECRET,{ expiresIn: "2h"}
      );

      res.json({
        message: "Admin login successful!",
        isAdmin: true,
        token: token,
      });
    }
  );
});

// ================= ADMIN CHANGE PASSWORD API =================

app.put("/admin/change-password", adminMiddleware, (req, res) => {
  const {
    currentPassword,
    newPassword,
  } = req.body;
  const username = req.admin.username;

  if (!username || !currentPassword || !newPassword) {
    return res.status(400).json({
      message: "Please fill all fields.",
    });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({
      message: "New password must be at least 6 characters.",
    });
  }

  db.query(
    "SELECT * FROM admin_credentials WHERE username = ?",
    [username],
    async (err, results) => {
      if (err) {
        console.error("Password check error:", err.message);

        return res.status(500).json({
          message: "Password change failed.",
        });
      }

      if (results.length === 0) {
        return res.status(401).json({
          message: "Admin not found.",
        });
      }

      const admin = results[0];

      const isMatch = await bcrypt.compare(
        currentPassword,
        admin.password_hash
      );

      if (!isMatch) {
        return res.status(401).json({
          message: "Current password is incorrect.",
        });
      }

      try {
        const newHash = await bcrypt.hash(newPassword, 10);

        db.query(
          `UPDATE admin_credentials
          SET password_hash = ?
          WHERE username = ?`,
          [newHash, username],
          (updateErr, result) => {
            if (updateErr) {
              console.error(
                "Password update error:",
                updateErr.message
              );

              return res.status(500).json({
                message: "Could not update password.",
              });
            }

            if (result.affectedRows === 0) {
              return res.status(404).json({
                message: "Admin not found.",
              });
            }

            res.json({
              message: "Admin password changed successfully!",
            });
          }
        );
      } catch (hashError) {
        console.error(hashError);

        res.status(500).json({
          message: "Could not encrypt new password.",
        });
      }
    }
  );
});

// ================= ADD NEW PRODUCT API =================

app.post("/admin/products", adminMiddleware, (req, res) => {
  const { title, description, price, image } = req.body;

  if (!title || !price) {
    return res.status(400).json({
      message: "Product name and price are required.",
    });
  }

  if (Number(price) <= 0) {
    return res.status(400).json({
      message: "Price must be greater than zero.",
    });
  }

  db.query(
    `INSERT INTO products (title, description, price, image)
     VALUES (?, ?, ?, ?)`,
    [title, description || "", Number(price), image || ""],
    (err, result) => {
      if (err) {
        console.error("Add product error:", err);

        return res.status(500).json({
          message: "Could not add product.",
        });
      }

      res.status(201).json({
        message: "Product added successfully!",
        productId: result.insertId,
      });
    }
  );
});

// ================= GET ALL PRODUCTS API =================

app.get("/products", (req, res) => {
  db.query(
    "SELECT * FROM products ORDER BY id DESC",
    (err, results) => {
      if (err) {
        console.error("Fetch products error:", err);

        return res.status(500).json({
          message: "Could not fetch products.",
        });
      }

      res.json(results);
    }
  );
});

// ================= PRODUCT REVIEWS API =================

// Submit Product Review
app.post("/product-reviews", customerMiddleware, (req, res) => {
  const { product_name, rating, review } = req.body;

  const user_name = req.customer.name;
  const user_mobile = req.customer.mobile;

  if (!product_name || !rating || !review) {
    return res.status(400).json({
      message: "Please fill all review fields.",
    });
  }

  if (
    !Number.isInteger(Number(rating)) ||
    Number(rating) < 1 ||
    Number(rating) > 5
  ) {
    return res.status(400).json({
      message: "Rating must be between 1 and 5.",
    });
  }

  db.query(
    `INSERT INTO product_reviews
    (product_name, user_name, user_mobile, rating, review)
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
    user_name = VALUES(user_name),
    rating = VALUES(rating),
    review = VALUES(review),
    created_at = CURRENT_TIMESTAMP`,
    [product_name, user_name, user_mobile, Number(rating), review.trim()],
    (err) => {
      if (err) {
        console.error("Review error:", err.message);

        return res.status(500).json({
          message: "Could not submit review.",
        });
      }

      res.status(201).json({
        message: "Review submitted successfully!",
      });
    }
  );
});


// Get logged-in customer's own reviews
app.get(
  "/my-product-reviews/:mobile",
  customerMiddleware,
  (req, res) => {
    const mobile = req.customer.mobile;

    db.query(
      `SELECT id, product_name, user_name, rating, review, created_at
       FROM product_reviews
       WHERE user_mobile = ?
       ORDER BY created_at DESC`,
      [mobile],
      (err, results) => {
        if (err) {
          console.error("My reviews error:", err.message);
          return res.status(500).json({
            message: "Could not fetch your reviews.",
          });
        }

        res.json(results);
      }
    );
  }
);
// ========== GET ALL RENTAL PRODUCTS ==========
console.log("RENTAL PRODUCTS ROUTE REGISTERED");  

app.get("/rental-products", (req, res) => {
  console.log("RENTAL PRODUCTS API HIT");
  db.query(
    "SELECT * FROM rental_products ORDER BY id ASC",
    (err, results) => {
      if (err) {
        console.error("Fetch products error:", err.message);
        return res.status(500).json({
          message: "Could not fetch products.",
        });
      }

      res.json(results);
    }
  );
});


// ========== ADMIN: UPDATE PRODUCT AVAILABILITY ==========

app.put("/admin/products/:id/availability", adminMiddleware, (req, res) => {
  const productId = req.params.id;
  const { availability } = req.body;

  if (!["Available", "Unavailable"].includes(availability)) {
    return res.status(400).json({
      message: "Invalid availability.",
    });
  }

  db.query(
    "UPDATE rental_products SET availability = ? WHERE id = ?",
    [availability, productId],
    (err, result) => {
      if (err) {
        console.error("Update availability error:", err.message);
        return res.status(500).json({
          message: "Could not update availability.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Product not found.",
        });
      }

      res.json({
        message: "Product availability updated successfully!",
      });
    }
  );
});


// ================= CUSTOMER: CREATE MAINTENANCE REQUEST =================

app.post("/maintenance-request", customerMiddleware, (req, res) => {
  const user_name = req.customer.name;
  const mobile = req.customer.mobile;

  const { product_name, issue_description } = req.body;

  if (!product_name || !issue_description) {
    return res.status(400).json({
      message: "Product name and issue description are required.",
    });
  }

  db.query(
    `INSERT INTO maintenance_requests
    (user_name, mobile, product_name, issue_description)
    VALUES (?, ?, ?, ?)`,
    [user_name, mobile, product_name, issue_description],
    (err, result) => {
      if (err) {
        console.error("Maintenance request error:", err.message);

        return res.status(500).json({
          message: "Could not submit maintenance request.",
        });
      }

      res.status(201).json({
        message: "Maintenance request submitted successfully!",
        requestId: result.insertId,
      });
    }
  );
});


// ================= CUSTOMER: MY MAINTENANCE REQUESTS =================

app.get("/my-maintenance-requests", customerMiddleware, (req, res) => {
  const mobile = req.customer.mobile;

  db.query(
    `SELECT * FROM maintenance_requests
     WHERE mobile = ?
     ORDER BY created_at DESC`,
    [mobile],
    (err, results) => {
      if (err) {
        console.error("Fetch maintenance requests error:", err.message);

        return res.status(500).json({
          message: "Could not fetch maintenance requests.",
        });
      }

      res.json(results);
    }
  );
});

// ================= ADMIN: VIEW MAINTENANCE REQUESTS =================

app.get("/admin/maintenance-requests", adminMiddleware, (req, res) => {
  db.query(
    "SELECT * FROM maintenance_requests ORDER BY created_at DESC",
    (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({
          message: "Could not fetch maintenance requests."
        });
      }

      res.json(results);
    }
  );
});


// ================= ADMIN: UPDATE MAINTENANCE STATUS =================

app.put("/admin/maintenance-requests/:id", adminMiddleware, (req, res) => {
  const { request_status, admin_remark } = req.body;

  const allowedStatuses = [
    "Pending",
    "In Progress",
    "Resolved",
    "Rejected"
  ];

  if (!allowedStatuses.includes(request_status)) {
    return res.status(400).json({
      message: "Invalid maintenance status."
    });
  }

  db.query(
    `UPDATE maintenance_requests
     SET request_status = ?, admin_remark = ?
     WHERE id = ?`,
    [request_status, admin_remark || "", req.params.id],
    (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({
          message: "Could not update maintenance request."
        });
      }

      res.json({
        message: "Maintenance request updated successfully!"
      });
    }
  );
});


// ================= SERVER START =================

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT,"127.0.0.1", () => {
  console.log("RentEase server is listening!");
  console.log("Address:",server.address());
});
server.on("error",(error) => {
  console.log("SERVER ERROR:",error);
});