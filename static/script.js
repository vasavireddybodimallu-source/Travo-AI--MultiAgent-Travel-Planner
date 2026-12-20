
// ============================================
// TRAVO - FRONTEND SCRIPT
// FastAPI backend connection remains unchanged.
// ============================================

let currentThreadId = localStorage.getItem("travo_thread_id") || null;
let latestAnswerMarkdown = "";


// ============================================
// DOM ELEMENTS
// ============================================

const introScreen = document.getElementById("introScreen");
const mainWebsite = document.getElementById("mainWebsite");

const fromCityInput = document.getElementById("fromCityInput");
const toCityInput = document.getElementById("toCityInput");

const fromSuggestions = document.getElementById("fromSuggestions");
const toSuggestions = document.getElementById("toSuggestions");

const departureDate = document.getElementById("departureDate");
const returnDate = document.getElementById("returnDate");

const budgetInput = document.getElementById("budgetInput");
const customBudgetGroup = document.getElementById("customBudgetGroup");
const customBudgetInput = document.getElementById("customBudgetInput");

const userInput = document.getElementById("userInput");

const sendBtn = document.getElementById("sendBtn");
const btnText = document.getElementById("btnText");
const btnLoader = document.getElementById("btnLoader");

const resultSection = document.getElementById("resultSection");
const resultBox = document.getElementById("resultBox");
const threadInfo = document.getElementById("threadInfo");

const micBtn = document.getElementById("micBtn");
const micStatus = document.getElementById("micStatus");


// ============================================
// ERROR MESSAGE ELEMENT
// Creates an error area because the HTML
// does not contain a separate errorBox.
// ============================================

let errorBox = document.getElementById("errorBox");

if (!errorBox) {
    errorBox = document.createElement("div");
    errorBox.id = "errorBox";
    errorBox.className = "hidden";

    errorBox.style.cssText = `
        padding: 14px 18px;
        margin: 0 auto 20px;
        max-width: 920px;
        background: #FFE5E8;
        color: #B42336;
        border: 1px solid #F5A6C8;
        border-radius: 12px;
        font-size: 13px;
        line-height: 1.6;
    `;

    const plannerCard = document.querySelector(".planner-card");

    if (plannerCard) {
        plannerCard.insertBefore(errorBox, plannerCard.firstChild);
    }
}


// ============================================
// 1. CINEMATIC INTRO
// ============================================

function finishIntro() {
    if (!introScreen || !mainWebsite) return;

    if (introScreen.classList.contains("intro-hidden")) return;

    introScreen.classList.add("intro-hidden");
    mainWebsite.classList.add("website-visible");

    sessionStorage.setItem("travo_intro_seen", "true");

    setTimeout(() => {
        introScreen.style.display = "none";
    }, 1100);
}

document.getElementById("skipIntro")?.addEventListener(
    "click",
    finishIntro
);

if (sessionStorage.getItem("travo_intro_seen") === "true") {
    introScreen.style.display = "none";
    mainWebsite.classList.add("website-visible");
} else {
    setTimeout(finishIntro, 6500);
}


// ============================================
// 2. DATE PICKER SETUP
// ============================================

function getLocalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

const today = getLocalDateString(new Date());

departureDate.min = today;
returnDate.min = today;

departureDate.addEventListener("change", () => {
    if (!departureDate.value) {
        returnDate.min = today;
        return;
    }

    returnDate.min = departureDate.value;

    if (
        returnDate.value &&
        returnDate.value < departureDate.value
    ) {
        returnDate.value = "";
    }
});


// ============================================
// 3. CUSTOM BUDGET
// ============================================

budgetInput.addEventListener("change", () => {
    const isCustom = budgetInput.value === "custom";

    customBudgetGroup.classList.toggle("hidden", !isCustom);

    if (isCustom) {
        customBudgetInput.focus();
    } else {
        customBudgetInput.value = "";
    }
});


// ============================================
// 4. CITY AUTOCOMPLETE
// Open-Meteo Geocoding API
// No API key required.
// ============================================

function closeSuggestions() {
    fromSuggestions.classList.remove("show");
    toSuggestions.classList.remove("show");
}

