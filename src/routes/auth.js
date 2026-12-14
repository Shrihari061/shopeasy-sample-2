import { Router } from 'express';
import { users, sessions, newId } from '../store.js';

export const auth = Router();

// POST /signup  { email, password }
auth.post('/signup', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
  if (users.has(email)) return res.status(409).json({ error: 'email already registered' });
  const user = { id: newId('u'), email, passwordHash: `hash:${password}`, createdAt: new Date().toISOString() };
  users.set(email, user);
  req.app.locals.cauldron.track('account_created', { userId: user.id });
  res.status(201).json({ id: user.id, email });
});

// POST /login  { email, password } -> { token }
auth.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};
  const user = users.get(email);
  if (!user || user.passwordHash !== `hash:${password}`) return res.status(401).json({ error: 'invalid credentials' });
  const token = newId('tok');
  sessions.set(token, user.id);
  req.app.locals.cauldron.identify(user.id);
  req.app.locals.cauldron.track('logged_in', { userId: user.id });
  res.json({ token, userId: user.id });
});

// Reads "Authorization: Bearer <token>" and sets req.userId.
export function requireUser(req, res, next) {
  const token = (req.get('authorization') ?? '').replace(/^Bearer /, '');
  const userId = sessions.get(token);
  if (!userId) return res.status(401).json({ error: 'sign in first' });
  req.userId = userId;
  next();
}
