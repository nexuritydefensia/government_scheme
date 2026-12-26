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
// GET GPS LOCATION
// =====================================

function requestGPS() {

  return new Promise((resolve, reject) => {

    if (!navigator.geolocation) {
      reject(new Error("GPS is not supported."));
      return;
    }

    navigator.geolocation.getCurrentPosition(

      (position) => {

        gpsLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        };

        gpsStatus.textContent =
          "இருப்பிடம் பெறப்பட்டது.";

        mapLink.href =
          `https://www.google.com/maps?q=${gpsLocation.latitude},${gpsLocation.longitude}`;

        mapContainer.hidden = false;

        resolve(gpsLocation);

      },

      (error) => {

        gpsLocation = null;

        mapContainer.hidden = true;

        reject(error);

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
  // GPS - OPTIONAL
  // ===================================

  gpsLocation = null;

  if (gpsConsent.checked) {

    submitButton.disabled = true;
    submitButton.textContent = "இருப்பிடத்தைப் பெறுகிறோம்...";

    try {

      await requestGPS();

    } catch (error) {

      gpsLocation = null;

      gpsStatus.textContent =
        "இருப்பிடம் பகிரப்படவில்லை. GPS இல்லாமலும் தொடரலாம்.";

    }

  }


  // ===================================
  // CREATE PAYLOAD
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
  // SUBMIT
  // ===================================

  submitButton.disabled = true;
  submitButton.textContent = "சமர்ப்பிக்கப்படுகிறது...";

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
    gpsStatus.textContent = "";

  } catch (error) {

    console.error(error);

    message.style.color = "red";

    message.textContent =
      error.message || "சர்வர் பிழை. மீண்டும் முயற்சிக்கவும்.";

  } finally {

    submitButton.disabled = false;

    submitButton.textContent =
      "விசாரணையைச் சமர்ப்பிக்கவும்";

  }

});
