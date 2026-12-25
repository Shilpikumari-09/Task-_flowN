import mongoose from 'mongoose';

export const priorities = ['Low', 'Medium', 'High'];
export const statuses = ['Pending', 'In Progress', 'Completed'];

const taskSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  dueAt: { type: Date, required: true },
  priority: { type: String, enum: priorities, required: true },
  status: { type: String, enum: statuses, required: true },
}, { timestamps: true });

taskSchema.index({ user: 1, createdAt: -1 });
export const Task = mongoose.model('Task', taskSchema);
