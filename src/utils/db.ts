import mongoose from 'mongoose';
import config from '../config';

export async function connectDB(uri?: string) {
  // avoid reconnecting if already connected
  if (mongoose.connection.readyState === 1) {
    return;
  }
  await mongoose.connect(uri || config.mongoUri, {
    // useNewUrlParser/useUnifiedTopology are defaults in modern mongoose
  } as any);
  console.log('Connected to MongoDB');
}
