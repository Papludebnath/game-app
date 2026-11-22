import { NetworkStateType } from 'expo-network';

export function getNetworkStatus(networkState) {
  if (!networkState || networkState.isConnected == null) {
    return 'Checking…';
  }
  if (!networkState.isConnected || networkState.type === NetworkStateType.NONE) {
    return 'Offline';
  }
  if (networkState.type === NetworkStateType.WIFI) {
    return networkState.isInternetReachable === false
      ? 'Wi-Fi · no internet'
      : 'Wi-Fi connected';
  }
  if (networkState.type === NetworkStateType.CELLULAR) {
    return 'Mobile data';
  }
  if (networkState.type === NetworkStateType.ETHERNET) {
    return 'Ethernet';
  }
  return 'Connected · type unavailable';
}
