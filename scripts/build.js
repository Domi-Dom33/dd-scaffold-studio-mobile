const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const BUILD = (process.env.GITHUB_SHA || 'local').slice(0, 7);

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'vendor'), { recursive: true });

let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// CSS inline -> styles.css
const cssParts = [];
html = html.replace(/<style>([\s\S]*?)<\/style>/g, (m, css) => {
  cssParts.push(css);
  return '<link rel="stylesheet" href="styles.css">';
});

// Scripts inline -> vendor/*.js (librairies) + app.js (code applicatif)
const vendorFiles = {};
const appParts = [];
let appTagPlaced = false;
html = html.replace(/<script>([\s\S]*?)<\/script>/g, (m, js) => {
  let name = null;
  if (/Three\.js Authors/.test(js)) name = 'three.min.js';
  else if (/denso-wave\.com\/qrcode|function qrcode\s*\(/.test(js)) name = 'qrcode.min.js';
  if (name) {
    const rel = 'vendor/' + name;
    vendorFiles[rel] = vendorFiles[rel] ? vendorFiles[rel] + '\n;\n' + js : js;
    return '<script src="' + rel + '" defer></script>';
  }
  appParts.push(js);
  if (!appTagPlaced) {
    appTagPlaced = true;
    return '<script src="app.js" defer></script>';
  }
  return '';
});

if (cssParts.length) fs.writeFileSync(path.join(DIST, 'styles.css'), cssParts.join('\n'));
for (const rel of Object.keys(vendorFiles)) fs.writeFileSync(path.join(DIST, rel), vendorFiles[rel]);
if (appParts.length) {
  let app = appParts.join('\n;\n');
  app = app.replace(/APPINFO\.version="[^"]*"/, 'APPINFO.version="' + VERSION + ' mobile"');
  fs.writeFileSync(path.join(DIST, 'app.js'), app);
}

// Assets statiques
for (const f of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'README.md', 'LICENSE']) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(DIST, f));
}

// Service worker estampillé (version + build) avec la liste des assets du build
let sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
sw = sw.replace(/const VERSION='[^']*';/, "const VERSION='" + VERSION + "';");
sw = sw.replace(/const BUILD='[^']*';/, "const BUILD='" + BUILD + "';");
const extra = [];
if (cssParts.length) extra.push('styles.css');
if (appParts.length) extra.push('app.js');
for (const rel of Object.keys(vendorFiles)) extra.push(rel);
if (extra.length) {
  sw = sw.replace(/'icon-maskable-512\.png'\];/, "'icon-maskable-512.png'," + extra.map(x => "'" + x + "'").join(',') + '];');
}
fs.writeFileSync(path.join(DIST, 'sw.js'), sw);

fs.writeFileSync(path.join(DIST, 'index.html'), html);

const kb = p => (fs.statSync(p).size / 1024).toFixed(0);
console.log('Build OK -> dist/  (version ' + VERSION + ', build ' + BUILD + ')');
console.log('  index.html : ' + kb(path.join(ROOT, 'index.html')) + ' Ko -> ' + kb(path.join(DIST, 'index.html')) + ' Ko');
if (cssParts.length) console.log('  styles.css : ' + kb(path.join(DIST, 'styles.css')) + ' Ko');
for (const rel of Object.keys(vendorFiles)) console.log('  ' + rel + ' : ' + kb(path.join(DIST, rel)) + ' Ko');
if (appParts.length) console.log('  app.js     : ' + kb(path.join(DIST, 'app.js')) + ' Ko');
