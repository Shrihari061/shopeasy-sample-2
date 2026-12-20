import { Router } from 'express';
import { users, sessions, newId } from '../store.js';
import { getCauldron, newActionId } from '../cauldron.js';

export const auth = Router();

// POST /signup  { email, password }
auth.post('/signup', (req, res) => {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'signup',
    step: 'signup',
  };
  getCauldron().track('signup_attempted', base);
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    getCauldron().track('signup_validation_failed', {
      ...base,
      error_type: 'ValidationError',
      error_code: 'missing_credentials',
      duration_ms: Date.now() - startedAt,
    });
    return res.status(400).json({ error: 'email and password are required' });
  }
  if (users.has(email)) {
    getCauldron().track('signup_email_taken_failed', {
      ...base,
      error_type: 'ConflictError',
      error_code: 'email_taken',
      duration_ms: Date.now() - startedAt,
    });
    return res.status(409).json({ error: 'email already registered' });
  }
  const user = { id: newId('u'), email, passwordHash: `hash:${password}`, createdAt: new Date().toISOString() };
  users.set(email, user);
  getCauldron().track('account_created', {
    ...base,
    userId: user.id,
    duration_ms: Date.now() - startedAt,
  });
  res.status(201).json({ id: user.id, email });
});

// POST /login  { email, password } -> { token }
auth.post('/login', (req, res) => {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'login',
    step: 'login',
  };
  getCauldron().track('login_attempted', base);
  const { email, password } = req.body ?? {};
  const user = users.get(email);
  if (!user || user.passwordHash !== `hash:${password}`) {
    getCauldron().track('login_invalid_credentials_failed', {
      ...base,
      error_type: 'AuthError',
      error_code: 'invalid_credentials',
      duration_ms: Date.now() - startedAt,
    });
    return res.status(401).json({ error: 'invalid credentials' });
  }
  const token = newId('tok');
  sessions.set(token, user.id);
  const cauldron = getCauldron();
  cauldron.identify(user.id);
  cauldron.track('signed_in', {
    ...base,
    userId: user.id,
    duration_ms: Date.now() - startedAt,
  });
  res.json({ token, userId: user.id });
});

// Reads "Authorization: Bearer <token>" and sets req.userId.
export function requireUser(req, res, next) {
  const startedAt = Date.now();
  const actionId = newActionId();
  const base = {
    action_id: actionId,
    surface: 'session_auth',
    step: 'authenticate',
  };
  getCauldron().track('session_auth_attempted', base);
  const token = (req.get('authorization') ?? '').replace(/^Bearer /, '');
  const userId = sessions.get(token);
  if (!userId) {
    getCauldron().track('session_auth_failed', {
      ...base,
      error_type: 'UnauthorizedError',
      error_code: 'invalid_session',
      duration_ms: Date.now() - startedAt,
    });
    return res.status(401).json({ error: 'sign in first' });
  }
  req.userId = userId;
  getCauldron().track('session_auth_succeeded', {
    ...base,
    userId,
    duration_ms: Date.now() - startedAt,
  });
  next();
}
