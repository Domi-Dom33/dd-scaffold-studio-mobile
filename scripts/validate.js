const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const distMode = process.argv.includes('--dist');
const base = distMode ? path.join(ROOT, 'dist') : ROOT;

let errors = 0;
let warnings = 0;
const err = m => { errors++; console.error('ERREUR: ' + m); };
const warn = m => { warnings++; console.warn('warning: ' + m); };
const ok = m => console.log('ok: ' + m);

const need = f => {
  if (!fs.existsSync(path.join(base, f))) err('fichier manquant: ' + f);
  else ok(f);
};

need('index.html');
need('sw.js');
need('manifest.webmanifest');
need('README.md');
need('LICENSE');

let manifest = null;
try {
  manifest = JSON.parse(fs.readFileSync(path.join(base, 'manifest.webmanifest'), 'utf8'));
  ok('manifest.webmanifest: JSON valide');
} catch (e) {
  err('manifest.webmanifest: JSON invalide (' + e.message + ')');
}

if (manifest) {
  for (const ic of manifest.icons || []) {
    if (!fs.existsSync(path.join(base, ic.src))) err('icône manquante: ' + ic.src);
    else ok('icône ' + ic.src);
  }
  if (!manifest.id) warn('manifest: champ "id" manquant');
  if (!(manifest.icons || []).some(i => (i.purpose || '').includes('maskable'))) {
    warn('manifest: aucune icône "maskable"');
  }
}

const icon512 = path.join(base, 'icon-512.png');
if (fs.existsSync(icon512) && fs.statSync(icon512).size > 100 * 1024) {
  warn('icon-512.png trop lourde (' + (fs.statSync(icon512).size / 1024).toFixed(0) + ' Ko > 100 Ko) — la compresser (pngquant, oxipng, ou Squoosh)');
}

const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
const htmlNoJs = html.replace(/<script>[\s\S]*?<\/script>/g, '');
for (const m of htmlNoJs.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const u = m[1];
  if (/^(https?:|#|data:|mailto:)/.test(u)) continue;
  if (!fs.existsSync(path.join(base, u))) err('référence rompue dans index.html: ' + u);
}
ok('références locales de index.html vérifiées');

if (!distMode && fs.statSync(path.join(base, 'index.html')).size > 500 * 1024) {
  warn('index.html monolithique (' + (fs.statSync(path.join(base, 'index.html')).size / 1024).toFixed(0) + ' Ko) — lancer "npm run build" pour produire le split dans dist/');
}

const sw = fs.readFileSync(path.join(base, 'sw.js'), 'utf8');
const pkgPath = path.join(ROOT, 'package.json');
if (fs.existsSync(pkgPath)) {
  const v = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;
  const m = sw.match(/const VERSION='([^']*)';/);
  if (m && m[1] !== v) warn('sw.js VERSION (' + m[1] + ') != package.json (' + v + ')');
  else ok('sw.js VERSION aligné avec package.json (' + v + ')');
}

console.log('\n' + errors + ' erreur(s), ' + warnings + ' warning(s)');
process.exit(errors ? 1 : 0);
