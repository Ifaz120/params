// Checks the environment variables the server cannot run without, so a
// missing one stops the server at startup with a clear message instead of
// failing mysteriously later. Only names are reported, never values.
// Called from server.js (not app.js), so tests are unaffected.

const REQUIRED = ["MONGO_URI", "JWT_SECRET", "GOOGLE_CLIENT_ID"];

// CLIENT_URL is what CORS allows. If it is missing in production, the
// deployed website could not talk to the API at all.
const REQUIRED_IN_PRODUCTION = ["CLIENT_URL"];

const MIN_SECRET_LENGTH = 32;

function validateEnv(env = process.env) {
  const names =
    env.NODE_ENV === "production" ? [...REQUIRED, ...REQUIRED_IN_PRODUCTION] : REQUIRED;

  const problems = names
    .filter((name) => !env[name] || !String(env[name]).trim())
    .map((name) => `${name} is missing`);

  if (problems.length > 0) {
    throw new Error(
      `Invalid environment configuration:\n  - ${problems.join("\n  - ")}\nSee .env.example.`
    );
  }

  // Only a warning: an existing short secret still works, and refusing to
  // start could take the live site down. Changing the secret signs everyone out.
  if (env.JWT_SECRET.length < MIN_SECRET_LENGTH) {
    console.warn(
      `Warning: JWT_SECRET is shorter than ${MIN_SECRET_LENGTH} characters. Consider a longer one.`
    );
  }
}

module.exports = { validateEnv };
