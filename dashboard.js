// ================================
// HealthMate AI Dashboard
// ================================

const API_BASE_URL = window.APP_CONFIG?.API_BASE_URL || "";
const apiUrl = (path) => `${API_BASE_URL}${path}`;

async function validateSession() {
    try {
        const response = await fetch(apiUrl("/api/me"), { credentials: "include" });
        if (!response.ok) throw new Error("Session expired");
        const result = await response.json();
        const name = result?.user?.name || localStorage.getItem("username") || "User";
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("username", name);
        const profileName = document.querySelector(".profile span");
        if (profileName) profileName.textContent = `Welcome, ${name}`;
        return true;
    } catch (error) {
        localStorage.removeItem("authToken");
        localStorage.removeItem("isLoggedIn");
        localStorage.removeItem("username");
        window.location.href = "login.html";
        return false;
    }
}

document.addEventListener("DOMContentLoaded", function () {

    // ===============================
    // HEALTH ANALYTICS CHART (Handled by chart.js)
    // ===============================

    // ===============================
    // COUNTER ANIMATION
    // ===============================

    const numbers = document.querySelectorAll(".card h1");

    numbers.forEach(counter => {

        let text = counter.innerText;

        let target = parseFloat(text);

        if (isNaN(target)) return;

        let count = 0;

        let speed = target / 60;

        function updateCounter() {

            count += speed;

            if (count < target) {

                if (text.includes("%")) {

                    counter.innerText = Math.floor(count) + "%";

                }

                else if (text.includes("L")) {

                    counter.innerText = count.toFixed(1) + "L";

                }

                else if (text.includes("h")) {

                    counter.innerText = text;

                }

                else {

                    counter.innerText = count.toFixed(1);

                }

                requestAnimationFrame(updateCounter);

            }

            else {

                counter.innerText = text;

            }

        }

        updateCounter();

    });

    // ===============================
    // FEATURE CARD EFFECT
    // ===============================

    const cards = document.querySelectorAll(".feature-card");

    cards.forEach(card => {

        card.addEventListener("mouseenter", () => {

            card.style.transform = "translateY(-10px) scale(1.03)";

        });

        card.addEventListener("mouseleave", () => {

            card.style.transform = "translateY(0px) scale(1)";

        });

    });

    // ===============================
    // SIMPLE NOTIFICATION
    // ===============================

    const bell = document.querySelector(".fa-bell");

    if (bell) {

        bell.addEventListener("click", () => {

            alert("🔔 You have no new notifications.");

        });

    }

    // ===============================
    // MOBILE SIDEBAR
    // ===============================

    const menuBtn = document.getElementById("menuBtn");

    const sidebar = document.querySelector(".sidebar");

    if (menuBtn && sidebar) {

        menuBtn.addEventListener("click", () => {

            sidebar.classList.toggle("active");

        });

    }

    // ===============================
    // BUTTON EVENTS
    // ===============================

    const buttons = document.querySelectorAll(".feature-card button");

    buttons.forEach(btn => {

        btn.addEventListener("click", function () {

            const title = this.parentElement.querySelector("h3").innerText;

            alert(title + " module will open here.");

        });

    });

});

// ===============================
// PAGE FADE-IN
// ===============================

window.onload = function () {

    document.body.style.opacity = "1";

};

function setupLogout() {
    const sidebarItems = document.querySelectorAll(".sidebar ul li");
    sidebarItems.forEach(item => {
        if (item.textContent.trim().toLowerCase() === "logout") {
            item.style.cursor = "pointer";
            item.addEventListener("click", async () => {
                try {
                    await fetch(apiUrl("/api/logout"), { method: "POST", credentials: "include" });
                } catch (error) {
                    console.warn("Logout request failed", error);
                } finally {
                    localStorage.removeItem("authToken");
                    localStorage.removeItem("isLoggedIn");
                    localStorage.removeItem("username");
                    window.location.href = "login.html";
                }
            });
        }
    });
}

