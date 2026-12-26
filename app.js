"use strict";

// =====================================
// CONFIGURATION
// =====================================

const API_URL =
  "https://government-scheme-worker.nexuritydefensia.workers.dev/api/register";

const form = document.getElementById("registrationFormElement");
const submitButton = document.getElementById("submitButton");
const message = document.getElementById("message");

const gpsStatus = document.getElementById("gpsStatus");
const mapContainer = document.getElementById("mapContainer");
const mapLink = document.getElementById("mapLink");

let gpsLocation = null;

// =====================================
// MAKE APPLICANT DETAILS OPTIONAL
// =====================================

[
  "guardianName",
  "phone",
  "ageGroup",
  "gender",
  "district",
  "address",
  "education"
].forEach((id) => {

  const element = document.getElementById(id);

  if (element) {
    element.required = false;
  }

});

// =====================================
// GET GPS LOCATION
// =====================================

function requestGPS() {

  return new Promise((resolve, reject) => {

    if (!navigator.geolocation) {
      reject(new Error("GPS is not supported by this browser."));
      return;
    }

    if (gpsStatus) {
      gpsStatus.textContent = "Requesting location permission...";
    }

    navigator.geolocation.getCurrentPosition(

      (position) => {

        gpsLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        };

        if (gpsStatus) {
          gpsStatus.textContent = "Location received successfully.";
        }

        if (mapLink && mapContainer) {

          mapLink.href =
            `https://www.google.com/maps?q=${gpsLocation.latitude},${gpsLocation.longitude}`;

          mapContainer.hidden = false;
        }

        resolve(gpsLocation);

      },

      (error) => {

        gpsLocation = null;

        if (mapContainer) {
          mapContainer.hidden = true;
        }

        let errorMessage;

        switch (error.code) {

          case 1:
            errorMessage = "Location permission was denied.";
            break;

          case 2:
            errorMessage = "Device location is unavailable.";
            break;

          case 3:
            errorMessage = "Location request timed out.";
            break;

          default:
            errorMessage = "Unable to obtain location.";
        }

        if (gpsStatus) {
          gpsStatus.textContent = errorMessage;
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

// =====================================
// FORM SUBMISSION
// =====================================

form.addEventListener("submit", async (event) => {

  event.preventDefault();

  message.textContent = "";
  message.style.color = "red";

  // ===================================
  // REQUIRED CONSENTS
  // ===================================

  const dataConsent =
    document.getElementById("dataConsent").checked;

  const guardianConsent =
    document.getElementById("guardianConsent").checked;

  if (!dataConsent) {

    message.textContent =
      "Please agree to the use of your information.";

    return;
  }

  if (!guardianConsent) {

    message.textContent =
      "Please confirm the applicant or parent/guardian declaration.";

    return;
  }

  // ===================================
  // COLLECT APPLICANT INFORMATION
  // ALL PROFILE FIELDS ARE OPTIONAL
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

  // Validate phone only if supplied.
  if (phone && !/^[6-9][0-9]{9}$/.test(phone)) {

    message.textContent =
      "Please enter a valid 10-digit mobile number.";

    return;
  }

  // ===================================
  // GPS REQUEST ON SUBMIT
  // ===================================

  gpsLocation = null;

  submitButton.disabled = true;

  submitButton.textContent =
    "Checking location...";

  let gpsMessage = "";

  try {

    // This call is made directly from the Submit click.
    // Browser controls the permission popup.

    await requestGPS();

    gpsMessage = "Location shared successfully.";

  } catch (error) {

    console.log("GPS unavailable:", error.message);

    // GPS is optional.
    // Continue registration without coordinates.

    gpsLocation = null;

    gpsMessage = "Registration submitted without GPS.";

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

    gpsConsent: gpsLocation !== null,
    location: gpsLocation

  };

  // ===================================
  // SEND TO CLOUDFLARE WORKER
  // ===================================

  submitButton.textContent =
    "Submitting inquiry...";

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
        result.error || "Unable to submit your inquiry."
      );

    }

    // =================================
    // SUCCESS
    // =================================

    message.style.color = "green";

    message.textContent =
      `Inquiry submitted successfully. Registration ID: ${result.registrationId}. ${gpsMessage}`;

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
      error.message || "Server error. Please try again.";

  } finally {

    submitButton.disabled = false;

    submitButton.textContent =
      "Submit Inquiry";

  }

});
