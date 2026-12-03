// First-boot setup: node setup.js <new-admin-password>
import { createCredential } from './lib/auth.js';

createCredential(process.argv[2]);
console.log('Administrator credential created.');
