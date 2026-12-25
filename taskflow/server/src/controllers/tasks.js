import { Task } from '../models/task.js';
import { HttpError } from '../middleware/errors.js';

const fields = '_id title description dueAt priority status createdAt updatedAt';
const scope = request => ({ _id: request.params.id, user: request.user._id });

export async function list(request, response) {
  const tasks = await Task.find({ user: request.user._id }).select(fields).sort({ createdAt: -1, _id: -1 }).lean();
  return response.json({ tasks });
}

export async function create(request, response) {
  const { _id, title, description, dueAt, priority, status, createdAt, updatedAt } = await Task.create({ ...request.input, user: request.user._id });
  return response.status(201).json({ task: { _id, title, description, dueAt, priority, status, createdAt, updatedAt } });
}

export async function read(request, response) {
  const task = await Task.findOne(scope(request)).select(fields).lean();
  if (!task) throw new HttpError(404, 'Task not found.');
  return response.json({ task });
}

export async function update(request, response) {
  const task = await Task.findOneAndUpdate(scope(request), { $set: request.input }, {
    returnDocument: 'after',
    runValidators: true,
  }).select(fields).lean();
  if (!task) throw new HttpError(404, 'Task not found.');
  return response.json({ task });
}

export async function remove(request, response) {
  const result = await Task.deleteOne(scope(request));
  if (!result.deletedCount) throw new HttpError(404, 'Task not found.');
  return response.status(204).end();
}
