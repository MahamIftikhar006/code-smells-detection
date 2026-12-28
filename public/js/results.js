
let analysisHistory = document.getElementById("analysisHistory");
let smellDetails = document.getElementById("smellDetails");

let totalAnalyses = document.getElementById("totalAnalyses");
let totalFiles = document.getElementById("totalFiles");
let totalSmells = document.getElementById("totalSmells");

let smellTypesChart = null;
let resultsSeverityChart = null;

let selectedAnalysisId = null;
let allSmells = [];
let allRefactorings = [];

// Chart colors
let chartColors = [
    "#9672ff", "#35c6d4", "#ffad72",
    "#62d6a5", "#ff758f", "#7da7ff",
    "#e7c66b", "#c18cff", "#55b9a9",
    "#ff8b5c", "#9bafd9", "#e58bbd",
    "#79c7f2", "#b5a0ff", "#a5d6a7"
];

// Load logged-in user
async function loadUser() {
    try {
        let response = await fetch("/api/auth/me");

        if (!response.ok) return;

        let data = await response.json();

        document.getElementById("userName").textContent =
            data.full_name;

        document.getElementById("profileAvatar").textContent =
            data.full_name.charAt(0).toUpperCase();

    } catch (error) {
        console.error("Unable to load user information.", error);
    }
}

// Load analysis history
async function loadAnalyses() {
    try {
        let response = await fetch("/api/results");

        if (!response.ok) {
            analysisHistory.innerHTML =
                '<tr><td colspan="5">Unable to load analysis history.</td></tr>';
            return;
        }

        let data = await response.json();

        // Dashboard statistics
        totalAnalyses.textContent = data.totalAnalyses || 0;
        totalFiles.textContent = data.totalFiles || 0;
        totalSmells.textContent = data.totalSmells || 0;

        let analyses = data.analyses || [];

        if (!analyses.length) {
            analysisHistory.innerHTML =
                '<tr><td colspan="5" class="empty-state">No analyses found.</td></tr>';

            showAnalyticsEmptyState();
            return;
        }

        analysisHistory.innerHTML = "";

        analyses.forEach(function (analysis) {

            let row = document.createElement("tr");

            let projectCell = document.createElement("td");
            projectCell.textContent =
                analysis.file_name || "Java Project";

            let filesCell = document.createElement("td");
            filesCell.textContent = analysis.java_files || 0;

            let smellsCell = document.createElement("td");
            smellsCell.textContent = analysis.total_smells || 0;

            let dateCell = document.createElement("td");
            dateCell.textContent =
                new Date(analysis.created_at).toLocaleDateString();

            let actionCell = document.createElement("td");

            let button = document.createElement("button");
            button.className = "result-btn";
            button.textContent = "View Details";

            button.addEventListener("click", function () {
                loadSmells(analysis.analysis_id);
            });

            actionCell.appendChild(button);

            row.appendChild(projectCell);
            row.appendChild(filesCell);
            row.appendChild(smellsCell);
            row.appendChild(dateCell);
            row.appendChild(actionCell);

            analysisHistory.appendChild(row);
        });

        // Load latest analysis
        loadSmells(analyses[0].analysis_id);

    } catch (error) {
        console.error("Results error:", error);
    }
}

// Load detected smells and refactorings
async function loadSmells(analysisId) {

    selectedAnalysisId = analysisId;

    try {
        let response = await fetch("/api/results/" + analysisId);

        if (!response.ok) {
            smellDetails.textContent = "Unable to load results.";
            return;
        }

        let data = await response.json();

        // Prevent older requests replacing newer selections
        if (String(selectedAnalysisId) !== String(analysisId)) return;

        allSmells = data.smells || [];
        allRefactorings = data.refactorings || [];

        displaySmells(allSmells);

        displaySmellTypesChart(data.smellTypeSummary || []);
        displaySeverityChart(data.severityDistribution || []);
        displaySmellTypeList(data.smellTypeSummary || []);

        document.getElementById("selectedSmellTitle").textContent =
            "Detected Instances";

        document.getElementById("selectedSmellDescription").textContent =
            "Select a smell category from the chart or list.";

        document.getElementById("selectedSmellCount").textContent =
            "Select a category";

        document.getElementById("smellTypeInstances").innerHTML =
            '<p class="analytics-empty">No category selected yet.</p>';

    } catch (error) {
        console.error("Smell details error:", error);
        smellDetails.textContent = "Unable to load results.";
    }
}

