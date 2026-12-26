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
// GPS LOCATION
// =====================================

function requestGPS() {
  return new Promise((resolve, reject) => {

    if (!navigator.geolocation) {
      reject(new Error("இந்த browser இருப்பிட வசதியை ஆதரிக்கவில்லை."));
      return;
    }

    gpsStatus.textContent =
      "Browser இருப்பிட அனுமதியைக் கேட்கிறது...";

    navigator.geolocation.getCurrentPosition(

      (position) => {

        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        };

        resolve(location);
      },

      (error) => {

        const errors = {
          1: "இருப்பிட அனுமதி மறுக்கப்பட்டது. Browser settings-ல் அனுமதி வழங்கவும்.",
          2: "உங்கள் இருப்பிடத்தைக் கண்டறிய முடியவில்லை.",
          3: "இருப்பிடக் கோரிக்கையின் நேரம் முடிந்தது. மீண்டும் முயற்சிக்கவும்."
        };

        reject(new Error(
          errors[error.code] || "இருப்பிடத்தைப் பெறுவதில் பிழை ஏற்பட்டது."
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
// FORM SUBMISSION
// =====================================

form.addEventListener("submit", async (event) => {

  event.preventDefault();

  message.textContent = "";
  message.style.color = "red";

  if (!form.reportValidity()) {
    return;
  }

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
  // GPS REQUEST ON SUBMIT CLICK
  // ===================================

  gpsLocation = null;

  if (gpsConsent.checked) {

    submitButton.disabled = true;
    submitButton.textContent = "இருப்பிட அனுமதி பெறப்படுகிறது...";

    try {

      // Browser permission prompt is triggered here.
      gpsLocation = await requestGPS();

      gpsStatus.textContent =
        `இருப்பிடம் பெறப்பட்டது. துல்லியம்: ${Math.round(gpsLocation.accuracy)} மீட்டர்.`;

      mapLink.href =
        `https://www.google.com/maps?q=${gpsLocation.latitude},${gpsLocation.longitude}`;

      mapContainer.hidden = false;

    } catch (error) {

      gpsStatus.textContent = error.message;

      message.textContent =
        "GPS இருப்பிடத்தைப் பெற முடியவில்லை. இருப்பிட அனுமதியைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும் அல்லது GPS ஒப்புதலை நீக்கி இருப்பிடமின்றி தொடரவும்.";

      submitButton.disabled = false;
      submitButton.textContent =
        "விசாரணை விவரங்களைச் சமர்ப்பிக்கவும்";

      return;
    }

  } else {

    gpsStatus.textContent =
      "GPS இருப்பிடம் பகிரப்படவில்லை.";

    mapContainer.hidden = true;
  }

  // ===================================
  // PAYLOAD
  // ===================================

  const payload = {
    guardianName,
    phone,
    ageGroup,
    gender,
    district,
    address,
    education,

    dataConsent,
    guardianConsent,

    gpsConsent: gpsConsent.checked,
    location: gpsLocation
  };

  // ===================================
  // SUBMIT TO CLOUDFLARE WORKER
  // ===================================

  submitButton.disabled = true;
  submitButton.textContent = "விசாரணை சமர்ப்பிக்கப்படுகிறது...";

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

    message.style.color = "green";

    message.textContent =
      `விசாரணை வெற்றிகரமாகப் பதிவு செய்யப்பட்டது. பதிவு எண்: ${result.registrationId}`;

    form.reset();

    gpsLocation = null;
    mapContainer.hidden = true;

    gpsStatus.textContent =
      "இருப்பிட அனுமதி கோரப்படவில்லை.";

  } catch (error) {

    console.error("Registration error:", error);

    message.style.color = "red";
    message.textContent =
      error.message || "சர்வர் பிழை. பின்னர் முயற்சிக்கவும்.";

  } finally {

    submitButton.disabled = false;

    submitButton.textContent =
      "விசாரணை விவரங்களைச் சமர்ப்பிக்கவும்";
  }

});
