import { Schema, model, models, type Model } from 'mongoose';

/** People who asked not to be contacted: keyed hash only, kept so that a new import never writes to them again. */
const schema = new Schema<{ hash: string; at: Date }>({ hash: { type: String, required: true, unique: true }, at: { type: Date, default: () => new Date() } });
export const Suppression: Model<{ hash: string; at: Date }> = models.Suppression ?? model('Suppression', schema);
