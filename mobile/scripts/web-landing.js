// Post-build step for the web version: the Expo app moves to /play and a static landing page
// (web-landing/) is served at "/". Expo's exported assets use absolute /_expo/... paths,
// so play.html works from /play. Hosting rewrites /play and the SPA catch-all to /play.html.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const landing = path.join(root, 'web-landing');

fs.renameSync(path.join(dist, 'index.html'), path.join(dist, 'play.html'));
for (const file of fs.readdirSync(landing)) {
  fs.copyFileSync(path.join(landing, file), path.join(dist, file));
}
console.log('Landing page installed: dist/index.html, game moved to dist/play.html');
