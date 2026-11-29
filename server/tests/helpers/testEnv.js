// Test environment for the Params API.
//
// SAFETY: this file is the only place tests get a database from. It:
//   1. never loads .env (no dotenv here, and src/app.js does not load it);
//   2. removes MONGO_URI from the environment before anything else runs;
//   3. starts a throwaway MongoDB inside this machine's memory
//      (mongodb-memory-server) and connects ONLY to that;
//   4. replaces mongoose.connect with a version that refuses any address
//      that is not 127.0.0.1/localhost, so even a coding mistake cannot
//      reach MongoDB Atlas (mongodb+srv:// or *.mongodb.net).
//
// Import this file FIRST in every test file, before requiring src/app.

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-only-secret-not-used-anywhere-else";
process.env.GOOGLE_CLIENT_ID = "test-google-client-id";
delete process.env.MONGO_URI;
delete process.env.CLIENT_URL;

const mongoose = require("mongoose");
const { OAuth2Client } = require("google-auth-library");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

const LOCAL_URI = /^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|\?|$)/;

function assertLocalUri(uri) {
  if (typeof uri !== "string" || !LOCAL_URI.test(uri)) {
    throw new Error(
      "SAFETY STOP: tests may only connect to the local in-memory database. " +
        "Refusing to connect to a non-local MongoDB address."
    );
  }
}

// Guard 4: wrap mongoose.connect so nothing else can connect elsewhere.
const originalConnect = mongoose.connect.bind(mongoose);
mongoose.connect = (uri, ...rest) => {
  assertLocalUri(uri);
  return originalConnect(uri, ...rest);
};

// Tests never talk to Google. A fake "Google credential" is simply the
// JSON of the token payload, and verifyIdToken just parses it. Anything
// that is not valid JSON is rejected, like a bad token would be.
OAuth2Client.prototype.verifyIdToken = async function ({ idToken }) {
  let payload;
  try {
    payload = JSON.parse(idToken);
  } catch {
    throw new Error("Invalid token (test double)");
  }
  return { getPayload: () => payload };
};

let replSet;

// A replica set (not a plain server) is required because completing a
// work shift uses a MongoDB transaction, as it does on Atlas.
async function startTestDb() {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  const uri = replSet.getUri("params_test");
  assertLocalUri(uri);
  await mongoose.connect(uri);
  // Make sure every model's indexes exist before tests run.
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init())
  );
}

async function clearDb() {
  const { collections } = mongoose.connection;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
}

async function stopTestDb() {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
}

module.exports = { startTestDb, clearDb, stopTestDb, mongoose };
