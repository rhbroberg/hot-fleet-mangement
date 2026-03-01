import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  username?: string;
  password?: string;
  googleId?: string;
  customerId?: string;
  organizations?: string[];
  role: 'admin' | 'user';
  validatePassword: (pw: string) => Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, index: true },
    password: String,
    googleId: String,
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer' },
    organizations: [{ type: Schema.Types.ObjectId, ref: 'Organization' }],
    role: { type: String, default: 'user' },
  },
  { timestamps: true },
);

UserSchema.pre('save', async function (next) {
  const user = this as IUser;
  if (user.isModified('password') && user.password) {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
  }
  next();
});

UserSchema.methods.validatePassword = async function (pw: string) {
  if (!this.password) return false;
  return bcrypt.compare(pw, this.password);
};

export const User = model<IUser>('User', UserSchema);
