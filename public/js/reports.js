
let reportsTable = document.getElementById("reportsTable");
let reportPreview = document.getElementById("reportPreview");

let selectedReport = null;
let selectedSmells = [];
let selectedSmellSummary = [];
let selectedSeverityDistribution = [];

// Load logged-in user
async function loadUser() {
    try {
        let response = await fetch("/api/auth/me");

        if (!response.ok) {
            return;
        }

        let user = await response.json();

        document.getElementById("userName").textContent =
            user.full_name;

        document.getElementById("profileAvatar").textContent =
            user.full_name.charAt(0).toUpperCase();

    } catch (error) {
        console.error("Unable to load user:", error);
    }
}

// Load all reports
async function loadReports() {
    try {
        let response = await fetch("/api/results");

        if (!response.ok) {
            throw new Error("Unable to retrieve reports.");
        }

        let data = await response.json();

        document.getElementById("reportCount").textContent =
            data.totalAnalyses;

        document.getElementById("fileCount").textContent =
            data.totalFiles;

        document.getElementById("smellCount").textContent =
            data.totalSmells;

        reportsTable.innerHTML = "";

        if (data.analyses.length === 0) {
            reportsTable.innerHTML =
                '<tr><td colspan="5" class="empty-state">No reports available yet. Analyze a Java project first.</td></tr>';
            return;
        }

        data.analyses.forEach(function (analysis) {

            let row = document.createElement("tr");

            let projectCell = document.createElement("td");
            projectCell.textContent = analysis.file_name;

            let filesCell = document.createElement("td");
            filesCell.textContent = analysis.java_files;

            let smellsCell = document.createElement("td");
            smellsCell.textContent = analysis.total_smells;

            let dateCell = document.createElement("td");
            dateCell.textContent =
                new Date(analysis.created_at).toLocaleDateString();

            let actionCell = document.createElement("td");

            let button = document.createElement("button");
            button.className = "report-action-btn";
            button.textContent = "View Report";

            button.addEventListener("click", function () {
                loadReportDetails(analysis);
            });

            actionCell.appendChild(button);

            row.appendChild(projectCell);
            row.appendChild(filesCell);
            row.appendChild(smellsCell);
            row.appendChild(dateCell);
            row.appendChild(actionCell);

            reportsTable.appendChild(row);
        });

    } catch (error) {
        console.error("Reports loading error:", error);

        reportsTable.innerHTML =
            '<tr><td colspan="5" class="empty-state">Unable to load reports.</td></tr>';
    }
}

