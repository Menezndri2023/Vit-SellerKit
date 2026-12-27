import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

/** Email sequence to prospects. Sends only once started by the admin; prospects are linked by `campaignId`. */
const schema = new Schema(
  {
    name: { type: String, required: true, maxlength: 120 },
    status: { type: String, enum: ['draft', 'active', 'paused'], default: 'draft', index: true },
    /** First day of sending */
    startAt: { type: Date, required: true },
    dailyLimit: { type: Number, default: 8, min: 1, max: 20 },
    /** day: days after the previous message (0 for the first) */
    steps: { type: [{ _id: false, day: Number, subject: { type: String, maxlength: 150 }, body: { type: String, maxlength: 3000 } }], default: [] },
  },
  { timestamps: true },
);

export type CampaignDoc = InferSchemaType<typeof schema>;
export const Campaign: Model<CampaignDoc> = models.Campaign ?? model('Campaign', schema);
