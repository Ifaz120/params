const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const unauthorized = (res, message) =>
  res.status(401).json({ success: false, message });

const protect = async (req, res, next) => {
  // Read the login token from the httpOnly cookie.
  const token = req.cookies?.token;

  if (!token) {
    return unauthorized(res, "Authentication required. Please log in.");
  }

  // 1) The token must be genuine, unexpired, and name a user.
  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return unauthorized(res, "Invalid or expired authentication token.");
  }

  if (!decoded.userId || !mongoose.isValidObjectId(decoded.userId)) {
    return unauthorized(res, "Invalid or expired authentication token.");
  }

  // 2) The user must still exist and the token must belong to their
  //    current session generation (see User.tokenVersion). A database
  //    failure here is a server error, not a login failure, so it is
  //    passed on instead of being reported as 401.
  const user = await User.findById(decoded.userId)
    .select("tokenVersion")
    .lean();

  if (!user || (decoded.tv ?? 0) !== (user.tokenVersion ?? 0)) {
    return unauthorized(res, "Invalid or expired authentication token.");
  }

  // Attach the authenticated user to the request.
  req.user = {
    id: String(user._id),
  };

  next();
};

module.exports = protect;
