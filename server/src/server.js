require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { startScheduler } = require('./services/notificationService');

const port = process.env.PORT || 5001;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Copy .env.example to .env first.');
  process.exit(1);
}

connectDB(process.env.MONGO_URI || 'mongodb://localhost:27017/subtrack')
  .then(() => {
    app.listen(port, () => console.log(`SubTrack API listening on port ${port}`));
    startScheduler(); // renewal reminders and budget alerts (FR-10 to FR-13)
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });
