// Creates (or resets) an administrator from the server's command line. There is deliberately no
// public endpoint for this. Usage:
//   npm run create-admin -- <username> ["Display Name"]
// A temporary passphrase is printed ONCE to this terminal; the admin must change it at first sign-in.
// Stop the server first when using the PGlite (DATA_DIR) database: it allows one process at a time.
import 'dotenv/config';
import { createContext } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/index.js';
import { generatePassphrase, hashPassword } from '../src/services/passwords.js';
import { normaliseDisplayName, normaliseUsername } from '../src/services/auth.js';

const [rawUsername, rawDisplayName] = process.argv.slice(2);
if (!rawUsername) {
  console.error('Usage: npm run create-admin -- <username> ["Display Name"]');
  process.exit(2);
}

const config = loadConfig();
const db = await openDatabase({ databaseUrl: config.databaseUrl, dataDir: config.dataDir });
try {
  const { repos } = createContext({ db, config });
  const username = normaliseUsername(rawUsername);
  const displayName = normaliseDisplayName(rawDisplayName, username);
  const temporaryPassword = generatePassphrase(5);
  const passwordHash = await hashPassword(temporaryPassword);
  const existing = await repos.users.findByUsername(username);
  if (existing) {
    await repos.users.update(existing.id, { role: 'admin', status: 'active' });
    await repos.users.setPassword(existing.id, passwordHash, { mustChange: true });
    await repos.sessions.removeForUser(existing.id);
    await repos.audit.record({ actor: null, action: 'cli.admin_reset', target: existing });
    console.log(`Updated "${username}" to an active administrator and reset its password.`);
  } else {
    const user = await repos.users.create(null, { username, displayName, role: 'admin', passwordHash, mustChangePassword: true });
    await repos.audit.record({ actor: null, action: 'cli.admin_created', target: user });
    console.log(`Created administrator "${username}".`);
  }
  console.log(`Temporary password (shown once; you must change it at first sign-in):\n\n  ${temporaryPassword}\n`);
} catch (err) {
  console.error(`Could not create the administrator: ${err.message}`);
  process.exitCode = 1;
} finally {
  await db.close();
}
