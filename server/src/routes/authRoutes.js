const express= require('express');

const {googleLogin , register,login,logout,getMe}= require('../controllers/authController');
const protect= require('../middleware/authMiddleware');

const router= express.Router();

router.post("/google",googleLogin);
router.post("/register",register);
router.post("/login",login);

//protected routes
router.post("/logout",protect,logout);
router.get("/me",protect,getMe);

module.exports= router;