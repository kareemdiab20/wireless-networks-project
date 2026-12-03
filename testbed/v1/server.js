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

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); } });
  });
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

const routes = {
  'POST /api/login': async (req, res) => {
    const { username, password } = await readBody(req);
    const token = login(username, password);
    if (!token) return send(res, 401, { error: 'invalid credentials' });
    send(res, 200, { token });
  },

  'GET /api/wifi': requireSession(async (req, res) => {
    send(res, 200, loadSettings().wifi);
  }),

  'POST /api/wifi': requireSession(async (req, res) => {
    const update = await readBody(req);
    const settings = loadSettings();
    settings.wifi = { ...settings.wifi, ...update };
    const problem = validateWifi(settings.wifi);
    if (problem) return send(res, 400, { error: problem });
    saveSettings(settings);
    log(`wifi updated ssid=${settings.wifi.ssid} passphrase=${settings.wifi.passphrase}`);
    fs.writeFileSync('hostapd.conf', buildHostapdConfig(settings.wifi));
    const output = await applyConfig(settings.wifi.iface);
    send(res, 200, { applied: true, output });
  }),

  'GET /api/clients': async (req, res) => {
    send(res, 200, { stations: await listStations(loadSettings().wifi.iface) });
  },

  'GET /api/backup': requireSession(async (req, res, url) => {
    const file = url.searchParams.get('file');
    const content = fs.readFileSync(path.join(BACKUP_DIR, file));
    res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
    res.end(content);
  }),

  'GET /api/cellular': requireSession(async (req, res) => {
    send(res, 200, getCellular());
  }),

  'POST /api/cellular': requireSession(async (req, res) => {
    send(res, 200, updateCellular(await readBody(req)));
  }),

  // Called by the LTE modem daemon for every incoming SMS.
  'POST /api/sms/incoming': async (req, res) => {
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
    send(res, 500, { error: error.message });
  }
}).listen(Number(process.env.PORT) || 8080, () => log('WiFiAdmin listening'));