// Load selected report details
async function loadReportDetails(analysis) {

    selectedReport = analysis;

    reportPreview.textContent = "Loading report details...";

    try {
        let response = await fetch(
            "/api/results/" + analysis.analysis_id
        );

        if (!response.ok) {
            throw new Error("Unable to load report details.");
        }

        let data = await response.json();

        selectedSmells = data.smells || [];
        selectedSmellSummary = data.smellTypeSummary || [];
        selectedSeverityDistribution = data.severityDistribution || [];

        reportPreview.innerHTML = "";

        // Report heading
        let header = document.createElement("div");
        header.className = "report-header";

        let headingInfo = document.createElement("div");

        let title = document.createElement("h3");
        title.textContent = analysis.file_name;

        let date = document.createElement("p");
        date.className = "report-date";
        date.textContent =
            "Analysis date: " +
            new Date(analysis.created_at).toLocaleString();

        headingInfo.appendChild(title);
        headingInfo.appendChild(date);

        // Download buttons
        let buttonContainer = document.createElement("div");
        buttonContainer.className = "report-download-actions";

        let textButton = document.createElement("button");
        textButton.className = "download-report-btn";
        textButton.textContent = "↓ Download TXT";

        textButton.addEventListener("click", downloadReport);

        let excelButton = document.createElement("button");
        excelButton.className = "download-report-btn excel-download-btn";
        excelButton.textContent = "↓ Export to Excel";

        excelButton.addEventListener("click", downloadExcelReport);

        buttonContainer.appendChild(textButton);
        buttonContainer.appendChild(excelButton);

        header.appendChild(headingInfo);
        header.appendChild(buttonContainer);

        reportPreview.appendChild(header);

        // Summary cards
        let summary = document.createElement("div");
        summary.className = "report-summary";

        createSummaryCard(summary, "Java Files", analysis.java_files);
        createSummaryCard(summary, "Detected Smells", analysis.total_smells);
        createSummaryCard(summary, "Status", analysis.analysis_status);

        reportPreview.appendChild(summary);

        // Detected smells
        let sectionTitle = document.createElement("h4");
        sectionTitle.textContent = "Detected Code Smells";

        reportPreview.appendChild(sectionTitle);

        if (data.smells.length === 0) {

            let empty = document.createElement("p");
            empty.className = "report-empty";
            empty.textContent =
                "No code smells were detected in this project.";

            reportPreview.appendChild(empty);
            return;
        }

        data.smells.forEach(function (smell) {

            let card = document.createElement("div");
            card.className = "report-smell";

            let name = document.createElement("h5");
            name.textContent = smell.smell_name;

            let file = document.createElement("p");
            file.textContent = "File: " + smell.file_name;

            let line = document.createElement("p");
            line.textContent = "Line: " + smell.line_number;

            let severity = document.createElement("p");
            severity.textContent = "Severity: " + smell.severity;

            let explanation = document.createElement("p");
            explanation.textContent =
                "Explanation: " + (smell.explanation || "Not available");

            let suggestion = document.createElement("p");
            suggestion.textContent =
                "Refactoring Suggestion: " +
                (smell.suggestion || "Not available");

            let snippet = document.createElement("pre");
            snippet.textContent = smell.code_snippet || "";

            card.appendChild(name);
            card.appendChild(file);
            card.appendChild(line);
            card.appendChild(severity);
            card.appendChild(explanation);
            card.appendChild(suggestion);
            card.appendChild(snippet);

            reportPreview.appendChild(card);
        });

    } catch (error) {
        console.error("Report details error:", error);

        reportPreview.textContent =
            "Unable to load the selected report.";
    }
}

// Create summary card
function createSummaryCard(container, label, value) {

    let card = document.createElement("div");
    card.className = "report-summary-card";

    let heading = document.createElement("span");
    heading.textContent = label;

    let number = document.createElement("strong");
    number.textContent = value;

    card.appendChild(heading);
    card.appendChild(number);

    container.appendChild(card);
}

// Download report as TXT
function downloadReport() {

    if (!selectedReport) {
        return;
    }

    let reportText = "";

    reportText += "CODELENS - JAVA CODE ANALYSIS REPORT\n";
    reportText += "====================================\n\n";

    reportText += "Project: " + selectedReport.file_name + "\n";

    reportText += "Analysis Date: " +
        new Date(selectedReport.created_at).toLocaleString() + "\n";

    reportText += "Java Files: " + selectedReport.java_files + "\n";

    reportText += "Total Code Smells: " +
        selectedReport.total_smells + "\n";

    reportText += "Status: " +
        selectedReport.analysis_status + "\n\n";

    // Category statistics
    reportText += "CODE SMELLS PER CATEGORY\n";
    reportText += "========================\n\n";

    selectedSmellSummary.forEach(function (item) {

        let name = item.smell_name || item.name || "Unknown";

        let count = Number(
            item.total ??
            item.count ??
            item.detection_count ??
            item.total_detections ??
            0
        );

        reportText += name + ": " + count + "\n";
    });

    reportText += "\nDETECTED CODE SMELLS\n";
    reportText += "====================\n\n";

    if (selectedSmells.length === 0) {
        reportText += "No code smells detected.\n";
    }

    selectedSmells.forEach(function (smell, index) {

        reportText += "Smell " + (index + 1) + "\n";
        reportText += "Name: " + smell.smell_name + "\n";
        reportText += "File: " + smell.file_name + "\n";
        reportText += "Line: " + smell.line_number + "\n";
        reportText += "Severity: " + smell.severity + "\n";

        reportText += "Explanation: " +
            (smell.explanation || "Not available") + "\n";

        reportText += "Suggestion: " +
            (smell.suggestion || "Not available") + "\n";

        reportText += "Code: " +
            (smell.code_snippet || "Not available") + "\n\n";

        reportText += "------------------------------------\n\n";
    });

    let blob = new Blob([reportText], {
        type: "text/plain"
    });

    let url = URL.createObjectURL(blob);

    let link = document.createElement("a");

    link.href = url;
    link.download = "CodeLens_Report_" +
        selectedReport.analysis_id + ".txt";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}

