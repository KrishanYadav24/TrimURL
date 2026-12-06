import mongoose from 'mongoose';

/**
 * Connect to MongoDB using Mongoose.
 * Ensures connection errors are surfaced clearly during startup.
 */
export async function connectMongo() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/snipscale';
  mongoose.set('strictQuery', true);

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(`[MongoDB] Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);
  return mongoose.connection;
}
