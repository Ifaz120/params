
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { OAuth2Client } = require("google-auth-library");
const { cookieOptions } = require("../config/cookie");
const { profileFields } = require("../utils/profileFields");

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

const setAuthCookie = (res, token) => {
  res.cookie("token", token, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

// Signs the login token. "tv" ties it to the user's current session
// generation so it can be revoked by bumping User.tokenVersion.
const signToken = (user) =>
  jwt.sign(
    { userId: user._id, tv: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

const publicUser = profileFields;

// Google Login
const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google credential is required",
      });
    }

    if (typeof credential !== "string") {
      return res.status(400).json({
        success: false,
        message: "Google credential is required",
      });
    }

    // A bad, expired or wrong-audience token is the caller's problem (401),
    // not a server failure.
    let payload;

    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });

      payload = ticket.getPayload();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Google sign-in could not be verified. Please try again.",
      });
    }

    if (!payload || !payload.sub || !payload.email) {
      return res.status(401).json({
        success: false,
        message: "Invalid Google account",
      });
    }

    // Google must have verified the email, otherwise anyone could claim
    // somebody else's address and get linked to their account.
    if (!payload.email_verified) {
      return res.status(401).json({
        success: false,
        message: "Your Google email address is not verified.",
      });
    }

    const email = payload.email.trim().toLowerCase();
    const displayName =
      (typeof payload.name === "string" && payload.name.trim()) ||
      email.split("@")[0];

    // 1) Returning Google user. We deliberately do NOT overwrite name/picture
    //    here, so changes made later in Settings are not reverted on login.
    let user = await User.findOne({ googleId: payload.sub });

    if (!user) {
      // 2) The email belongs to an account created before Google-only
      //    sign-in (it still has a password). Google has verified that the
      //    person signing in controls this mailbox, and password login no
      //    longer exists, so the old password is useless to anyone else.
      //    Connect the accounts, delete the stored password, and revoke
      //    every earlier session so nobody who held the account before
      //    this moment keeps access.
      const existing = await User.findOne({ email }).select("+password");

      if (existing) {
        if (existing.googleId && existing.googleId !== payload.sub) {
          return res.status(409).json({
            success: false,
            message:
              "This email is already connected to a different Google account.",
          });
        }

        existing.googleId = payload.sub;
        existing.password = undefined;
        existing.tokenVersion = (existing.tokenVersion || 0) + 1;
        if (!existing.picture && payload.picture) {
          existing.picture = payload.picture;
        }
        await existing.save();
        user = existing;
      } else {
        // 3) Brand new user: sign-up through Google. Google has verified
        //    the email, so no separate verification email is needed.
        try {
          user = await User.create({
            googleId: payload.sub,
            name: displayName,
            email,
            picture: payload.picture || "",
            // Only brand-new accounts see the welcome step. Existing
            // accounts never get this flag (no migration needed).
            needsOnboarding: true,
          });
        } catch (error) {
          // Two first sign-ins at the same moment: the other one won.
          if (error.code !== 11000) throw error;
          user = await User.findOne({ googleId: payload.sub });
          if (!user) throw error;
        }
      }
    }

    const token = signToken(user);

    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Google login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
};

// Register
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: existingUser.googleId && !existingUser.password
          ? "This email is registered with Google. Please continue with Google."
          : "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    const token = signToken(user);

    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
};

// Login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Account created through Google has no password to compare against.
    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: "This account uses Google sign-in. Please continue with Google.",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = signToken(user);

    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
};

// Logout
const logout = async (req, res) => {
  res.clearCookie("token", cookieOptions);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
};

// Get currently authenticated user
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email picture avatar country currency timezone needsOnboarding profileCompletedAt toursSeen toursOptOut"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: profileFields(user),
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve user information.",
    });
  }
};

module.exports = {
  googleLogin,
  register,
  login,
  logout,
  getMe,
};
