// WiFiAdmin: a small management console for an access point (hostapd) with an LTE uplink.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { login, requireSession } from './lib/auth.js';
import { loadSettings, saveSettings } from './lib/store.js';
import { buildHostapdConfig, validateWifi } from './lib/hostapd.js';
import { applyConfig, listStations } from './lib/apply.js';
import { getCellular, updateCellular, handleSms } from './lib/cellular.js';
import { log } from './lib/log.js';

const BACKUP_DIR = path.resolve('backups');
const MAX_BODY = 64 * 1024;
const WIFI_FIELDS = ['iface', 'ssid', 'security', 'passphrase', 'channel', 'country', 'guest'];

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > MAX_BODY) { reject(new Error('body too large')); req.destroy(); }
    });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); } });
  });
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function isLoopback(req) {
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
}

function publicWifi(wifi) {
  const { passphrase, guest, ...rest } = wifi;
  return { ...rest, passphraseSet: Boolean(passphrase), guest: guest && { ...guest, passphrase: undefined } };
}

const routes = {
  'POST /api/login': async (req, res) => {
    const { username, password } = await readBody(req);
    const token = login(username, password);
    if (!token) return send(res, 401, { error: 'invalid credentials' });
    send(res, 200, { token });
  },

  'GET /api/wifi': requireSession(async (req, res) => {
    send(res, 200, publicWifi(loadSettings().wifi));
  }),

  'POST /api/wifi': requireSession(async (req, res) => {
    const update = await readBody(req);
    const settings = loadSettings();
    for (const key of WIFI_FIELDS) if (key in update) settings.wifi[key] = update[key];
    const problem = validateWifi(settings.wifi);
    if (problem) return send(res, 400, { error: problem });
    saveSettings(settings);
    log('wifi settings updated');
    fs.writeFileSync('hostapd.conf', buildHostapdConfig(settings.wifi), { mode: 0o600 });
    const output = await applyConfig(settings.wifi.iface);
    send(res, 200, { applied: true, output });
  }),

  'GET /api/clients': requireSession(async (req, res) => {
    send(res, 200, { stations: await listStations(loadSettings().wifi.iface) });
  }),

  'GET /api/backup': requireSession(async (req, res, url) => {
    const name = url.searchParams.get('file') || '';
    if (!/^[A-Za-z0-9_-]+\.json$/.test(name)) return send(res, 400, { error: 'invalid backup name' });
    const file = path.resolve(BACKUP_DIR, name);
    if (path.dirname(file) !== BACKUP_DIR) return send(res, 400, { error: 'invalid backup name' });
    res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  }),

  'GET /api/cellular': requireSession(async (req, res) => {
    send(res, 200, getCellular());
  }),

  'POST /api/cellular': requireSession(async (req, res) => {
    send(res, 200, updateCellular(await readBody(req)));
  }),

  // Called only by the local LTE modem daemon for every incoming SMS.
  'POST /api/sms/incoming': async (req, res) => {
    if (!isLoopback(req)) return send(res, 403, { error: 'forbidden' });
    const { from, text } = await readBody(req);
    send(res, 200, await handleSms(from, text));
  }
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const handler = routes[`${req.method} ${url.pathname}`];
  if (!handler) return send(res, 404, { error: 'not found' });
  try {
    await handler(req, res, url);
  } catch (error) {
    log(`request failed: ${req.method} ${url.pathname}`);
    send(res, 500, { error: 'internal error' });
  }
}).listen(Number(process.env.PORT) || 8080, () => log('WiFiAdmin listening'));
