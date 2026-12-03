import { execFile } from 'node:child_process';

const IFACE_PATTERN = /^[a-z][a-z0-9]{1,14}$/;

function hostapdCli(iface, ...args) {
  if (!IFACE_PATTERN.test(iface)) return Promise.reject(new Error('invalid interface name'));
  return new Promise(resolve => {
    execFile('hostapd_cli', ['-i', iface, ...args], (error, stdout, stderr) => resolve((stdout || '') + (stderr || '')));
  });
}

export function applyConfig(iface) {
  return hostapdCli(iface, 'reload');
}

export async function listStations(iface) {
  const output = await hostapdCli(iface, 'all_sta');
  return output.split('\n')
    .filter(line => /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(line.trim()))
    .map(mac => ({ mac: mac.trim() }));
}
