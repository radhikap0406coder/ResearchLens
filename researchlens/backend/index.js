const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const uploadRoute = require('./routes/Upload');

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/api', uploadRoute);

app.get('/', (req, res) => {
  res.json({ message: 'ResearchLens Backend is running!' });
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully');
    const port = process.env.PORT || 5000;
    app.listen(port, () => {
      console.log(`Backend running at http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
