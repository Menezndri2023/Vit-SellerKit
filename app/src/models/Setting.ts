import { Schema, model, models, type Model } from 'mongoose';

/** Switches of the admin area (e.g. automatic emails to users paused). */
const schema = new Schema<{ key: string; on: boolean }>({ key: { type: String, required: true, unique: true }, on: { type: Boolean, required: true } });
export const Setting: Model<{ key: string; on: boolean }> = models.Setting ?? model('Setting', schema);

export const settingOn = async (key: string, fallback: boolean) => (await Setting.findOne({ key }).lean())?.on ?? fallback;
