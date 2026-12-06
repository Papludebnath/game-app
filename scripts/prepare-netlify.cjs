// Assembles the folder that is uploaded to Netlify.
// Run after `npm run build:html`, which writes the single-file bundle to
// game.html. This copies it to index.html and adds the two assets the bundle
// references by absolute URL, so nothing 404s on the deployed site.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const outputDir = path.join(root, 'netlify-upload');
const outputAssetsDir = path.join(outputDir, 'assets');

const files = [
  { from: path.join(root, 'game.html'), to: path.join(outputDir, 'index.html') },
  { from: path.join(root, 'assets', 'icon.png'), to: path.join(outputAssetsDir, 'icon.png') },
  { from: path.join(root, 'assets', 'favicon.png'), to: path.join(outputAssetsDir, 'favicon.png') },
];

if (!fs.existsSync(files[0].from)) {
  console.error('game.html is missing. Run `npm run build:html` first.');
  process.exit(1);
}

fs.mkdirSync(outputAssetsDir, { recursive: true });
for (const file of files) {
  fs.copyFileSync(file.from, file.to);
  console.log(`${path.relative(root, file.to)}  <-  ${path.relative(root, file.from)}`);
}

// Every route is handled by the single page, so unknown paths fall back to it.
fs.writeFileSync(path.join(outputDir, '_redirects'), '/*    /index.html   200\n');
console.log('netlify-upload is ready to deploy');
