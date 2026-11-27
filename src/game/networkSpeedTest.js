export const MAX_SPEED_TEST_BYTES = 250000;

const SPEED_TEST_URL = 'https://speed.cloudflare.com/__down';

export async function measureDownloadSpeed({
  fetchImpl = globalThis.fetch,
  signal,
  now = Date.now,
} = {}) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('Network requests are unavailable on this device.');
  }

  const startedAt = now();
  const response = await fetchImpl(
    `${SPEED_TEST_URL}?bytes=${MAX_SPEED_TEST_BYTES}&cacheBust=${startedAt}`,
    {
      method: 'GET',
      headers: { 'Cache-Control': 'no-cache' },
      signal,
    },
  );

  if (!response.ok) {
    throw new Error(`Speed-test server returned HTTP ${response.status}.`);
  }

  const contentLength = response.headers?.get('content-length');
  if (contentLength != null && Number(contentLength) > MAX_SPEED_TEST_BYTES) {
    throw new Error('The speed-test response exceeds the 250 KB data limit.');
  }

  const body = await response.arrayBuffer();
  const bytesReceived = body.byteLength;
  if (bytesReceived === 0) {
    throw new Error('The speed-test server returned no data.');
  }
  if (bytesReceived > MAX_SPEED_TEST_BYTES) {
    throw new Error('The speed-test response exceeds the 250 KB data limit.');
  }

  const durationMs = Math.max(1, now() - startedAt);
  const downloadMbps = (bytesReceived * 8) / (durationMs * 1000);

  return { bytesReceived, durationMs, downloadMbps };
}
