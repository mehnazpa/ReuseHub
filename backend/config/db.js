const mongoose = require("mongoose");

// Reject filters that contain query operators coming from user input.
mongoose.set("sanitizeFilter", true);

let connectionPromise = null;

function resolveMongoUri(explicitUri) {
  const uri = String(explicitUri || process.env.MONGODB_URI || "").trim();

  if (!uri) {
    throw new Error(
      "MONGODB_URI is not configured. Add your MongoDB Atlas connection string to backend/.env (see README.md)."
    );
  }

  return uri;
}

async function connectDB(explicitUri) {
  const uri = resolveMongoUri(explicitUri);

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose
    .connect(uri, {
      dbName: explicitUri ? "reusehub_test" : "reusehub",
      serverSelectionTimeoutMS: 10000,
    })
    .then(() => mongoose.connection)
    .catch(() => {
      connectionPromise = null;
      throw new Error("Unable to connect to MongoDB. Check the URI, credentials and network access.");
    });

  return connectionPromise;
}

async function disconnectDB() {
  connectionPromise = null;

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB, resolveMongoUri };
