
// ==========================================
// Welfare Information Enquiry Center
// Frontend registration + mandatory GPS
// ==========================================

const API_URL =
    "https://government-scheme-worker.nexuritydefensia.workers.dev/api/register";

const form = document.getElementById("registrationForm");

const gpsButton = document.getElementById("gpsButton");
const gpsStatus = document.getElementById("gpsStatus");
const mapContainer = document.getElementById("mapContainer");
const mapLink = document.getElementById("mapLink");

const submitButton = document.getElementById("submitButton");
const message = document.getElementById("message");

let verifiedLocation = null;

// ------------------------------------------
// Helper: read an input by its ID
// ------------------------------------------

function getValue(id) {
    const element = document.getElementById(id);
    return element ? element.value.trim() : "";
}

function isChecked(id) {
    const element = document.getElementById(id);
    return element ? element.checked : false;
}

// ------------------------------------------
// Show messages
// ------------------------------------------

function showMessage(text, type = "error") {
    if (!message) return;

    message.textContent = text;
    message.style.display = "block";
    message.style.color = type === "success" ? "green" : "red";
}

function clearMessage() {
    if (!message) return;

    message.textContent = "";
    message.style.display = "none";
}

// ------------------------------------------
// GPS status
// ------------------------------------------

function updateGPSStatus(text, success = false) {
    if (gpsStatus) {
        gpsStatus.textContent = text;
        gpsStatus.style.color = success ? "green" : "red";
    }
}

// ------------------------------------------
// GPS failure popup
// ------------------------------------------

function showGPSPopup(errorMessage) {
    alert(
        "GPS LOCATION REQUIRED\n\n" +
        errorMessage +
        "\n\nPlease follow these steps:\n" +
        "1. Turn ON Location/GPS on your device.\n" +
        "2. Allow location permission for your browser.\n" +
        "3. Return to this website.\n" +
        "4. Try registration again.\n\n" +
        "Registration cannot continue without your location."
    );
}

// ------------------------------------------
// Request current location
// ------------------------------------------

function requestGPS() {
    return new Promise((resolve, reject) => {

        if (!window.isSecureContext) {
            reject(
                new Error(
                    "Please open this website using its secure HTTPS address."
                )
            );
            return;
        }

        if (!navigator.geolocation) {
            reject(
                new Error(
                    "Your browser does not support location services. Please use an updated browser."
                )
            );
            return;
        }

        navigator.geolocation.getCurrentPosition(

            (position) => {

                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;
                const accuracy = position.coords.accuracy;

                if (
                    !Number.isFinite(latitude) ||
                    !Number.isFinite(longitude) ||
                    !Number.isFinite(accuracy) ||
                    latitude < -90 ||
                    latitude > 90 ||
                    longitude < -180 ||
                    longitude > 180 ||
                    accuracy <= 0
                ) {
                    reject(
                        new Error(
                            "Invalid location received. Please try again."
                        )
                    );
                    return;
                }

                resolve({
                    latitude,
                    longitude,
                    accuracy
                });
            },

            (error) => {

                let errorMessage;

                switch (error.code) {

                    case error.PERMISSION_DENIED:
                        errorMessage =
                            "Location permission was denied. Open your browser's site settings and allow Location permission.";
                        break;

                    case error.POSITION_UNAVAILABLE:
                        errorMessage =
                            "Your device location is unavailable. Please turn ON Location/GPS and check your device settings.";
                        break;

                    case error.TIMEOUT:
                        errorMessage =
                            "Location request timed out. Please enable Location/GPS, move to an area with a better signal and try again.";
                        break;

                    default:
                        errorMessage =
                            "Unable to access your location. Please enable Location/GPS and try again.";
                }

                reject(new Error(errorMessage));
            },

            {
                enableHighAccuracy: true,
                timeout: 60000,
                maximumAge: 0
            }
        );
    });
}

// ------------------------------------------
// Display location after successful GPS check
// ------------------------------------------

function displayLocation(location) {

    verifiedLocation = location;

    updateGPSStatus(
        "GPS location obtained successfully. Accuracy: " +
        Math.round(location.accuracy) +
        " metres.",
        true
    );

    if (mapLink) {
        mapLink.href =
            "https://www.google.com/maps?q=" +
            location.latitude +
            "," +
            location.longitude;

        mapLink.textContent = "View my location";
        mapLink.style.display = "inline-block";
        mapLink.target = "_blank";
        mapLink.rel = "noopener noreferrer";
    }

    if (mapContainer) {
        mapContainer.style.display = "block";
    }
}

// ------------------------------------------
// GPS button
// ------------------------------------------

if (gpsButton) {

    gpsButton.addEventListener("click", async () => {

        gpsButton.disabled = true;
        gpsButton.textContent = "Checking GPS...";

        updateGPSStatus("Getting your location...");

        try {

            const location = await requestGPS();

            displayLocation(location);

        } catch (error) {

            verifiedLocation = null;

            updateGPSStatus(error.message);

            showGPSPopup(error.message);

        } finally {

            gpsButton.disabled = false;
            gpsButton.textContent = "Check GPS Location";
        }
    });
}

// ------------------------------------------
// Registration form submission
// ------------------------------------------

if (form) {

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        clearMessage();

        // Honeypot field for basic bot protection
        if (getValue("website")) {
            return;
        }

        // Explicit location consent is required
        if (!isChecked("gpsConsent")) {

            showGPSPopup(
                "Please read the location notice and give permission by selecting the GPS consent checkbox."
            );

            return;
        }

        // Required data consent
        if (!isChecked("dataConsent")) {
            showMessage("Please provide your data consent.");
            return;
        }

        // Guardian consent
        if (!isChecked("guardianConsent")) {
            showMessage("Please provide guardian consent.");
            return;
        }

        // Obtain a fresh location for this registration
        submitButton.disabled = true;
        submitButton.textContent = "Checking GPS...";

        let location;

        try {

            updateGPSStatus("Checking your current location...");

            location = await requestGPS();

            displayLocation(location);

        } catch (error) {

            verifiedLocation = null;

            updateGPSStatus(error.message);

            showGPSPopup(error.message);

            submitButton.disabled = false;
            submitButton.textContent = "Submit Registration";

            return;
        }

        // Prepare registration data
        const payload = {

            schemeName: getValue("schemeName"),

            guardianName: getValue("guardianName"),

            phone: getValue("phone"),

            ageGroup: getValue("ageGroup"),

            gender: getValue("gender"),

            district: getValue("district"),

            address: getValue("address"),

            education: getValue("education"),

            dataConsent: true,

            guardianConsent: true,

            gpsConsent: true,

            location: location
        };

        try {

            submitButton.textContent = "Submitting Registration...";

            const response = await fetch(API_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(payload)
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message ||
                    "Registration failed. Please try again."
                );
            }

            showMessage(
                "Registration submitted successfully! Registration ID: " +
                result.registrationId,
                "success"
            );

            form.reset();

            verifiedLocation = null;

            updateGPSStatus("GPS location not checked.");

            if (mapContainer) {
                mapContainer.style.display = "none";
            }

            if (mapLink) {
                mapLink.removeAttribute("href");
                mapLink.textContent = "";
            }

        } catch (error) {

            console.error("Registration error:", error);

            showMessage(
                error.message ||
                "Server error. Please try again later."
            );

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Submit Registration";
        }
    });
}
