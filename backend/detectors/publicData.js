function detectPublicData(code) {
    let smells = [];
    let lines = code.split("\n");

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();

        let pattern = /^public\s+(static\s+)?(?!final\b)\w+(\[\])?\s+\w+\s*(=.*)?;/;

        if (pattern.test(line) && !line.includes("(")) {
            smells.push({
                name: "Public Data Members",
                line: i + 1,
                severity: "Medium",
                snippet: line,
                explanation: "Public fields expose internal class data.",
                suggestion: "Make the field private and use getters and setters."
            });
        }
    }

    return smells;
}

module.exports = detectPublicData;