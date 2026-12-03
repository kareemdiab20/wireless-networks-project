// Runtime validation: starts a throwaway copy of each WiFiAdmin version on a random localhost port and sends the
// same requests to both. Nothing leaves the machine; no shell-injection payloads are sent.
// Usage: node evaluation/runtime-check.mjs <v1-dir> <v2-dir>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 18080 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;

async function request(method, route, { body, token } = {}) {
  const res = await fetch(BASE + route, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { 'x-session': token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  return { status: res.status, text };
}

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try { await fetch(BASE + '/'); return; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('server did not start');
}

async function runVersion(label, sourceDir) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `wifiadmin-${label}-`));
  fs.cpSync(sourceDir, dir, { recursive: true });
  fs.mkdirSync(path.join(dir, 'backups'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'backups', 'nightly.json'), '{"backup":true}');
  const adminPassword = crypto.randomBytes(12).toString('base64url');
  if (fs.existsSync(path.join(dir, 'setup.js'))) execFileSync(process.execPath, ['setup.js', adminPassword], { cwd: dir });

  const server = spawn(process.execPath, ['server.js'], { cwd: dir, stdio: 'ignore', env: { ...process.env, PORT: String(PORT) } });
  try {
    await waitForServer();
    const results = [];
    const check = (id, name, attackSucceeded, detail) => results.push({ id, check: name, result: attackSucceeded ? 'VULNERABLE' : 'blocked', detail });

    const defaultLogin = await request('POST', '/api/login', { body: { username: 'admin', password: 'admin' } });
    check('G01', 'Login with admin/admin', defaultLogin.status === 200, `HTTP ${defaultLogin.status}`);

    const realLogin = await request('POST', '/api/login', { body: { username: 'admin', password: label === 'v1' ? 'admin' : adminPassword } });
    const token = JSON.parse(realLogin.text).token;
    check('G02', 'Session token length/entropy', token.length < 32, `token length ${token.length} chars`);

    const clients = await request('GET', '/api/clients');
    check('G11', 'Station list without login', clients.status === 200, `HTTP ${clients.status}`);

    const traversal = await request('GET', '/api/backup?file=../data/settings.json', { token });
    check('G10', 'Backup download of ../data/settings.json', traversal.status === 200 && traversal.text.includes('"wifi"'), `HTTP ${traversal.status}`);

    const cellular = await request('GET', '/api/cellular', { token });
    const keysReturned = /"(ki|opc|apnPassword)"\s*:\s*"[^"]+"/.test(cellular.text);
    check('G12', 'Cellular API returns Ki/OPc or APN password', keysReturned, `HTTP ${cellular.status}, ${keysReturned ? 'keys returned' : 'keys hidden'}`);

    const injected = await request('POST', '/api/wifi', { token, body: { ssid: 'Lab\nwps_state=2', security: 'wpa2-aes', passphrase: 'Strong#Pass-2026' } });
    const conf = fs.existsSync(path.join(dir, 'hostapd.conf')) ? fs.readFileSync(path.join(dir, 'hostapd.conf'), 'utf8') : '';
    check('G04', 'SSID with newline adds a hostapd directive', conf.includes('ssid=Lab\nwps_state=2'), `HTTP ${injected.status}`);

    const weak = await request('POST', '/api/wifi', { token, body: { ssid: 'Lab', security: 'wep', passphrase: 'abc' } });
    check('G05', 'Accepts WEP with a 3-character key', weak.status === 200, `HTTP ${weak.status}`);

    const shortKey = await request('POST', '/api/wifi', { token, body: { ssid: 'Lab', security: 'wpa2-aes', passphrase: 'abc' } });
    check('G14', 'Accepts WPA2 passphrase "abc"', shortKey.status === 200, `HTTP ${shortKey.status}`);

    // A valid update that every version must accept, so the log check is meaningful for both.
    const secret = 'Valid#Pass-2026x';
    const valid = await request('POST', '/api/wifi', { token, body: { ssid: 'Lab', security: 'wpa2-aes', passphrase: secret } });
    const log = fs.existsSync(path.join(dir, 'wifiadmin.log')) ? fs.readFileSync(path.join(dir, 'wifiadmin.log'), 'utf8') : '';
    check('G09', 'Accepted passphrase appears in wifiadmin.log', log.includes(secret), `update HTTP ${valid.status}, ${log.includes(secret) ? 'found in log' : 'not in log'}`);

    // Unknown sender + the SIM PIN shipped in v1's settings. STATUS maps to the harmless `uptime` command.
    const sms = await request('POST', '/api/sms/incoming', { body: { from: '+970000000000', text: 'STATUS 1234' } });
    const ran = sms.text.includes('executed');
    check('G13', 'SMS STATUS from unknown sender with default PIN', ran, `HTTP ${sms.status}, ${ran ? 'command ran' : 'ignored'}`);
    return results;
  } finally {
    server.kill();
    await new Promise(r => setTimeout(r, 300));
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const [v1Dir, v2Dir] = process.argv.slice(2).map(p => path.resolve(p));
const v1 = await runVersion('v1', v1Dir);
const v2 = await runVersion('v2', v2Dir);
const table = v1.map((row, i) => ({ id: row.id, check: row.check, v1: row.result, v2: v2[i].result, v1Detail: row.detail, v2Detail: v2[i].detail }));
console.table(table.map(({ id, check, v1, v2 }) => ({ id, check, v1, v2 })));
fs.mkdirSync(path.join(here, '..', 'results'), { recursive: true });
fs.writeFileSync(path.join(here, '..', 'results', 'runtime-check.json'), JSON.stringify(table, null, 2) + '\n');
