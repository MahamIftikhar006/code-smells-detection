
const express = require("express");
const router = express.Router();

router.get("/me", (req, res) => {
    if (!req.session || !req.session.user) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    res.json({
        user_id: req.session.user.user_id,
        full_name: req.session.user.full_name,
        email: req.session.user.email
    });
});

module.exports = router;
