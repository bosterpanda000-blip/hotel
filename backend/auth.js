import express from'express';
import bcrypt from'bcryptjs';
import jwt from'jsonwebtoken';
import { User } from'./model.js';

const SECRET = process.env.JWT_SECRET;
if (!SECRET) throw new Error('JWT_SECRET is missing. Add it to your .env file.');
//  functions for authentication routes
const router = express.Router();
//helper for error 
const fail = (m, status = 400) => Object.assign(new Error(m), { status });
const h = fn => (q, s) => fn(q, s).catch(e => s.status(e.status || 500).json({ error: e.message }));
// Sign a JWT for a user, with the user ID 
const sign = u => jwt.sign({ id: u._id }, SECRET, { expiresIn: process.env.JWT_EXPIRES || '7d' });

const publicUser = u => ({ id: u._id, name: u.name, email: u.email, role: u.role });
//
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/signup  { name, email, password }
router.post('/signup', h(async (q, s) => {
  const name = (q.body.name || '').trim();
  const email = (q.body.email || '').trim().toLowerCase();
  const password = q.body.password || '';
  if (!name) throw fail('Enter your name.');
  if (!EMAIL.test(email)) throw fail('Enter a valid email address.');
  if (password.length < 8) throw fail('Password must be at least 8 characters.');
  if (await User.findOne({ email })) throw fail('An account with this email already exists.', 409);

  const isFirst = (await User.countDocuments()) === 0;          // first account becomes admin
  const user = await User.create({
    name, email,
    password: await bcrypt.hash(password, 10),
    role: isFirst ? 'admin' : 'staff'
  });
  s.status(201).json({ token: sign(user), user: publicUser(user) });
}));

// POST /api/auth/signin  { email, password }
router.post('/signin', h(async (q, s) => {
  const email = (q.body.email || '').trim().toLowerCase();
  const user = await User.findOne({ email });
  const ok = user && await bcrypt.compare(q.body.password || '', user.password);
  if (!ok) throw fail('Incorrect email or password.', 401);
  s.json({ token: sign(user), user: publicUser(user) });
}));

// GET /api/auth/me  (Authorization: Bearer <token>)
router.get('/me', (q, s, next) => requireAuth(q, s, () => s.json({ user: publicUser(q.user) })));

// Middleware: protects any route that comes after it
 export async function requireAuth(q, s, next) {
  try {
    const token = (q.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) throw fail('Please sign in.', 401);
    const { id } = jwt.verify(token, SECRET);
    const user = await User.findById(id);
    if (!user) throw fail('Account no longer exists.', 401);
    q.user = user;
    next();
  } catch (e) {
    s.status(e.status || 401).json({ error: e.status ? e.message : 'Session expired. Please sign in again.' });
  }
}
export  default  router
