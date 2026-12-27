import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';
import { CHANNELS, PROSPECT_KINDS, PROSPECT_STAGES, PROSPECT_TARGETS } from '@/lib/admin/prospects';

/** Someone who could buy Margokit Pro or a pack. Only contact details they publish for their own customers. */
const schema = new Schema(
  {
    name: { type: String, required: true, maxlength: 150 },
    kind: { type: String, enum: PROSPECT_KINDS, default: 'seller' },
    target: { type: String, enum: PROSPECT_TARGETS, default: 'packs' },
    country: { type: String, maxlength: 2 },
    city: { type: String, maxlength: 100 },
    channel: { type: String, enum: CHANNELS, default: 'whatsapp' },
    contact: { type: String, maxlength: 254 },
    url: { type: String, maxlength: 500 },
    stage: { type: String, enum: PROSPECT_STAGES, default: 'new', index: true },
    message: { type: String, maxlength: 3000 },
    history: { type: [{ _id: false, at: Date, text: { type: String, maxlength: 1000 } }], default: [] },
    contactedAt: { type: Date },
    /** Email campaign: which one, messages sent so far, last one */
    campaignId: { type: String, index: true },
    sent: { type: Number, default: 0 },
    lastSentAt: { type: Date },
    optedOut: { type: Boolean },
    /** Next follow-up: shows up in "To do" on that day */
    nextAt: { type: Date, index: true },
  },
  { timestamps: true },
);

export type ProspectDoc = InferSchemaType<typeof schema>;
export const Prospect: Model<ProspectDoc> = models.Prospect ?? model('Prospect', schema);
