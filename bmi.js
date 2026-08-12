/* =========================================
   BMI CALCULATOR
========================================= */

const heightInput =
    document.getElementById("height");

const weightInput =
    document.getElementById("weight");

const ageInput =
    document.getElementById("bmiAge");

const genderInput =
    document.getElementById("bmiGender");

const calculateButton =
    document.getElementById("calculateBMI");

const clearButton =
    document.getElementById("clearBMI");

const saveButton =
    document.getElementById("saveBMI");

const placeholder =
    document.getElementById("bmiPlaceholder");

const result =
    document.getElementById("bmiResult");

const bmiValue =
    document.getElementById("bmiValue");

const bmiCategory =
    document.getElementById("bmiCategory");

const bmiMessage =
    document.getElementById("bmiMessage");

const bmiRecommendation =
    document.getElementById("bmiRecommendation");


/* =========================================
   CALCULATE BMI
========================================= */

calculateButton.addEventListener(
    "click",
    calculateBMI
);


function calculateBMI() {

    const height =
        parseFloat(heightInput.value);

    const weight =
        parseFloat(weightInput.value);

    const age =
        parseInt(ageInput.value);


    /* Validation */

    if (
        !height ||
        !weight ||
        !age ||
        height <= 0 ||
        weight <= 0
    ) {

        alert(
            "Please enter valid height, weight and age."
        );

        return;

    }


    /* Convert cm to meters */

    const heightMeter =
        height / 100;


    /* BMI Formula */

    const bmi =
        weight /
        (heightMeter * heightMeter);


    const roundedBMI =
        bmi.toFixed(1);


    /* Display */

    bmiValue.textContent =
        roundedBMI;


    /* Category */

    let category;

    let message;

    let recommendation;


    if (bmi < 18.5) {

        category = "Underweight";

        message =
            "Your BMI is below the standard healthy range.";

        recommendation =
            "Focus on balanced, nutrient-rich meals and regular physical activity. Consider discussing your weight with a healthcare professional.";

    }

    else if (bmi < 25) {

        category = "Normal Weight";

        message =
            "Your BMI is within the standard healthy range.";

        recommendation =
            "Maintain your healthy lifestyle with balanced nutrition, regular physical activity and adequate sleep.";

    }

    else if (bmi < 30) {

        category = "Overweight";

        message =
            "Your BMI is above the standard healthy range.";

        recommendation =
            "Consider regular physical activity and balanced nutrition. A healthcare professional can help you set appropriate goals.";

    }

    else {

        category = "Obese";

        message =
            "Your BMI is in the obesity range.";

        recommendation =
            "Consider discussing your health and weight-management goals with a qualified healthcare professional.";

    }


    bmiCategory.textContent =
        category;

    bmiMessage.textContent =
        message;

    bmiRecommendation.textContent =
        recommendation;


    /* Show result */

    placeholder.style.display =
        "none";

    result.style.display =
        "block";


    /* Save temporary result */

    const bmiData = {

        bmi: roundedBMI,

        category: category,

        age: age,

        gender: genderInput.value,

        date: new Date().toLocaleDateString()

    };


    localStorage.setItem(
        "latestBMI",
        JSON.stringify(bmiData)
    );


    /* Update dashboard */

    updateDashboardBMI(
        roundedBMI,
        category
    );

}


/* =========================================
   UPDATE DASHBOARD
========================================= */

function updateDashboardBMI(
    bmi,
    category
) {

    const bmiData = {

        value: bmi,

        category: category,

        updated:
            new Date().toLocaleDateString()

    };


    localStorage.setItem(
        "dashboardBMI",
        JSON.stringify(bmiData)
    );

}


/* =========================================
   SAVE BMI
========================================= */

saveButton.addEventListener(
    "click",
    function() {

        const bmiData =
            localStorage.getItem(
                "latestBMI"
            );

        if (!bmiData) {

            alert(
                "Please calculate your BMI first."
            );

            return;

        }


        localStorage.setItem(
            "savedBMI",
            bmiData
        );


        alert(
            "BMI successfully saved to your dashboard!"
        );

    }
);


/* =========================================
   CLEAR
========================================= */

clearButton.addEventListener(
    "click",
    function() {

        heightInput.value = "";

        weightInput.value = "";

        ageInput.value = "";

        genderInput.value = "";

        placeholder.style.display =
            "flex";

        result.style.display =
            "none";

    }
);


/* =========================================
   BACK TO DASHBOARD
========================================= */

function goToDashboard() {

    window.location.href =
        "dashboard.html";

}