import { Schema, model, Document } from 'mongoose';

export interface IImage extends Document {
  filename: string;
  data: Buffer;
  size: number;
  version: string;
  properties: Record<string, any>;
  customerId?: string;
  fleetId?: string;
}

const ImageSchema = new Schema<IImage>(
  {
    filename: String,
    data: Buffer,
    size: Number,
    version: String,
    properties: { type: Schema.Types.Mixed, default: {} },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer' },
    fleetId: { type: Schema.Types.ObjectId, ref: 'Fleet' },
  },
  { timestamps: true },
);

export const Image = model<IImage>('Image', ImageSchema);