function setupSidebarNavigation() {
    const sidebarItems = document.querySelectorAll(".sidebar ul li");
    const sectionMap = {
        "dashboard": "#dashboardTop",
        "bmi calculator": "#bmiSection",
        "water tracker": "#waterSection",
        "sleep tracker": "#sleepSection",
        "symptom checker": "#symptomSection",
        "ai assistant": "#assistantSection",
        "reports": "#reportsSection"
    };

    sidebarItems.forEach(item => {
        const label = item.querySelector("span")?.innerText.trim().toLowerCase();
        if (!label) return;
        const targetSelector = sectionMap[label];

        if (!targetSelector) return;

        item.addEventListener("click", (event) => {
            const customPage = item.getAttribute("data-page");
            if (customPage) {
                event.preventDefault();
                window.location.href = customPage;
                return;
            }

            const targetElement = document.querySelector(targetSelector);
            if (targetElement) {
                targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
            }
            sidebarItems.forEach(navItem => navItem.classList.remove("active"));
            item.classList.add("active");
        });
    });
}

validateSession();
setupLogout();
setupSidebarNavigation();

/*=========================================
    AI CHATBOT FUNCTIONALITY
=========================================*/

const chatToggle = document.getElementById("chatToggle");
const chatBox = document.getElementById("chatBox");
const closeChat = document.getElementById("closeChat");
const sendBtn = document.getElementById("sendMessage");
const userInput = document.getElementById("userMessage");
const chatBody = document.getElementById("chatBody");
const quickButtons = document.querySelectorAll(".quick-btn");

// Open Chat
if (chatToggle && chatBox) {
    chatToggle.addEventListener("click", () => {
        chatBox.style.display = "flex";
        chatToggle.style.display = "none";
    });
}

// Close Chat
if (closeChat && chatBox && chatToggle) {
    closeChat.addEventListener("click", () => {
        chatBox.style.display = "none";
        chatToggle.style.display = "flex";
    });
}

// Send Button
if (sendBtn) {
    sendBtn.addEventListener("click", sendMessage);
}

// Enter Key
if (userInput) {
    userInput.addEventListener("keypress", function(e){

        if(e.key==="Enter"){
            e.preventDefault();
            sendMessage();
        }

    });
}

// Quick Buttons
quickButtons.forEach(btn=>{

    btn.addEventListener("click",()=>{

        if (!userInput) return;
        userInput.value=btn.innerText;
        sendMessage();

    });

});

// Send Message
function authHeaders(headers = {}) {
    return headers;
}

function sendMessage(){

    if (!userInput || !chatBody) return;

    let text=userInput.value.trim();

    if(text==="") return;

    // User Message

    let userDiv=document.createElement("div");

    userDiv.className="user-message";

    const userMessage = document.createElement("div");
    userMessage.className = "message";
    userMessage.textContent = text;
    userDiv.appendChild(userMessage);

    chatBody.appendChild(userDiv);
    chatBody.scrollTop=chatBody.scrollHeight;
    userInput.value="";

    showTyping(text);
}

// Typing Indicator

function showTyping(message){

    if (!chatBody) return;

    let typing=document.createElement("div");

    typing.className="bot-message";

    typing.id="typing";

    typing.innerHTML=`
        <div class="icon">
            <i class="fa-solid fa-robot"></i>
        </div>

        <div class="message">
            <i class="fa-solid fa-ellipsis"></i>
            AI is typing...
        </div>
    `;

    chatBody.appendChild(typing);
    chatBody.scrollTop=chatBody.scrollHeight;

    setTimeout(async ()=>{
        typing.remove();
        await botReply(message);
    },1500);
}

// AI Reply

async function botReply(message){
    let replyText = "Sorry, I couldn't get a response from the AI right now.";

    try {
        const response = await fetch(apiUrl("/api/ai/question"), {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: message })
        });

        const result = await response.json();

        if (response.ok && result.success) {
            replyText = result.answer;
        } else {
            replyText = result.message || replyText;
        }
    } catch (error) {
        console.error(error);
    }

    let botDiv=document.createElement("div");
    botDiv.className="bot-message";
    const icon = document.createElement("div");
    icon.className = "icon";
    icon.innerHTML = '<i class="fa-solid fa-robot"></i>';
    const replyMessage = document.createElement("div");
    replyMessage.className = "message";
    replyMessage.textContent = replyText;
    botDiv.append(icon, replyMessage);

    chatBody.appendChild(botDiv);
    chatBody.scrollTop=chatBody.scrollHeight;
}