// Display refactoring proposals
function displayRefactorings(card, detectionId) {

    let proposals = allRefactorings.filter(function (item) {
        return String(item.detection_id) === String(detectionId);
    });

    if (!proposals.length) return;

    proposals.forEach(function (proposal) {

        let section = document.createElement("div");
        section.className = "refactoring-section";

        let heading = document.createElement("h4");
        heading.textContent = "Refactoring Proposal";

        let originalTitle = document.createElement("p");
        originalTitle.textContent = "Original Code:";

        let originalCode = document.createElement("pre");
        originalCode.textContent = proposal.original_code || "";

        let proposedTitle = document.createElement("p");
        proposedTitle.textContent = "Proposed Code:";

        let proposedCode = document.createElement("pre");
        proposedCode.textContent = proposal.refactored_code || "";

        let explanation = document.createElement("p");
        explanation.textContent =
            "Refactoring Explanation: " + (proposal.suggestion || "");

        let status = document.createElement("p");

        let currentStatus = proposal.approval_status || "PENDING";

        status.textContent = "Approval Status: " + currentStatus;

        let safety = document.createElement("p");

        safety.textContent = proposal.safe_to_apply
            ? "Automatic refactoring candidate"
            : "Manual review required";

        section.appendChild(heading);
        section.appendChild(originalTitle);
        section.appendChild(originalCode);
        section.appendChild(proposedTitle);
        section.appendChild(proposedCode);
        section.appendChild(explanation);
        section.appendChild(status);
        section.appendChild(safety);

        // Pending proposals: Approve and Reject
        if (currentStatus === "PENDING") {

            let approveButton = document.createElement("button");
            approveButton.className = "result-btn";
            approveButton.textContent = "Approve";

            let rejectButton = document.createElement("button");
            rejectButton.className = "result-btn";
            rejectButton.textContent = "Reject";

            rejectButton.style.marginLeft = "10px";

            approveButton.addEventListener("click", function () {
                updateRefactoring(
                    proposal.refactoring_id,
                    "APPROVED",
                    approveButton,
                    rejectButton
                );
            });

            rejectButton.addEventListener("click", function () {
                updateRefactoring(
                    proposal.refactoring_id,
                    "REJECTED",
                    approveButton,
                    rejectButton
                );
            });

            section.appendChild(approveButton);
            section.appendChild(rejectButton);
        }

        // Approved and safe proposals: Apply
        if (
            currentStatus === "APPROVED" &&
            proposal.safe_to_apply === true
        ) {

            let applyButton = document.createElement("button");
            applyButton.className = "result-btn";
            applyButton.textContent = "Apply & Download";

            applyButton.style.marginLeft = "10px";

            applyButton.addEventListener("click", function () {
                applyRefactoring(proposal, applyButton);
            });

            section.appendChild(applyButton);
        }

        card.appendChild(section);
    });
}

// Approve or reject a refactoring proposal
async function updateRefactoring(
    refactoringId,
    decision,
    approveButton,
    rejectButton
) {

    approveButton.disabled = true;
    rejectButton.disabled = true;

    try {
        let response = await fetch(
            "/api/results/" + selectedAnalysisId +
            "/refactorings/" + refactoringId,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    status: decision
                })
            }
        );

        let data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to save decision."
            );
        }

        // Update local proposal status
        allRefactorings.forEach(function (proposal) {

            if (
                String(proposal.refactoring_id) ===
                String(refactoringId)
            ) {
                proposal.approval_status = decision;
            }
        });

        // Refresh smell cards
        displaySmells(allSmells);

        alert(
            "Refactoring " +
            decision.toLowerCase() +
            " successfully."
        );

    } catch (error) {
        console.error("Refactoring decision error:", error);

        alert(error.message);

        approveButton.disabled = false;
        rejectButton.disabled = false;
    }
}

