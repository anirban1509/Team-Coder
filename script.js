// ============================================
// HealthMate AI - script.js
// ============================================

// Wait until page loads
document.addEventListener("DOMContentLoaded", () => {

    console.log("HealthMate AI Loaded Successfully");

    // ==========================
    // Welcome Alert (Only Once)
    // ==========================
    setTimeout(() => {
        console.log("Welcome to HealthMate AI");
    }, 500);

    // ==========================
    // Smooth Scroll
    // ==========================
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {

        anchor.addEventListener("click", function (e) {

            e.preventDefault();

            const target = document.querySelector(this.getAttribute("href"));

            if (target) {
                target.scrollIntoView({
                    behavior: "smooth"
                });
            }

        });

    });

    // ==========================
    // Hero Buttons
    // ==========================

    const buttons = document.querySelectorAll("button");

    buttons.forEach(button => {

        button.addEventListener("click", () => {

            if (button.innerText === "Get Started") {

                window.location.href = "services.html";

            }

            if (button.innerText === "Learn More") {

                window.location.href = "about.html";

            }

        });

    });

    // ==========================
    // Card Hover Animation
    // ==========================

    const cards = document.querySelectorAll(".card");

    cards.forEach(card => {

        card.addEventListener("mouseenter", () => {

            card.style.transform = "translateY(-10px)";
            card.style.transition = "0.3s";

        });

        card.addEventListener("mouseleave", () => {

            card.style.transform = "translateY(0px)";

        });

    });

    // ==========================
    // Fade In on Scroll
    // ==========================

    const observer = new IntersectionObserver((entries) => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                entry.target.classList.add("show");

            }

        });

    });

    document.querySelectorAll(".card, .hero, .why").forEach(section => {

        section.classList.add("hidden");

        observer.observe(section);

    });

});


// ============================================
// Sticky Navbar Shadow
// ============================================

window.addEventListener("scroll", () => {

    const nav = document.querySelector("nav");

    if (window.scrollY > 20) {

        nav.style.boxShadow = "0 4px 10px rgba(0,0,0,0.2)";

    } else {

        nav.style.boxShadow = "none";

    }

});


// ============================================
// Active Navigation Link
// ============================================

const currentPage = window.location.pathname.split("/").pop();

document.querySelectorAll("nav a").forEach(link => {

    if (link.getAttribute("href") === currentPage) {

        link.classList.add("active");

    }

});


// ============================================
// Back To Top Button
// ============================================

const topButton = document.createElement("button");

topButton.innerHTML = "⬆";

topButton.id = "topBtn";

document.body.appendChild(topButton);

topButton.style.position = "fixed";
topButton.style.bottom = "20px";
topButton.style.right = "20px";
topButton.style.display = "none";
topButton.style.padding = "12px 15px";
topButton.style.border = "none";
topButton.style.borderRadius = "50%";
topButton.style.background = "#0d6efd";
topButton.style.color = "#fff";
topButton.style.cursor = "pointer";
topButton.style.fontSize = "18px";

window.addEventListener("scroll", () => {

    if (window.scrollY > 300) {

        topButton.style.display = "block";

    } else {

        topButton.style.display = "none";

    }

});

topButton.addEventListener("click", () => {

    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

});