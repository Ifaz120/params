require("dotenv").config();

const express = require('express');
const connectDB= require("./config/db");

const app = express();
const PORT = process.env.PORT|| 5000;

//Middleware check
app.use(express.json());


app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Params API is running!'
  });
});

//start server after db connection
const startServer = async()=>{
    await connectDB();

    app.listen(PORT, () => {
  console.log(`Params server running on port ${PORT}`);
});
};

startServer();

