const { describe, it, expect } = require('@jest/globals');
const { NetworkStateType } = require('expo-network');
const { getNetworkStatus } = require('./networkStatus');

describe('network status labels', () => {
  it('distinguishes Wi-Fi without internet from usable Wi-Fi', () => {
    expect(
      getNetworkStatus({
        type: NetworkStateType.WIFI,
        isConnected: true,
        isInternetReachable: false,
      }),
    ).toBe('Wi-Fi · no internet');
    expect(
      getNetworkStatus({
        type: NetworkStateType.WIFI,
        isConnected: true,
        isInternetReachable: true,
      }),
    ).toBe('Wi-Fi connected');
  });

  it('reports offline and unknown browser connection types honestly', () => {
    expect(
      getNetworkStatus({
        type: NetworkStateType.NONE,
        isConnected: false,
      }),
    ).toBe('Offline');
    expect(
      getNetworkStatus({
        type: NetworkStateType.UNKNOWN,
        isConnected: true,
      }),
    ).toBe('Connected · type unavailable');
  });
});
