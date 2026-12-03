import mongoose from 'mongoose';

// Cache the connection promise across hot reloads and warm serverless invocations.
const cached = globalThis.__redmannMongo || (globalThis.__redmannMongo = { promise: null });

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not set');

  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10, // keep low: each serverless instance opens its own pool
      })
      .then((m) => {
        console.log(`MongoDB connected: ${m.connection.name}`);
        return m.connection;
      })
      .catch((err) => {
        cached.promise = null; // allow a retry on the next request
        throw err;
      });
  }
  return cached.promise;
}
