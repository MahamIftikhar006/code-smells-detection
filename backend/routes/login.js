
const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");

const pool = require("../config/db");

router.post("/", async (req, res) => {

    try {

        let { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter your email and password."
            });
        }

        let cleanEmail = email.trim().toLowerCase();

        // Find the registered user
        let result = await pool.query(
            `SELECT user_id, full_name, email, password_hash
             FROM users
             WHERE email = $1`,
            [cleanEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        let user = result.rows[0];

        // Compare entered password with stored bcrypt hash
        let passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // Create login session
        req.session.user = {
            user_id: user.user_id,
            full_name: user.full_name,
            email: user.email
        };

        req.session.save(function (error) {

            if (error) {
                console.log("Session error:", error.message);

                return res.status(500).json({
                    message: "Unable to create login session."
                });
            }

            res.json({
                message: "Login successful!",
                user: req.session.user
            });

        });

    } catch (error) {

        console.log("Login error:", error.message);

        res.status(500).json({
            message: "Unable to process login."
        });

    }

});

module.exports = router;
