"use strict";

const API_URL =
  "https://government-scheme-worker.nexuritydefensia.workers.dev/api/register";

const form = document.getElementById("registrationFormElement");
const submitButton = document.getElementById("submitButton");
const message = document.getElementById("message");

const gpsConsent = document.getElementById("gpsConsent");
const gpsStatus = document.getElementById("gpsStatus");
const mapContainer = document.getElementById("mapContainer");
const mapLink = document.getElementById("mapLink");

let gpsLocation = null;

// =====================================
// REQUEST GPS
// =====================================

function requestGPS() {

  return new Promise((resolve) => {

    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(

      (position) => {

        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        });

      },

      (error) => {

        console.log("GPS unavailable:", error.message);

        // Continue without GPS.
        resolve(null);

      },

      {
        enableHighAccuracy: true,
        timeout: 60000,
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

  // ===================================
  // GET FORM DATA
  // ===================================

  const schemeName =
    document.getElementById("schemeName").value;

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

  if (!schemeName) {
    message.textContent = "திட்டத்தைத் தேர்வு செய்யவும்.";
    return;
  }

  if (phone && !/^[6-9][0-9]{9}$/.test(phone)) {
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
  // SUBMIT BUTTON
  // ===================================

  submitButton.disabled = true;

  // ===================================
  // GPS OPTIONAL
  // ===================================

  gpsLocation = null;

  if (gpsConsent && gpsConsent.checked) {

    submitButton.textContent =
      "இருப்பிடத்தைப் பெறுகிறோம்...";

    gpsLocation = await requestGPS();

  }

  // ===================================
  // PAYLOAD
  // ===================================

  const payload = {

    schemeName,
    guardianName,
    phone,
    ageGroup,
    gender,
    district,
    address,
    education,

    dataConsent: true,
    guardianConsent: true,

    gpsConsent: gpsLocation !== null,
    location: gpsLocation

  };

  // ===================================
  // SEND TO WORKER
  // ===================================

  submitButton.textContent =
    "விவரங்கள் சேமிக்கப்படுகின்றன...";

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
        result.error || "பதிவு செய்ய முடியவில்லை."
      );

    }

    // =================================
    // SUCCESS
    // =================================

    message.style.color = "green";

    message.textContent =
      `விவரங்கள் வெற்றிகரமாகச் சேமிக்கப்பட்டன. பதிவு எண்: ${result.registrationId}`;

    form.reset();

    gpsLocation = null;

    if (gpsStatus) {
      gpsStatus.textContent = "";
    }

    if (mapContainer) {
      mapContainer.hidden = true;
    }

  } catch (error) {

    console.error("Registration error:", error);

    message.style.color = "red";

    message.textContent =
      error.message || "சர்வர் பிழை. மீண்டும் முயற்சிக்கவும்.";

  } finally {

    submitButton.disabled = false;

    submitButton.textContent =
      "விசாரணையைச் சமர்ப்பிக்கவும்";

  }

});
