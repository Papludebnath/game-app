import { PermissionsAndroid, Platform } from 'react-native';
import WifiManager from 'react-native-wifi-reborn';

const SCAN_ERROR_MESSAGES = {
  couldNotScan: 'Android is limiting Wi-Fi scans. Wait a little and try again.',
  locationPermissionMissing:
    'Location permission is required by Android to scan nearby Wi-Fi networks.',
  locationServicesOff:
    'Turn on Location in Android settings, then scan nearby Wi-Fi again.',
};

function getErrorCode(error) {
  if (error && typeof error === 'object' && 'code' in error) {
    return String(error.code);
  }
  return '';
}

export async function scanNearbyNetworks() {
  if (Number(Platform.Version) >= 23) {
    const permission = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'Allow nearby Wi-Fi scanning',
        message:
          'Android requires location permission to scan nearby Wi-Fi networks. This app uses it only for Wi-Fi scanning and does not collect or store your location.',
        buttonNegative: 'Cancel',
        buttonPositive: 'Allow',
      },
    );

    if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
      const message =
        permission === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
          ? 'Enable location permission in app settings to scan nearby Wi-Fi networks.'
          : 'Location permission is needed to scan nearby Wi-Fi networks.';
      throw new Error(message);
    }
  }

  if (!(await WifiManager.isEnabled())) {
    throw new Error('Turn on Wi-Fi in Android settings, then scan again.');
  }

  try {
    return await WifiManager.reScanAndLoadWifiList();
  } catch (error) {
    const code = getErrorCode(error);
    if (SCAN_ERROR_MESSAGES[code]) {
      throw new Error(SCAN_ERROR_MESSAGES[code]);
    }

    const details =
      error instanceof Error ? error.message : String(error);
    throw new Error(`The nearby Wi-Fi scan failed. ${details}`);
  }
}