// Apply an approved refactoring and download the updated Java file
async function applyRefactoring(proposal, applyButton) {

    let originalText = applyButton.textContent;

    applyButton.disabled = true;
    applyButton.textContent = "Applying...";

    try {

        let response = await fetch(
            "/api/results/" + selectedAnalysisId +
            "/refactorings/" + proposal.refactoring_id + "/apply",
            {
                method: "POST"
            }
        );

        if (!response.ok) {

            let errorData = await response.json();

            throw new Error(
                errorData.message || "Unable to apply refactoring."
            );
        }

        // Receive updated Java source file
        let blob = await response.blob();

        // Get filename from server response
        let disposition = response.headers.get("Content-Disposition");

        let fileName = "Refactored.java";

        if (disposition) {

            let match = disposition.match(/filename="?([^"]+)"?/);

            if (match && match[1]) {
                fileName = match[1];
            }
        }

        // Create temporary download link
        let downloadUrl = URL.createObjectURL(blob);

        let downloadLink = document.createElement("a");

        downloadLink.href = downloadUrl;
        downloadLink.download = fileName;

        document.body.appendChild(downloadLink);

        downloadLink.click();

        downloadLink.remove();

        URL.revokeObjectURL(downloadUrl);

        alert(
            "Refactoring applied successfully! Your updated Java file has been downloaded."
        );

        applyButton.textContent = "Downloaded";

    } catch (error) {

        console.error("Apply refactoring error:", error);

        alert(error.message);

        applyButton.disabled = false;
        applyButton.textContent = originalText;
    }
}

// Display detected smell cards
function displaySmells(smells) {

    smellDetails.innerHTML = "";

    if (!smells.length) {
        smellDetails.textContent =
            "No code smells were detected in this project.";
        return;
    }

    smells.forEach(function (smell) {

        let card = document.createElement("div");
        card.className = "smell-card";

        let heading = document.createElement("h3");
        heading.textContent = smell.smell_name;

        let meta = document.createElement("div");
        meta.className = "smell-meta";

        let file = document.createElement("span");
        file.textContent = "File: " + (smell.file_name || "Unknown");

        let line = document.createElement("span");
        line.textContent = "Line: " + smell.line_number;

        let severity = document.createElement("span");
        severity.className = "severity " + smell.severity;
        severity.textContent = smell.severity;

        meta.appendChild(file);
        meta.appendChild(line);
        meta.appendChild(severity);

        let snippet = document.createElement("pre");
        snippet.textContent = smell.code_snippet || "";

        let explanation = document.createElement("p");
        explanation.textContent =
            "Explanation: " + (smell.explanation || "");

        let suggestion = document.createElement("p");
        suggestion.textContent =
            "Suggestion: " + (smell.suggestion || "");

        card.appendChild(heading);
        card.appendChild(meta);
        card.appendChild(snippet);
        card.appendChild(explanation);
        card.appendChild(suggestion);

        displayRefactorings(card, smell.detection_id);

        smellDetails.appendChild(card);
    });
}

// Create 15-category bar chart
function displaySmellTypesChart(summary) {

    let canvas = document.getElementById("smellTypesChart");

    if (!canvas) return;

    let labels = summary.map(function (item) {
        return item.smell_name;
    });

    let counts = summary.map(function (item) {
        return Number(item.total || 0);
    });

    if (smellTypesChart) {
        smellTypesChart.destroy();
    }

    smellTypesChart = new Chart(canvas, {

        type: "bar",

        data: {
            labels: labels,

            datasets: [{
                label: "Number of Detections",
                data: counts,
                backgroundColor: chartColors,
                borderRadius: 6,
                borderSkipped: false
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return "Detections: " + context.raw;
                        }
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#a8b3c7",
                        maxRotation: 65,
                        minRotation: 35
                    },

                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,

                    ticks: {
                        color: "#a8b3c7",
                        precision: 0
                    },

                    grid: {
                        color: "rgba(255,255,255,0.07)"
                    }
                }
            },

            onClick: function (event, elements) {

                if (!elements.length) return;

                let index = elements[0].index;
                let selectedSmell = summary[index];

                showSmellInstances(selectedSmell);
            }
        }
    });
}

