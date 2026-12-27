import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';

/** The owner's own notes and to-dos. `userId`: about that account (deleted with it). */
const schema = new Schema(
  {
    kind: { type: String, enum: ['task', 'note'], required: true },
    text: { type: String, required: true, maxlength: 1000 },
    userId: { type: String, index: true },
    dueAt: { type: Date },
    doneAt: { type: Date },
    createdBy: { type: String, required: true },
  },
  { timestamps: true },
);

export type AdminTaskDoc = InferSchemaType<typeof schema>;
export const AdminTask: Model<AdminTaskDoc> = models.AdminTask ?? model('AdminTask', schema);
