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
import FacebookAccountChip from '../components/FacebookAccountChip';
import { logSpinFinished, logSpinStarted } from '../facebook/facebookEvents';
import {
  clamp,
  getEnergyLabel,
  getOrbitPoint,
  normalizeAngle,
  toBinaryScore,
} from '../game/orbitMath';
import {
  DARK_MATTER_PARTICLES,
  consumeXenon,
  getCompanyForSpinNumber,
  generateUniqueSpinNumber,
  generateXenon,
  hasCoolingCharge,
  resolveDarkMatterCollisions,
} from '../game/darkMatter';

const SCREEN_SIZE = Dimensions.get('window');
const CENTER = { x: SCREEN_SIZE.width / 2, y: 200 };
const ORBIT_RADIUS = 120;
const PLAYER_ORBIT_RADIUS = 72;
const AUTO_SPIN_TIME = 600000;

function formatSpinTime(milliseconds) {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default function GameScreen({ onDarkMatterCollected, visible }) {
  const [score, setScore] = useState(0);
  const [energy, setEnergy] = useState(0);
  const [currentAngle, setCurrentAngle] = useState(0);
  const [autoSpinActive, setAutoSpinActive] = useState(false);
  const [autoDrainActive, setAutoDrainActive] = useState(false);
  const [coolReverseEnabled, setCoolReverseEnabled] = useState(false);
  const [spinTimeLeft, setSpinTimeLeft] = useState(AUTO_SPIN_TIME);
  const [darkMatterParticles, setDarkMatterParticles] = useState(DARK_MATTER_PARTICLES);
  const [spinNumber, setSpinNumber] = useState(null);
  const [xenonAmount, setXenonAmount] = useState(0);
  const [detectedElements, setDetectedElements] = useState({});
  const lastAngleRef = useRef(0);
  const currentAngleRef = useRef(0);
  const coolReverseEnabledRef = useRef(false);
  const spinDeadlineRef = useRef(0);
  const darkMatterParticlesRef = useRef(DARK_MATTER_PARTICLES);
  const usedSpinNumbersRef = useRef(new Set());
  const spinCompletedRef = useRef(false);
  const xenonRef = useRef(0);
  const displayedXenonRef = useRef(0);
  const energyRef = useRef(0);
  const scoreRef = useRef(0);

  const energyLabel = useMemo(() => getEnergyLabel(energy / 100), [energy]);
  const binaryScore = useMemo(() => toBinaryScore(score), [score]);
  const hasCoolingFuel = hasCoolingCharge(xenonAmount);
  const formattedSpinTime = formatSpinTime(spinTimeLeft);
  const updateEnergy = useCallback((nextEnergy) => {
    const updated =
      typeof nextEnergy === 'function' ? nextEnergy(energyRef.current) : nextEnergy;
    energyRef.current = updated;
    setEnergy(updated);
  }, []);

  // The spin timer closes over refs, so keep the latest score readable there.
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    if (!autoSpinActive) {
      return undefined;
    }

    let lastFrameAt = Date.now();
    let displayedSeconds = Math.ceil(AUTO_SPIN_TIME / 1000);
    let scoreRemainder = 0;
    let frameId;

    const finishSpin = () => {
      if (spinCompletedRef.current) {
        return;
      }
      spinCompletedRef.current = true;
      const completedSpinNumber = generateUniqueSpinNumber(
        usedSpinNumbersRef.current,
      );
      setSpinNumber(completedSpinNumber);
      logSpinFinished({
        score: scoreRef.current,
        spinNumber: completedSpinNumber,
        companyMatch: getCompanyForSpinNumber(completedSpinNumber),
      });
    };

    const animate = () => {
      const now = Date.now();
      const frameDuration = now - lastFrameAt;
      lastFrameAt = now;
      const remaining = Math.max(0, spinDeadlineRef.current - now);
      const nextDisplayedSeconds = Math.ceil(remaining / 1000);
      let coolingAndReversing =
        coolReverseEnabledRef.current && xenonRef.current > 0;
      if (coolingAndReversing) {
        xenonRef.current = consumeXenon(xenonRef.current, frameDuration);
        const displayedAmount = Number(xenonRef.current.toFixed(2));
        if (displayedAmount !== displayedXenonRef.current) {
          displayedXenonRef.current = displayedAmount;
          setXenonAmount(displayedAmount);
        }

        if (xenonRef.current === 0) {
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
        const coolingCount = collision.detections.filter(
          (element) => element.effect === 'cooling',
        ).length;
        const powerCount = collision.detections.filter((element) =>
          ['energy', 'battery', 'charge'].includes(element.effect),
        ).length;
        const nextXenonAmount = generateXenon(
          xenonRef.current,
          coolingCount,
        );
        xenonRef.current = nextXenonAmount;
        displayedXenonRef.current = nextXenonAmount;
        setXenonAmount(nextXenonAmount);
        setDetectedElements((previous) => {
          const next = { ...previous };
          for (const element of collision.detections) {
            next[element.symbol] = {
              ...element,
              count: (next[element.symbol]?.count || 0) + 1,
            };
          }
          return next;
        });
        if (powerCount > 0) {
          updateEnergy((previous) =>
            clamp(previous + powerCount * 1.5, 0, 100),
          );
        }
        if (collision.particles.length === 0) {
          finishSpin();
        }
      }

      const accumulatedScore = scoreRemainder + (frameDuration * 3) / 80;
      const scoreGain = Math.floor(accumulatedScore);
      scoreRemainder = accumulatedScore - scoreGain;
      if (scoreGain > 0) {
        setScore((previous) => previous + scoreGain);
      }

      if (remaining <= 0) {
        finishSpin();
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
      ? `Cooling + reversing · ${formattedSpinTime}`
      : !hasCoolingFuel
        ? `Detect cooling elements to charge COOL · ${xenonAmount.toFixed(2)}/0.50 charge`
        : `Auto-spin running · ${formattedSpinTime}`
    : autoDrainActive
      ? 'Tool energy is cooling down'
      : score === 0
        ? 'Touch and drag the circle'
        : energy >= 80
          ? 'Tool energy nearing its limit'
          : 'Keep circling to build tool energy';

  const startAutoSpin = () => {
    spinCompletedRef.current = false;
    setSpinNumber(null);
    setAutoSpinActive(true);
    setAutoDrainActive(false);
    setSpinTimeLeft(AUTO_SPIN_TIME);
    spinDeadlineRef.current = Date.now() + AUTO_SPIN_TIME;
    coolReverseEnabledRef.current = false;
    darkMatterParticlesRef.current = DARK_MATTER_PARTICLES;
    setDarkMatterParticles(DARK_MATTER_PARTICLES);
    setDetectedElements({});
    setXenonAmount(0);
    xenonRef.current = 0;
    displayedXenonRef.current = 0;
    setCoolReverseEnabled(false);
    logSpinStarted({ startingScore: score, toolEnergy: Math.round(energy) });
  };

  const toggleCoolReverse = () => {
    const nextEnabled = !coolReverseEnabledRef.current;
    if (nextEnabled && !hasCoolingCharge(xenonRef.current)) {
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
        <View style={styles.headerIdentity}>
          <FacebookAccountChip />
          <Text style={styles.label} numberOfLines={1}>
            Working Tool
          </Text>
        </View>
        <View style={styles.scoreBlock}>
          <Text
            accessibilityLabel={`Binary tool score ${binaryScore}, decimal ${score}`}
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
            ? 'High tool energy'
            : energyLabel === 'steady'
              ? 'Build tool energy'
              : 'Ready to use'
        }
      />

      <View style={styles.inventoryPanel}>
        <View style={styles.inventoryRow}>
          <Text style={styles.inventoryLabel}>Cooling charge · noble gas</Text>
          <Text style={styles.inventoryAmount}>{xenonAmount.toFixed(2)}</Text>
        </View>
        <View style={styles.inventoryMaterials}>
          {Object.values(detectedElements).slice(-8).map((element) => (
            <Text key={element.symbol} style={styles.inventoryMaterial}>
              {element.symbol} {element.count} · {element.effect}
            </Text>
          ))}
        </View>
        {spinNumber !== null && (
          <>
            <View style={styles.spinNumberRow}>
              <Text style={styles.inventoryLabel}>Spin number</Text>
              <Text style={styles.spinNumber}>{spinNumber}</Text>
            </View>
            <View style={styles.companyMatchRow}>
              <Text style={styles.inventoryLabel}>Company match</Text>
              <Text style={styles.companyMatch}>
                {getCompanyForSpinNumber(spinNumber)}
              </Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>Cooling</Text>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: coolReverseEnabled }}
          accessibilityLabel={coolReverseEnabled ? 'Resume forward spin' : 'Cool and reverse spin'}
          accessibilityHint={
            !autoSpinActive
              ? 'Start a spin and detect cooling elements to enable cooling.'
              : (!hasCoolingFuel && !coolReverseEnabled)
                ? 'Detect cooling elements until you have 0.50 units for one minute of cooling.'
                : 'Uses detected cooling elements to reverse the spin and extend its time.'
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
            {autoSpinActive ? `Auto-spin ${formattedSpinTime}` : 'Start spin'}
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
    gap: 8,
    marginBottom: 10,
  },
  headerIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  label: {
    color: '#91A19D',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontSize: 12,
    flexShrink: 1,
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
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 5,
  },
  spinNumberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 7,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#1F2A2C',
  },
  spinNumber: {
    color: '#19D3B4',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
  companyMatchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
  },
  companyMatch: {
    color: '#61A5FF',
    fontSize: 12,
    fontWeight: '700',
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
