import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
// google oauth20 types not shipped; declare module separately
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { User, IUser } from './models/User';
import config from './config';

passport.serializeUser((user: any, done: any) => done(null, user._id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err as any);
  }
});

passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      const user = await User.findOne({ username });
      if (!user) return done(null, false, { message: 'Incorrect username' });
      const ok = await user.validatePassword(password);
      if (!ok) return done(null, false, { message: 'Incorrect password' });
      return done(null, user);
    } catch (err) {
      return done(err as any);
    }
  }),
);

if (config.googleClientId && config.googleClientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: config.googleClientId,
        clientSecret: config.googleClientSecret,
        callbackURL: config.googleCallbackUrl,
      },
      async (accessToken: any, refreshToken: any, profile: any, done: any) => {
        try {
          let user = await User.findOne({ googleId: profile.id });
          if (!user) {
            user = new User({ googleId: profile.id, username: profile.emails?.[0]?.value, role: 'user' });
            await user.save();
          }
          done(null, user);
        } catch (err) {
          done(err as any);
        }
      },
    ),
  );
}

export default passport;
