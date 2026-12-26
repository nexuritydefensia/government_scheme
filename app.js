
"use strict";

// =====================================
// CONFIGURATION
// =====================================

const API_URL =
  "https://government-scheme-worker.nexuritydefensia.workers.dev";

let gpsLocation = null;

const form = document.getElementById("registrationFormElement");
const gpsButton = document.getElementById("gpsButton");
const gpsStatus = document.getElementById("gpsStatus");
const mapContainer = document.getElementById("mapContainer");
const mapLink = document.getElementById("mapLink");
const message = document.getElementById("message");
const submitButton = document.getElementById("submitButton");

const gpsConsent = document.getElementById("gpsConsent");

// =====================================
// GPS LOCATION
// =====================================

function requestGPS() {

  if (!navigator.geolocation) {
    gpsStatus.textContent = "இந்த browser GPS வசதியை ஆதரிக்கவில்லை.";
    return;
  }

  gpsButton.disabled = true;
  gpsStatus.textContent =
    "உங்கள் அனுமதியுடன் GPS இருப்பிடத்தைப் பெறுகிறோம்...";

  navigator.geolocation.getCurrentPosition(

    (position) => {

      gpsLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
      };

      gpsStatus.textContent =
        `GPS இருப்பிடம் பெறப்பட்டது. துல்லியம்: ${Math.round(gpsLocation.accuracy)} மீட்டர்.`;

      mapLink.href =
        `https://www.google.com/maps?q=${gpsLocation.latitude},${gpsLocation.longitude}`;

      mapContainer.hidden = false;

      gpsConsent.checked = true;

      gpsButton.disabled = false;
      gpsButton.textContent = "இருப்பிடத்தை மீண்டும் பெறவும்";

    },

    (error) => {

      gpsLocation = null;
      gpsConsent.checked = false;

      const errors = {
        1: "GPS அனுமதி மறுக்கப்பட்டது. Browser settings-ல் அனுமதி வழங்கவும்.",
        2: "இருப்பிடத்தைக் கண்டறிய முடியவில்லை.",
        3: "GPS கோரிக்கையின் நேரம் முடிந்தது. மீண்டும் முயற்சிக்கவும்."
      };

      gpsStatus.textContent =
        errors[error.code] || "GPS பிழை ஏற்பட்டது.";

      gpsButton.disabled = false;

    },

    {
      enableHighAccuracy: true,
      timeout: 60000,
      maximumAge: 0
    }

  );
}

gpsButton.addEventListener("click", requestGPS);

// =====================================
// FORM SUBMISSION
// =====================================

form.addEventListener("submit", async (event) => {

  event.preventDefault();

  message.textContent = "";

  // -----------------------------------
  // REQUIRE EXPLICIT GPS SHARING
  // -----------------------------------

  if (!gpsConsent.checked || !gpsLocation) {

    message.style.color = "red";

    message.textContent =
      "இந்த விசாரணைப் படிவத்தில் தொடர GPS இருப்பிடத்தைப் பகிர வேண்டும். முதலில் GPS பொத்தானை அழுத்தி அனுமதி வழங்கவும்.";

    gpsStatus.textContent =
      "GPS இருப்பிட அனுமதி இன்னும் பெறப்படவில்லை.";

    gpsButton.focus();

    return;
  }

  // -----------------------------------
  // GET FORM VALUES
  // -----------------------------------

  const guardianName =
    document.getElementById("guardianName").value.trim();

  const phone =
    document.getElementById("phone").value.trim();

  const district =
    document.getElementById("district").value;

  const address =
    document.getElementById("address").value.trim();

  const education =
    document.getElementById("education").value;

  const dataConsent =
    document.getElementById("dataConsent").checked;

  const guardianConsent =
    document.getElementById("guardianConsent").checked;

  // -----------------------------------
  // VALIDATION
  // -----------------------------------

  if (!guardianName || !phone || !district ||
      !address || !education) {

    message.style.color = "red";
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
  // PAYLOAD
  // -----------------------------------

  const payload = {

    guardianName,
    phone,
    district,
    address,
    education,

    dataConsent: true,
    guardianConsent: true,
    gpsConsent: true,

    location: gpsLocation

  };

  // -----------------------------------
  // SUBMIT
  // -----------------------------------

  submitButton.disabled = true;
  gpsButton.disabled = true;

  submitButton.textContent =
    "பதிவு செய்யப்படுகிறது...";

  try {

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

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "பதிவு தோல்வியடைந்தது."
      );
    }

    message.style.color = "green";

    message.textContent =
      `விசாரணை வெற்றிகரமாகப் பதிவு செய்யப்பட்டது. பதிவு எண்: ${result.registrationId}`;

    form.reset();

    gpsLocation = null;

    gpsStatus.textContent =
      "GPS இருப்பிடம் பகிரப்படவில்லை.";

    mapContainer.hidden = true;

    gpsButton.textContent =
      "GPS இருப்பிடத்தைப் பகிரவும்";

  } catch (error) {

    console.error("Registration Error:", error);

    message.style.color = "red";

    message.textContent =
      error.message || "சர்வர் பிழை. மீண்டும் முயற்சிக்கவும்.";

  } finally {

    submitButton.disabled = false;
    gpsButton.disabled = false;

    submitButton.textContent =
      "விண்ணப்ப விவரங்களைச் சமர்ப்பிக்கவும்";

  }

});
