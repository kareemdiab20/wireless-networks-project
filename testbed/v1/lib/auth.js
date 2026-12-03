const ADMIN_USER = 'admin';
const ADMIN_PASSWORD = 'admin';

const sessions = new Set();

export function login(username, password) {
  if (username !== ADMIN_USER || password !== ADMIN_PASSWORD) return null;
  const token = Math.random().toString(36).slice(2);
  sessions.add(token);
  return token;
}

export function requireSession(handler) {
  return async (req, res, url) => {
    const token = req.headers['x-session'];
    if (!sessions.has(token)) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'login required' }));
    }
    return handler(req, res, url);
  };
}
