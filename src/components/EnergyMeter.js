import React from 'react';
import { View, StyleSheet, Text } from 'react-native';

export default function EnergyMeter({ energy, label }) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Tool energy</Text>
        <Text style={styles.value}>{Math.round(energy)}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${energy}%` }]} />
      </View>
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingHorizontal: 18,
    marginTop: 18,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    color: '#EDF4F1',
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    opacity: 0.8,
  },
  value: {
    color: '#19D3B4',
    fontSize: 18,
    fontWeight: '700',
  },
  track: {
    height: 10,
    borderRadius: 999,
    backgroundColor: '#1B282A',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#34433F',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#19D3B4',
  },
  caption: {
    marginTop: 8,
    color: '#91A19D',
    fontSize: 12,
  },
});
