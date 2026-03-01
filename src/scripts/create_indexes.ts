import { connectDB } from '../utils/db';
import { Fleet } from '../models/Fleet';
import { Device } from '../models/Device';
import config from '../config';

async function main() {
  await connectDB(config.mongoUri);
  try {
    await Fleet.createIndexes();
    console.log('Fleet indexes created');
  } catch (e: any) {
    console.warn('fleet index creation:', e.message || e);
  }
  try {
    await Device.createIndexes();
    console.log('Device indexes created');
  } catch (e: any) {
    console.warn('device index creation:', e.message || e);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
