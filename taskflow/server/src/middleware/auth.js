import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from './errors.js';
import { User } from '../models/user.js';

const cookie = 'taskflow_session';
const duration = 12 * 60 * 60;
const issuer = 'taskflow';
const cookieOptions = {
  httpOnly: true,
  secure: env.SESSION_COOKIE_SECURE ?? process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

export function establishSession(response, user) {
  const token = jwt.sign({}, env.JWT_SECRET, { algorithm: 'HS256', issuer, subject: String(user._id), expiresIn: duration });
  response.cookie(cookie, token, { ...cookieOptions, maxAge: duration * 1000 });
}

export function clearSession(response) {
  response.clearCookie(cookie, cookieOptions);
}

export async function authenticate(request, _response, next) {
  const token = request.cookies[cookie];
  const unauthorized = () => new HttpError(401, 'Sign in to continue.');
  if (!token) throw unauthorized();

  let subject;
  try {
    const { sub } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'], issuer });
    subject = sub;
  } catch {
    throw unauthorized();
  }
  if (typeof subject !== 'string' || !/^[a-f\d]{24}$/i.test(subject)) throw unauthorized();
  const user = await User.findById(subject);
  if (!user) throw unauthorized();
  request.user = user;
  next();
}
