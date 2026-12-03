// Generates hostapd.conf with the real v1 and v2 generators and writes them to evaluation/configs/.
//  1. default: each version's shipped data/settings.json (v2 needs passphrases, so the demo ones below are filled in)
//  2. hostile: an attacker-controlled update (SSID with injected directives, WEP, short key, open guest)
// Usage: node evaluation/config-check.mjs <v1-dir> <v2-dir>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, 'configs');
fs.mkdirSync(outDir, { recursive: true });
const [v1Dir, v2Dir] = process.argv.slice(2).map(p => path.resolve(p));
const load = dir => import(pathToFileURL(path.join(dir, 'lib/hostapd.js')));
const settings = dir => JSON.parse(fs.readFileSync(path.join(dir, 'data/settings.json'), 'utf8')).wifi;
const v1 = await load(v1Dir);
const v2 = await load(v2Dir);

const hostile = { iface: 'wlan0', ssid: 'Lab\nwps_state=2\nap_pin=00000000', security: 'wep', passphrase: 'abc', channel: 6, country: 'PS',
  guest: { enabled: true, ssid: 'Guest', security: 'open', isolate: false } };
const v2Default = settings(v2Dir);
v2Default.passphrase = 'Wireless#Lab-2026!';
v2Default.guest = { ...v2Default.guest, enabled: true, passphrase: 'Guest#Net-2026!x' };

const report = [];
function emit(name, version, wifi) {
  const problem = version.validateWifi(wifi);
  report.push({ case: name, accepted: problem === null, validationError: problem });
  if (problem === null) fs.writeFileSync(path.join(outDir, `${name}.conf`), version.buildHostapdConfig(wifi));
}
emit('v1-default', v1, settings(v1Dir));
emit('v1-hostile', v1, hostile);
emit('v2-default', v2, v2Default);
emit('v2-hostile', v2, hostile);
fs.writeFileSync(path.join(outDir, 'validation.json'), JSON.stringify(report, null, 2) + '\n');
console.table(report);
