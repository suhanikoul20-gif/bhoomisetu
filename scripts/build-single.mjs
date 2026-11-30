// Builds dist/bhoomisetu.html: the whole app in one file (styles and scripts inlined),
// for sharing as a single page or opening offline.  Run: node scripts/build-single.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let html = readFileSync(join(root, 'index.html'), 'utf8');

html = html.replace(/<link rel="stylesheet" href="assets\/styles\.css">/, () => `<style>\n${readFileSync(join(root, 'assets/styles.css'), 'utf8')}\n</style>`);
html = html.replace(/<link rel="icon" href="assets\/favicon\.svg" type="image\/svg\+xml">/, () => {
  const svg = readFileSync(join(root, 'assets/favicon.svg'), 'utf8').trim();
  return `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(svg)}">`;
});
html = html.replace(/<script src="(src\/[\w-]+\.js)"><\/script>/g, (_, file) => {
  const code = readFileSync(join(root, file), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script>\n/* ${file} */\n${code}\n</script>`;
});

const out = join(root, 'dist', 'bhoomisetu.html');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log('Wrote', out, (html.length / 1024).toFixed(0) + ' KB');
