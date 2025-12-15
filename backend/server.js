import Fastify from "fastify";
import cors from "@fastify/cors";
import dotenv from "dotenv";

import { pool } from "./routes/db.js";
import { loadTokens } from "./routes/loadTokens.js";
import authRoutes from "./routes/auth.js";
import gmbRoutes from "./routes/gmb.js";

dotenv.config();

const app = Fastify({ logger: true });
await app.register(cors);

// shared state
app.decorate("gmb", {
  accessToken: null,
  refreshToken: null,
  expiresAt: null,
  db: pool,
});

// load tokens BEFORE routes
await loadTokens(app);

// routes
await app.register(authRoutes);
await app.register(gmbRoutes);

app.listen({ port: 3001 }, () => {
  console.log("Backend running on http://localhost:3001");
});
