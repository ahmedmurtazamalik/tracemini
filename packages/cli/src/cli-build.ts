import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function installedCliBuildId() {
  const cliDir = import.meta.filename.endsWith('.ts')
    ? path.resolve(import.meta.dirname, '../dist')
    : import.meta.dirname;
  if (!fs.existsSync(path.join(cliDir, 'index.js'))) {
    throw new Error('Use the installed TraceMini CLI or build it with npm run build -w @tracemini/cli.');
  }

  // Match the sorted JavaScript payload shipped by the Linux installer.
  const digest = createHash('sha256');
  for (const name of fs.readdirSync(cliDir).filter(name => name.endsWith('.js')).sort()) {
    const contents = fs.readFileSync(path.join(cliDir, name));
    digest.update(JSON.stringify([name, contents.length])).update(contents);
  }
  return digest.digest('hex');
}
