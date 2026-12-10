// Builds https://bestlie.web.app into dist/: the landing page (web/landing.html) at /,
// and the game itself as app.html, which firebase.json serves at /play.
// REST calls stay same-origin: Hosting rewrites /api/** to the Cloud Run backend (see firebase.json),
// so the backend needs no CORS setup. WebSockets go straight to Cloud Run (it accepts any origin).
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const env = {
  ...process.env,
  EXPO_PUBLIC_API_BASE_URL: '',
  EXPO_PUBLIC_WS_URL: 'wss://varianty-backend-kfdlkxbuja-lm.a.run.app/ws',
};

const result = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--clear'], {
  stdio: 'inherit',
  env,
  shell: true,
});
if (result.status !== 0) {
  if (result.status !== 0) process.exit(result.status ?? 1);

// Landing page at "/", game at /play (see scripts/web-landing.js).
require('./web-landing');
}

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
fs.renameSync(path.join(dist, 'index.html'), path.join(dist, 'app.html'));
fs.copyFileSync(path.join(root, 'web', 'landing.html'), path.join(dist, 'index.html'));
fs.copyFileSync(path.join(root, 'assets', 'logo.svg'), path.join(dist, 'logo.svg'));
// Support, privacy and account-deletion pages (linked from the store listings), served at /support, /privacy, /delete-account.
for (const file of ['support.html', 'privacy.html', 'delete-account.html', 'site.css']) {
  fs.copyFileSync(path.join(root, 'web', file), path.join(dist, file));
}
