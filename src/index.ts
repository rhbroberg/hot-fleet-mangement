import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import passport from './auth';
import config from './config';
import { connectDB } from './utils/db';
import authRoutes from './routes/auth';
import imageRoutes from './routes/images';
import fleetRoutes from './routes/fleets';
import organizationRoutes from './routes/organizations';
import { User } from './models/User';
import { Fleet } from './models/Fleet';
import { Device } from './models/Device';
import { Organization } from './models/Organization';

export async function createApp() {
  await connectDB();

  // ensure default admin exists
  const admin = await User.findOne({ username: 'admin' });
  if (!admin) {
    const a = new User({ username: 'admin', password: 'admin', role: 'admin' });
    await a.save();
    console.log('Created default admin/admin');
  }

  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use(
    session({
      secret: config.sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ mongoUrl: config.mongoUri }),
    }),
  );

  app.use(passport.initialize());
  app.use(passport.session());

  // simple action logging
  app.use((req, res, next) => {
    const user: any = req.user;
    console.log(new Date().toISOString(), req.method, req.path, user ? user.username || user.googleId : 'anon');
    next();
  });

  app.use('/auth', authRoutes);
  app.use('/api/images', imageRoutes);
  app.use('/api/organizations', organizationRoutes);
  app.use('/api/orgs/:orgId/fleets', fleetRoutes);
  // admin routes
  const adminRoutes = require('./routes/admin').default;
  app.use('/api/admin', adminRoutes);

  // ensure indexes exist (safe to call if they already do)
  try {
    await Fleet.createIndexes();
  } catch (err: any) {
    console.warn('Fleet index creation warning:', err.message || err);
  }
  try {
    await Device.createIndexes();
  } catch (err: any) {
    console.warn('Device index creation warning:', err.message || err);
  }
  try {
    await Organization.createIndexes();
  } catch (err: any) {
    console.warn('Organization index creation warning:', err.message || err);
  }

  // Serve frontend static files from /public
  app.use(express.static('public'));
  app.get('/', (req, res) => res.sendFile('index.html', { root: 'public' }));

  app.get('/api/ping', (req, res) => res.json({ ok: true }));

  return app;
}

// when run directly, start server
if (require.main === module) {
  createApp()
    .then((app) => {
      app.listen(config.port, () => console.log(`Listening ${config.port}`));
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
