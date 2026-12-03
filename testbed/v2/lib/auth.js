import crypto from 'node:crypto';
import fs from 'node:fs';

// The administrator password hash is created on first boot by `node setup.js`
// and stored as "salt:hash" (scrypt). There is no built-in default password.
const CREDENTIAL_FILE = 'data/admin.cred';
const SESSION_TTL_MS = 30 * 60 * 1000;

const sessions = new Map();

function verifyPassword(password) {
  if (!fs.existsSync(CREDENTIAL_FILE) || typeof password !== 'string') return false;
  const [salt, expected] = fs.readFileSync(CREDENTIAL_FILE, 'utf8').trim().split(':');
  const actual = crypto.scryptSync(password, Buffer.from(salt, 'hex'), 32);
  const expectedBuffer = Buffer.from(expected, 'hex');
  return expectedBuffer.length === actual.length && crypto.timingSafeEqual(actual, expectedBuffer);
}

export function createCredential(password) {
  if (typeof password !== 'string' || password.length < 12) throw new Error('password must be at least 12 characters');
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 32);
  fs.writeFileSync(CREDENTIAL_FILE, `${salt.toString('hex')}:${hash.toString('hex')}`, { mode: 0o600 });
}

export function login(username, password) {
  if (username !== 'admin' || !verifyPassword(password)) return null;
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

export function requireSession(handler) {
  return async (req, res, url) => {
    const token = req.headers['x-session'];
    const expires = typeof token === 'string' ? sessions.get(token) : undefined;
    if (!expires || expires < Date.now()) {
      if (typeof token === 'string') sessions.delete(token);
      res.writeHead(401, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'login required' }));
    }
    return handler(req, res, url);
  };
}
