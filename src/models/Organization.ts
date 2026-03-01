import { Schema, model, Document } from 'mongoose';

export interface IOrganization extends Document {
  name: string;
  owner?: string;
  members?: string[];
}

const OrganizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true, unique: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User' },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true },
);

export const Organization = model<IOrganization>('Organization', OrganizationSchema);
