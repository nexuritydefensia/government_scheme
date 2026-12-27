
"use strict";

// ==========================================
// Welfare Information Enquiry Center
// Frontend Registration + Mandatory GPS
// ==========================================

const API_URL =
    "https://government-scheme-worker.nexuritydefensia.workers.dev/api/register";

const form = document.getElementById("registrationFormElement");

const gpsButton = document.getElementById("gpsButton");
const gpsStatus = document.getElementById("gpsStatus");

const mapContainer = document.getElementById("mapContainer");
const mapLink = document.getElementById("mapLink");

const submitButton = document.getElementById("submitButton");
const message = document.getElementById("message");


// ==========================================
// INPUT HELPERS
// ==========================================

function getValue(id) {

    const element = document.getElementById(id);

    return element ? element.value.trim() : "";
}


function isChecked(id) {

    const element = document.getElementById(id);

    return element ? element.checked : false;
}


// ==========================================
// MESSAGE DISPLAY
// ==========================================

function showMessage(text, type = "error") {

    if (!message) return;

    message.textContent = text;

    message.style.display = "block";

    message.style.background =
        type === "success" ? "#e8f7e8" : "#ffeaea";

    message.style.color =
        type === "success" ? "#176b25" : "#b00020";
}


function clearMessage() {

    if (!message) return;

    message.textContent = "";

    message.style.display = "none";
}


// ==========================================
// GPS STATUS
// ==========================================

function updateGPSStatus(text, success = false) {

    if (!gpsStatus) return;

    gpsStatus.textContent = text;

    gpsStatus.style.color =
        success ? "green" : "red";
}


// ==========================================
// GPS POPUP
// ==========================================

function showGPSPopup(errorMessage) {

    alert(
        "GPS LOCATION REQUIRED\n\n" +
        errorMessage +
        "\n\nPlease follow these steps:\n" +
        "1. Turn ON Location on your device.\n" +
        "2. Allow location permission for your browser.\n" +
        "3. Return to this website.\n" +
        "4. Try again.\n\n" +
        "Registration cannot continue without valid location."
    );
}


// ==========================================
// REQUEST GPS LOCATION
// ==========================================

function requestGPS() {

    return new Promise((resolve, reject) => {

        if (!window.isSecureContext) {

            reject(
                new Error(
                    "Please open this website using HTTPS."
                )
            );

            return;
        }


        if (!navigator.geolocation) {

            reject(
                new Error(
                    "Your browser does not support location services."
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

                    latitude: latitude,

                    longitude: longitude,

                    accuracy: accuracy

                });

            },


            (error) => {

                let errorMessage;


                switch (error.code) {

                    case error.PERMISSION_DENIED:

                        errorMessage =
                            "Location permission was denied. Open your browser site settings and allow Location permission.";

                        break;


                    case error.POSITION_UNAVAILABLE:

                        errorMessage =
                            "Your device location is unavailable. Please turn ON Location and check your device settings.";

                        break;


                    case error.TIMEOUT:

                        errorMessage =
                            "Location request timed out. Please enable Location, check your signal and try again.";

                        break;


                    default:

                        errorMessage =
                            "Unable to access your location. Please enable Location and try again.";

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


// ==========================================
// DISPLAY LOCATION
// ==========================================

function displayLocation(location) {

    updateGPSStatus(

        "Location obtained successfully. Accuracy: " +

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

    }


    if (mapContainer) {

        mapContainer.hidden = false;

        mapContainer.style.display = "block";

    }

}


// ==========================================
// RESET LOCATION DISPLAY
// ==========================================

function resetLocationDisplay() {

    updateGPSStatus("GPS location not checked.");

    if (mapContainer) {

        mapContainer.hidden = true;

        mapContainer.style.display = "none";

    }

    if (mapLink) {

        mapLink.removeAttribute("href");

        mapLink.textContent = "";

    }

}


// ==========================================
// GPS BUTTON
// ==========================================

if (gpsButton) {

    gpsButton.addEventListener("click", async () => {

        if (!isChecked("gpsConsent")) {

            showGPSPopup(
                "Please select the GPS consent checkbox before checking your location."
            );

            return;
        }


        gpsButton.disabled = true;

        gpsButton.textContent = "Checking GPS...";

        updateGPSStatus("Getting your current location...");


        try {

            const location = await requestGPS();

            displayLocation(location);

        } catch (error) {

            resetLocationDisplay();

            updateGPSStatus(error.message);

            showGPSPopup(error.message);

        } finally {

            gpsButton.disabled = false;

            gpsButton.textContent = "Check GPS Location";

        }

    });

}


// ==========================================
// REGISTRATION FORM SUBMISSION
// ==========================================

if (form) {

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        clearMessage();


        // Basic bot protection

        if (getValue("website")) {

            return;
        }


        // Validate form fields

        if (!form.checkValidity()) {

            form.reportValidity();

            return;
        }


        // GPS consent validation

        if (!isChecked("gpsConsent")) {

            showGPSPopup(
                "Please provide explicit permission to collect your location."
            );

            return;
        }


        // Data consent validation

        if (!isChecked("dataConsent")) {

            showMessage(
                "Please provide your data consent."
            );

            return;
        }


        // Guardian consent validation

        if (!isChecked("guardianConsent")) {

            showMessage(
                "Please confirm applicant or guardian consent."
            );

            return;
        }


        submitButton.disabled = true;

        submitButton.textContent = "Checking GPS...";


        let location;


        // Obtain fresh location before registration

        try {

            updateGPSStatus(
                "Checking your current location..."
            );

            location = await requestGPS();

            displayLocation(location);

        } catch (error) {

            resetLocationDisplay();

            updateGPSStatus(error.message);

            showGPSPopup(error.message);

            submitButton.disabled = false;

            submitButton.textContent =
                "விசாரணையைச் சமர்ப்பிக்கவும்";

            return;
        }


        // Registration payload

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

            submitButton.textContent =
                "Submitting Registration...";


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


            // Registration success

            showMessage(

                "Registration submitted successfully! Registration ID: " +

                result.registrationId,

                "success"

            );


            // Reset form

            form.reset();

            resetLocationDisplay();


        } catch (error) {

            console.error(
                "Registration error:",
                error
            );

            showMessage(

                error.message ||

                "Server error. Please try again later."

            );

        } finally {

            submitButton.disabled = false;

            submitButton.textContent =
                "விசாரணையைச் சமர்ப்பிக்கவும்";

        }

    });

} else {

    console.error(
        "Registration form not found. Check registrationFormElement ID."
    );

}
