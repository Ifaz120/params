const express= require('express');

const {googleLogin , register,login,logout,getMe}= require('../controllers/authController');
const protect= require('../middleware/authMiddleware');

const router= express.Router();

// Password sign-up and sign-in are switched OFF. Params currently uses
// Google sign-in only, because passwords need email verification and
// password reset, which need a verified email domain.
// Do NOT set PASSWORD_AUTH_ENABLED=true until those exist: without email
// verification, anyone could register someone else's email address.
const passwordAuthEnabled = (req, res, next) => {
  if (process.env.PASSWORD_AUTH_ENABLED === "true") return next();

  return res.status(404).json({
    success: false,
    message: "Password sign-in is not available. Please continue with Google.",
  });
};

router.post("/google",googleLogin);
router.post("/register",passwordAuthEnabled,register);
router.post("/login",passwordAuthEnabled,login);

//protected routes
router.post("/logout",protect,logout);
router.get("/me",protect,getMe);

module.exports= router;
