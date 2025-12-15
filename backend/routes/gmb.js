import axios from "axios";
import { pool } from "./db.js";

export default async function gmbRoutes(app) {
  app.post("/gbp/sync", async (req, reply) => {
    try {
      console.log("🔄 GBP sync started");

      // 1️⃣ Load token from DB
      const [rows] = await pool.execute(
        "SELECT access_token FROM gmb_accounts ORDER BY id DESC LIMIT 1"
      );

      if (!rows.length) {
        return reply.code(401).send({ error: "Not authenticated" });
      }

      const accessToken = rows[0].access_token;
      console.log("🔑 Access token loaded from DB");

      // 2️⃣ Get accounts
      const accountsRes = await axios.get(
        "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      const accounts = accountsRes.data.accounts || [];
      console.log(`✅ Found ${accounts.length} GBP accounts`);

      // 3️⃣ Loop accounts → fetch locations
      for (const account of accounts) {
        const accountName = account.name; // e.g. accounts/123456789

        const locationsRes = await axios.get(
          `https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },

            // ✅ THIS IS THE CRITICAL FIX
            params: {
              readMask: "name,title,storefrontAddress",
            },

            // ✅ REQUIRED so Google receives read_mask correctly
            paramsSerializer: {
              indexes: null,
            },
          }
        );

        const locations = locationsRes.data.locations || [];
        console.log(`📍 Found ${locations.length} locations`);

        // 4️⃣ Save locations to DB
        for (const loc of locations) {
          await pool.execute(
            `
            INSERT INTO gmb_locations
              (location_id, account_id, name, address)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
              name = VALUES(name),
              address = VALUES(address)
            `,
            [
              loc.name, // location_id
              accountName,
              loc.title || null,
              loc.storefrontAddress
                ? JSON.stringify(loc.storefrontAddress)
                : null,
            ]
          );
        }
      }

      console.log("✅ GBP sync completed");
      reply.send({ success: true });
    } catch (err) {
      console.error("❌ GBP SYNC ERROR", err.response?.data || err.message);
      reply.code(500).send({
        error: "GBP sync failed",
        details: err.response?.data || err.message,
      });
    }
  });
}
