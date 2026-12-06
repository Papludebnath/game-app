// Serves the newest APK in builds/ over the LAN so a phone on the same Wi-Fi can
// download and install it. Usage: node scripts/serve-apk.cjs [port]
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const PORT = Number(process.argv[2] || 8765);
const BUILDS_DIR = path.join(__dirname, '..', 'builds');

function findNewestApk() {
  if (!fs.existsSync(BUILDS_DIR)) return null;

  const apks = fs
    .readdirSync(BUILDS_DIR)
    .filter((name) => name.toLowerCase().endsWith('.apk'))
    .map((name) => {
      const filePath = path.join(BUILDS_DIR, name);
      return { name, filePath, mtime: fs.statSync(filePath).mtimeMs };
    })
    .sort((a, b) => b.mtime - a.mtime);

  return apks[0] ?? null;
}

function lanAddresses() {
  const addresses = [];
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const entry of interfaces ?? []) {
      if (entry.family === 'IPv4' && !entry.internal) {
        addresses.push(entry.address);
      }
    }
  }
  return addresses;
}

const server = http.createServer((request, response) => {
  const urlPath = (request.url || '/').split('?')[0];

  if (urlPath === '/') {
    const apk = findNewestApk();
    if (!apk) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('No APK found in builds/.');
      return;
    }

    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    response.end(
      [
        '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">',
        '<body style="font-family:system-ui;background:#090C0D;color:#EDF7F4;padding:24px">',
        `<p>Serving <strong>${apk.name}</strong></p>`,
        `<p><a style="color:#19D3B4;font-size:20px" href="/download.apk">Download the APK</a></p>`,
        '</body>',
      ].join(''),
    );
    return;
  }

  if (urlPath === '/download.apk') {
    const apk = findNewestApk();
    if (!apk) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('No APK found in builds/.');
      return;
    }

    const stat = fs.statSync(apk.filePath);
    response.writeHead(200, {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Length': stat.size,
      'Content-Disposition': `attachment; filename="${apk.name}"`,
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(apk.filePath).pipe(response);
    console.log(`served ${apk.name} to ${request.socket.remoteAddress}`);
    return;
  }

  response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end('not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`APK server on port ${PORT}`);
  for (const address of lanAddresses()) {
    console.log(`  http://${address}:${PORT}/`);
  }
});
