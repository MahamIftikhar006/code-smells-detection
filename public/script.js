
let selectedFile = null;

let zipFile = document.getElementById("zipFile");
let browseBtn = document.getElementById("browseBtn");
let dropZone = document.getElementById("dropZone");
let analyzeBtn = document.getElementById("analyzeBtn");

let fileName = document.getElementById("fileName");
let message = document.getElementById("message");
let resultContent = document.getElementById("resultContent");

let fileCount = document.getElementById("fileCount");
let smellCount = document.getElementById("smellCount");
let status = document.getElementById("status");
let statusDescription = document.getElementById("statusDescription");

// Select and validate ZIP file
function selectFile(file) {

    selectedFile = null;

    if (!file || !file.name.toLowerCase().endsWith(".zip")) {
        message.textContent = "Please select a valid ZIP file.";
        fileName.textContent = "No file selected";
        zipFile.value = "";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        message.textContent = "File exceeds the 10 MB limit.";
        fileName.textContent = "No file selected";
        zipFile.value = "";
        return;
    }

    selectedFile = file;

    fileName.textContent = file.name;
    message.textContent = "Your project is ready for analysis.";

    status.textContent = "Ready";
    statusDescription.textContent = "Project selected";
}

// Browse button
browseBtn.addEventListener("click", () => {
    zipFile.click();
});

// File input change
zipFile.addEventListener("change", () => {
    selectFile(zipFile.files[0]);
});

// Drag over
dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropZone.classList.add("active");
});

// Drag leave
dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("active");
});

// Drop file
dropZone.addEventListener("drop", (event) => {

    event.preventDefault();
    dropZone.classList.remove("active");

    let file = event.dataTransfer.files[0];

    selectFile(file);

    // Keep the input synchronized with the dropped file
    if (selectedFile) {
        let transfer = new DataTransfer();
        transfer.items.add(selectedFile);
        zipFile.files = transfer.files;
    }

});

// Analyze project
analyzeBtn.addEventListener("click", async () => {

    if (!selectedFile) {
        message.textContent = "Please upload a ZIP file first.";
        return;
    }

    let formData = new FormData();
    formData.append("file", selectedFile);

    message.textContent = "Analyzing your Java project...";
    status.textContent = "Running";
    statusDescription.textContent = "Please wait";

    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = "Analyzing...";

    try {

        let response = await fetch("/api/upload", {
            method: "POST",
            body: formData
        });

        let data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Analysis failed.");
        }

        // Update statistics
        fileCount.textContent = data.javaFiles ?? 0;
        smellCount.textContent = data.totalSmells ?? 0;

        status.textContent = "Completed";
        statusDescription.textContent = "Analysis finished successfully";

        message.textContent = "Your Java project was analyzed successfully.";

        // Display detected code smells
        displayResults(data.results || []);

        // Scroll to results
        document.getElementById("results").scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        message.textContent =
            error.message || "Something went wrong during analysis.";

        status.textContent = "Failed";
        statusDescription.textContent = "Analysis could not be completed";

    } finally {

        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = "<span>✦</span> Analyze Project";

    }

});

// Display results
function displayResults(results) {

    resultContent.textContent = "";

    if (!results || results.length === 0) {

        let empty = document.createElement("div");
        empty.className = "empty-results";

        let heading = document.createElement("h3");
        heading.textContent = "No Java files or results found";

        let description = document.createElement("p");
        description.textContent =
            "Check that your ZIP archive contains Java source files.";

        empty.appendChild(heading);
        empty.appendChild(description);

        resultContent.appendChild(empty);

        return;
    }

    results.forEach((file) => {

        let card = document.createElement("div");
        card.className = "result-card";

        // Java filename
        let heading = document.createElement("h3");
        heading.textContent = file.fileName || "Java file";

        card.appendChild(heading);

        // Number of smells
        let count = document.createElement("p");
        count.className = "file-count";
        count.textContent =
            "Detected code smells: " + (file.totalSmells ?? 0);

        card.appendChild(count);

        // No smells
        if (!file.smells || file.smells.length === 0) {

            let cleanMessage = document.createElement("p");
            cleanMessage.className = "no-smells";
            cleanMessage.textContent =
                "✓ No code smells detected in this file.";

            card.appendChild(cleanMessage);

        } else {

            file.smells.forEach((smell) => {

                let item = document.createElement("div");
                item.className = "smell-item";

                let name = document.createElement("div");
                name.className = "smell-name";
                name.textContent = smell.name || "Unknown smell";

                let severity = document.createElement("span");
                severity.className = "severity";
                severity.textContent = smell.severity || "Not specified";

                name.appendChild(severity);

                let details = document.createElement("p");
                details.className = "smell-details";

                details.textContent =
                    "Line: " + (smell.line ?? "N/A") +
                    " | Suggestion: " + (smell.suggestion || "No suggestion available");

                item.appendChild(name);
                item.appendChild(details);

                card.appendChild(item);

            });

        }

        resultContent.appendChild(card);

    });

}
