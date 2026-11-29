// Small helpers shared by the test files.
const request = require("supertest");

let counter = 0;

// A fake Google credential. testEnv.js replaces Google's verification, so
// the "credential" is just the JSON of the token payload.
function googleCredential({ sub, email, name = "Test User", email_verified = true, picture = "" }) {
  return JSON.stringify({ sub, email, name, email_verified, picture });
}

// Creates a brand-new user by signing in with (fake) Google through the
// real API, and returns a supertest "agent" that keeps that user's login
// cookie, so every request made with it is authenticated as that user.
async function registerUser(app, name = "User") {
  counter += 1;
  const email = `${name.toLowerCase()}${counter}@example.test`;
  const agent = request.agent(app);

  const res = await agent
    .post("/api/auth/google")
    .send({ credential: googleCredential({ sub: `sub-${name}-${counter}`, email, name }) });

  if (res.status !== 200) {
    throw new Error(`Test setup: Google sign-in failed with ${res.status}`);
  }

  return { agent, email, user: res.body.user };
}

module.exports = { registerUser, googleCredential, request };
