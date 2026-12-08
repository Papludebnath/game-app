import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Network from 'expo-network';
import { getNetworkStatus } from '../game/networkStatus';
import {
  getWifiSignalPercent,
  getWifiSignalQuality,
} from '../game/networkDiagnostics';
import { scanNearbyNetworks } from '../game/wifiScanner';
import NetworkSpeedTest from '../components/NetworkSpeedTest';

function getConnectionLabel(networkState) {
  if (networkState?.isConnected == null) {
    return 'Checking…';
  }
  return networkState.isConnected ? 'Connected' : 'Not connected';
}

function getInternetLabel(networkState) {
  if (networkState?.isInternetReachable == null) {
    return 'Unknown';
  }
  return networkState.isInternetReachable ? 'Available' : 'Unavailable';
}

function InfoTile({ label, value, valueStyle }) {
  return (
    <View style={styles.infoTile}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, valueStyle]}>{value}</Text>
    </View>
  );
}

function TipCard({ title, children }) {
  return (
    <View style={styles.tipCard}>
      <Text style={styles.tipTitle}>{title}</Text>
      <Text style={styles.tipBody}>{children}</Text>
    </View>
  );
}

const recommendations = [
  'Move closer to the router and check again from the place you normally use your device.',
  'Place the router high and in the open, away from thick walls and metal objects.',
  'Try 2.4 GHz for greater range; try 5 GHz when you are closer and need more speed.',
  'For a hotspot, keep the phone nearby and where it has good mobile coverage.',
];

