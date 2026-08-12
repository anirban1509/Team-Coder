// ============================
// HEALTH ANALYTICS CHART
// ============================

const ctx = document.getElementById("healthChart");

if (ctx) {

    new Chart(ctx, {

        type: "line",

        data: {

            labels: [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday"
            ],

            datasets: [

                {
                    label: "Health Score",

                    data: [72, 78, 80, 84, 88, 91, 95],

                    borderColor: "#0d6efd",

                    backgroundColor: "rgba(13,110,253,.15)",

                    borderWidth: 3,

                    pointRadius: 5,

                    pointHoverRadius: 8,

                    pointBackgroundColor: "#0d6efd",

                    fill: true,

                    tension: .4

                },

                {
                    label: "Water Intake (L)",

                    data: [1.5,2.0,2.4,2.1,2.8,3.0,2.7],

                    borderColor: "#20c997",

                    backgroundColor: "rgba(32,201,151,.15)",

                    borderWidth: 3,

                    pointRadius:5,

                    pointHoverRadius:8,

                    pointBackgroundColor:"#20c997",

                    fill:true,

                    tension:.4

                }

            ]

        },

        options: {

            responsive:true,

            maintainAspectRatio:false,

            interaction:{
                mode:"index",
                intersect:false
            },

            plugins:{

                legend:{
                    position:"top",

                    labels:{
                        font:{
                            size:14
                        }
                    }
                },

                tooltip:{
                    enabled:true
                }

            },

            scales:{

                y:{

                    beginAtZero:true,

                    max:100,

                    ticks:{
                        stepSize:20
                    },

                    grid:{
                        color:"#e8edf4"
                    }

                },

                x:{

                    grid:{
                        display:false
                    }

                }

            }

        }

    });

}