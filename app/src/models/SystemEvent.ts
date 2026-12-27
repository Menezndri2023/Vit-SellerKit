import mongoose, { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

/** Health of the service: daily job runs and email deliveries. No recipient is stored. Kept 60 days. */
const schema = new Schema({
  kind: { type: String, enum: ['cron', 'email', 'outreach'], required: true },
  ok: { type: Boolean, required: true },
  error: { type: String, maxlength: 300 },
  details: { type: Schema.Types.Mixed },
  at: { type: Date, default: () => new Date(), expires: 60 * 86_400 },
});
schema.index({ kind: 1, at: -1 });

export type SystemEventDoc = InferSchemaType<typeof schema>;
export const SystemEvent: Model<SystemEventDoc> = models.SystemEvent ?? model('SystemEvent', schema);

/** Never blocks nor breaks the work it reports on. */
export async function logSystemEvent(event: { kind: 'cron' | 'email' | 'outreach'; ok: boolean; error?: string; details?: unknown }): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;
  await SystemEvent.create({ ...event, error: event.error?.slice(0, 300) }).catch(() => undefined);
}