function renderSuggestions(container, results, input) {
    container.innerHTML = "";

    if (!results || results.length === 0) {
        container.classList.remove("show");
        return;
    }

    results.forEach((city) => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "suggestion-item";

        const cityName = document.createElement("span");
        cityName.className = "suggestion-city";
        cityName.textContent = city.name || "Unknown city";

        const countryName = document.createElement("span");
        countryName.className = "suggestion-country";

        const locationParts = [
            city.admin1,
            city.country
        ].filter(Boolean);

        countryName.textContent = locationParts.join(", ");

        button.appendChild(cityName);
        button.appendChild(countryName);

        button.addEventListener("click", () => {
            const selectedParts = [
                city.name,
                city.admin1,
                city.country
            ].filter(Boolean);

            input.value = selectedParts.join(", ");

            container.classList.remove("show");
            container.innerHTML = "";

            input.focus();
        });

        container.appendChild(button);
    });

    container.classList.add("show");
}

function setupCityAutocomplete(input, container) {
    let searchTimeout = null;
    let latestSearch = 0;

    input.addEventListener("input", () => {
        clearTimeout(searchTimeout);

        const query = input.value.trim();

        latestSearch++;

        const searchNumber = latestSearch;

        if (query.length < 2) {
            container.classList.remove("show");
            container.innerHTML = "";
            return;
        }

        searchTimeout = setTimeout(async () => {
            try {
                const url =
                    "https://geocoding-api.open-meteo.com/v1/search" +
                    `?name=${encodeURIComponent(query)}` +
                    "&count=7&language=en&format=json";

                const response = await fetch(url);

                if (!response.ok) {
                    throw new Error("City search failed.");
                }

                const data = await response.json();

                if (searchNumber !== latestSearch) return;

                renderSuggestions(
                    container,
                    data.results || [],
                    input
                );

            } catch (error) {
                console.error("City autocomplete error:", error);
                container.classList.remove("show");
            }

        }, 350);
    });

    input.addEventListener("focus", () => {
        if (input.value.trim().length >= 2) {
            input.dispatchEvent(new Event("input"));
        }
    });
}

setupCityAutocomplete(fromCityInput, fromSuggestions);
setupCityAutocomplete(toCityInput, toSuggestions);

document.addEventListener("click", (event) => {
    const clickedInsideFrom =
        fromCityInput.contains(event.target) ||
        fromSuggestions.contains(event.target);

    const clickedInsideTo =
        toCityInput.contains(event.target) ||
        toSuggestions.contains(event.target);

    if (!clickedInsideFrom) {
        fromSuggestions.classList.remove("show");
    }

    if (!clickedInsideTo) {
        toSuggestions.classList.remove("show");
    }
});


// ============================================
// 5. LOADING AND ERROR HANDLING
// ============================================

function setLoading(isLoading) {
    sendBtn.disabled = isLoading;

    if (isLoading) {
        btnText.textContent = "Planning your adventure...";
        btnLoader.classList.remove("hidden");
    } else {
        btnText.textContent = "Create my travel plan";
        btnLoader.classList.add("hidden");
    }
}

function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.remove("hidden");

    errorBox.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function hideError() {
    errorBox.textContent = "";
    errorBox.classList.add("hidden");
}


// ============================================
// 6. VALIDATION
// ============================================

function validateTrip() {
    const origin = fromCityInput.value.trim();
    const destination = toCityInput.value.trim();

    if (!origin) {
        showError("Please enter your starting city.");
        fromCityInput.focus();
        return false;
    }

    if (!destination) {
        showError("Please enter your destination city.");
        toCityInput.focus();
        return false;
    }

    if (origin.toLowerCase() === destination.toLowerCase()) {
        showError("Your starting city and destination cannot be the same.");
        toCityInput.focus();
        return false;
    }

    if (
        departureDate.value &&
        departureDate.value < today
    ) {
        showError("Your departure date cannot be in the past.");
        departureDate.focus();
        return false;
    }

    if (
        departureDate.value &&
        returnDate.value &&
        returnDate.value < departureDate.value
    ) {
        showError("Your return date cannot be earlier than your departure date.");
        returnDate.focus();
        return false;
    }

    if (returnDate.value && !departureDate.value) {
        showError("Please select your departure date first.");
        departureDate.focus();
        return false;
    }

    if (budgetInput.value === "custom") {
        const customAmount = Number(customBudgetInput.value);

        if (!customAmount || customAmount <= 0) {
            showError("Please enter a valid custom budget.");
            customBudgetInput.focus();
            return false;
        }
    }

    return true;
}


