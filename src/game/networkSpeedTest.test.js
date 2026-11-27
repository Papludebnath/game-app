const { describe, expect, it, jest } = require('@jest/globals');
const {
  MAX_SPEED_TEST_BYTES,
  measureDownloadSpeed,
} = require('./networkSpeedTest');

describe('measureDownloadSpeed', () => {
  it('measures a bounded download and sends a cache-busting request', async () => {
    const fetchImpl = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => '125000' },
      arrayBuffer: async () => new ArrayBuffer(125000),
    });
    const now = jest.fn().mockReturnValueOnce(1000).mockReturnValueOnce(2000);

    const result = await measureDownloadSpeed({ fetchImpl, now });

    expect(fetchImpl).toHaveBeenCalledWith(
      expect.stringContaining(`bytes=${MAX_SPEED_TEST_BYTES}`),
      expect.objectContaining({
        method: 'GET',
        headers: { 'Cache-Control': 'no-cache' },
      }),
    );
    expect(result).toEqual({
      bytesReceived: 125000,
      durationMs: 1000,
      downloadMbps: 1,
    });
  });

  it('rejects failed responses and responses exceeding the data limit', async () => {
    await expect(
      measureDownloadSpeed({
        fetchImpl: jest.fn().mockResolvedValue({
          ok: false,
          status: 503,
        }),
      }),
    ).rejects.toThrow('HTTP 503');

    await expect(
      measureDownloadSpeed({
        fetchImpl: jest.fn().mockResolvedValue({
          ok: true,
          status: 200,
          headers: { get: () => String(MAX_SPEED_TEST_BYTES + 1) },
        }),
      }),
    ).rejects.toThrow('exceeds the 250 KB data limit');
  });
});
