export async function loadTokens(app) {
    const [rows] = await app.gmb.db.execute(
      `SELECT access_token, refresh_token, token_expiry
       FROM gmb_accounts
       ORDER BY id DESC
       LIMIT 1`
    );
  
    if (rows.length === 0) {
      console.log("⚠️ No tokens found in DB");
      return;
    }
  
    app.gmb.accessToken = rows[0].access_token;
    app.gmb.refreshToken = rows[0].refresh_token;
    app.gmb.expiresAt = new Date(rows[0].token_expiry).getTime();
  
    console.log("🔐 Tokens loaded into memory");
  }
  