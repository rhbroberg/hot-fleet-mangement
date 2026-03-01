import { Schema, model, Document } from 'mongoose';

export interface IFleet extends Document {
  name: string;
  organizationId: string;
  customerId?: string;
}

const FleetSchema = new Schema<IFleet>(
  {
    name: { type: String, required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer' },
  },
  { timestamps: true },
);

// Make name unique per organization
FleetSchema.index({ name: 1, organizationId: 1 }, { unique: true });

export const Fleet = model<IFleet>('Fleet', FleetSchema);
