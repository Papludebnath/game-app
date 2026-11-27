const { describe, expect, it } = require('@jest/globals');
const {
  getWifiSignalPercent,
  getWifiSignalQuality,
} = require('./networkDiagnostics');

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

  it('estimates signal percentage from RSSI and clamps out-of-range values', () => {
    expect(getWifiSignalPercent(-75)).toBe(50);
    expect(getWifiSignalPercent(-120)).toBe(0);
    expect(getWifiSignalPercent(-40)).toBe(100);
    expect(getWifiSignalPercent(Number.NaN)).toBeNull();
  });
});
