import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const targets = ['theme-init.js', 'src', 'scripts', 'tests'];
const files = [];

function walk(entry) {
  const full = path.join(root, entry);
  if (!fs.existsSync(full)) return;
  const stat = fs.statSync(full);
  if (stat.isDirectory()) {
    for (const child of fs.readdirSync(full)) {
      walk(path.join(entry, child));
    }
  } else if (/\.(js|mjs)$/.test(entry)) {
    files.push(entry);
  }
}

for (const t of targets) walk(t);

let failed = 0;
for (const file of files.sort()) {
  try {
    execFileSync(process.execPath, ['--check', path.join(root, file)], {
      stdio: 'pipe',
    });
  } catch (err) {
    failed += 1;
    console.error(`Syntax error in ${file}:`);
    console.error(err.stderr?.toString() || err.message);
  }
}

if (failed > 0) {
  console.error(`\nCheck failed: ${failed} file(s) with syntax errors.`);
  process.exit(1);
}

console.log(`Syntax check passed (${files.length} JS/MJS files).`);
