import http from "node:http";
import { validateEnv, env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { createApp } from "./app.js";
import { logger } from "./config/logger.js";

validateEnv();

async function start() {
  await connectDatabase(env.mongoUri);
  const app = createApp();
  const server = http.createServer(app);
  server.listen(env.port, () => {
    logger.info("My Bank API started", { port: env.port });
  });

  const shutdown = async (signal) => {
    logger.info("Shutting down", { signal });
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error) => {
  logger.error("Unable to start My Bank API", { message: error.message });
  process.exit(1);
});
