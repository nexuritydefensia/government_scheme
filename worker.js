
function jsonResponse(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {

    const allowedOrigin = env.ALLOWED_ORIGIN;

    const origin = request.headers.get("Origin");

    if (!allowedOrigin || origin !== allowedOrigin) {
      return new Response("Forbidden", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": allowedOrigin,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Vary": "Origin"
        }
      });
    }

    if (request.method !== "POST" ||
        new URL(request.url).pathname !== "/api/register") {
      return jsonResponse(
        { error: "Invalid API endpoint" },
        404,
        allowedOrigin
      );
    }

    try {

      const data = await request.json();

      const {
        guardianName,
        phone,
        district,
        address,
        education,
        dataConsent,
        guardianConsent,
        gpsConsent,
        location
      } = data;

      if (
        typeof guardianName !== "string" ||
        guardianName.trim().length < 2 ||
        guardianName.length > 80 ||
        typeof phone !== "string" ||
        !/^[6-9][0-9]{9}$/.test(phone) ||
        typeof district !== "string" ||
        district.length > 50 ||
        typeof address !== "string" ||
        address.trim().length < 5 ||
        address.length > 500 ||
        typeof education !== "string" ||
        education.length > 60 ||
        dataConsent !== true ||
        guardianConsent !== true
      ) {
        return jsonResponse(
          { error: "தயவுசெய்து சரியான விவரங்களை உள்ளிடவும்." },
          400,
          allowedOrigin
        );
      }

      let latitude = null;
      let longitude = null;
      let accuracy = null;

      if (gpsConsent === true) {

        if (!location ||
            typeof location.latitude !== "number" ||
            typeof location.longitude !== "number" ||
            typeof location.accuracy !== "number" ||
            !Number.isFinite(location.latitude) ||
            !Number.isFinite(location.longitude) ||
            !Number.isFinite(location.accuracy) ||
            location.latitude < -90 ||
            location.latitude > 90 ||
            location.longitude < -180 ||
            location.longitude > 180 ||
            location.accuracy < 0 ||
            location.accuracy > 100000) {

          return jsonResponse(
            { error: "சரியான GPS இருப்பிட விவரங்களை வழங்கவும்." },
            400,
            allowedOrigin
          );
        }

        latitude = location.latitude;
        longitude = location.longitude;
        accuracy = location.accuracy;

      } else if (gpsConsent !== false) {

        return jsonResponse(
          { error: "GPS ஒப்புதல் விவரம் தவறானது." },
          400,
          allowedOrigin
        );
      }

      const result = await env.DB.prepare(`
        INSERT INTO registrations (
          guardian_name,
          phone,
          district,
          address,
          education,
          data_consent,
          guardian_consent,
          gps_consent,
          latitude,
          longitude,
          accuracy
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        guardianName.trim(),
        phone,
        district,
        address.trim(),
        education,
        1,
        1,
        gpsConsent ? 1 : 0,
        latitude,
        longitude,
        accuracy
      ).run();

      return jsonResponse({
        success: true,
        registrationId: result.meta.last_row_id,
        message: "Registration successful"
      }, 201, allowedOrigin);

    } catch (error) {

      return jsonResponse({
        error: "சர்வர் பிழை. பின்னர் முயற்சிக்கவும்."
      }, 500, allowedOrigin);

    }
  }
};
