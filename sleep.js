/* =========================================
   SLEEP TRACKER
========================================= */

let calculatedSleep = 0;


/* =========================================
   CALCULATE SLEEP FROM TIMES
========================================= */

document
    .getElementById("calculateSleep")
    .addEventListener("click", function () {

        const bedtime =
            document.getElementById("bedtime").value;

        const wakeTime =
            document.getElementById("wakeTime").value;


        if (!bedtime || !wakeTime) {

            showMessage(
                "Please enter both bedtime and wake-up time."
            );

            return;

        }


        let bed =
            convertTimeToMinutes(bedtime);

        let wake =
            convertTimeToMinutes(wakeTime);


        /*
         If wake time is earlier than bedtime,
         assume the user slept through midnight.
        */

        if (wake <= bed) {

            wake += 24 * 60;

        }


        const minutes =
            wake - bed;


        calculatedSleep =
            minutes / 60;


        calculatedSleep =
            Math.round(
                calculatedSleep * 10
            ) / 10;


        document.getElementById(
            "manualHours"
        ).value = calculatedSleep;


        showMessage(
            `Calculated sleep duration: ${calculatedSleep} hours`
        );

    });


/* =========================================
   CONVERT TIME
========================================= */

function convertTimeToMinutes(time) {

    const parts =
        time.split(":");

    const hours =
        parseInt(parts[0]);

    const minutes =
        parseInt(parts[1]);


    return (
        hours * 60
        + minutes
    );

}


/* =========================================
   SAVE SLEEP
========================================= */

document
    .getElementById("saveSleep")
    .addEventListener("click", function () {

        const manualHours =
            parseFloat(
                document.getElementById(
                    "manualHours"
                ).value
            );


        if (
            isNaN(manualHours)
            || manualHours <= 0
            || manualHours > 24
        ) {

            showMessage(
                "Please enter a valid sleep duration."
            );

            return;

        }


        calculatedSleep =
            manualHours;


        updateSleepDisplay(
            calculatedSleep
        );


        localStorage.setItem(
            "sleepHours",
            calculatedSleep
        );


        showMessage(
            "Sleep saved successfully!"
        );

    });


/* =========================================
   UPDATE DISPLAY
========================================= */

function updateSleepDisplay(hours) {

    const sleepHours =
        document.getElementById(
            "sleepHours"
        );

    const progress =
        document.getElementById(
            "sleepProgress"
        );

    const progressPercent =
        document.getElementById(
            "progressPercent"
        );

    const remainingHours =
        document.getElementById(
            "remainingHours"
        );

    const sleepStatus =
        document.getElementById(
            "sleepStatus"
        );


    sleepHours.textContent =
        hours;


    const goal = 8;


    let percent =
        (hours / goal) * 100;


    if (percent > 100) {

        percent = 100;

    }


    progress.style.width =
        percent + "%";


    progressPercent.textContent =
        Math.round(percent)
        + "% completed";


    const remaining =
        Math.max(
            goal - hours,
            0
        );


    remainingHours.textContent =
        remaining.toFixed(1)
        + " hours remaining";


    if (hours >= 8) {

        sleepStatus.textContent =
            "Great! You reached your 8-hour sleep goal.";

    }

    else if (hours >= 6) {

        sleepStatus.textContent =
            "Good progress. Try to get closer to your sleep goal.";

    }

    else {

        sleepStatus.textContent =
            "You may want to prioritize more rest.";

    }

}


/* =========================================
   MESSAGE
========================================= */

function showMessage(message) {

    document.getElementById(
        "calculationMessage"
    ).textContent = message;

}


/* =========================================
   SLEEP QUALITY
========================================= */

const qualityButtons =
    document.querySelectorAll(
        ".quality-button"
    );


qualityButtons.forEach(
    function(button) {

        button.addEventListener(
            "click",
            function() {

                qualityButtons.forEach(
                    function(btn) {

                        btn.classList.remove(
                            "active"
                        );

                    }
                );


                this.classList.add(
                    "active"
                );


                const quality =
                    this.dataset.quality;


                document.getElementById(
                    "qualityMessage"
                ).textContent =
                    `Sleep quality selected: ${quality}`;


                localStorage.setItem(
                    "sleepQuality",
                    quality
                );

            }
        );

    }
);


/* =========================================
   DARK MODE
========================================= */

document
    .getElementById("themeToggle")
    .addEventListener("click", function () {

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

    });


/* =========================================
   LOAD SAVED DATA
========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        const savedSleep =
            localStorage.getItem(
                "sleepHours"
            );


        if (savedSleep) {

            updateSleepDisplay(
                parseFloat(savedSleep)
            );

            document.getElementById(
                "manualHours"
            ).value = savedSleep;

        }


        const savedQuality =
            localStorage.getItem(
                "sleepQuality"
            );


        if (savedQuality) {

            qualityButtons.forEach(
                function(button) {

                    if (
                        button.dataset.quality
                        === savedQuality
                    ) {

                        button.classList.add(
                            "active"
                        );

                        document.getElementById(
                            "qualityMessage"
                        ).textContent =
                            `Sleep quality selected: ${savedQuality}`;

                    }

                }
            );

        }

    }
);