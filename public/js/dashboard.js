
let logoutBtn = document.getElementById("logoutBtn");

let severityChart = null;
let projectChart = null;
let activityChart = null;

// Chart.js default styling
Chart.defaults.color = "#aab5ca";
Chart.defaults.font.family = "Arial";

// Load dashboard information
async function loadDashboard() {
    try {
        // Get logged-in user
        let userResponse = await fetch("/api/auth/me");

        if (!userResponse.ok) {
            console.log("Unable to load user.");
            return;
        }

        let user = await userResponse.json();

        document.getElementById("userName").textContent =
            user.full_name;

        document.getElementById("welcomeName").textContent =
            user.full_name;

        document.getElementById("profileAvatar").textContent =
            user.full_name.charAt(0).toUpperCase();

        // Get analysis data
        let response = await fetch("/api/results");

        if (!response.ok) {
            throw new Error("Unable to load analysis data.");
        }

        let data = await response.json();

        // Update statistics
        document.getElementById("projectCount").textContent =
            data.totalAnalyses;

        document.getElementById("fileCount").textContent =
            data.totalFiles;

        document.getElementById("smellCount").textContent =
            data.totalSmells;

        // Display recent analyses
        let recentAnalyses =
            document.getElementById("recentAnalyses");

        recentAnalyses.innerHTML = "";

        if (data.analyses.length === 0) {
            recentAnalyses.innerHTML =
                '<tr><td colspan="4">No analysis history available yet.</td></tr>';
        } else {
            data.analyses.slice(0, 5).forEach(function (analysis) {
                let row = document.createElement("tr");

                let project = document.createElement("td");
                project.textContent = analysis.file_name;

                let files = document.createElement("td");
                files.textContent = analysis.java_files;

                let smells = document.createElement("td");
                smells.textContent = analysis.total_smells;

                let status = document.createElement("td");
                status.textContent = analysis.analysis_status;

                row.appendChild(project);
                row.appendChild(files);
                row.appendChild(smells);
                row.appendChild(status);

                recentAnalyses.appendChild(row);
            });
        }

        // Render charts
        if (typeof Chart !== "undefined") {
            createSeverityChart(data.severityDistribution || []);
            createProjectChart(data.analyses || []);
            createActivityChart(data.analyses || []);
        }

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}

// 1. Severity Doughnut Chart
function createSeverityChart(severityData) {
    let counts = {
        High: 0,
        Medium: 0,
        Low: 0
    };

    severityData.forEach(function (item) {
        if (counts[item.severity] !== undefined) {
            counts[item.severity] = Number(item.total);
        }
    });

    let canvas = document.getElementById("severityChart");

    if (!canvas) return;

    if (severityChart) {
        severityChart.destroy();
    }

    severityChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: ["High", "Medium", "Low"],

            datasets: [{
                data: [
                    counts.High,
                    counts.Medium,
                    counts.Low
                ],

                backgroundColor: [
                    "#ff6384",
                    "#ffbd59",
                    "#38c9d6"
                ],

                borderColor: "#19233a",
                borderWidth: 4,
                hoverOffset: 12
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return context.label + ": " + context.raw;
                        }
                    }
                }
            },

            cutout: "68%"
        }
    });
}

// 2. Project Comparison Bar Chart
function createProjectChart(analyses) {
    let canvas = document.getElementById("projectChart");

    if (!canvas) return;

    let recentProjects = analyses.slice(0, 7).reverse();

    let labels = recentProjects.map(function (item) {
        return item.file_name;
    });

    let values = recentProjects.map(function (item) {
        return Number(item.total_smells);
    });

    if (projectChart) {
        projectChart.destroy();
    }

    projectChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: labels,

            datasets: [{
                label: "Detected Code Smells",

                data: values,

                backgroundColor: "#8871e8",
                hoverBackgroundColor: "#38c9d6",
                borderRadius: 7,
                maxBarThickness: 45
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

            scales: {
                x: {
                    ticks: {
                        color: "#aab5ca",
                        maxRotation: 30,
                        minRotation: 0
                    },

                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,

                    ticks: {
                        precision: 0,
                        color: "#aab5ca"
                    },

                    grid: {
                        color: "rgba(255,255,255,0.07)"
                    }
                }
            }
        }
    });
}

// 3. Analysis Activity Line Chart
function createActivityChart(analyses) {
    let canvas = document.getElementById("activityChart");

    if (!canvas) return;

    // Group analyses by date
    let activity = {};

    analyses.forEach(function (item) {
        let date = new Date(item.created_at);

        let dateLabel = date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short"
        });

        activity[dateLabel] = (activity[dateLabel] || 0) + 1;
    });

    // Display the latest 7 recorded dates
    let activityEntries = Object.entries(activity).slice(0, 7);

    let labels = activityEntries.map(function (item) {
        return item[0];
    });

    let values = activityEntries.map(function (item) {
        return item[1];
    });

    if (activityChart) {
        activityChart.destroy();
    }

    activityChart = new Chart(canvas, {
        type: "line",

        data: {
            labels: labels,

            datasets: [{
                label: "Analyses",

                data: values,

                borderColor: "#38c9d6",
                backgroundColor: "rgba(56, 201, 214, 0.15)",

                fill: true,
                tension: 0.4,

                pointRadius: 5,
                pointHoverRadius: 8,
                pointBackgroundColor: "#8871e8"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    labels: {
                        usePointStyle: true
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,

                    ticks: {
                        precision: 0
                    },

                    grid: {
                        color: "rgba(255,255,255,0.07)"
                    }
                }
            }
        }
    });
}

// Sign out
if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
        window.location.href = "/index.html";
    });
}

// Start dashboard
loadDashboard();
