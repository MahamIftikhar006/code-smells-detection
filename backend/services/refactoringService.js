
const { spawn } = require("child_process");
const path = require("path");

const enginePath = path.resolve(__dirname, "../../refactoring-engine");

const mavenRepo = path.join(
    process.env.USERPROFILE,
    ".m2",
    "repository"
);

const classPath = [
    path.join(enginePath, "target", "classes"),
    path.join(
        mavenRepo,
        "com", "google", "code", "gson",
        "gson", "2.11.0", "gson-2.11.0.jar"
    ),
    path.join(
        mavenRepo,
        "com", "github", "javaparser",
        "javaparser-core", "3.27.1",
        "javaparser-core-3.27.1.jar"
    )
].join(path.delimiter);

// Common function to communicate with Java.
function runJava(input) {

    return new Promise(function (resolve, reject) {

        let javaProcess = spawn("java", [
            "-cp",
            classPath,
            "com.codelens.refactoring.BackendRefactoringRunner"
        ], {
            cwd: enginePath
        });

        let output = "";
        let errorOutput = "";

        javaProcess.stdout.setEncoding("utf8");
        javaProcess.stderr.setEncoding("utf8");

        javaProcess.stdout.on("data", function (data) {
            output += data;
        });

        javaProcess.stderr.on("data", function (data) {
            errorOutput += data;
        });

        javaProcess.on("error", function (error) {
            reject(error);
        });

        javaProcess.stdin.on("error", function (error) {
            reject(error);
        });

        javaProcess.on("close", function (exitCode) {

            if (exitCode !== 0) {
                reject(new Error(
                    errorOutput || "Java engine failed"
                ));
                return;
            }

            try {
                let result = JSON.parse(output.trim());
                resolve(result);
            } catch (error) {
                reject(new Error(
                    "Invalid JSON from Java engine: " + output
                ));
            }
        });

        javaProcess.stdin.end(input, "utf8");
    });
}

// Existing analysis function.
function analyzeRefactoring(code) {
    return runJava(code);
}

// Apply one approved refactoring.
function applyApprovedRefactoring(sourceCode, proposal) {

    let request = {
        operation: "apply",

        sourceCode: sourceCode,

        proposal: {
            detectionId: proposal.detection_id,
            smellName: proposal.smell_name,
            originalCode: proposal.original_code,
            proposedCode: proposal.refactored_code,
            explanation: proposal.suggestion,
            safeToApply: proposal.safe_to_apply,
            approvalStatus: proposal.approval_status
        }
    };

    return runJava(JSON.stringify(request));
}

module.exports = {
    analyzeRefactoring,
    applyApprovedRefactoring
};