// Welcome Notification

window.addEventListener("load",()=>{

    if (!chatToggle) return;

    setTimeout(()=>{

        chatToggle.classList.add("bounce");

    },3000);

});
/*=========================================
    MEDICINE REMINDER
=========================================*/

const medicineName = document.getElementById("medicineName");
const medicineTime = document.getElementById("medicineTime");
const addMedicine = document.getElementById("addMedicine");
const medicineTable = document.getElementById("medicineTable");

// Load saved medicines
let medicines = JSON.parse(localStorage.getItem("medicines")) || [];

// Display medicines
function displayMedicines(){

    medicineTable.innerHTML = "";

    medicines.forEach((medicine,index)=>{

        let row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = medicine.name;
        const timeCell = document.createElement("td");
        timeCell.textContent = medicine.time;
        const statusCell = document.createElement("td");
        const status = document.createElement("span");
        status.className = String(medicine.status || "Pending").toLowerCase();
        status.textContent = medicine.status || "Pending";
        statusCell.appendChild(status);
        const actionsCell = document.createElement("td");
        const doneBtn = document.createElement("button");
        doneBtn.className = "done-btn";
        doneBtn.textContent = "✓";
        doneBtn.addEventListener("click", () => markTaken(index));
        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "✖";
        deleteBtn.addEventListener("click", () => deleteMedicine(index));
        actionsCell.append(doneBtn, deleteBtn);
        row.append(nameCell, timeCell, statusCell, actionsCell);

        medicineTable.appendChild(row);

    });

}

// Add Medicine
if (addMedicine) {

addMedicine.addEventListener("click",()=>{

    const name = medicineName.value.trim();
    const time = medicineTime.value;

    if(name==="" || time===""){

        alert("Please enter medicine name and time.");

        return;

    }

    medicines.push({

        name:name,

        time:time,

        status:"Pending"

    });

    localStorage.setItem(
        "medicines",
        JSON.stringify(medicines)
    );

    medicineName.value="";
    medicineTime.value="";

    displayMedicines();

});

}

// Mark as Taken

function markTaken(index){

    medicines[index].status="Taken";

    localStorage.setItem(
        "medicines",
        JSON.stringify(medicines)
    );

    displayMedicines();

}

// Delete Medicine

function deleteMedicine(index){

    if(confirm("Delete this reminder?")){

        medicines.splice(index,1);

        localStorage.setItem(
            "medicines",
            JSON.stringify(medicines)
        );

        displayMedicines();

    }

}

// Initial Load

displayMedicines();
/*=========================================
    INTERACTIVE CALENDAR
=========================================*/

const calendarBody = document.getElementById("calendarBody");
const calendarTitle = document.getElementById("calendarTitle");
const prevMonth = document.getElementById("prevMonth");
const nextMonth = document.getElementById("nextMonth");

let currentDate = new Date();

function generateCalendar(date){

    if(!calendarBody || !calendarTitle) return;

    calendarBody.innerHTML = "";

    const year = date.getFullYear();
    const month = date.getMonth();

    const monthNames = [
        "January","February","March","April",
        "May","June","July","August",
        "September","October","November","December"
    ];

    calendarTitle.textContent = `${monthNames[month]} ${year}`;

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    let day = 1;

    for(let i = 0; i < 6; i++){

        const row = document.createElement("tr");

        for(let j = 0; j < 7; j++){

            const cell = document.createElement("td");

            if(i === 0 && j < firstDay){

                cell.innerHTML = "";

            }
            else if(day > totalDays){

                cell.innerHTML = "";

            }
            else{

                const selectedDay = day;
                cell.innerHTML = selectedDay;

                const today = new Date();

                if(
                    day === today.getDate() &&
                    month === today.getMonth() &&
                    year === today.getFullYear()
                ){
                    cell.classList.add("today");
                }

                cell.addEventListener("click", function(){

                    document
                        .querySelectorAll(".calendar td")
                        .forEach(td=>td.classList.remove("selected"));

                    this.classList.add("selected");
                    localStorage.setItem("selectedDate", String(selectedDay));

                });

                day++;
            }

            row.appendChild(cell);

        }

        calendarBody.appendChild(row);

        if(day > totalDays) break;

    }

}