// ============================================
// 7. BUILD TRAVEL REQUEST
// ============================================

function buildTravelMessage() {
    const origin = fromCityInput.value.trim();
    const destination = toCityInput.value.trim();

    let budget = budgetInput.value;

    if (budget === "custom") {
        budget =
            `₹${Number(customBudgetInput.value).toLocaleString("en-IN")}`;
    }

    const departure = departureDate.value || "Not specified";
    const returning = returnDate.value || "Not specified";

    const preferences =
        userInput.value.trim() ||
        "No additional preferences provided.";

    return `
Please plan a complete trip with the following details.

FROM: ${origin}
TO: ${destination}

DEPARTURE DATE: ${departure}
RETURN DATE: ${returning}

TOTAL BUDGET: ${budget || "Not specified"}
CURRENCY: Indian Rupees (INR)

TRAVEL PREFERENCES:
${preferences}

Please provide:
1. Suitable flight options for this route.
2. Hotel and accommodation suggestions.
3. A detailed day-wise travel itinerary.
4. Estimated costs and budget breakdown.
5. Important travel tips and recommendations.

Please organize the response with clear headings and useful details.
    `.trim();
}


// ============================================
// 8. DISPLAY TRAVEL RESULTS
// ============================================

function showResult(markdown, threadId) {
    latestAnswerMarkdown =
        markdown || "No travel plan was returned.";

    if (
        typeof marked !== "undefined" &&
        typeof DOMPurify !== "undefined"
    ) {
        const renderedHTML = marked.parse(latestAnswerMarkdown);

        resultBox.innerHTML = DOMPurify.sanitize(renderedHTML);
    } else {
        resultBox.textContent = latestAnswerMarkdown;
    }

    if (threadId) {
        threadInfo.textContent =
            `Trip conversation ID: ${threadId}`;
    } else {
        threadInfo.textContent = "";
    }

    resultSection.classList.remove("hidden");

    resultSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// ============================================
// 9. SEND REQUEST TO FASTAPI
// Backend API remains unchanged.
// ============================================

async function sendMessage() {
    hideError();

    if (!validateTrip()) return;

    const message = buildTravelMessage();

    setLoading(true);
    closeSuggestions();

    try {
        const response = await fetch("/api/travel", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: message,
                thread_id: currentThreadId
            })
        });

        let data;

        try {
            data = await response.json();
        } catch {
            throw new Error(
                "The server returned an invalid response."
            );
        }

        if (!response.ok) {
            throw new Error(
                data.detail ||
                data.error ||
                "Something went wrong while creating your trip."
            );
        }

        if (data.success === false) {
            throw new Error(
                data.error ||
                data.answer ||
                "Your trip could not be generated."
            );
        }

        if (data.thread_id) {
            currentThreadId = data.thread_id;

            localStorage.setItem(
                "travo_thread_id",
                currentThreadId
            );
        }

        showResult(data.answer, currentThreadId);

    } catch (error) {
        console.error("Travel planning error:", error);

        showError(
            error.message ||
            "Unable to connect to the travel planner. Please try again."
        );

    } finally {
        setLoading(false);
    }
}


// ============================================
// 10. COPY TRAVEL PLAN
// ============================================

async function copyResult() {
    if (!latestAnswerMarkdown) {
        showError("There is no travel plan to copy yet.");
        return;
    }

    try {
        await navigator.clipboard.writeText(latestAnswerMarkdown);

        const button = document.querySelector(
            '.result-actions button[onclick="copyResult()"]'
        );

        if (button) {
            const originalHTML = button.innerHTML;

            button.textContent = "✓ Copied!";

            setTimeout(() => {
                button.innerHTML = originalHTML;
            }, 1800);
        }

    } catch (error) {
        console.error("Copy error:", error);

        showError(
            "Could not copy the plan. Please select and copy the text manually."
        );
    }
}


// ============================================
// 11. DOWNLOAD TRAVEL PLAN AS PDF
// ============================================