export default function NetworkToolScreen({
  visible,
  darkMatterCount,
}) {
  const networkState = Network.useNetworkState();
  const networkStatus = getNetworkStatus(networkState);
  const isConnected = networkState?.isConnected === true;
  const [selectedTipIndex, setSelectedTipIndex] = useState(null);

  const revealTip = () => {
    // Tips are free now: points are kept for the wallet payout.
    setSelectedTipIndex((previous) =>
      previous === null ? 0 : (previous + 1) % recommendations.length,
    );
  };
  const unlockedTip =
    selectedTipIndex === null ? null : recommendations[selectedTipIndex];

  return (
    <ScrollView
      style={[styles.screen, !visible && styles.hidden]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>PCLEN · NETWORK TOOL</Text>
      <Text style={styles.title}>Network detector</Text>
      <Text style={styles.subtitle}>
        Check your active connection and internet reachability. The Android app can
        also scan nearby Wi-Fi networks and signal strength.
      </Text>

      <View style={styles.lowDataCard}>
        <Text style={styles.lowDataTitle}>Low-data friendly</Text>
        <Text style={styles.lowDataBody}>
          2G-friendly: after installation, checks run on your device without
          background downloads or speed tests. Wi-Fi scans are local. A manual speed
          test downloads up to 250 KB of test data, plus network overhead.
        </Text>
      </View>

      <View style={styles.statusCard}>
        <View style={styles.statusHeading}>
          <View style={[styles.statusDot, isConnected && styles.statusDotConnected]} />
          <Text style={styles.statusCaption}>CURRENT CONNECTION</Text>
        </View>
        <Text style={styles.statusValue}>{networkStatus}</Text>
        <View style={styles.infoGrid}>
          <InfoTile label="Connection" value={getConnectionLabel(networkState)} />
          <InfoTile
            label="Internet"
            value={getInternetLabel(networkState)}
            valueStyle={
              networkState?.isInternetReachable === false && styles.valueWarning
            }
          />
          <InfoTile
            label="Wi-Fi scan"
            value={
              Platform.OS === 'android'
                ? 'Available below'
                : 'Unavailable on this platform'
            }
          />
        </View>
      </View>

      <NetworkSpeedTest isConnected={isConnected} visible={visible} />
      <NearbyWifiDetector />

      <View style={styles.notice}>
        <Text style={styles.noticeTitle}>How this tool works</Text>
        <Text style={styles.noticeBody}>
          This tool checks your active network and internet availability. Points
          collected in the radio tool unlock practical tips for spotting network
          bottlenecks and improving your connection. The advice also works without
          Wi-Fi, but it cannot change mobile data speed provided by your carrier or
          device radio power.
        </Text>
      </View>

      <View style={styles.toolResourceCard}>
        <View style={styles.resourceHeader}>
          <View>
            <Text style={styles.resourceLabel}>TOOL RESOURCE</Text>
            <Text style={styles.resourceCount}>{darkMatterCount} matter points</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reveal a practical network tip"
            disabled={darkMatterCount <= 0}
            onPress={revealTip}
            style={({ pressed }) => [
              styles.usePointButton,
              darkMatterCount <= 0 && styles.usePointButtonDisabled,
              pressed && styles.usePointButtonPressed,
            ]}
          >
            <Text style={styles.usePointButtonText}>Reveal tip</Text>
          </Pressable>
        </View>
        {unlockedTip ? (
          <Text style={styles.unlockedTip}>{unlockedTip}</Text>
        ) : (
          <Text style={styles.resourceHint}>
            Collect points in the radio tool to reveal practical connection tips here.
          </Text>
        )}
        <Text style={styles.resourceDisclaimer}>
          Tips are free and never spend points. Points stay in the wallet for the
          payout; they do not change radio power or Wi-Fi signal.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Improve Wi-Fi reception</Text>
      <TipCard title="Move closer">
        Reduce the distance to your router and keep it high, open, and away from thick
        walls or metal objects.
      </TipCard>
      <TipCard title="Choose the right band">
        2.4 GHz usually reaches farther. 5 GHz can be faster at shorter distances.
      </TipCard>
      <TipCard title="Reduce interference">
        Keep the router away from appliances and crowded corners. For a larger home,
        consider a well-placed mesh node or access point.
      </TipCard>

      <Text style={styles.sectionTitle}>Using a phone hotspot?</Text>
      <TipCard title="Check the hotspot phone">
        Keep it nearby, where it has good mobile coverage, and confirm hotspot sharing
        and your mobile data plan are active.
      </TipCard>

      <Text style={styles.sectionTitle}>Can hardware help?</Text>
      <TipCard title="Mesh node or Wi-Fi extender">
        A properly placed mesh node or extender can relay a router’s signal. Setup and
        performance depend on the device and placement.
      </TipCard>
      <TipCard title="USB cable or Wi-Fi adapter">
        A cable alone cannot boost radio reception. A compatible USB Wi-Fi adapter may
        improve reception on some computers; USB tethering shares a phone’s mobile
        internet, but does not amplify a distant Wi-Fi network.
      </TipCard>

      <Text style={styles.disclaimer}>
        Radio range depends on your device, router, surroundings, and network settings.
        The orbital effect is a visual simulation and does not change real radio signals.
      </Text>
    </ScrollView>
  );
}

function NearbyWifiDetector() {
  const [nearbyNetworks, setNearbyNetworks] = useState([]);
  const [scanError, setScanError] = useState(null);
  const [hasScanned, setHasScanned] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const sortedNetworks = [...nearbyNetworks].sort(
    (first, second) => second.level - first.level,
  );

  const handleScan = async () => {
    setIsScanning(true);
    setScanError(null);
    setNearbyNetworks([]);
    setHasScanned(false);
    try {
      const networks = await scanNearbyNetworks();
      setNearbyNetworks(networks);
      setHasScanned(true);
    } catch (error) {
      setScanError(
        error instanceof Error
          ? error.message
          : `Wi-Fi scan failed: ${String(error)}`,
      );
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <View style={styles.detectorCard}>
      <Text style={styles.noticeTitle}>Nearby Wi-Fi detector</Text>
      {Platform.OS === 'android' ? (
        <>
          <Text style={styles.noticeBody}>
            Scan nearby access points and compare their signal levels. Android
            requires location permission for Wi-Fi scanning; this app uses that
            permission only for the scan and does not collect or store your location.
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={isScanning}
            onPress={handleScan}
            style={({ pressed }) => [
              styles.scanButton,
              (isScanning || pressed) && styles.scanButtonPressed,
            ]}
          >
            <Text style={styles.scanButtonText}>
              {isScanning ? 'Scanning nearby networks…' : 'Scan nearby Wi-Fi'}
            </Text>
          </Pressable>
          {scanError ? <Text style={styles.scanError}>{scanError}</Text> : null}
          {hasScanned && sortedNetworks.length === 0 ? (
            <Text style={styles.scanHint}>
              No nearby Wi-Fi networks were found. Check that Wi-Fi is on and try
              again.
            </Text>
          ) : null}
          {sortedNetworks.map((network, index) => {
            const signalPercent = getWifiSignalPercent(network.level);
            return (
              <View
                key={`${network.BSSID || network.SSID}-${index}`}
                style={styles.networkRow}
              >
                <View style={styles.networkDetails}>
                  <Text style={styles.networkName} numberOfLines={1}>
                    {network.SSID || 'Hidden network'}
                  </Text>
                  <Text style={styles.networkSignal}>
                    {getWifiSignalQuality(network.level)} · {network.level} dBm
                    {signalPercent == null ? '' : ` · ~${signalPercent}% estimated`}
                  </Text>
                </View>
                <Text style={styles.networkSignalLevel}>
                  {network.level} dBm
                </Text>
              </View>
            );
          })}
        </>
      ) : (
        <Text style={styles.noticeBody}>
          Nearby Wi-Fi scanning is only supported in the Android app. iOS and web
          do not expose nearby network scan results; current connection and internet
          checks above are still available.
        </Text>
      )}
      <Text style={styles.scanHint}>
        This detector checks connectivity and Wi-Fi signal levels; it does not
        measure internet speed or latency or change device settings.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#090C0D',
  },
  hidden: {
    display: 'none',
  },
  content: {
    paddingTop: 64,
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  eyebrow: {
    color: '#19D3B4',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  title: {
    color: '#EDF4F1',
    fontSize: 30,
    fontWeight: '700',
    marginTop: 10,
  },
  subtitle: {
    color: '#91A19D',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 24,
  },
  statusCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#34433F',
    backgroundColor: '#0F1517',
  },
  lowDataCard: {
    padding: 14,
    marginBottom: 14,
    borderRadius: 14,
    backgroundColor: '#13201F',
    borderWidth: 1,
    borderColor: '#23413C',
  },
  lowDataTitle: {
    color: '#19D3B4',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 5,
  },
  lowDataBody: {
    color: '#B9C4C1',
    fontSize: 12,
    lineHeight: 18,
  },
  detectorCard: {
    padding: 16,
    marginTop: 14,
    borderRadius: 14,
    backgroundColor: '#0F1517',
    borderWidth: 1,
    borderColor: '#1F2A2C',
  },
  scanButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#19D3B4',
  },
  scanButtonPressed: {
    opacity: 0.75,
  },
  scanButtonText: {
    color: '#0B1316',
    fontSize: 14,
    fontWeight: '700',
  },
  scanError: {
    color: '#FF9A7A',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  scanHint: {
    color: '#91A19D',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
  },
  networkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#1F2A2C',
  },
  networkDetails: {
    flex: 1,
    marginRight: 12,
  },
  networkName: {
    color: '#EDF4F1',
    fontSize: 14,
    fontWeight: '600',
  },
  networkSignal: {
    color: '#91A19D',
    fontSize: 12,
    marginTop: 3,
  },
  networkSignalLevel: {
    color: '#19D3B4',
    fontSize: 12,
    fontWeight: '700',
  },
  statusHeading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
    backgroundColor: '#91A19D',
  },
  statusDotConnected: {
    backgroundColor: '#19D3B4',
  },
  statusCaption: {
    color: '#91A19D',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
  },
  statusValue: {
    color: '#EDF4F1',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 9,
    marginBottom: 18,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: '#1F2A2C',
    paddingTop: 16,
  },
  infoTile: {
    width: '50%',
    paddingBottom: 4,
  },
  infoLabel: {
    color: '#91A19D',
    fontSize: 11,
    letterSpacing: 0.6,
  },
  infoValue: {
    color: '#EDF4F1',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 5,
    marginBottom: 12,
  },
  valueWarning: {
    color: '#FF9A7A',
  },
  notice: {
    padding: 16,
    marginTop: 14,
    borderRadius: 14,
    backgroundColor: '#13201F',
    borderWidth: 1,
    borderColor: '#23413C',
  },
  noticeTitle: {
    color: '#19D3B4',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
  },
  noticeBody: {
    color: '#B9C4C1',
    fontSize: 13,
    lineHeight: 19,
  },
  toolResourceCard: {
    padding: 16,
    marginTop: 12,
    borderRadius: 14,
    backgroundColor: '#171423',
    borderWidth: 1,
    borderColor: '#40365F',
  },
  resourceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resourceLabel: {
    color: '#B9A6FF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  resourceCount: {
    color: '#EDF4F1',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 5,
  },
  usePointButton: {
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: '#B9A6FF',
  },
  usePointButtonDisabled: {
    opacity: 0.45,
  },
  usePointButtonPressed: {
    opacity: 0.8,
  },
  usePointButtonText: {
    color: '#15101F',
    fontSize: 12,
    fontWeight: '700',
  },
  unlockedTip: {
    color: '#EDF4F1',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
  resourceHint: {
    color: '#B9C4C1',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  resourceDisclaimer: {
    color: '#91A19D',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 12,
  },
  sectionTitle: {
    color: '#EDF4F1',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 26,
    marginBottom: 10,
  },
  tipCard: {
    padding: 15,
    marginBottom: 9,
    borderRadius: 14,
    backgroundColor: '#0F1517',
    borderWidth: 1,
    borderColor: '#1F2A2C',
  },
  tipTitle: {
    color: '#EDF4F1',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 5,
  },
  tipBody: {
    color: '#91A19D',
    fontSize: 13,
    lineHeight: 19,
  },
  disclaimer: {
    color: '#91A19D',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 18,
  },
});
