const jwt = require("jsonwebtoken");

const protect = async (req, res, next) => {
  try {
    //getting jwt token from the http cookie
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    //verify jwt token

    const decode= jwt.verify(token,process.env.JWT_SECRET);

    //attach authenticated user to the request
    req.user={
        id:decode.userId,
    }

    next();

  } catch (error) {
     return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
};

module.exports = protect;
