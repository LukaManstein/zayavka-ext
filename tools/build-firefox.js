// Собирает версию для Firefox в dist/firefox из тех же файлов, что и для Chrome.
// Версия берётся из manifest.json, поэтому Chrome и Firefox всегда одной версии.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist', 'firefox');
const ADDON_ID = 'zayavka-ext@lukamanstein';
const REPO = 'LukaManstein/zayavka-ext';

const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
m.background = { scripts: ['background.js'] };   // Firefox: фоновый скрипт вместо service worker
m.browser_specific_settings = {
  gecko: {
    id: ADDON_ID,
    strict_min_version: '128.0',
    // Firefox сам проверяет этот файл и ставит новую подписанную версию
    update_url: `https://raw.githubusercontent.com/${REPO}/main/firefox/updates.json`,
    data_collection_permissions: { required: ['none'] }
  }
};

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(m, null, 2));
for (const f of ['content.js', 'background.js']) fs.copyFileSync(path.join(root, f), path.join(out, f));
console.log(`Firefox ${m.version} -> ${out}`);
