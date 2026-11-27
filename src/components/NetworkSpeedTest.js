import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  MAX_SPEED_TEST_BYTES,
  measureDownloadSpeed,
} from '../game/networkSpeedTest';

const SPEED_TEST_TIMEOUT_MS = 20000;

export default function NetworkSpeedTest({ isConnected, visible }) {
  const [dataSaverEnabled, setDataSaverEnabled] = useState(true);
  const [isTesting, setIsTesting] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const controllerRef = useRef(null);
  const timeoutRef = useRef(null);
  const timedOutRef = useRef(false);

  useEffect(
    () => () => {
      clearTimeout(timeoutRef.current);
      controllerRef.current?.abort();
    },
    [],
  );

  useEffect(() => {
    if (!visible) {
      controllerRef.current?.abort();
    }
  }, [visible]);

  const toggleDataSaver = () => {
    const nextEnabled = !dataSaverEnabled;
    if (nextEnabled) {
      controllerRef.current?.abort();
    }
    setDataSaverEnabled(nextEnabled);
    setErrorMessage(null);
  };

  const runSpeedTest = async () => {
    if (!isConnected || dataSaverEnabled || isTesting) {
      return;
    }

    const controller = new AbortController();
    controllerRef.current = controller;
    timedOutRef.current = false;
    setIsTesting(true);
    setResult(null);
    setErrorMessage(null);
    timeoutRef.current = setTimeout(() => {
      timedOutRef.current = true;
      controller.abort();
    }, SPEED_TEST_TIMEOUT_MS);

    try {
      const measurement = await measureDownloadSpeed({
        signal: controller.signal,
      });
      setResult(measurement);
    } catch (error) {
      if (controller.signal.aborted) {
        setErrorMessage(
          timedOutRef.current
            ? 'The test timed out. Try again when the connection is better.'
            : 'The speed test was cancelled.',
        );
      } else {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : `The speed test failed: ${String(error)}`,
        );
      }
    } finally {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
      setIsTesting(false);
    }
  };

  const speedLabel = result
    ? result.downloadMbps < 0.01
      ? '< 0.01 Mbps'
      : `${result.downloadMbps.toFixed(2)} Mbps`
    : '';

  return (
    <View style={styles.card}>
      <Text style={styles.title}>2G Data Saver & speed check</Text>
      <View style={styles.controlRow}>
        <View style={styles.controlCopy}>
          <Text style={styles.controlTitle}>Data Saver</Text>
          <Text style={styles.body}>
            When on, the app blocks speed-test downloads.
          </Text>
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: dataSaverEnabled }}
          accessibilityLabel={`2G Data Saver ${dataSaverEnabled ? 'on' : 'off'}`}
          onPress={toggleDataSaver}
          style={({ pressed }) => [
            styles.toggle,
            dataSaverEnabled && styles.toggleEnabled,
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.toggleText,
              dataSaverEnabled && styles.toggleTextEnabled,
            ]}
          >
            {dataSaverEnabled ? 'ON' : 'OFF'}
          </Text>
        </Pressable>
      </View>

      <Text style={styles.body}>
        A manual test downloads up to {MAX_SPEED_TEST_BYTES / 1000} KB of test data
        from Cloudflare, plus small network overhead. The server receives your public
        IP address. This measures the current connection; it cannot boost carrier
        speed or switch your phone to 2G.
      </Text>

      <Pressable
        accessibilityRole="button"
        disabled={!isConnected || dataSaverEnabled || isTesting}
        onPress={runSpeedTest}
        style={({ pressed }) => [
          styles.testButton,
          (!isConnected || dataSaverEnabled || isTesting) &&
            styles.testButtonDisabled,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.testButtonText}>
          {isTesting
            ? 'Measuring download speed…'
            : `Test download speed (up to ${MAX_SPEED_TEST_BYTES / 1000} KB)`}
        </Text>
      </Pressable>

      {isTesting ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => controllerRef.current?.abort()}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelText}>Cancel test</Text>
        </Pressable>
      ) : null}
      {!isConnected ? (
        <Text style={styles.error}>Connect to the internet to run a test.</Text>
      ) : dataSaverEnabled ? (
        <Text style={styles.hint}>Turn Data Saver off to allow one manual test.</Text>
      ) : null}
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      {result ? (
        <View accessibilityLiveRegion="polite" style={styles.result}>
          <Text style={styles.resultTitle}>Estimated download speed</Text>
          <Text style={styles.resultValue}>{speedLabel}</Text>
          <Text style={styles.hint}>
            {result.bytesReceived.toLocaleString()} bytes in{' '}
            {(result.durationMs / 1000).toFixed(1)} seconds. Results vary with
            coverage, congestion, and the test server.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    marginTop: 14,
    borderRadius: 14,
    backgroundColor: '#0F1517',
    borderWidth: 1,
    borderColor: '#23413C',
  },
  title: {
    color: '#19D3B4',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 14,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  controlCopy: {
    flex: 1,
    marginRight: 12,
  },
  controlTitle: {
    color: '#EDF4F1',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  body: {
    color: '#B9C4C1',
    fontSize: 12,
    lineHeight: 18,
  },
  toggle: {
    minWidth: 58,
    minHeight: 40,
    borderWidth: 1,
    borderColor: '#34433F',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#151D1F',
  },
  toggleEnabled: {
    borderColor: '#19D3B4',
    backgroundColor: '#12312D',
  },
  toggleText: {
    color: '#91A19D',
    fontSize: 12,
    fontWeight: '700',
  },
  toggleTextEnabled: {
    color: '#19D3B4',
  },
  testButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#19D3B4',
  },
  testButtonDisabled: {
    backgroundColor: '#2F4D49',
    opacity: 0.65,
  },
  testButtonText: {
    color: '#0B1316',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
  cancelButton: {
    alignSelf: 'center',
    padding: 10,
    marginTop: 4,
  },
  cancelText: {
    color: '#FF9A7A',
    fontSize: 12,
    fontWeight: '600',
  },
  hint: {
    color: '#91A19D',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
  error: {
    color: '#FF9A7A',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
  result: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#1F2A2C',
  },
  resultTitle: {
    color: '#91A19D',
    fontSize: 12,
  },
  resultValue: {
    color: '#EDF4F1',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },
});