// Create severity doughnut chart
function displaySeverityChart(distribution) {

    let canvas = document.getElementById("resultsSeverityChart");

    if (!canvas) return;

    let severityLabels = ["High", "Medium", "Low"];

    let severityColors = [
        "#ff7585",
        "#ffbd78",
        "#62d6a5"
    ];

    let counts = severityLabels.map(function (severity) {

        let item = distribution.find(function (entry) {
            return entry.severity === severity;
        });

        return item ? Number(item.total || 0) : 0;
    });

    if (resultsSeverityChart) {
        resultsSeverityChart.destroy();
    }

    resultsSeverityChart = new Chart(canvas, {

        type: "doughnut",

        data: {
            labels: severityLabels,

            datasets: [{
                data: counts,
                backgroundColor: severityColors,
                borderWidth: 0,
                hoverOffset: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            cutout: "68%"
        }
    });

    displaySeverityLegend(
        severityLabels,
        counts,
        severityColors
    );
}

// Display severity legend
function displaySeverityLegend(labels, counts, colors) {

    let legend = document.getElementById("severityLegend");

    if (!legend) return;

    legend.innerHTML = "";

    labels.forEach(function (label, index) {

        let item = document.createElement("div");
        item.className = "severity-legend-item";

        let color = document.createElement("span");
        color.className = "severity-legend-color";
        color.style.backgroundColor = colors[index];

        let text = document.createElement("span");
        text.textContent = label + ": " + counts[index];

        item.appendChild(color);
        item.appendChild(text);

        legend.appendChild(item);
    });
}

// Display clickable smell category list
function displaySmellTypeList(summary) {

    let container = document.getElementById("smellTypeList");

    if (!container) return;

    container.innerHTML = "";

    summary.forEach(function (item) {

        let button = document.createElement("button");
        button.className = "smell-type-item";

        let name = document.createElement("span");
        name.className = "smell-type-name";
        name.textContent = item.smell_name;

        let count = document.createElement("span");
        count.className = "smell-type-count";
        count.textContent = item.total || 0;

        button.appendChild(name);
        button.appendChild(count);

        button.addEventListener("click", function () {
            showSmellInstances(item);
        });

        container.appendChild(button);
    });
}

// Show instances belonging to selected category
function showSmellInstances(selectedSmell) {

    let title = document.getElementById("selectedSmellTitle");

    let description =
        document.getElementById("selectedSmellDescription");

    let count = document.getElementById("selectedSmellCount");

    let container = document.getElementById("smellTypeInstances");

    title.textContent = selectedSmell.smell_name;

    description.textContent =
        selectedSmell.description || "No description available.";

    count.textContent =
        Number(selectedSmell.total || 0) + " detection(s)";

    container.innerHTML = "";

    let instances = allSmells.filter(function (smell) {
        return smell.smell_name === selectedSmell.smell_name;
    });

    if (instances.length === 0) {

        container.innerHTML =
            '<p class="analytics-empty">No instances detected.</p>';

        return;
    }

    instances.forEach(function (smell) {

        let card = document.createElement("div");
        card.className = "smell-instance-card";

        let heading = document.createElement("h4");
        heading.textContent = smell.file_name || "Unknown Java file";

        let meta = document.createElement("div");
        meta.className = "smell-meta";

        let line = document.createElement("span");
        line.textContent = "Line: " + smell.line_number;

        let severity = document.createElement("span");
        severity.className = "severity " + smell.severity;
        severity.textContent = smell.severity;

        meta.appendChild(line);
        meta.appendChild(severity);

        let snippet = document.createElement("pre");
        snippet.textContent = smell.code_snippet || "";

        let explanation = document.createElement("p");
        explanation.textContent =
            "Explanation: " + (smell.explanation || "");

        let suggestion = document.createElement("p");
        suggestion.textContent =
            "Refactoring suggestion: " + (smell.suggestion || "");

        card.appendChild(heading);
        card.appendChild(meta);
        card.appendChild(snippet);
        card.appendChild(explanation);
        card.appendChild(suggestion);

        displayRefactorings(card, smell.detection_id);

        container.appendChild(card);
    });
}

// Show empty analytics state
function showAnalyticsEmptyState() {

    let categoryList = document.getElementById("smellTypeList");

    let instances = document.getElementById("smellTypeInstances");

    if (categoryList) {
        categoryList.innerHTML =
            '<p class="analytics-empty">Upload a Java project first.</p>';
    }

    if (instances) {
        instances.innerHTML =
            '<p class="analytics-empty">No analysis selected.</p>';
    }

    document.getElementById("selectedSmellTitle").textContent =
        "Detected Instances";

    document.getElementById("selectedSmellDescription").textContent =
        "Select an analysis to view its detected smell instances.";

    document.getElementById("selectedSmellCount").textContent =
        "0 detections";

    if (smellTypesChart) {
        smellTypesChart.destroy();
        smellTypesChart = null;
    }

    if (resultsSeverityChart) {
        resultsSeverityChart.destroy();
        resultsSeverityChart = null;
    }

    document.getElementById("severityLegend").innerHTML = "";
}

// Sign out navigation
document.getElementById("logoutBtn").addEventListener("click", function () {
    window.location.href = "/index.html";
});

// Start page
loadUser();
loadAnalyses();