// Download report as Excel
function downloadExcelReport() {

    if (!selectedReport) {
        alert("Please select a report first.");
        return;
    }

    if (typeof XLSX === "undefined") {
        alert("Excel library is not loaded. Please refresh the page.");
        return;
    }

    // SHEET 1: Analysis Summary
    let summaryData = [
        ["CODELENS - JAVA CODE ANALYSIS REPORT"],
        [],
        ["Project Name", selectedReport.file_name],
        ["Analysis Date", new Date(selectedReport.created_at).toLocaleString()],
        ["Java Files", selectedReport.java_files],
        ["Total Code Smells", selectedReport.total_smells],
        ["Analysis Status", selectedReport.analysis_status]
    ];

    // SHEET 2: Smells Per Category
    let categoryData = [
        ["Code Smell Category", "Number of Detections"]
    ];

    let categoryTotal = 0;

    selectedSmellSummary.forEach(function (item) {

        let categoryName = item.smell_name || item.name || "Unknown";

        let count = Number(
            item.total ??
            item.count ??
            item.detection_count ??
            item.total_detections ??
            0
        );

        categoryData.push([
            categoryName,
            count
        ]);

        categoryTotal += count;
    });

    categoryData.push([]);
    categoryData.push(["TOTAL DETECTIONS", categoryTotal]);

    // SHEET 3: Individual Detection Details
    let detectionData = [
        [
            "Smell Name",
            "File Name",
            "Line Number",
            "Severity",
            "Explanation",
            "Refactoring Suggestion",
            "Code Snippet"
        ]
    ];

    if (selectedSmells.length === 0) {

        detectionData.push([
            "No code smells detected",
            "",
            "",
            "",
            "",
            "",
            ""
        ]);

    } else {

        selectedSmells.forEach(function (smell) {

            detectionData.push([
                smell.smell_name,
                smell.file_name,
                smell.line_number,
                smell.severity,
                smell.explanation || "Not available",
                smell.suggestion || "Not available",
                smell.code_snippet || ""
            ]);
        });
    }

    // SHEET 4: Severity Distribution
    let severityData = [
        ["Severity Level", "Number of Detections"]
    ];

    selectedSeverityDistribution.forEach(function (item) {

        severityData.push([
            item.severity,
            Number(item.total || 0)
        ]);
    });

    // Create workbook
    let workbook = XLSX.utils.book_new();

    let summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    let categorySheet = XLSX.utils.aoa_to_sheet(categoryData);
    let detectionSheet = XLSX.utils.aoa_to_sheet(detectionData);
    let severitySheet = XLSX.utils.aoa_to_sheet(severityData);

    // Add worksheets
    XLSX.utils.book_append_sheet(
        workbook,
        summarySheet,
        "Analysis Summary"
    );

    XLSX.utils.book_append_sheet(
        workbook,
        categorySheet,
        "Smells Per Category"
    );

    XLSX.utils.book_append_sheet(
        workbook,
        detectionSheet,
        "Detection Details"
    );

    XLSX.utils.book_append_sheet(
        workbook,
        severitySheet,
        "Severity Distribution"
    );

    // Set column widths
    summarySheet["!cols"] = [
        { wch: 30 },
        { wch: 40 }
    ];

    categorySheet["!cols"] = [
        { wch: 35 },
        { wch: 25 }
    ];

    detectionSheet["!cols"] = [
        { wch: 25 },
        { wch: 25 },
        { wch: 15 },
        { wch: 15 },
        { wch: 45 },
        { wch: 45 },
        { wch: 50 }
    ];

    severitySheet["!cols"] = [
        { wch: 25 },
        { wch: 25 }
    ];

    // Download Excel workbook
    XLSX.writeFile(
        workbook,
        "CodeLens_Report_" + selectedReport.analysis_id + ".xlsx"
    );
}

// Sign out
document.getElementById("logoutBtn").addEventListener(
    "click",
    function () {
        window.location.href = "/index.html";
    }
);

// Initialize Reports page
loadUser();
loadReports();
