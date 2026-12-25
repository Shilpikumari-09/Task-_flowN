import { z } from 'zod';
import { priorities, statuses } from '../models/task.js';
import { HttpError } from './errors.js';

const name = z.string().trim().min(1, 'Enter your name.').max(70);
const email = z.string().trim().toLowerCase().max(254).pipe(z.email({ error: 'Enter a valid email address.' }));
const passwordBytes = value => Buffer.byteLength(value, 'utf8') <= 72;
export const registerBody = z.strictObject({
  name,
  email,
  password: z.string().min(8, 'Use a password with at least 8 characters.').refine(passwordBytes, 'Use a password of at most 72 UTF-8 bytes.'),
});
export const loginBody = z.strictObject({
  email,
  password: z.string().min(1, 'Enter your password.').refine(passwordBytes, 'Use a password of at most 72 UTF-8 bytes.'),
});
export const profileBody = z.strictObject({ name });
export const taskBody = z.strictObject({
  title: z.string().trim().min(1, 'Enter a task title.').max(120),
  description: z.string().trim().max(2000).default(''),
  dueAt: z.iso.datetime({ offset: true, error: 'Enter a valid due date and time.' }),
  priority: z.enum(priorities),
  status: z.enum(statuses),
});
export const statusBody = z.strictObject({ status: z.enum(statuses) });

export function validate(schema) {
  return (request, _response, next) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const message = issue.path.length ? issue.path.join('.') + ' — ' + issue.message : issue.message;
      return next(new HttpError(400, message));
    }
    request.input = parsed.data;
    return next();
  };
}

export function taskId(request, _response, next) {
  if (!/^[a-f\d]{24}$/i.test(request.params.id)) return next(new HttpError(400, 'Invalid task ID.'));
  return next();
}
