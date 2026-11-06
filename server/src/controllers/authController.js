const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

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

    const user = await User.findOneAndUpdate(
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
  }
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

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    //validating required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    //chech if the email is already registered

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    //password store korar age hash korte hobe
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    //application jwt

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    //jwt ke httpOnly cookie te store kora hobe

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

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


const login = async (req, res) => {
  try{

    const {email,password}= req.body;

    //validate input
    if(!email||!password){
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail= email.trim().toLowerCase();

    //find user and explicitely include pass hash
    const user= await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if(!user || !user.password){
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    //compare entered password with stored hash

    const isPasswordCorrect = await bcrypt.compare(password,user.password);

    if(!isPasswordCorrect){
       return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    //generate jwt token againnnnnnnnnn

    const token= jwt.sign(
       { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    //jwt token dewar por http cookie te set koro

    res.cookie("token",token,{
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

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


  }
  catch(error){
     console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
}

const logout= async(req,res)=>{
  res.clearCookie("token",{
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
};

//get currently authenticated user
const getMe=async(req,res)=>{
  try{
    const user = await User.findById(req.user.id);

    if(!user){
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }
    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        picture: user.picture,
      },
    });

  }
  catch(error){
    console.error("Get user error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve user information.",
    });
  }
}

module.exports ={
  googleLogin,
  register,
  login,
  logout,
  getMe,
}