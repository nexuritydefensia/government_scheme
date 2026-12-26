
"use strict";

// =====================================
// CONFIGURATION
// =====================================

const API_URL =
  "https://government-scheme-worker.nexuritydefensia.workers.dev";

let gpsLocation = null;

// =====================================
// HTML ELEMENTS
// =====================================

const gpsButton = document.getElementById("gpsButton");
const gpsStatus = document.getElementById("gpsStatus");
const mapContainer = document.getElementById("mapContainer");
const mapLink = document.getElementById("mapLink");

const form = document.getElementById("registrationFormElement");
const message = document.getElementById("message");
const submitButton = document.getElementById("submitButton");

// =====================================
// CHECK HTML ELEMENTS
// =====================================

if (
  !gpsButton ||
  !gpsStatus ||
  !mapContainer ||
  !mapLink ||
  !form ||
  !message ||
  !submitButton
) {
  console.error("Required HTML elements are missing. Check your HTML IDs.");
}

// =====================================
// GPS LOCATION
// =====================================

gpsButton?.addEventListener("click", () => {

  if (!navigator.geolocation) {
    gpsStatus.textContent =
      "உங்கள் browser GPS வசதியை ஆதரிக்கவில்லை.";
    return;
  }

  gpsButton.disabled = true;

  gpsStatus.textContent =
    "உங்கள் அனுமதியுடன் இருப்பிடத்தைப் பெறுகிறோம்...";

  navigator.geolocation.getCurrentPosition(

    (position) => {

      gpsLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
      };

      gpsStatus.textContent =
        `இருப்பிடம் பெறப்பட்டது. துல்லியம் சுமார் ${
          Math.round(gpsLocation.accuracy)
        } மீட்டர்.`;

      mapLink.href =
        `https://www.google.com/maps?q=${gpsLocation.latitude},${gpsLocation.longitude}`;

      mapContainer.hidden = false;

      gpsButton.disabled = false;
      gpsButton.textContent = "இருப்பிடத்தை மீண்டும் பெறவும்";

    },

    (error) => {

      gpsLocation = null;

      gpsButton.disabled = false;

      const errors = {
        1: "GPS அனுமதி மறுக்கப்பட்டது.",
        2: "இருப்பிடத்தைக் கண்டறிய முடியவில்லை.",
        3: "GPS கோரிக்கையின் நேரம் முடிந்தது."
      };

      gpsStatus.textContent =
        errors[error.code] || "GPS பிழை ஏற்பட்டது.";

    },

    {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0
    }

  );

});

// =====================================
// FORM SUBMISSION
// =====================================

form?.addEventListener("submit", async (event) => {

  event.preventDefault();

  message.textContent = "";
  message.style.color = "red";

  // -----------------------------------
  // GET FORM VALUES
  // -----------------------------------

  const guardianName =
    document.getElementById("guardianName")?.value.trim();

  const phone =
    document.getElementById("phone")?.value.trim();

  const district =
    document.getElementById("district")?.value;

  const address =
    document.getElementById("address")?.value.trim();

  const education =
    document.getElementById("education")?.value;

  const dataConsent =
    document.getElementById("dataConsent")?.checked;

  const guardianConsent =
    document.getElementById("guardianConsent")?.checked;

  const gpsConsent =
    document.getElementById("gpsConsent")?.checked || false;

  // -----------------------------------
  // BASIC VALIDATION
  // -----------------------------------

  if (
    !guardianName ||
    !phone ||
    !district ||
    !address ||
    !education
  ) {

    message.textContent =
      "அனைத்து விவரங்களையும் நிரப்பவும்.";

    return;
  }

  if (!/^[6-9][0-9]{9}$/.test(phone)) {

    message.textContent =
      "சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும்.";

    return;
  }

  if (!dataConsent || !guardianConsent) {

    message.textContent =
      "தேவையான ஒப்புதல்களை வழங்கவும்.";

    return;
  }

  // -----------------------------------
  // GPS CONSENT VALIDATION
  // -----------------------------------

  if (gpsConsent && !gpsLocation) {

    message.textContent =
      "GPS இருப்பிடத்தைப் பெறவும் அல்லது GPS ஒப்புதலைத் தேர்வு நீக்கவும்.";

    return;
  }

  // -----------------------------------
  // CREATE PAYLOAD
  // -----------------------------------

  const payload = {

    guardianName,
    phone,
    district,
    address,
    education,

    dataConsent: true,
    guardianConsent: true,

    gpsConsent,

    location: gpsConsent ? gpsLocation : null

  };

  // -----------------------------------
  // SUBMIT BUTTON
  // -----------------------------------

  submitButton.disabled = true;

  submitButton.textContent =
    "பதிவு செய்யப்படுகிறது...";

  try {

    // ---------------------------------
    // API REQUEST
    // ---------------------------------

    const response = await fetch(
      `${API_URL}/api/register`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify(payload)

      }
    );

    // ---------------------------------
    // READ SERVER RESPONSE
    // ---------------------------------

    const result = await response.json();

    if (!response.ok) {

      throw new Error(
        result.error || "பதிவு தோல்வியடைந்தது."
      );

    }

    // ---------------------------------
    // SUCCESS
    // ---------------------------------

    message.style.color = "green";

    message.textContent =
      `உங்கள் விசாரணை வெற்றிகரமாகப் பதிவு செய்யப்பட்டது. பதிவு எண்: ${result.registrationId}`;

    // ---------------------------------
    // RESET FORM
    // ---------------------------------

    form.reset();

    gpsLocation = null;

    gpsStatus.textContent =
      "இருப்பிடம் இன்னும் பகிரப்படவில்லை.";

    mapContainer.hidden = true;

    gpsButton.textContent =
      "இருப்பிடத்தைப் பகிரவும்";

  }

  catch (error) {

    console.error("Registration Error:", error);

    message.style.color = "red";

    message.textContent =
      error.message ||
      "சர்வர் பிழை. மீண்டும் முயற்சிக்கவும்.";

  }

  finally {

    submitButton.disabled = false;

    submitButton.textContent =
      "விண்ணப்ப விவரங்களைச் சமர்ப்பிக்கவும்";

  }

});

