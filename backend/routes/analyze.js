const express = require("express");
const router = express.Router();

const detectPublicData = require("../detectors/publicData");

const {
    analyzeRefactoring
} = require("../services/refactoringService");

router.post("/", async (req, res) => {

    try {

        let code = req.body.code;

        if (typeof code !== "string" || !code.trim()) {
            return res.status(400).json({
                message: "Java code is required"
            });
        }

        // Detect code smells using Node.js
        let smells = detectPublicData(code);

        // Generate proposals using the Java engine
        let proposals = await analyzeRefactoring(code);

        res.json({
            totalSmells: smells.length,
            smells: smells,
            totalProposals: proposals.length,
            proposals: proposals
        });

    } catch (error) {

        console.error("Analysis error:", error.message);

        res.status(500).json({
            message: "Code analysis failed",
            error: error.message
        });

    }

});

module.exports = router;