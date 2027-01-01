import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const topFiles = ['index.html', 'favicon.svg', 'theme-init.js'];
for (const file of topFiles) {
  const srcPath = path.join(root, file);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing required file: ${file}`);
  }
  fs.copyFileSync(srcPath, path.join(dist, file));
}

fs.cpSync(path.join(root, 'src'), path.join(dist, 'src'), { recursive: true });

// Ensure GitHub Pages does not run Jekyll processing on static assets
fs.writeFileSync(path.join(dist, '.nojekyll'), '');

let totalBytes = 0;
function measure(dir) {
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) measure(full);
    else totalBytes += stat.size;
  }
}
measure(dist);

console.log(`Build complete: dist/ (${(totalBytes / 1024).toFixed(1)} KB total)`);
