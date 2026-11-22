export function getWifiSignalQuality(level) {
  if (!Number.isFinite(level)) {
    return 'Unknown';
  }
  if (level >= -60) {
    return 'Strong';
  }
  if (level >= -75) {
    return 'Fair';
  }
  return 'Weak';
}
