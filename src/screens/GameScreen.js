import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import EnergyMeter from '../components/EnergyMeter';
import OrbitPlayfield from '../components/OrbitPlayfield';
import {
  clamp,
  getEnergyLabel,
  getOrbitPoint,
  normalizeAngle,
  toBinaryScore,
} from '../game/orbitMath';
import {
  DARK_MATTER_PARTICLES,
  consumeAxionGas,
  generateAxionGas,
  hasCoolingCharge,
  resolveDarkMatterCollisions,
} from '../game/darkMatter';

const SCREEN_SIZE = Dimensions.get('window');
const CENTER = { x: SCREEN_SIZE.width / 2, y: 200 };
const ORBIT_RADIUS = 120;
const PLAYER_ORBIT_RADIUS = 72;
const AUTO_SPIN_TIME = 120000;

export default function GameScreen({ onDarkMatterCollected, visible }) {
  const [score, setScore] = useState(0);
  const [energy, setEnergy] = useState(0);
  const [currentAngle, setCurrentAngle] = useState(0);
  const [autoSpinActive, setAutoSpinActive] = useState(false);
  const [autoDrainActive, setAutoDrainActive] = useState(false);
  const [coolReverseEnabled, setCoolReverseEnabled] = useState(false);
  const [spinTimeLeft, setSpinTimeLeft] = useState(AUTO_SPIN_TIME);
  const [darkMatterParticles, setDarkMatterParticles] = useState(DARK_MATTER_PARTICLES);
  const [axionGas, setAxionGas] = useState(0);
  const [deviceMaterials, setDeviceMaterials] = useState({
    computer: 0,
    mobile: 0,
    projector: 0,
  });
  const lastAngleRef = useRef(0);
  const currentAngleRef = useRef(0);
  const coolReverseEnabledRef = useRef(false);
  const spinDeadlineRef = useRef(0);
  const darkMatterParticlesRef = useRef(DARK_MATTER_PARTICLES);
  const axionGasRef = useRef(0);
  const displayedAxionGasRef = useRef(0);
  const energyRef = useRef(0);

  const energyLabel = useMemo(() => getEnergyLabel(energy / 100), [energy]);
  const binaryScore = useMemo(() => toBinaryScore(score), [score]);
  const hasCoolingFuel = hasCoolingCharge(axionGas);
  const updateEnergy = useCallback((nextEnergy) => {
    const updated =
      typeof nextEnergy === 'function' ? nextEnergy(energyRef.current) : nextEnergy;
    energyRef.current = updated;
    setEnergy(updated);
  }, []);

  useEffect(() => {
    if (!autoSpinActive) {
      return undefined;
    }

    let lastFrameAt = Date.now();
    let displayedSeconds = Math.ceil(AUTO_SPIN_TIME / 1000);
    let scoreRemainder = 0;
    let frameId;

    const animate = () => {
      const now = Date.now();
      const frameDuration = now - lastFrameAt;
      lastFrameAt = now;
      const remaining = Math.max(0, spinDeadlineRef.current - now);
      const nextDisplayedSeconds = Math.ceil(remaining / 1000);
      let coolingAndReversing =
        coolReverseEnabledRef.current && axionGasRef.current > 0;
      if (coolingAndReversing) {
        axionGasRef.current = consumeAxionGas(axionGasRef.current, frameDuration);
        const displayedGas = Number(axionGasRef.current.toFixed(2));
        if (displayedGas !== displayedAxionGasRef.current) {
          displayedAxionGasRef.current = displayedGas;
          setAxionGas(displayedGas);
        }

        if (axionGasRef.current === 0) {
          coolReverseEnabledRef.current = false;
          setCoolReverseEnabled(false);
          coolingAndReversing = false;
        }
      }

      if (nextDisplayedSeconds !== displayedSeconds) {
        displayedSeconds = nextDisplayedSeconds;
        setSpinTimeLeft(remaining);
      }

      const spinDirection = coolingAndReversing ? -1 : 1;
      const nextAngle = normalizeAngle(
        currentAngleRef.current + spinDirection * ((frameDuration * 6) / 80),
      );
      currentAngleRef.current = nextAngle;
      setCurrentAngle(nextAngle);
      updateEnergy((previous) =>
        clamp(
          previous +
            (coolingAndReversing
              ? -(frameDuration * 1.2) / 180
              : (frameDuration * 0.8) / 80),
          0,
          100,
        ),
      );

      const blackHolePosition = getOrbitPoint({
        angle: nextAngle,
        radius: PLAYER_ORBIT_RADIUS,
        centerX: 0,
        centerY: 0,
      });
      const collision = resolveDarkMatterCollisions(
        darkMatterParticlesRef.current,
        blackHolePosition,
      );
      if (collision.collisionCount > 0) {
        darkMatterParticlesRef.current = collision.particles;
        setDarkMatterParticles(collision.particles);
        setScore((previous) => previous + collision.collisionCount);
        onDarkMatterCollected(collision.collisionCount);
        const nextAxionGas = generateAxionGas(
          axionGasRef.current,
          collision.collisionCount,
        );
        axionGasRef.current = nextAxionGas;
        displayedAxionGasRef.current = nextAxionGas;
        setAxionGas(nextAxionGas);
        setDeviceMaterials((previous) => ({
          computer: previous.computer + collision.collisionCount,
          mobile: previous.mobile + collision.collisionCount,
          projector: previous.projector + collision.collisionCount,
        }));
      }

      const accumulatedScore = scoreRemainder + (frameDuration * 3) / 80;
      const scoreGain = Math.floor(accumulatedScore);
      scoreRemainder = accumulatedScore - scoreGain;
      if (scoreGain > 0) {
        setScore((previous) => previous + scoreGain);
      }

      if (remaining <= 0) {
        setAutoSpinActive(false);
        setAutoDrainActive(true);
        setSpinTimeLeft(0);
        coolReverseEnabledRef.current = false;
        spinDeadlineRef.current = 0;
        setCoolReverseEnabled(false);
        return;
      }
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [autoSpinActive, onDarkMatterCollected, updateEnergy]);

  useEffect(() => {
    if (!autoDrainActive) {
      return undefined;
    }
    const id = setInterval(() => {
      const nextEnergy = clamp(energyRef.current - 1.2, 0, 100);
      updateEnergy(nextEnergy);
      if (nextEnergy === 0) {
        setAutoDrainActive(false);
        setScore(0);
      }
    }, 180);
    return () => clearInterval(id);
  }, [autoDrainActive, updateEnergy]);

  const handleDrag = useCallback(
    (event, gestureState) => {
      const rawX = CENTER.x + gestureState.dx;
      const rawY = CENTER.y + gestureState.dy;
      const angle = Math.atan2(rawY - CENTER.y, rawX - CENTER.x);
      const angleDegrees = normalizeAngle((angle * 180) / Math.PI + 90);
      const delta = Math.abs(angleDegrees - lastAngleRef.current);
      const wrappedDelta = delta > 180 ? 360 - delta : delta;
      const gain = wrappedDelta * 0.9;

      currentAngleRef.current = angleDegrees;
      setCurrentAngle(angleDegrees);
      updateEnergy((previous) => clamp(previous + gain, 0, 100));
      setScore((previous) => previous + Math.round(gain * 3));
      lastAngleRef.current = angleDegrees;
    },
    [updateEnergy],
  );

  // PanResponder invokes these callbacks in response to gestures, not during render.
  const panResponder = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          lastAngleRef.current = currentAngle;
        },
        onPanResponderMove: handleDrag,
        onPanResponderRelease: () => {
          updateEnergy((previous) => clamp(previous - 2, 0, 100));
        },
      }),
    [currentAngle, handleDrag, updateEnergy],
  );

  const playerPosition = getOrbitPoint({
    angle: currentAngle,
    radius: PLAYER_ORBIT_RADIUS,
    centerX: 0,
    centerY: 0,
  });
  const statusText = autoSpinActive
    ? coolReverseEnabled
      ? `Cooling + reversing · ${Math.ceil(spinTimeLeft / 1000)}s`
      : !hasCoolingFuel
        ? `Collect matter to charge COOL · ${axionGas.toFixed(2)}/0.50 Axion`
        : `Auto-spin running for ${Math.ceil(spinTimeLeft / 1000)}s`
    : autoDrainActive
      ? 'Game energy is cooling down'
      : score === 0
        ? 'Touch and drag the circle'
        : energy >= 80
          ? 'Game energy nearing its limit'
          : 'Keep circling to build game energy';

  const startAutoSpin = () => {
    setAutoSpinActive(true);
    setAutoDrainActive(false);
    setSpinTimeLeft(AUTO_SPIN_TIME);
    spinDeadlineRef.current = Date.now() + AUTO_SPIN_TIME;
    coolReverseEnabledRef.current = false;
    darkMatterParticlesRef.current = DARK_MATTER_PARTICLES;
    setDarkMatterParticles(DARK_MATTER_PARTICLES);
    setCoolReverseEnabled(false);
  };

  const toggleCoolReverse = () => {
    const nextEnabled = !coolReverseEnabledRef.current;
    if (nextEnabled && !hasCoolingCharge(axionGasRef.current)) {
      return;
    }
    coolReverseEnabledRef.current = nextEnabled;
    if (nextEnabled) {
      spinDeadlineRef.current += 60000;
      setSpinTimeLeft((previous) => previous + 60000);
    }
    setCoolReverseEnabled(nextEnabled);
  };

  return (
    <View style={[styles.screen, !visible && styles.hidden]}>
      <View style={styles.header}>
        <Text style={styles.label}>The Matter Game</Text>
        <View style={styles.scoreBlock}>
          <Text
            accessibilityLabel={`Binary game score ${binaryScore}, decimal ${score}`}
            style={styles.score}
            numberOfLines={1}
          >
            {binaryScore}
          </Text>
          <Text style={styles.scoreCaption}>{score} DECIMAL · BINARY SCORE</Text>
        </View>
      </View>

      <View style={styles.playfieldTouchArea} {...panResponder.panHandlers}>
        <OrbitPlayfield
          circlePosition={playerPosition}
          orbitRadius={ORBIT_RADIUS}
          darkMatterVisible={autoSpinActive}
          darkMatterParticles={darkMatterParticles}
          statusText={statusText}
        />
      </View>
      <EnergyMeter
        energy={energy}
        label={
          energyLabel === 'high'
            ? 'High game energy'
            : energyLabel === 'steady'
              ? 'Build game energy'
              : 'Ready to play'
        }
      />

      <View style={styles.inventoryPanel}>
        <View style={styles.inventoryRow}>
          <Text style={styles.inventoryLabel}>Axion · game resource</Text>
          <Text style={styles.inventoryAmount}>{axionGas.toFixed(2)}</Text>
        </View>
        <View style={styles.inventoryMaterials}>
          <Text style={styles.inventoryMaterial}>Computer {deviceMaterials.computer}</Text>
          <Text style={styles.inventoryMaterial}>Mobile {deviceMaterials.mobile}</Text>
          <Text style={styles.inventoryMaterial}>Projector {deviceMaterials.projector}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>Cooling</Text>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: coolReverseEnabled }}
          accessibilityLabel={coolReverseEnabled ? 'Resume forward spin' : 'Cool and reverse spin'}
          accessibilityHint={
            !autoSpinActive
              ? 'Start a spin and collect Axion gas to enable cooling.'
              : !hasCoolingFuel && !coolReverseEnabled
                ? 'Collect matter until you have 0.50 Axion gas for one minute of cooling.'
                : 'Uses Axion gas to reverse the spin and extend its time.'
          }
          onPress={toggleCoolReverse}
          disabled={!autoSpinActive || (!coolReverseEnabled && !hasCoolingFuel)}
          style={({ pressed }) => [
            styles.coolReverseButton,
            coolReverseEnabled && styles.coolReverseButtonEnabled,
            pressed && styles.coolReverseButtonPressed,
            (!autoSpinActive || (!coolReverseEnabled && !hasCoolingFuel)) &&
              styles.coolReverseButtonDisabled,
          ]}
        >
          <Text
            style={[
              styles.coolReverseButtonText,
              coolReverseEnabled && styles.coolReverseButtonTextEnabled,
            ]}
          >
            COOL
          </Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={startAutoSpin}
          disabled={autoSpinActive || autoDrainActive}
          style={({ pressed }) => [
            styles.spinButton,
            (pressed || autoSpinActive) && styles.spinButtonPressed,
            (autoSpinActive || autoDrainActive) && styles.spinButtonDisabled,
          ]}
        >
          <Text style={styles.spinButtonText}>
            {autoSpinActive ? `Auto-spin ${Math.ceil(spinTimeLeft / 1000)}s` : 'Start spin'}
          </Text>
        </Pressable>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#090C0D',
    paddingTop: 28,
    paddingHorizontal: 20,
  },
  hidden: {
    display: 'none',
  },
  playfieldTouchArea: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  label: {
    color: '#91A19D',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontSize: 12,
  },
  score: {
    color: '#FF6A4D',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  scoreBlock: {
    alignItems: 'flex-end',
  },
  scoreCaption: {
    color: '#91A19D',
    fontSize: 8,
    marginTop: 2,
    letterSpacing: 0.7,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1F2A2C',
  },
  metaText: {
    color: '#91A19D',
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  inventoryPanel: {
    marginTop: 6,
    marginBottom: 2,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1F2A2C',
    backgroundColor: '#0F1517',
  },
  inventoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inventoryLabel: {
    color: '#91A19D',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  inventoryAmount: {
    color: '#B9A6FF',
    fontSize: 13,
    fontWeight: '700',
  },
  inventoryMaterials: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  inventoryMaterial: {
    color: '#91A19D',
    fontSize: 10,
  },
  coolReverseButton: {
    minHeight: 40,
    minWidth: 64,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#34433F',
    backgroundColor: '#151D1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coolReverseButtonEnabled: {
    borderColor: '#19D3B4',
    backgroundColor: '#12312D',
  },
  coolReverseButtonPressed: {
    opacity: 0.75,
  },
  coolReverseButtonDisabled: {
    opacity: 0.5,
  },
  coolReverseButtonText: {
    color: '#91A19D',
    fontSize: 12,
    fontWeight: '700',
  },
  coolReverseButtonTextEnabled: {
    color: '#19D3B4',
  },
  footer: {
    marginTop: 10,
    paddingBottom: 10,
    zIndex: 10,
  },
  spinButton: {
    backgroundColor: '#19D3B4',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinButtonPressed: {
    transform: [{ scale: 0.98 }],
  },
  spinButtonDisabled: {
    backgroundColor: '#2F4D49',
  },
  spinButtonText: {
    color: '#0B1316',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
