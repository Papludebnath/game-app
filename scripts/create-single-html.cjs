const fs = require('node:fs');
const path = require('node:path');

const distDirectory = path.resolve(__dirname, '..', 'dist');
const htmlPath = path.join(distDirectory, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const bundleReference = html.match(/<script src="([^"]+)" defer><\/script>/);

if (!bundleReference) {
  throw new Error('Could not find the Expo web JavaScript bundle in dist/index.html.');
}

const bundlePath = path.join(distDirectory, bundleReference[1].replace(/^[/\\]+/, ''));
if (!fs.existsSync(bundlePath)) {
  throw new Error(`Expo web JavaScript bundle was not found: ${bundlePath}`);
}

const bundle = fs
  .readFileSync(bundlePath, 'utf8')
  .replace(/<\/script/gi, () => '<\\/script');
const singleFileHtml = html
  .replace(
    /<script>\s*if \('serviceWorker' in navigator\)[\s\S]*?<\/script>\s*/,
    '',
  )
  .replace(/<link rel="manifest" href="[^"]+"\s*\/?>\s*/g, '')
  .replace(/<link rel="icon" href="[^"]+"\s*\/?>\s*/g, '')
  .replace(bundleReference[0], () => `<script>${bundle}</script>`);

fs.writeFileSync(path.resolve(__dirname, '..', 'game.html'), singleFileHtml);
console.log('Created game.html as a self-contained web app.');
