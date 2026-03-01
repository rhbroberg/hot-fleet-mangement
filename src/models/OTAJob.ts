import { Schema, model, Document } from 'mongoose';

export interface IOTAJob extends Document {
  imageId: string;
  deviceIds: string[];
  fleetId?: string;
  status: 'pending' | 'running' | 'done' | 'failed';
}

const OTAJobSchema = new Schema<IOTAJob>(
  {
    imageId: { type: Schema.Types.ObjectId, ref: 'Image' } as any,
    deviceIds: [{ type: Schema.Types.ObjectId, ref: 'Device' } as any],
    fleetId: { type: Schema.Types.ObjectId, ref: 'Fleet' } as any,
    status: { type: String, default: 'pending' },
  },
  { timestamps: true },
);

export const OTAJob = model<IOTAJob>('OTAJob', OTAJobSchema);
