import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/user.js';
import { establishSession, clearSession } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { createDemo } from '../services/demo.js';

const demoMode = env.DEMO_MODE === true;
const fallbackHash = await bcrypt.hash('taskflow-invalid-account', 12);

function profile(user) {
  return { id: String(user._id), name: user.name, email: user.isDemo ? null : user.email, isDemo: user.isDemo };
}

function signedIn(response, user, code) {
  establishSession(response, user);
  return response.status(code).json({ user: profile(user), demoMode });
}

export function config(_request, response) {
  return response.json({ demoMode });
}

export async function register(request, response) {
  const { name, email, password } = request.input;
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  return signedIn(response, user, 201);
}

export async function login(request, response) {
  const { email, password } = request.input;
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = await bcrypt.compare(password, user?.passwordHash ?? fallbackHash);
  if (!user || !valid) throw new HttpError(401, 'Email or password is incorrect.');
  return signedIn(response, user, 200);
}

export function me(request, response) {
  return response.json({ user: profile(request.user), demoMode });
}

export async function updateProfile(request, response) {
  request.user.name = request.input.name;
  await request.user.save();
  return response.json({ user: profile(request.user) });
}

export function logout(_request, response) {
  clearSession(response);
  return response.json({ demoMode });
}

export async function demo(_request, response) {
  if (!demoMode) throw new HttpError(404, 'Demo mode is disabled.');
  return signedIn(response, await createDemo(), 201);
}
