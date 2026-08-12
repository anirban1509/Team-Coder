/* =========================================
   WATER TRACKER
========================================= */

let waterIntake = 0;

let dailyGoal = 2500;

let waterLogs = [];


/* =========================================
   LOAD SAVED DATA
========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        const savedIntake =
            localStorage.getItem(
                "waterIntake"
            );

        const savedGoal =
            localStorage.getItem(
                "waterGoal"
            );

        const savedLogs =
            localStorage.getItem(
                "waterLogs"
            );


        if (savedIntake) {

            waterIntake =
                parseInt(savedIntake);

        }


        if (savedGoal) {

            dailyGoal =
                parseInt(savedGoal);

        }


        if (savedLogs) {

            waterLogs =
                JSON.parse(savedLogs);

        }


        document.getElementById(
            "goalInput"
        ).value = dailyGoal;


        updateWaterDisplay();

        displayWaterLogs();

    }
);


/* =========================================
   ADD WATER BUTTONS
========================================= */

const waterButtons =
    document.querySelectorAll(
        ".water-button"
    );


waterButtons.forEach(
    function (button) {

        button.addEventListener(
            "click",
            function () {

                const amount =
                    parseInt(
                        this.dataset.amount
                    );


                addWater(amount);

            }
        );

    }
);


/* =========================================
   ADD CUSTOM WATER
========================================= */

document
    .getElementById("addCustomWater")
    .addEventListener(
        "click",
        function () {

            const input =
                document.getElementById(
                    "customAmount"
                );


            const amount =
                parseInt(input.value);


            if (
                isNaN(amount)
                || amount <= 0
            ) {

                showMessage(
                    "Please enter a valid water amount."
                );

                return;

            }


            addWater(amount);


            input.value = "";

        }
    );


/* =========================================
   ADD WATER FUNCTION
========================================= */

function addWater(amount) {

    waterIntake += amount;


    const now =
        new Date();


    const time =
        now.toLocaleTimeString(
            [],
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        );


    waterLogs.push({

        amount: amount,

        time: time

    });


    localStorage.setItem(
        "waterIntake",
        waterIntake
    );


    localStorage.setItem(
        "waterLogs",
        JSON.stringify(waterLogs)
    );


    updateWaterDisplay();

    displayWaterLogs();


    showMessage(
        `${amount} ml of water added!`
    );

}


/* =========================================
   UPDATE WATER DISPLAY
========================================= */

function updateWaterDisplay() {

    const amountElement =
        document.getElementById(
            "waterAmount"
        );


    const progress =
        document.getElementById(
            "waterProgress"
        );


    const percentElement =
        document.getElementById(
            "waterPercent"
        );


    const remainingElement =
        document.getElementById(
            "remainingWater"
        );


    const statusElement =
        document.getElementById(
            "waterStatus"
        );


    const goalElement =
        document.getElementById(
            "goalDisplay"
        );


    amountElement.textContent =
        waterIntake;


    goalElement.textContent =
        dailyGoal + " ml";


    let percent =
        (waterIntake / dailyGoal)
        * 100;


    if (percent > 100) {

        percent = 100;

    }


    progress.style.width =
        percent + "%";


    percentElement.textContent =
        Math.round(percent)
        + "% completed";


    const remaining =
        Math.max(
            dailyGoal - waterIntake,
            0
        );


    remainingElement.textContent =
        remaining + " ml remaining";


    /*
       Update circular progress
    */

    const circle =
        document.querySelector(
            ".water-circle"
        );


    const degrees =
        percent * 3.6;


    circle.style.background =
        `conic-gradient(
            #0789a8 0deg,
            #21c5dc ${degrees}deg,
            #e6f1f4 ${degrees}deg,
            #e6f1f4 360deg
        )`;


    /*
       Status message
    */

    if (waterIntake >= dailyGoal) {

        statusElement.textContent =
            "Excellent! You reached your daily hydration goal.";

    }

    else if (
        waterIntake >= dailyGoal * 0.75
    ) {

        statusElement.textContent =
            "Great progress! Keep drinking water.";

    }

    else if (
        waterIntake >= dailyGoal * 0.5
    ) {

        statusElement.textContent =
            "You're halfway there. Keep going!";

    }

    else if (waterIntake > 0) {

        statusElement.textContent =
            "Good start! Remember to stay hydrated.";

    }

    else {

        statusElement.textContent =
            "Start tracking your water intake today.";

    }

}


/* =========================================
   DISPLAY WATER LOG
========================================= */

function displayWaterLogs() {

    const logContainer =
        document.getElementById(
            "waterLogList"
        );


    if (waterLogs.length === 0) {

        logContainer.innerHTML = `

            <div class="empty-log">

                <i class="fa-solid fa-droplet"></i>

                <p>
                    No water logged yet.
                </p>

            </div>

        `;

        return;

    }


    logContainer.innerHTML = "";


    /*
       Show newest entries first
    */

    const reversedLogs =
        [...waterLogs].reverse();


    reversedLogs.forEach(
        function (log) {

            const item =
                document.createElement(
                    "div"
                );


            item.className =
                "water-log-item";


            item.innerHTML = `

                <div class="log-left">

                    <i class="fa-solid fa-droplet"></i>

                    <div>

                        <strong>
                            Water
                        </strong>

                        <div class="log-time">
                            ${log.time}
                        </div>

                    </div>

                </div>


                <div class="log-amount">

                    +${log.amount} ml

                </div>

            `;


            logContainer.appendChild(
                item
            );

        }
    );

}


/* =========================================
   SAVE DAILY GOAL
========================================= */

document
    .getElementById("saveGoal")
    .addEventListener(
        "click",
        function () {

            const input =
                document.getElementById(
                    "goalInput"
                );


            const newGoal =
                parseInt(input.value);


            if (
                isNaN(newGoal)
                || newGoal < 500
            ) {

                showMessage(
                    "Please enter a goal of at least 500 ml."
                );

                return;

            }


            dailyGoal =
                newGoal;


            localStorage.setItem(
                "waterGoal",
                dailyGoal
            );


            updateWaterDisplay();


            showMessage(
                "Daily water goal updated!"
            );

        }
    );


/* =========================================
   MESSAGE
========================================= */

function showMessage(message) {

    document.getElementById(
        "waterMessage"
    ).textContent = message;


    setTimeout(
        function () {

            document.getElementById(
                "waterMessage"
            ).textContent = "";

        },
        3000
    );

}


/* =========================================
   DARK MODE
========================================= */

document
    .getElementById("themeToggle")
    .addEventListener(
        "click",
        function () {

            document.body.classList.toggle(
                "dark"
            );


            const icon =
                this.querySelector("i");


            if (
                document.body.classList.contains(
                    "dark"
                )
            ) {

                icon.className =
                    "fa-solid fa-sun";

            }

            else {

                icon.className =
                    "fa-solid fa-moon";

            }

        }
    );