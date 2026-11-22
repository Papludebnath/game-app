const { describe, expect, it } = require('@jest/globals');
const { getWifiSignalQuality } = require('./networkDiagnostics');

describe('getWifiSignalQuality', () => {
  it('classifies strong, fair, and weak signal levels', () => {
    expect(getWifiSignalQuality(-60)).toBe('Strong');
    expect(getWifiSignalQuality(-61)).toBe('Fair');
    expect(getWifiSignalQuality(-75)).toBe('Fair');
    expect(getWifiSignalQuality(-76)).toBe('Weak');
  });

  it('marks invalid signal levels as unknown', () => {
    expect(getWifiSignalQuality(Number.NaN)).toBe('Unknown');
    expect(getWifiSignalQuality(undefined)).toBe('Unknown');
  });
});
