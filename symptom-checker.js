document.addEventListener("DOMContentLoaded", () => {
    const symptomForm = document.getElementById("symptomForm");
    const API_BASE_URL = window.APP_CONFIG?.API_BASE_URL || "";
    const apiUrl = (path) => `${API_BASE_URL}${path}`;
    const analysisCard = document.getElementById("analysisCard");
    const analysisNotice = document.getElementById("analysisNotice");
    const diagnosisTitle = document.getElementById("diagnosisTitle");
    const diagnosisDescription = document.getElementById("diagnosisDescription");
    const confidenceValue = document.getElementById("confidenceValue");
    const riskValue = document.getElementById("riskValue");
    const riskLabel = document.getElementById("riskLabel");
    const recommendationsList = document.getElementById("recommendationsList");

    function setResult(result) {
        diagnosisTitle.textContent = result.disease;
        diagnosisDescription.textContent = `Based on your symptoms, the system suggests ${result.disease.toLowerCase()}. This is only a recommendation and not a medical diagnosis.`;
        confidenceValue.textContent = result.confidence == null ? "Not available" : `${result.confidence}%`;
        riskValue.textContent = result.risk;
        riskLabel.textContent = result.risk;
        riskLabel.className = `result-pill ${result.riskClass}`;
        recommendationsList.innerHTML = "";

        result.recommendations.forEach(item => {
            const li = document.createElement("li");
            li.textContent = item;
            recommendationsList.appendChild(li);
        });

        analysisNotice.style.display = "none";
        analysisCard.style.display = "block";
    }

    async function submitSymptomCheck(event) {
        event.preventDefault();

        const symptoms = document.getElementById("symptoms").value.trim();
        const age = document.getElementById("age").value.trim();
        const gender = document.getElementById("gender").value;
        const duration = document.getElementById("duration").value.trim();
        const severity = document.getElementById("severity").value;

        if (!symptoms || !age || !gender || !duration || !severity) {
            alert("Please complete all fields before analyzing your symptoms.");
            return;
        }

        analysisNotice.innerHTML = "<p><em>Analyzing your symptoms, please wait...</em></p>";
        analysisCard.style.display = "none";
        analysisNotice.style.display = "block";

        try {
            const response = await fetch(apiUrl("/api/symptom-check"), {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ symptoms, age, gender, duration, severity })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                setResult(result.analysis);
            } else {
                analysisNotice.innerHTML = `<p><strong>Error:</strong> ${result.message || "Unable to analyze symptoms."}</p>`;
            }
        } catch (error) {
            console.error(error);
            analysisNotice.innerHTML = "<p><strong>Error:</strong> Unable to connect to the backend. Please try again later.</p>";
        }
    }

    symptomForm.addEventListener("submit", submitSymptomCheck);
});