// Previous Month
if (prevMonth) {
prevMonth.addEventListener("click",()=>{

    currentDate.setMonth(currentDate.getMonth()-1);

    generateCalendar(currentDate);

});
}

// Next Month
if (nextMonth) {
nextMonth.addEventListener("click",()=>{

    currentDate.setMonth(currentDate.getMonth()+1);

    generateCalendar(currentDate);

});
}

// Initial Calendar
generateCalendar(currentDate);
/*=========================================
    APPOINTMENT & NOTIFICATION MODULE
=========================================*/

// Join Appointment Button
const joinAppointment = document.getElementById("joinAppointment");

if (joinAppointment) {

    joinAppointment.addEventListener("click", () => {

        alert(
            "📹 Joining your online appointment...\n\nThis feature will connect to your doctor's meeting in the full application."
        );

    });

}

/*=========================================
    MEDICINE REMINDER NOTIFICATIONS
=========================================*/

function checkMedicineReminders() {

    const medicines = JSON.parse(localStorage.getItem("medicines")) || [];

    const now = new Date();

    const currentTime = now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });

    const reminderKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${currentTime}`;
    const notified = JSON.parse(localStorage.getItem("medicineNotifications") || "{}");

    medicines.forEach((medicine, index) => {
        const medicineKey = `${index}-${medicine.name}-${medicine.time}`;
        const notificationKey = `${reminderKey}-${medicineKey}`;

        if (
            medicine.time === currentTime &&
            medicine.status === "Pending" &&
            !notified[notificationKey]
        ) {

            // Browser Notification
            if ("Notification" in window) {

                if (Notification.permission === "granted") {

                    new Notification("💊 Medicine Reminder", {

                        body:
                            "Time to take " + medicine.name,

                        icon:
                            "https://cdn-icons-png.flaticon.com/512/2966/2966488.png"

                    });

                }

            }

            // Backup Alert
            alert("💊 Time to take: " + medicine.name);
            notified[notificationKey] = true;
            localStorage.setItem("medicineNotifications", JSON.stringify(notified));

        }

    });

}

// Check Every Minute

setInterval(checkMedicineReminders, 60000);

/*=========================================
    LOAD SAVED DATE
=========================================*/

window.addEventListener("load", () => {

    const savedDate = localStorage.getItem("selectedDate");

    if (!savedDate) return;

    document.querySelectorAll(".calendar td").forEach(td => {

        if (td.innerHTML === savedDate) {

            td.classList.add("selected");

        }

    });

});

/*=========================================
    DAILY HEALTH TIP
=========================================*/

const healthTips = [

    "💧 Drink at least 8 glasses of water today.",

    "🥗 Include fresh vegetables in your meals.",

    "🚶 Walk for at least 30 minutes.",

    "😴 Sleep for 7–9 hours tonight.",

    "🍎 Reduce sugary drinks today.",

    "🧘 Take a 10-minute meditation break.",

    "❤️ Monitor your blood pressure regularly."

];

window.addEventListener("load", () => {

    const randomTip =
        healthTips[Math.floor(Math.random() * healthTips.length)];

    setTimeout(() => {

        alert("🌿 Daily Health Tip\n\n" + randomTip);

    }, 1500);

});

/*=========================================
    DASHBOARD WELCOME
=========================================*/

console.log("HealthMate AI Dashboard Loaded Successfully");

/*=========================================
    PART 5C.3
    SETTINGS & NOTIFICATION SYSTEM
=========================================*/

// ---------- Elements ----------

const openSettings = document.getElementById("openSettings");
const settingsModal = document.getElementById("settingsModal");
const closeSettings = document.getElementById("closeSettings");
const settingsForm = document.getElementById("settingsForm");

const clearNotifications =
document.getElementById("clearNotifications");

const notificationList =
document.getElementById("notificationList");

const userName =
document.getElementById("userName");

const userEmail =
document.getElementById("userEmail");

const waterGoal =
document.getElementById("waterGoal");

const sleepGoal =
document.getElementById("sleepGoal");

const notificationToggle =
document.getElementById("notificationToggle");

const darkModeToggle =
document.getElementById("darkModeToggle");

// =========================================
// OPEN SETTINGS
// =========================================

if(openSettings){

openSettings.addEventListener("click",()=>{

settingsModal.style.display="flex";

});

}

// =========================================
// CLOSE SETTINGS
// =========================================

if(closeSettings){

closeSettings.addEventListener("click",()=>{

settingsModal.style.display="none";

});

}

// Close when clicking outside

window.addEventListener("click",(e)=>{

if(e.target===settingsModal){

settingsModal.style.display="none";

}

});

// =========================================
// SAVE SETTINGS
// =========================================

if(settingsForm){

settingsForm.addEventListener("submit",(e)=>{

e.preventDefault();

const settings={

name:userName.value,

email:userEmail.value,

water:waterGoal.value,

sleep:sleepGoal.value,

notification:notificationToggle.checked,

darkMode:darkModeToggle.checked

};

localStorage.setItem(
"userSettings",
JSON.stringify(settings)
);

// Apply Dark Mode

if(settings.darkMode){

document.body.classList.add("dark");

}else{

document.body.classList.remove("dark");

}

alert("✅ Settings Saved Successfully");

settingsModal.style.display="none";

});

}

// =========================================
// LOAD SETTINGS
// =========================================

window.addEventListener("load",()=>{

const savedSettings=
JSON.parse(localStorage.getItem("userSettings"));

if(!savedSettings) return;

userName.value=savedSettings.name || "";

userEmail.value=savedSettings.email || "";

waterGoal.value=savedSettings.water || 3;

sleepGoal.value=savedSettings.sleep || 8;

notificationToggle.checked=
savedSettings.notification;

darkModeToggle.checked=
savedSettings.darkMode;

if(savedSettings.darkMode){

document.body.classList.add("dark");

}

});

// =========================================
// CLEAR NOTIFICATIONS
// =========================================

if(clearNotifications){

clearNotifications.addEventListener("click",()=>{

if(confirm("Clear all notifications?")){

notificationList.innerHTML=`

