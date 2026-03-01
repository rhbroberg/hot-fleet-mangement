import { Schema, model, Document } from 'mongoose';

export interface ICustomer extends Document {
  name: string;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    name: { type: String, required: true },
  },
  { timestamps: true },
);

export const Customer = model<ICustomer>('Customer', CustomerSchema);
