const env = require("./config/env");
const db = require("./config/db");
const app = require("./app");

const start = async () => {
  try {
    await db.connect();

    const server = app.listen(env.port, () => {
      console.log(
        `[finbot-backend] listening on http://localhost:${env.port} (${env.nodeEnv})`,
      );
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      console.log(`\n[${signal}] shutting down...`);
      server.close(async () => {
        await db.disconnect();
        console.log("MongoDB disconnected. Bye.");
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

start();
