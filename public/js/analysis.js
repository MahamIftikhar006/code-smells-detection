
let selectedFile = null;

// Get HTML elements
let zipFile = document.getElementById("zipFile");
let browseBtn = document.getElementById("browseBtn");
let dropZone = document.getElementById("dropZone");
let analyzeBtn = document.getElementById("analyzeBtn");

let fileName = document.getElementById("fileName");
let message = document.getElementById("message");
let results = document.getElementById("results");
let resultContent = document.getElementById("resultContent");

let fileCount = document.getElementById("fileCount");
let smellCount = document.getElementById("smellCount");
let status = document.getElementById("status");
let statusDescription = document.getElementById("statusDescription");


// Show messages
function showMessage(text, type) {
    message.textContent = text;
    message.className = "message " + type;
    message.style.display = "block";
}


// Hide messages
function hideMessage() {
    message.textContent = "";
    message.className = "message";
    message.style.display = "none";
}


// Escape HTML to safely display file contents
function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


// Validate and select ZIP file
function selectFile(file) {

    hideMessage();

    results.style.display = "none";

    if (!file) {
        return;
    }

    if (!file.name.toLowerCase().endsWith(".zip")) {
        selectedFile = null;
        fileName.textContent = "No file selected";
        showMessage("Please select a ZIP file.", "error");
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        selectedFile = null;
        fileName.textContent = "No file selected";
        showMessage("File size must not exceed 10 MB.", "error");
        return;
    }

    selectedFile = file;

    fileName.textContent = file.name;

    showMessage("ZIP file selected successfully. Ready to analyze.", "success");
}


// Browse button
browseBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    zipFile.click();
});


// File input change
zipFile.addEventListener("change", function () {
    selectFile(zipFile.files[0]);
});


// Click drop zone to browse
dropZone.addEventListener("click", function (event) {

    if (event.target === browseBtn) {
        return;
    }

    zipFile.click();
});


// Prevent browser default drag behavior
["dragenter", "dragover", "dragleave", "drop"].forEach(function (eventName) {

    dropZone.addEventListener(eventName, function (event) {
        event.preventDefault();
        event.stopPropagation();
    });

});


// Highlight drop zone while dragging
["dragenter", "dragover"].forEach(function (eventName) {

    dropZone.addEventListener(eventName, function () {
        dropZone.classList.add("drag-active");
    });

});


// Remove highlight
["dragleave", "drop"].forEach(function (eventName) {

    dropZone.addEventListener(eventName, function () {
        dropZone.classList.remove("drag-active");
    });

});


// Handle dropped ZIP file
dropZone.addEventListener("drop", function (event) {

    let files = event.dataTransfer.files;

    if (files.length > 0) {
        selectFile(files[0]);
    }

});


// Display analysis results
function displayResults(data) {

    fileCount.textContent = data.javaFiles;
    smellCount.textContent = data.totalSmells;

    status.textContent = "Completed";
    statusDescription.textContent = "Java code analysis completed successfully.";

    let html = "";

    data.results.forEach(function (file) {

        html += `
            <div class="file-result-card">

                <div class="file-result-heading">
                    <h3>${escapeHTML(file.fileName)}</h3>
                    <span>${file.totalSmells} Smells</span>
                </div>
        `;

        if (file.smells.length === 0) {

            html += `
                <div class="empty-results">
                    No code smells detected in this file.
                </div>
            `;

        } else {

            file.smells.forEach(function (smell) {

                let name = smell.name || smell.type || "Public Data Member";
                let line = smell.line ?? smell.lineNumber ?? "N/A";
                let severity = smell.severity || "Medium";
                let suggestion = smell.suggestion || smell.explanation || "Review this code and consider improving its encapsulation.";

                html += `
                    <div class="smell-item">

                        <div class="smell-item-heading">

                            <h4>${escapeHTML(name)}</h4>

                            <span class="severity ${escapeHTML(severity.toLowerCase())}">
                                ${escapeHTML(severity)}
                            </span>

                        </div>

                        <p><strong>Line:</strong> ${escapeHTML(line)}</p>

                        <p><strong>Suggestion:</strong> ${escapeHTML(suggestion)}</p>

                    </div>
                `;

            });

        }

        html += `</div>`;

    });

    resultContent.innerHTML = html;

    results.style.display = "block";

    showMessage("Analysis completed successfully!", "success");
}


// Analyze button
analyzeBtn.addEventListener("click", async function () {

    if (!selectedFile) {
        showMessage("Please select a ZIP file first.", "error");
        return;
    }

    let formData = new FormData();

    // IMPORTANT: Must match upload.single("file") in upload.js
    formData.append("file", selectedFile);

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Analyzing...";

    hideMessage();

    results.style.display = "none";

    status.textContent = "Analyzing";
    statusDescription.textContent = "Please wait while your Java files are being analyzed.";

    try {

        let response = await fetch("/api/upload", {
            method: "POST",
            body: formData
        });

        let data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Analysis failed.");
        }

        displayResults(data);

    } catch (error) {

        status.textContent = "Failed";
        statusDescription.textContent = "Unable to complete the analysis.";

        showMessage(error.message || "Something went wrong. Please try again.", "error");

    } finally {

        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "Analyze Project";

    }

});
