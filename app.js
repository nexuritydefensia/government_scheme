"use strict";

// =====================================
// CONFIGURATION
// =====================================

const API_URL =
  "https://government-scheme-worker.nexuritydefensia.workers.dev/api/register";

let gpsLocation = null;

const form = document.getElementById("registrationFormElement");
const gpsConsent = document.getElementById("gpsConsent");
const gpsStatus = document.getElementById("gpsStatus");
const mapContainer = document.getElementById("mapContainer");
const mapLink = document.getElementById("mapLink");
const message = document.getElementById("message");
const submitButton = document.getElementById("submitButton");

// =====================================
// REQUEST GPS LOCATION
// =====================================

function requestGPS() {

  return new Promise((resolve, reject) => {

    if (!navigator.geolocation) {
      reject(new Error(
        "உங்கள் browser GPS வசதியை ஆதரிக்கவில்லை."
      ));
      return;
    }

    gpsStatus.textContent =
      "உங்கள் இருப்பிடத்தைப் பெறுகிறோம்...";

    navigator.geolocation.getCurrentPosition(

      (position) => {

        gpsLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        };

        gpsStatus.textContent =
          `இருப்பிடம் பெறப்பட்டது. துல்லியம்: ${Math.round(gpsLocation.accuracy)} மீட்டர்.`;

        mapLink.href =
          `https://www.google.com/maps?q=${gpsLocation.latitude},${gpsLocation.longitude}`;

        mapContainer.hidden = false;

        resolve(gpsLocation);
      },

      (error) => {

        gpsLocation = null;

        const errors = {
          1: "Location permission denied. Please allow location access in Chrome settings.",
          2: "Unable to detect your location. Check your device location settings.",
          3: "Location request timed out. Please try again."
        };

        reject(new Error(
          errors[error.code] || "Unable to get GPS location."
        ));
      },

      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 0
      }
    );

  });
}

// =====================================
// CHECK GPS PERMISSION
// =====================================

async function checkGPSPermission() {

  try {

    // If browser does not support Permissions API,
    // directly request location.
    if (!navigator.permissions) {
      return await requestGPS();
    }

    const permission = await navigator.permissions.query({
      name: "geolocation"
    });

    console.log("GPS permission:", permission.state);

    // Permission already granted.
    if (permission.state === "granted") {
      return await requestGPS();
    }

    // Permission not decided.
    // Browser may display Allow / Block popup.
    if (permission.state === "prompt") {
      return await requestGPS();
    }

    // Permission previously denied.
    if (permission.state === "denied") {

      throw new Error(
        "Location permission is blocked. Please enable it in Chrome settings."
      );
    }

    throw new Error("Unable to check GPS permission.");

  } catch (error) {

    throw error;

  }
}

// =====================================
// FORM SUBMISSION
// =====================================

form.addEventListener("submit", async (event) => {

  event.preventDefault();

  message.textContent = "";
  message.style.color = "red";

  // Check required HTML fields.
  if (!form.reportValidity()) {
    return;
  }

  // ===================================
  // GET FORM VALUES
  // ===================================

  const guardianName =
    document.getElementById("guardianName").value.trim();

  const phone =
    document.getElementById("phone").value.trim();

  const ageGroup =
    document.getElementById("ageGroup").value;

  const gender =
    document.getElementById("gender").value;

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

  // ===================================
  // VALIDATION
  // ===================================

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

  // ===================================
  // GPS PERMISSION
  // ===================================

  gpsLocation = null;

  if (gpsConsent.checked) {

    submitButton.disabled = true;

    submitButton.textContent =
      "GPS அனுமதி சரிபார்க்கப்படுகிறது...";

    try {

      // Check permission and request fresh coordinates.
      await checkGPSPermission();

    } catch (error) {

      console.error("GPS Error:", error);

      gpsLocation = null;

      mapContainer.hidden = true;

      gpsStatus.textContent = error.message;

      message.textContent =
        "GPS இருப்பிடத்தைப் பெற முடியவில்லை. Browser settings-ல் அனுமதியைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும் அல்லது GPS ஒப்புதலை நீக்கி தொடரவும்.";

      submitButton.disabled = false;

      submitButton.textContent =
        "விசாரணை விவரங்களைச் சமர்ப்பிக்கவும்";

      return;
    }

  } else {

    gpsLocation = null;

    gpsStatus.textContent =
      "GPS இருப்பிடம் பகிரப்படவில்லை.";

    mapContainer.hidden = true;
  }

  // ===================================
  // CREATE PAYLOAD
  // ===================================

  const payload = {

    guardianName,
    phone,
    ageGroup,
    gender,
    district,
    address,
    education,

    dataConsent: true,
    guardianConsent: true,

    gpsConsent: gpsConsent.checked,

    location: gpsLocation

  };

  // ===================================
  // SEND TO CLOUDFLARE WORKER
  // ===================================

  submitButton.disabled = true;

  submitButton.textContent =
    "விசாரணை சமர்ப்பிக்கப்படுகிறது...";

  try {

    const response = await fetch(API_URL, {

      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify(payload)

    });

    const result = await response.json();

    if (!response.ok) {

      throw new Error(
        result.error || "விசாரணையைச் சமர்ப்பிக்க முடியவில்லை."
      );

    }

    // =================================
    // SUCCESS
    // =================================

    message.style.color = "green";

    message.textContent =
      `விசாரணை வெற்றிகரமாகப் பதிவு செய்யப்பட்டது. பதிவு எண்: ${result.registrationId}`;

    form.reset();

    gpsLocation = null;

    mapContainer.hidden = true;

    gpsStatus.textContent =
      "இருப்பிட அனுமதி கோரப்படவில்லை.";

  } catch (error) {

    console.error("Registration Error:", error);

    message.style.color = "red";

    message.textContent =
      error.message || "சர்வர் பிழை. பின்னர் முயற்சிக்கவும்.";

  } finally {

    submitButton.disabled = false;

    submitButton.textContent =
      "விசாரணை விவரங்களைச் சமர்ப்பிக்கவும்";

  }

});
