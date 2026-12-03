import { exec } from 'node:child_process';

function run(command) {
  return new Promise(resolve => {
    exec(command, (error, stdout, stderr) => resolve((stdout || '') + (stderr || '')));
  });
}

export function applyConfig(iface) {
  return run(`hostapd_cli -i ${iface} reload`);
}

export async function listStations(iface) {
  const output = await run(`hostapd_cli -i ${iface} all_sta`);
  return output.split('\n')
    .filter(line => /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(line.trim()))
    .map(mac => ({ mac: mac.trim() }));
}