function downloadPDF() {
    const content = document.getElementById("pdfContent");

    if (!content || !latestAnswerMarkdown) {
        showError("Generate a travel plan before downloading a PDF.");
        return;
    }

    if (typeof html2pdf === "undefined") {
        showError(
            "PDF download library could not be loaded. Please refresh the page."
        );
        return;
    }

    const options = {
        margin: [12, 12, 12, 12],

        filename: "Travo-Travel-Plan.pdf",

        image: {
            type: "jpeg",
            quality: 0.98
        },

        html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff"
        },

        jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "portrait"
        },

        pagebreak: {
            mode: ["avoid-all", "css", "legacy"]
        }
    };

    html2pdf()
        .set(options)
        .from(content)
        .save();
}


// ============================================
// 12. BUTTON EVENTS
// ============================================

sendBtn.addEventListener("click", sendMessage);

userInput.addEventListener("keydown", (event) => {
    if (
        event.key === "Enter" &&
        (event.ctrlKey || event.metaKey)
    ) {
        event.preventDefault();
        sendMessage();
    }
});


// ============================================
// 13. VOICE INPUT
// Speak your travel preferences.
// Uses Chrome / Edge Speech Recognition.
// ============================================

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let recognition = null;
let isRecording = false;
let voiceBaseText = "";

function updateMicStatus(message, listening = false) {
    micStatus.textContent = message;
    micStatus.classList.toggle("listening", listening);
}

function stopVoiceInput(message = null) {
    isRecording = false;

    micBtn.classList.remove("recording");
    micBtn.setAttribute(
        "aria-label",
        "Speak your travel preferences"
    );

    if (message) {
        updateMicStatus(message);
    } else {
        updateMicStatus(
            "Tap the microphone to describe your trip by voice."
        );
    }
}

if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-IN";

    recognition.onstart = () => {
        isRecording = true;

        voiceBaseText = userInput.value.trim();

        micBtn.classList.add("recording");

        micBtn.setAttribute(
            "aria-label",
            "Stop voice recording"
        );

        updateMicStatus(
            "Listening... Speak about your dream trip.",
            true
        );
    };

    recognition.onresult = (event) => {

        let finalTranscript = "";
        let interimTranscript = "";

        // Rebuild the complete transcript from this session.
        // This prevents repeated words from being appended.

        for (let i = 0; i < event.results.length; i++) {

            const transcript =
                event.results[i][0].transcript;

            if (event.results[i].isFinal) {
                finalTranscript += transcript + " ";
            } else {
                interimTranscript += transcript;
            }
        }

        const completeTranscript =
            [voiceBaseText, finalTranscript.trim()]
                .filter(Boolean)
                .join(" ");

        userInput.value =
            [completeTranscript, interimTranscript.trim()]
                .filter(Boolean)
                .join(" ");

        if (interimTranscript) {
            updateMicStatus(
                "Hearing: " + interimTranscript,
                true
            );
        } else {
            updateMicStatus(
                "Listening... Speak about your dream trip.",
                true
            );
        }
    };

    recognition.onerror = (event) => {

        console.error("Microphone error:", event.error);

        if (event.error === "not-allowed") {
            stopVoiceInput(
                "Microphone permission denied. Please allow microphone access."
            );
        } else if (event.error === "no-speech") {
            stopVoiceInput(
                "No speech detected. Tap the microphone to try again."
            );
        } else if (event.error === "audio-capture") {
            stopVoiceInput(
                "No microphone was detected. Please check your device."
            );
        } else {
            stopVoiceInput(
                "Voice input stopped. Please try again."
            );
        }
    };

    recognition.onend = () => {
        if (isRecording) {
            stopVoiceInput();
        } else {
            micBtn.classList.remove("recording");
            micBtn.setAttribute(
                "aria-label",
                "Speak your travel preferences"
            );
        }
    };

    micBtn.addEventListener("click", () => {

        if (isRecording) {
            recognition.stop();
            return;
        }

        try {
            recognition.start();
        } catch (error) {
            console.error("Voice start error:", error);

            stopVoiceInput(
                "Please wait a moment and try again."
            );
        }
    });

} else {

    micBtn.disabled = true;

    micBtn.title =
        "Voice input is not supported in this browser.";

    updateMicStatus(
        "Voice input is not supported here. Try Google Chrome or Microsoft Edge."
    );
}


// ============================================
// 14. EXPOSE FUNCTIONS FOR HTML BUTTONS
// ============================================

window.copyResult = copyResult;
window.downloadPDF = downloadPDF;
