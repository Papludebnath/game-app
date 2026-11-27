const fs = require('node:fs');
const path = require('node:path');

const distDirectory = path.resolve(__dirname, '..', 'dist');
const htmlPath = path.join(distDirectory, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

// Expo can emit several bundles (metro runtime, shared common chunk, entry).
// Collect every one of them so each is inlined, not just the first.
const scriptReferencePattern = /<script src="([^"]+)"(?:\s+defer)?\s*><\/script>/g;
const scriptReferences = [...html.matchAll(scriptReferencePattern)];

if (scriptReferences.length === 0) {
  throw new Error('Could not find the Expo web JavaScript bundle in dist/index.html.');
}

const inlineScripts = scriptReferences.map((reference) => {
  const bundlePath = path.join(
    distDirectory,
    reference[1].replace(/^[/\\]+/, ''),
  );

  if (!fs.existsSync(bundlePath)) {
    throw new Error(`Expo web JavaScript bundle was not found: ${bundlePath}`);
  }

  const bundle = fs
    .readFileSync(bundlePath, 'utf8')
    .replace(/<\/script/gi, () => '<\\/script');

  return `<script>${bundle}</script>`;
});

let inlineIndex = 0;
const singleFileHtml = html
  .replace(
    /<script>\s*if \('serviceWorker' in navigator\)[\s\S]*?<\/script>\s*/,
    '',
  )
  .replace(/<link rel="manifest" href="[^"]+"\s*\/?>\s*/g, '')
  .replace(/<link rel="icon" href="[^"]+"\s*\/?>\s*/g, '')
  .replace(
    /<link rel="(?:module)?preload"[^>]*href="[^"]*_expo\/static\/js[^"]*"[^>]*>\s*/g,
    '',
  )
  .replace(scriptReferencePattern, () => inlineScripts[inlineIndex++]);

if (inlineIndex !== inlineScripts.length) {
  throw new Error(
    `Inlined ${inlineIndex} of ${inlineScripts.length} Expo web bundles.`,
  );
}

fs.writeFileSync(path.resolve(__dirname, '..', 'game.html'), singleFileHtml);
console.log(
  `Created game.html as a self-contained web app with ${inlineScripts.length} inlined bundles.`,
);
