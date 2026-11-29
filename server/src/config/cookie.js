// Options for the login cookie. Shared so that setting it (sign-in) and
// clearing it (log out, log out everywhere, delete account) always match;
// a cookie can only be cleared with the same options it was set with.
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
};

module.exports = { cookieOptions };
