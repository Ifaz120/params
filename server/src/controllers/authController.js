const { oAuth2Client } = require("../config/googleAuth");

const jwt = require("jsonwebtoken");
const User = require("../models/User");

const googleClient = new oAuth2Client(process.env.GOOGLE_CLIENT_ID);

const googleLogin = async (req, res) => {
  try {
    //prothome credential ta body theke niye anbo
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google credential is required",
      });
    }

    //google id er token verify korbo
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    //ekhane payload ke call kora hocche karon ticket er vetore verified token er information thake.Because we need information about the authenticated user to create or identify their account in our database.

    if (!payload || !payload.sub || !payload.email || !payload.name) {
      return res.status(401).json({
        success: false,
        message: "Invalid Google account",
      });
    }

    //existing user thakle find koro or na thakle create koro

    const user = await User.findOne(
      { googleId: payload.sub },
      {
        $set: {
          name: payload.name,
          email: payload.email,
          picture: payload.picture,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    //our own jwt token generation

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    //send jwt in an httpOnly cookie

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    });
  } catch (error) {
    console.error("Google login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
};
