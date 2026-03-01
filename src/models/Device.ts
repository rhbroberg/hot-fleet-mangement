import { Schema, model, Document } from 'mongoose';

export interface IDevice extends Document {
  deviceId: string;
  fleetId?: string;
  properties: Record<string, any>;
  currentImage?: string;
}

const DeviceSchema = new Schema<IDevice>(
  {
    deviceId: { type: String, required: true, unique: true },
    fleetId: { type: Schema.Types.ObjectId, ref: 'Fleet' },
    properties: { type: Schema.Types.Mixed, default: {} },
    currentImage: { type: Schema.Types.ObjectId, ref: 'Image' },
  },
  { timestamps: true },
);

export const Device = model<IDevice>('Device', DeviceSchema);
