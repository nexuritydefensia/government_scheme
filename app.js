
const API_URL = "https://government-scheme-worker.nexuritydefensia.workers.dev";

let gpsLocation = null;

const gpsButton = document.getElementById("gpsButton");
const gpsStatus = document.getElementById("gpsStatus");
const mapContainer = document.getElementById("mapContainer");
const mapLink = document.getElementById("mapLink");
const form = document.getElementById("registrationFormElement");
const message = document.getElementById("message");
const submitButton = document.getElementById("submitButton");

gpsButton.addEventListener("click", () => {

  if (!navigator.geolocation) {
    gpsStatus.textContent = "உங்கள் browser GPS வசதியை ஆதரிக்கவில்லை.";
    return;
  }

  gpsButton.disabled = true;
  gpsStatus.textContent = "உங்கள் அனுமதியுடன் இருப்பிடத்தைப் பெறுகிறோம்...";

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
    },

    (error) => {

      gpsLocation = null;
      gpsButton.disabled = false;

      const errors = {
        1: "GPS அனுமதி மறுக்கப்பட்டது.",
        2: "இருப்பிடத்தைக் கண்டறிய முடியவில்லை.",
        3: "GPS கோரிக்கை நேரம் முடிந்தது."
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

form.addEventListener("submit", async (event) => {

  event.preventDefault();

  message.textContent = "";

  if (document.getElementById("website").value !== "") {
    return;
  }

  if (!document.getElementById("dataConsent").checked ||
      !document.getElementById("guardianConsent").checked) {
    message.textContent = "தேவையான ஒப்புதல்களை வழங்கவும்.";
    return;
  }

  const gpsConsent =
    document.getElementById("gpsConsent").checked;

  if (gpsConsent && !gpsLocation) {
    message.textContent =
      "GPS பகிர்வைத் தேர்ந்தெடுத்துள்ளீர்கள். முதலில் இருப்பிடத்தைப் பெறவும்.";
    return;
  }

  const payload = {
    guardianName: document.getElementById("guardianName").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    district: document.getElementById("district").value,
    address: document.getElementById("address").value.trim(),
    education: document.getElementById("education").value,

    dataConsent: true,
    guardianConsent: true,
    gpsConsent: gpsConsent,

    location: gpsConsent ? gpsLocation : null
  };

  submitButton.disabled = true;
  submitButton.textContent = "பதிவு செய்யப்படுகிறது...";

  try {

    const response = await fetch(`${API_URL}/api/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "பதிவு தோல்வியடைந்தது.");
    }

    message.textContent =
      "உங்கள் விசாரணை வெற்றிகரமாகப் பதிவு செய்யப்பட்டது. பதிவு எண்: " +
      result.registrationId;

    message.style.color = "green";

    form.reset();
    gpsLocation = null;
    gpsStatus.textContent = "இருப்பிடம் இன்னும் பகிரப்படவில்லை.";
    mapContainer.hidden = true;

  } catch (error) {

    message.textContent = error.message ||
      "சர்வர் பிழை. மீண்டும் முயற்சிக்கவும்.";

    message.style.color = "red";

  } finally {

    submitButton.disabled = false;
    submitButton.textContent = "விசாரணையைப் பதிவு செய்யவும்";
  }

});
