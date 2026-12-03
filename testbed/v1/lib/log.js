import fs from 'node:fs';

export function log(message) {
  const line = `${new Date().toISOString()} ${message}\n`;
  fs.appendFileSync('wifiadmin.log', line);
  process.stdout.write(line);
}
