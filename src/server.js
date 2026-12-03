// Local development / traditional Node hosting. On Vercel, api/index.js is used instead.
import app from './app.js';
import { connectDB } from './config/db.js';

for (const k of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[k]) {
    console.error(`Missing ${k} in environment`);
    process.exit(1);
  }
}

const port = Number(process.env.PORT) || 5050;
connectDB()
  .then(() => app.listen(port, () => console.log(`REDmann API listening on http://localhost:${port}`)))
  .catch((err) => {
    console.error('Failed to start:', err.message);
    process.exit(1);
  });
