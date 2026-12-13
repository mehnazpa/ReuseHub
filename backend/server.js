require("dotenv").config();

const app = require("./app");
const { getJwtSecret } = require("./config/auth");
const { connectDB, disconnectDB } = require("./config/db");

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  // Fail fast on missing configuration before touching the network.
  getJwtSecret();

  await connectDB();
  await Promise.all([require("./models/User").init(), require("./models/Organization").init()]);
  console.log("MongoDB connected.");

  const server = app.listen(PORT, () => {
    console.log(`ReUseHub API listening on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });

  let shuttingDown = false;

  async function shutdown(signal) {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    console.log(`\n${signal} received. Shutting down gracefully...`);

    const forceExit = setTimeout(() => {
      console.error("Shutdown timed out. Forcing exit.");
      process.exit(1);
    }, 10000);

    forceExit.unref();

    server.close(async () => {
      try {
        await disconnectDB();
      } finally {
        clearTimeout(forceExit);
        process.exit(0);
      }
    });
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  return server;
}

startServer().catch((error) => {
  console.error(`Failed to start ReUseHub API: ${error.message}`);
  process.exit(1);
});

process.on("unhandledRejection", () => {
  console.error("Unhandled promise rejection.");
});

process.on("uncaughtException", () => {
  console.error("Uncaught exception.");
  process.exit(1);
});
