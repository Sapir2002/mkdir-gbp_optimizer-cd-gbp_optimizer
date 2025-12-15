console.log("🚨 AUTH.JS FILE LOADED");

import axios from "axios";

export default async function authRoutes(app) {
  // ----------------------------------
  // STEP 1 — START GOOGLE OAUTH
  // ----------------------------------
  app.get("/auth/google", async (req, reply) => {
    console.log("➡️ /auth/google hit");

    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      redirect_uri: process.env.GOOGLE_REDIRECT_URI,
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      scope: [
        "https://www.googleapis.com/auth/business.manage",
        "https://www.googleapis.com/auth/userinfo.email",
        "openid",
      ].join(" "),
    });

    reply.redirect(
      "https://accounts.google.com/o/oauth2/v2/auth?" +
        params.toString()
    );
  });

  // ----------------------------------
  // STEP 2 — GOOGLE OAUTH CALLBACK
  // ----------------------------------
  app.get("/auth/google/callback", async (req, reply) => {
    console.log("🔥 OAuth callback HIT");

    try {
      const { code } = req.query;
      if (!code) {
        return reply.code(400).send({ error: "Missing code" });
      }

      console.log("🔑 Exchanging code for tokens");

      const tokenRes = await axios.post(
        "https://oauth2.googleapis.com/token",
        new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          redirect_uri: process.env.GOOGLE_REDIRECT_URI,
          grant_type: "authorization_code",
          code,
        }).toString(),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
      );

      const { access_token, refresh_token, expires_in } = tokenRes.data;

      console.log("✅ Token response received");

      if (!refresh_token) {
        throw new Error("No refresh token returned");
      }

      console.log("💾 Saving tokens to DB");

      // ✅ USE THE SHARED DB FROM server.js
      await app.gmb.db.execute(
        `INSERT INTO gmb_accounts
         (google_account_id, access_token, refresh_token, token_expiry)
         VALUES (?, ?, ?, ?)`,
        [
          "PRIMARY",
          access_token,
          refresh_token,
          new Date(Date.now() + expires_in * 1000),
        ]
      );

      console.log("✅ Tokens saved to gmb_accounts");

      reply.redirect("http://localhost:5173");
    } catch (err) {
      console.error("❌ FULL OAUTH ERROR");
      console.error(err);

      return reply.code(500).send({
        error: "OAuth failed",
        details: err.message,
      });
    }
  });
}
