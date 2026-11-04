const express = require('express');

const app = express();
const PORT = 5000;

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Params API is running!'
  });
});

app.listen(PORT, () => {
  console.log(`Params server running on port ${PORT}`);
});