<div style="padding:40px;text-align:center;color:gray;">

<i class="fa-solid fa-bell-slash"
style="font-size:50px;margin-bottom:15px;"></i>

<h3>No Notifications</h3>

<p>You're all caught up!</p>

</div>

`;

}

});

}

// =========================================
// ADD NEW NOTIFICATION
// =========================================

function addNotification(title,message,icon){

const item=document.createElement("div");

item.className="notification-item unread";

item.innerHTML=`

<i class="${icon}"></i>

<div>

<h4>${title}</h4>

<p>${message}</p>

</div>

<span>Now</span>

`;

notificationList.prepend(item);

}

// Example Notifications

setTimeout(()=>{

addNotification(

"Water Reminder",

"Drink one glass of water 💧",

"fa-solid fa-glass-water"

);

},4000);

setTimeout(()=>{

addNotification(

"Sleep Reminder",

"Sleep goal is approaching 😴",

"fa-solid fa-bed"

);

},9000);

// =========================================
// UPDATE USER NAME
// =========================================

const profileName=document.querySelector(".profile span");

if(profileName){

window.addEventListener("load",()=>{

const settings=

JSON.parse(localStorage.getItem("userSettings"));

if(settings && settings.name!=""){

profileName.innerHTML="Welcome, "+settings.name;

}

});

}

// =========================================
// ENABLE / DISABLE NOTIFICATIONS
// =========================================

if (notificationToggle) {
notificationToggle.addEventListener("change",()=>{

if(notificationToggle.checked){

if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
}
console.log("Notifications Enabled");

}else{

console.log("Notifications Disabled");

}

});
}

// =========================================
// AUTO SAVE DARK MODE
// =========================================

if (darkModeToggle) {
darkModeToggle.addEventListener("change",()=>{

document.body.classList.toggle(

"dark",

darkModeToggle.checked

);

});
}

// =========================================
// DASHBOARD READY
// =========================================

console.log("HealthMate AI Settings Loaded");

/*=========================================
    PART 5D.3
    HEALTH SCORE & PROGRESS RINGS
=========================================*/

// ---------------------------
// SVG Circle References
// ---------------------------

const healthCircle = document.querySelector(".health-progress");
const waterCircle = document.querySelector(".water-progress");
const sleepCircle = document.querySelector(".sleep-progress");
const stepCircle = document.querySelector(".step-progress");
const calorieCircle = document.querySelector(".calorie-progress");

const healthText = document.getElementById("healthPercent");
const waterText = document.getElementById("waterPercent");
const sleepText = document.getElementById("sleepPercent");
const stepText = document.getElementById("stepPercent");
const calorieText = document.getElementById("caloriePercent");

// ---------------------------
// Circle Sizes
// ---------------------------

const BIG_CIRCLE = 440;
const SMALL_CIRCLE = 283;

// ---------------------------
// Animate Circle
// ---------------------------

function setCircle(circle, percent, circumference){

    if(!circle) return;

    const offset =
        circumference - (percent / 100) * circumference;

    circle.style.strokeDashoffset = offset;

}

// ---------------------------
// Animate Numbers
// ---------------------------

function animateValue(element,target,suffix="%"){

    if(!element) return;

    let value = 0;

    const timer = setInterval(()=>{

        value++;

        element.innerHTML = value + suffix;

        if(value >= target){

            clearInterval(timer);

        }

    },20);

}

// ---------------------------
// Sample Dashboard Data
// ---------------------------

let dashboardData = {

    water:76,

    sleep:85,

    steps:68,

    calories:60

};

// ---------------------------
// Load Saved Goals
// ---------------------------

const settings =
JSON.parse(localStorage.getItem("userSettings"));

if(settings){

    if(settings.water){

        dashboardData.water =
        Number(settings.water) * 25;

    }

    if(settings.sleep){

        dashboardData.sleep =
        Number(settings.sleep) * 10;

    }

}

// Prevent values above 100

dashboardData.water =
Math.min(dashboardData.water,100);

dashboardData.sleep =
Math.min(dashboardData.sleep,100);

// ---------------------------
// Calculate Health Score
// ---------------------------

const healthScore = Math.round(

(
dashboardData.water +
dashboardData.sleep +
dashboardData.steps +
dashboardData.calories

) / 4

);

// ---------------------------
// Update Circles
// ---------------------------

setCircle(
healthCircle,
healthScore,
BIG_CIRCLE
);

setCircle(
waterCircle,
dashboardData.water,
SMALL_CIRCLE
);

setCircle(
sleepCircle,
dashboardData.sleep,
SMALL_CIRCLE
);

setCircle(
stepCircle,
dashboardData.steps,
SMALL_CIRCLE
);

setCircle(
calorieCircle,
dashboardData.calories,
SMALL_CIRCLE
);

// ---------------------------
// Animate Numbers
// ---------------------------

animateValue(
healthText,
healthScore
);

animateValue(
waterText,
dashboardData.water
);

animateValue(
sleepText,
dashboardData.sleep
);

animateValue(
stepText,
dashboardData.steps
);

animateValue(
calorieText,
dashboardData.calories
);

// ---------------------------
// Health Status
// ---------------------------

const healthStatus =
document.querySelector(".circle-text p");

if(healthStatus){

    if(healthScore >= 90){

        healthStatus.innerHTML =
        "Excellent";

    }

    else if(healthScore >= 75){

        healthStatus.innerHTML =
        "Very Good";

    }

    else if(healthScore >= 60){

        healthStatus.innerHTML =
        "Good";

    }

    else{

        healthStatus.innerHTML =
        "Needs Improvement";

    }

}

// ---------------------------
// Random Daily Update
// ---------------------------

setInterval(()=>{

    dashboardData.steps +=
    Math.floor(Math.random()*3);

    dashboardData.calories +=
    Math.floor(Math.random()*2);

    dashboardData.steps =
    Math.min(dashboardData.steps,100);

    dashboardData.calories =
    Math.min(dashboardData.calories,100);

    setCircle(
        stepCircle,
        dashboardData.steps,
        SMALL_CIRCLE
    );

    setCircle(
        calorieCircle,
        dashboardData.calories,
        SMALL_CIRCLE
    );

    stepText.innerHTML =
    dashboardData.steps + "%";

    calorieText.innerHTML =
    dashboardData.calories + "%";

},10000);

// ---------------------------
// Console
// ---------------------------

console.log(
"Health Score Module Loaded Successfully");

/*=========================================
    PART 5E.3
    AI SYMPTOM CHECKER
=========================================*/

const symptomsInput = document.getElementById("symptoms");
const ageInput = document.getElementById("age");
const genderInput = document.getElementById("gender");
const durationInput = document.getElementById("duration");
const severityInput = document.getElementById("severity");
const severityValue = document.getElementById("severityValue");
const analyzeBtn = document.getElementById("analyzeSymptoms");
const resultBox = document.getElementById("analysisResult");

// Live severity value
if (severityInput) {
    severityInput.addEventListener("input", () => {
        severityValue.textContent = severityInput.value;
    });
}

// Analyze Button
if (analyzeBtn) {

    analyzeBtn.addEventListener("click", async () => {

        const symptoms = symptomsInput.value.toLowerCase().trim();
        const age = ageInput.value.trim();
        const gender = genderInput.value;
        const duration = durationInput.value;
        const severity = Number(severityInput.value);

        if (
            symptoms === "" ||
            age === "" ||
            gender === "" ||
            duration === ""
        ) {

            alert("Please fill in all fields.");
            return;
        }

        resultBox.innerHTML = `
            <div style="text-align:center;padding:40px;">
                <div class="loader"></div>
                <p class="loading-text">
                    AI is analyzing your symptoms...
                </p>
            </div>
        `;

        try {
            const response = await fetch(apiUrl("/api/symptom-check"), {
                method: "POST",
                credentials: "include",
                headers: authHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ symptoms, age, gender, duration, severity })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to analyze symptoms.");
            }

            const analysis = result.analysis;

            resultBox.innerHTML = `
            <div class="result-box">
                <div class="result-title">
                    <i class="fa-solid fa-robot"></i>
                    AI Health Report
                </div>
                <div class="result-section">
                    <h4>Possible Condition</h4>
                    <p>${analysis.disease}</p>
                </div>
                <div class="result-section">
                    <h4>Risk Level</h4>
                    <span class="risk ${analysis.riskClass}">${analysis.risk}</span>
                </div>
                <div class="result-section">
                    <h4>Confidence</h4>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width:${analysis.confidence}%"></div>
                    </div>
                    <p>${analysis.confidence}%</p>
                </div>
                <div class="result-section">
                    <h4>Recommendations</h4>
                    <ul class="result-list">
                        ${analysis.recommendations.map(item => `<li>${item}</li>`).join("")}
                    </ul>
                </div>
                <div class="disclaimer">
                    <strong>Medical Disclaimer:</strong><br>
                    This AI result is only an educational estimate and
                    should not be considered a medical diagnosis.
                    Please consult a qualified healthcare professional
                    for proper evaluation and treatment.
                </div>
            </div>
            `;
        } catch (error) {
            console.error(error);
            resultBox.innerHTML = `
                <div class="result-error">
                    <p>Unable to analyze symptoms right now. Please try again later.</p>
                </div>
            `;
        }

    });

}

async function checkBackendStatus(){
    const statusEl = document.getElementById("backendStatus");
    if (!statusEl) return;

    statusEl.textContent = "Backend status: checking...";
    statusEl.classList.remove("online","offline");

    try {
        const response = await fetch(apiUrl("/api/status"));
        const result = await response.json();

        if (response.ok && result.success) {
            const portText = result.port ? ` (port ${result.port})` : "";
            statusEl.textContent = `Backend status: ${result.status || "online"}${portText}`;
            statusEl.classList.add("online");
        } else {
            statusEl.textContent = "Backend status: offline";
            statusEl.classList.add("offline");
        }
    } catch (error) {
        console.error(error);
        statusEl.textContent = "Backend status: offline";
        statusEl.classList.add("offline");
    }
}

checkBackendStatus();
console.log("AI Symptom Checker Loaded Successfully");

