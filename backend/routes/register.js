
const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");

const pool = require("../config/db");

// Register a new user
router.post("/", async (req, res) => {

    try {

        let { fullName, email, password } = req.body;

        // Check required fields
        if (!fullName || !email || !password) {
            return res.status(400).json({
                message: "Please complete all fields."
            });
        }

        fullName = fullName.trim();
        email = email.trim().toLowerCase();

        // Validate name
        if (fullName.length < 2 || fullName.length > 100) {
            return res.status(400).json({
                message: "Name must be between 2 and 100 characters."
            });
        }

        // Validate email
        let emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        // Validate password
        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters."
            });
        }

        // Check whether email already exists
        let existingUser = await pool.query(
            "SELECT email FROM users WHERE email = $1",
            [email]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        // Hash password
        let passwordHash = await bcrypt.hash(password, 12);

        // Insert user into PostgreSQL
        await pool.query(
            `INSERT INTO users (full_name, email, password_hash)
             VALUES ($1, $2, $3)`,
            [fullName, email, passwordHash]
        );

        return res.status(201).json({
            message: "Account created successfully!"
        });

    } catch (error) {

        console.error("Registration error:", error);

        return res.status(500).json({
            message: "Unable to create account. Please try again."
        });

    }

});

module.exports = router;
