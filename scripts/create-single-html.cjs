const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const distDirectory = path.join(projectRoot, 'dist');
const assetsDirectory = path.join(distDirectory, 'assets');
const htmlPath = path.join(distDirectory, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const FONT_EXTENSIONS = new Set(['.ttf', '.otf', '.woff', '.woff2']);

function walkFiles(directory) {
  if (!fs.existsSync(directory)) return [];

  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walkFiles(fullPath) : [fullPath];
  });
}

// Icon fonts are the bulk of the exported assets. Only inline the families the
// app actually imports from @expo/vector-icons; the rest would never render.
function collectUsedIconFamilies(sourceDirectory) {
  const families = new Set();
  const importPattern =
    /import\s*\{([^}]+)\}\s*from\s*['"]@expo\/vector-icons['"]/g;

  for (const filePath of walkFiles(sourceDirectory)) {
    if (!/\.(js|jsx|ts|tsx)$/.test(filePath)) continue;

    const contents = fs.readFileSync(filePath, 'utf8');
    for (const match of contents.matchAll(importPattern)) {
      for (const importedName of match[1].split(',')) {
        const family = importedName.split(/\s+as\s+/)[0].trim();
        if (family) families.add(family);
      }
    }
  }

  return families;
}

const usedIconFamilies = collectUsedIconFamilies(
  path.join(projectRoot, 'src'),
);
const assetFiles = walkFiles(assetsDirectory);
const assetsByRelativePath = new Map();
const assetsByFileName = new Map();

for (const filePath of assetFiles) {
  assetsByRelativePath.set(
    path.relative(assetsDirectory, filePath).split(path.sep).join('/'),
    filePath,
  );
  assetsByFileName.set(path.basename(filePath), filePath);
}

function toDataUri(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const mimeType = MIME_TYPES[extension];
  if (!mimeType) return null;

  return `data:${mimeType};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

const inlinedAssets = [];
const skippedAssets = [];
const unresolvedAssets = [];

function inlineAssetUrls(contents) {
  return contents.replace(
    /\/assets\/[A-Za-z0-9_@./%-]+/g,
    (url) => {
      const relativePath = url.replace(/^\/assets\//, '');
      const filePath =
        assetsByRelativePath.get(relativePath) ??
        assetsByFileName.get(path.basename(relativePath));

      if (!filePath) {
        if (!unresolvedAssets.includes(url)) unresolvedAssets.push(url);
        return url;
      }

      const extension = path.extname(filePath).toLowerCase();
      if (FONT_EXTENSIONS.has(extension)) {
        const family = path.basename(filePath).split('.')[0];
        if (!usedIconFamilies.has(family)) {
          if (!skippedAssets.includes(url)) skippedAssets.push(url);
          return url;
        }
      }

      const dataUri = toDataUri(filePath);
      if (!dataUri) {
        if (!unresolvedAssets.includes(url)) unresolvedAssets.push(url);
        return url;
      }

      if (!inlinedAssets.includes(url)) inlinedAssets.push(url);
      return dataUri;
    },
  );
}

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

  return `<script>${inlineAssetUrls(bundle)}</script>`;
});

let inlineIndex = 0;
const singleFileHtml = inlineAssetUrls(
  html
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
    .replace(scriptReferencePattern, () => inlineScripts[inlineIndex++]),
);

if (inlineIndex !== inlineScripts.length) {
  throw new Error(
    `Inlined ${inlineIndex} of ${inlineScripts.length} Expo web bundles.`,
  );
}

fs.writeFileSync(path.join(projectRoot, 'game.html'), singleFileHtml);

console.log(
  `Created game.html as a self-contained web app with ${inlineScripts.length} inlined bundles.`,
);
console.log(`Inlined ${inlinedAssets.length} assets as data URIs.`);
if (skippedAssets.length > 0) {
  console.log(
    `Skipped ${skippedAssets.length} unused icon fonts (only ${[...usedIconFamilies].join(', ') || 'none'} imported in src).`,
  );
}
if (unresolvedAssets.length > 0) {
  console.log(
    `Left ${unresolvedAssets.length} asset URLs unresolved: ${unresolvedAssets.join(', ')}`,
  );
}
