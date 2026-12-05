import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const PORT = process.env.PORT || 5001;

async function start() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`Cadence API server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

start();
