import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import {
  DARK_MATTER_CAPTURE_RADIUS,
  getDarkMatterPosition,
  getElementForParticle,
} from '../game/darkMatter';

export default function OrbitPlayfield({
  circlePosition,
  orbitRadius,
  darkMatterVisible,
  darkMatterParticles,
  statusText,
}) {
  const diameter = orbitRadius * 2;

  return (
    <View style={styles.orbitWrap}>
      <View style={[styles.orbitTrack, { width: diameter, height: diameter }]}>
        <View style={[styles.orbitRing, { width: diameter, height: diameter }]} />
        {darkMatterVisible && (
          <View
            pointerEvents="none"
            style={[styles.particleLayer, { width: diameter, height: diameter }]}
          >
            {darkMatterParticles.map((particle) => {
              const position = getDarkMatterPosition(particle, circlePosition);
              if (position.distanceToBlackHole <= DARK_MATTER_CAPTURE_RADIUS) {
                return null;
              }
              const element = getElementForParticle(particle);
              return (
                <View
                  key={particle.id}
                  style={[
                    styles.darkMatter,
                    {
                      left: orbitRadius + position.x - particle.size,
                      top: orbitRadius + position.y - particle.size,
                      width: particle.size * 2,
                      height: particle.size * 2,
                      opacity: 0.65 + position.pull * 0.35,
                      transform: [{ scale: 1 + position.pull * 0.5 }],
                    },
                  ]}
                >
                  <Text style={styles.elementSymbol}>{element.symbol}</Text>
                </View>
              );
            })}
          </View>
        )}
        <View
          pointerEvents="none"
          style={[
            styles.player,
            {
              left: orbitRadius + circlePosition.x - 28,
              top: orbitRadius + circlePosition.y - 28,
            },
          ]}
        />
      </View>
      <Text style={styles.statusText}>{statusText}</Text>
      <Text style={styles.simulationLabel}>RADIO-WAVE EFFECT IS SIMULATED</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  orbitWrap: {
    position: 'relative',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    minHeight: 300,
  },
  orbitRing: {
    position: 'relative',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#34433F',
    backgroundColor: 'rgba(17, 23, 25, 0.85)',
    shadowColor: '#19D3B4',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orbitTrack: {
    position: 'relative',
  },
  particleLayer: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  darkMatter: {
    position: 'absolute',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#B9A6FF',
    shadowColor: '#9B7BFF',
    shadowOpacity: 0.9,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 0 },
    elevation: 3,
  },
  elementSymbol: {
    color: '#090C0D',
    fontSize: 7,
    fontWeight: '800',
  },
  player: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#050A0C',
    borderWidth: 3,
    borderColor: '#19D3B4',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 16,
    elevation: 12,
    zIndex: 2,
  },
  statusText: {
    marginTop: 18,
    color: '#91A19D',
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 260,
  },
  simulationLabel: {
    marginTop: 8,
    color: '#687874',
    fontSize: 9,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
