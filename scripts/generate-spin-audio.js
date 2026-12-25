// Generates assets/audio/spin-loop.wav — the sound played while the auto-spin
// timer runs (GameScreen). Pure Node, no dependencies.
//
// Five layers are mixed together:
//   1. Deep sound — a sub-bass tool drone (55 Hz + 82.5 Hz + 110 Hz) that sits
//      centred in both ears all the time and gives the mix its weight.
//   2. Main sound — the original tool drone (110 Hz beating body + shimmer),
//      centred in both ears and always present.
//   3. Element hum — one note per periodic-table element (same voices as
//      before), centred in both ears as the main melody.
//   4. Ear-to-ear sweep — the element hum again, panned with the 5-second
//      left → right → left glide, so it travels from one ear to the other.
//   5. Om base — a breathing 110/165/220 Hz body underneath everything, one
//      soft "om" every 3 s (the hum hum hum bed from the earlier build),
//      panned ear-to-ear the opposite way to the sweep: when the drone is in
//      the right ear the om is in the left ear, and the other way round.
//   6. Pin tone — a thin, high pinched ring that creeps in and tightens in
//      pitch as the fast swell climbs to a peak, so the sound gets sharper and
//      thinner all the way to the end of the minute (the swell also takes the
//      higher partials off the hum so it narrows into the pin).
//   7. Spring ring — a bright metallic spring "bwoing" rings out at the start
//      of every 2 s boom beat (one ring just before each boom), with a fast
//      up-down pitch/gain flutter so it visibly boings, then snaps into the
//      drone.
//
// On top of that, the whole sound has a 1-minute "up and down" swell that
// starts three times on the 10-minute timer: at 3:00, 6:00 and 9:00. Inside
// each minute the swell now runs twice as fast (SWELL_SPEED = 2): two peaks
// (3:15 and 3:45, 6:15 and 6:45, 9:15 and 9:45) — louder and with the element
// hum a little higher in pitch — and back to the base between them and at the
// end of the minute (4:00, 7:00, 10:00).
//
// The file is 180 s long (the timer is 600 s) and loops seamlessly:
//   * the 5 s sweep, the 3 s om breath and the fast 1-minute swell (2 cycles
//     per minute) all complete a whole number of cycles over the 180 s loop;
//   * every frequency is quantised to a multiple of 1 / DURATION_SECONDS, so
//     each partial completes a whole number of cycles over the file;
//   * the wave is at its base at both ends of the file.
// GameScreen starts the loop at (elapsed / 600) * 180 s — the timer's offset —
// so the sweeps and the swells stay in step with the timer on every spin.
//
// Output is 16-bit stereo PCM at 22050 Hz (~15.9 MB), which decodes on
// Android, iOS and the web build.
//
// Run: node scripts/generate-spin-audio.js
const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 22050;
const PHASE_SPAN_SECONDS = 600; // length of the spin timer (10 min) in the app
const DURATION_SECONDS = 180; // loop length
const TOTAL_SAMPLES = SAMPLE_RATE * DURATION_SECONDS;
const AMPLITUDE = 0.5;
const STEP = 1 / DURATION_SECONDS;

// ---------------------------------------------------------------------------
// The 1-minute up-and-down swell. Timer marks are elapsed seconds: the swell
// starts at 3:00 (180 s), 6:00 (360 s) and 9:00 (540 s), peaks 30 s later and
// is back at the base after 60 s (4:00, 7:00, 10:00).
// ---------------------------------------------------------------------------
const SWELLS = [
  { start: 180, end: 240 }, // 3:00 → 4:00, peak 3:30
  { start: 360, end: 420 }, // 6:00 → 7:00, peak 6:30
  { start: 540, end: 600 }, // 9:00 → 10:00, peak 9:30
];
// How fast the swell goes up-and-down inside each 1-minute window. 1 = one up
// and one down per minute (peak at :30); 2 = two ups and two downs per minute
// (peaks at :15 and :45) — the "fast" up-and-down. Must stay a whole number so
// the swell still ends on the base.
const SWELL_SPEED = 2;
const DRONE_LEVEL_RANGE = 0.55; // main drone + deep: 55 % louder at a peak
const ELEMENT_LEVEL_RANGE = 0.32; // element hum: 32 % louder at a peak
const PITCH_RANGE = 1; // element hum rises one octave at a peak

// Pin tone: as the fast swell climbs toward each peak, a thin, high "pin"
// tone (a steel-pin ring) creeps in and tightens in pitch — the sharper the
// swell, the thinner and more pinched it sounds. Its pitch climbs a whole
// octave (2×) toward the peak and its gain fades in with the swell, so at the
// very end of the minute it is an edgy, pinched hum. 8 partials keep it thin
// (a single voice) instead of a buzz.
const PIN_BASE_HZ = 2489.02; // ~D#7, quantised to a whole number of cycles
const PIN_OCTAVES = 1; // rises one octave toward the peak
const PIN_GAIN = 0.8; // level of the thin pin tone at a peak
// A real pin's ring is inharmonic (stiff metal): the upper partials sit sharp
// of the harmonic series, which is what makes it read as "ping" instead of a
// plain sine. Each partial gets a small stretch and a 1/n^1.2 roll-off so the
// tip stays bright but not buzzy.
const PIN_PARTIALS = [1, 2.01, 3.03, 4.06, 5.1, 6.15, 7.2, 8.26];
// A quick, phase-locked tremolo on the pin only at high swell: a faint
// flutter (about 14 Hz) that gives the peak a ringing, twanging "ping" feel
// without changing the loop length (phase-locked to the swell, zero at base).
// Its depth is kept small (the old ±35 % at 14 Hz was the "kepe kepe" chatter
// at the high peak) and it eases out over the last half of the swell, so the
// ping glides into the drone smooth instead of wobbling hard at the end.
const PIN_FLUTTER_HZ = 14;
const PIN_FLUTTER_DEPTH = 0.12; // ±12 % at the peak (was 35 % — read as a chatter)
const PIN_FLUTTER_FADE = 0.5; // flutter eases out over the last 50 % of the swell
// The pin gain settles from the swell shape into a softer taper at the end:
// its fade-in is eased (smoothstep) so the ping glides into the drone
// without a sudden jump, and it hands over to a slow release at the end.
const PIN_END_SMOOTH = 0.5; // portion of the swell used to smooth the pin's hand-over
// Also takes the thin edge off the other layers at the peak: the main drone
// and element hum lose their higher partials (a gentle low-pass) as the swell
// rises, so the hum crisps up and narrows into the pin at the end.
const PIN_CRISP = 0.55; // how much the upper partials of main/element fade out at a peak

// ---------------------------------------------------------------------------
// Hum bit beat: a distinct short "bit" pulse in the mid band added alongside
// the boom. Each 2 s beat has a tight 45 ms tone (two bright partials around
// 900 Hz / 1800 Hz), so it sits above the sub-bass boom and is easy to hear
// on a phone speaker. Same 2 s period as the boom, so both loop cleanly.
// ---------------------------------------------------------------------------
const BIT_SECONDS = 2;
const BIT_SAMPLES = SAMPLE_RATE * BIT_SECONDS;
const BIT_HZ = 900;
const BIT_HARMONIC_HZ = 1800;
const BIT_BURST = 0.045;
const BIT_GAIN = 1.05;

// ---------------------------------------------------------------------------
// The 5-second ear-to-ear sweep of the sweep layer. The hum starts on the left
// ear, glides to the right and comes back, and the left ear holds 2 seconds
// longer than the right per cycle (left 3.5 s, right 1.5 s of every 5 s). The
// phase is warped with a small periodic sinusoidal skew so the pan crosses
// centre at ~1.9 s and ~3.4 s (instead of the plain cosine's 1.25 s / 3.75 s);
// the warp is periodic and C1 at the loop seam, so the glide stays smooth with
// no snap, jump or click.
// ---------------------------------------------------------------------------
const SWEEP_SECONDS = 5;
const SWEEP_SAMPLES = SAMPLE_RATE * SWEEP_SECONDS;
// File-time seconds added to ONE cycle of the sweep: the drone/sweep layer
// lingers in the LEFT ear this much longer per 5 s cycle (the right ear is
// untouched). 1 file second = 10/3 timer seconds = 3.×33 s of timer time.
const SWEEP_FILE_EXTRA_SECONDS = 1;
const SWEEP_PAN = 0.9; // how far it travels (1 = hard to each ear)
// Extra time the left ear holds per 5 s cycle (2 s → left ~3.5 s, right ~1.5 s).
const SWEEP_LEFT_EXTRA_SECONDS = 2;
// Fraction of the cycle the left ear holds in total (0.6 → 3 s of 5 s), split
// evenly between the start (0 → 0.3) and the end (0.7 → 1) of the cycle.
const SWEEP_LEFT_HOLD_FRACTION = (SWEEP_SECONDS + SWEEP_LEFT_EXTRA_SECONDS) / (2 * SWEEP_SECONDS);
const SWEEP_LEFT_HALF_FRACTION = SWEEP_LEFT_HOLD_FRACTION / 2; // 0.3 of the cycle
// Skew so the phase reaches 0.25 (pan centre) at SWEEP_LEFT_HALF_FRACTION:
// g(τ) = τ - SWEEP_SKEW · sin(2πτ) is monotone (|skew| < 1/2π) and periodic.
const SWEEP_SKEW = (SWEEP_LEFT_HALF_FRACTION - 0.25) / Math.sin(2 * Math.PI * SWEEP_LEFT_HALF_FRACTION);

// ---------------------------------------------------------------------------
// Tune 1 (main sound): the tool drone, kept smooth and silky ("chikon").
// The beating partners sit only ~1.3 Hz apart (3 steps) so the wobble is a
// gentle chorus, and the upper partials are kept low so the tone stays round
// instead of buzzy. A soft 2 Hz body breathe-modulation and slightly higher
// shimmer add a smooth, glassy sheen on top. Still centred in both ears.
// ---------------------------------------------------------------------------
const DRONE_BODY = [
  { frequency: 110, gain: 1 },
  { frequency: 110 + STEP * 3, gain: 0.8 },
  { frequency: 220 + STEP * 6, gain: 0.16 },
  { frequency: 330 + STEP * 9, gain: 0.08 },
  { frequency: 440 + STEP * 12, gain: 0.04 },
];
const SHIMMER = [
  { frequency: 660, gain: 0.11, tremoloRate: 4 },
  { frequency: 880, gain: 0.075, tremoloRate: 4 },
  { frequency: 1320, gain: 0.045, tremoloRate: 4 },
];
const DRONE_GAIN = 0.46;
// Gentle 2 Hz breathing on the main drone body: gives a smooth, velvety
// undulation instead of a flat, harsh hum. 2 Hz completes a whole number of
// cycles over the 180 s loop.
const DRONE_BREATHE_HZ = 2;
const DRONE_BREATHE_DEPTH = 0.12; // ±12 % around the body gain

// ---------------------------------------------------------------------------
// Tune 0 (deep sound): the sub-bass tool drone (centred, always underneath).
// 55 Hz is an octave below the main drone, with its perfect fifth (82.5 Hz)
// and octave (110 Hz) — the phone speaker will only hint at the lowest note,
// headphones and speakers give the full weight. The boom layer below layers a
// fresh pulsing burst on top of it, so the sub-bass is clearly heard as a
// deep "boooom" rather than a flat background drone.
// ---------------------------------------------------------------------------
const DEEP_BODY = [
  { frequency: 55, gain: 1 },
  { frequency: 82.5, gain: 0.45 },
  { frequency: 110, gain: 0.3 },
];
const DEEP_GAIN = 1.0;

// ---------------------------------------------------------------------------
// Boom layer: a separate, fresh "boooom" pulse over the sub-bass. It is not
// the old constant 55 Hz drone — each 2 s beat has a short bright attack
// (a sine sweep falling 120 Hz → 42 Hz) followed by a decaying sub-bass tail,
// with a soft attack so it swells rather than clicks. Two seconds is a whole
// number of cycles over the 180 s loop, so the beat loops cleanly.
// ---------------------------------------------------------------------------
const BOOM_SECONDS = 2;
const BOOM_SAMPLES = SAMPLE_RATE * BOOM_SECONDS;
const BOOM_START_HZ = 120;
const BOOM_END_HZ = 42;
const BOOM_DECAY = 1.15;
const BOOM_GAIN = 2.45;
// The layers share one mix; MASTER_GAIN keeps the loudest peak safely below
// full scale so nothing clips even at the loudest swell peak.
const MASTER_GAIN = 0.215;

// ---------------------------------------------------------------------------
// Tune 2 / Tune 3 (element hum): one note per periodic-table element. The
// same voices feed both the centred main hum and the ear-to-ear sweep layer.
// ---------------------------------------------------------------------------
// Chromatic scale over three octaves: 311.13 Hz (D#4) up to ~1661 Hz (G#6), the
// range a phone speaker reproduces clearly without fatiguing the ear.
const MIN_FREQ = 311.13;
const OCTAVES = 3;
const ATOM_ATOM = 1; // how many semitones one atomic number counts as
const SWEEP_GAIN = 9; // the panned copy, boosted so the glide is clear
const HUM_GAIN = 0.55; // the centred main copy
// ---------------------------------------------------------------------------
// Base "om om om" layer: the breathing chant heard under everything. It is
// built like a voiced "om" (a glottal buzz at 110 Hz with a vowel formant at
// ~500 Hz and a nasal "m" colour around 1000-2000 Hz) so it is actually heard
// on a phone speaker — the old version was a pure 110 Hz drone that phoned
// speakers cannot reproduce, so the chant was inaudible. The formant partials
// (330 / 495 / 660 / 990 / 1320 Hz) sit right in the speaker's range. It
// breathes once every 3 seconds: the gain drops to nearly zero between
// breaths and peaks on each "om" (sin² envelope), so you hear a clear
// "om — om — om". The layer is panned ear-to-ear in the opposite direction to
// the sweep layer: when the sweep (drone) is in the right ear the "om" is in
// the left ear, and vice versa, so the two glide against each other across the
// head. 3 s divides the 180 s loop (60 breaths) and every frequency is
// quantised, so the layer loops without a click. It follows the swell's
// loudness but not its pitch glide.
// ---------------------------------------------------------------------------
const OM_BODY = [
  { frequency: 110, gain: 0.55 },
  { frequency: 165, gain: 0.5 },
  { frequency: 220, gain: 0.55 },
  { frequency: 330, gain: 0.55 },
  { frequency: 495, gain: 0.65 },
  { frequency: 660, gain: 0.6 },
  { frequency: 990, gain: 0.48 },
  { frequency: 1320, gain: 0.34 },
  { frequency: 1980, gain: 0.2 },
  { frequency: 2640, gain: 0.1 },
];
const OM_BREATH_SECONDS = 3; // one "om" breath every 3 s (60 per 180 s loop)
const OM_GAIN = 1.34; // boosted to keep the om clear after panning (sharper om)
const OM_PAN = 0.9; // how far the om travels (1 = hard to each ear)

// The game's elements in display order, copied from src/game/darkMatter.js so
// this script stays standalone. Each element also carries its atomic number
// and the period it sits in on the real periodic table.
const ELEMENTS = [
  // [name, symbol, atomicNumber, period]
  ['Xenon', 'Xe', 54, 5],
  ['Radon', 'Rn', 86, 6],
  ['Argon', 'Ar', 18, 3],
  ['Helium', 'He', 2, 1],
  ['Neon', 'Ne', 10, 2],
  ['Krypton', 'Kr', 36, 4],
  ['Oganesson', 'Og', 118, 7],
  ['Oxygen', 'O', 8, 2],
  ['Carbon', 'C', 6, 2],
  ['Hydrogen', 'H', 1, 1],
  ['Nitrogen', 'N', 7, 2],
  ['Lithium', 'Li', 3, 2],
  ['Boron', 'B', 5, 2],
  ['Sodium', 'Na', 11, 3],
  ['Yttrium', 'Y', 39, 5],
  ['Strontium', 'Sr', 38, 5],
  ['Barium', 'Ba', 56, 6],
  ['Silicon', 'Si', 14, 3],
  ['Phosphorus', 'P', 15, 3],
  ['Chlorine', 'Cl', 17, 3],
  ['Calcium', 'Ca', 20, 4],
  ['Titanium', 'Ti', 22, 4],
  ['Vanadium', 'V', 23, 4],
  ['Chromium', 'Cr', 24, 4],
  ['Copper', 'Cu', 29, 4],
  ['Zinc', 'Zn', 30, 4],
  ['Germanium', 'Ge', 32, 4],
  ['Arsenic', 'As', 33, 4],
  ['Rubidium', 'Rb', 37, 5],
  ['Iron', 'Fe', 26, 4],
  ['Silver', 'Ag', 47, 5],
  ['Cadmium', 'Cd', 48, 5],
  ['Indium', 'In', 49, 5],
  ['Tin', 'Sn', 50, 5],
  ['Iodine', 'I', 53, 5],
  ['Caesium', 'Cs', 55, 6],
  ['Lanthanum', 'La', 57, 6],
  ['Praseodymium', 'Pr', 59, 6],
  ['Europium', 'Eu', 63, 6],
  ['Gadolinium', 'Gd', 64, 6],
  ['Holmium', 'Ho', 67, 6],
  ['Tantalum', 'Ta', 73, 6],
  ['Tungsten', 'W', 74, 6],
  ['Osmium', 'Os', 76, 6],
  ['Dysprosium', 'Dy', 66, 6],
  ['Platinum', 'Pt', 78, 6],
  ['Gold', 'Au', 79, 6],
  ['Mercury', 'Hg', 80, 6],
  ['Lead', 'Pb', 82, 6],
  ['Bismuth', 'Bi', 83, 6],
  ['Radium', 'Ra', 88, 7],
  ['Uranium', 'U', 92, 7],
  ['Plutonium', 'Pu', 94, 7],
  ['Actinium', 'Ac', 89, 7],
  ['Fermium', 'Fm', 100, 7],
  ['Americium', 'Am', 95, 7],
  ['Einsteinium', 'Es', 99, 7],
  ['Mendelevium', 'Md', 101, 7],
  ['Nobelium', 'No', 102, 7],
  ['Rutherfordium', 'Rf', 104, 7],
  ['Seaborgium', 'Sg', 106, 7],
  ['Copernicium', 'Cn', 112, 7],
  ['Flerovium', 'Fl', 114, 7],
  ['Moscovium', 'Mc', 115, 7],
  ['Livermorium', 'Lv', 116, 7],
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// Quantise a pitch to a whole number of cycles over the loop so the file loops
// without a click. Rounded to the nearest multiple of STEP.
function quantize(frequency) {
  return Math.max(STEP, Math.round(frequency / STEP) * STEP);
}

// Total of swell level over one 180 s loop, in seconds: three 1-minute swells
// (18 s of file time each), each shaped sin²(progress * π) (average 1/2). The
// pitch glide uses this so the extra cycles added by a swell are a whole
// number over the loop and the loop point stays seamless.
const SWELL_LEVEL_INTEGRAL = SWELLS.reduce((sum, swell) => {
  const fileSeconds = ((swell.end - swell.start) / PHASE_SPAN_SECONDS) * DURATION_SECONDS;
  return sum + fileSeconds * 0.5;
}, 0); // sin² averaged over any whole number of cycles = 0.5

// Turns one element into a loop-ready partial: pitch from atomic number (a
// chromatic climb), register from period (heavier periods sit an octave higher
// in the harmonic stack), and a slow breathing rate derived from the element's
// own number so no two elements pulse in time. The peak frequency is chosen so
// the glide (base → peak → base over a swell) adds a whole number of cycles
// over the loop, keeping the file loop-exact.
function elementVoice(element) {
  const [name, symbol, atomicNumber, period] = element;
  const semitones = (atomicNumber * ATOM_ATOM) % (12 * OCTAVES);
  const frequency = quantize(MIN_FREQ * 2 ** (semitones / 12));
  const weight = 0.5 + ((atomicNumber * 7) % 11) / 22; // deterministic 0.5..1.0
  const pulseRate = quantize(Math.max(0.5, (atomicNumber % 7) + 1) / DURATION_SECONDS * 4);
  const glideCycles = Math.round(
    (frequency * (2 ** PITCH_RANGE - 1)) * SWELL_LEVEL_INTEGRAL,
  );
  const peakFrequency = frequency + glideCycles / SWELL_LEVEL_INTEGRAL;
  return {
    name, symbol, atomicNumber, period, frequency, weight, pulseRate, peakFrequency,
  };
}

const VOICES = ELEMENTS.map(elementVoice);
const TOTAL_WEIGHT = VOICES.reduce((sum, voice) => sum + voice.weight, 0);
// Pin tone: a single thin partial that rises an octave toward each swell
// peak. Its glide is quantised like the element voices so it loops exactly.
const PIN_FREQUENCY = quantize(PIN_BASE_HZ);
const PIN_GLIDE_CYCLES = Math.round(
  (PIN_FREQUENCY * (2 ** PIN_OCTAVES - 1)) * SWELL_LEVEL_INTEGRAL,
);
const PIN_PEAK_FREQUENCY = PIN_FREQUENCY + PIN_GLIDE_CYCLES / SWELL_LEVEL_INTEGRAL;
const DRONE_BODY_QUANTIZED = DRONE_BODY.map((partial) => ({
  ...partial,
  frequency: quantize(partial.frequency),
}));
const SHIMMER_QUANTIZED = SHIMMER.map((partial) => ({
  ...partial,
  frequency: quantize(partial.frequency),
}));
const DEEP_BODY_QUANTIZED = DEEP_BODY.map((partial) => ({
  ...partial,
  frequency: quantize(partial.frequency),
}));
const OM_BODY_QUANTIZED = OM_BODY.map((partial) => ({
  ...partial,
  frequency: quantize(partial.frequency),
}));

// Timer elapsed seconds for a time t inside the 180 s file: the file covers
// 180 s of the 600 s timer, so timer elapsed = t * 600 / 180 = t * 10 / 3.
function timerElapsedAt(t) {
  return (t * PHASE_SPAN_SECONDS) / DURATION_SECONDS;
}

// The up-and-down swell level at time t (seconds in the file):
//   0 at the base, rising to 1 at the middle of a swell and back to 0 at its
//   end: level = sin²(progress * π) = 0.5 - 0.5 cos(2π progress). Both ends
//   have zero slope, so the swell eases out of the base and back into it
//   without a kink (C1). SWELL_SPEED repeats this inside the minute (2 = two
//   full up-downs: peaks at :15 and :45), still 0 at both ends.
function swellLevelAt(t) {
  const elapsed = timerElapsedAt(t);
  for (const swell of SWELLS) {
    if (elapsed < swell.start || elapsed > swell.end) continue;
    const progress = (elapsed - swell.start) / (swell.end - swell.start);
    const s = Math.sin(progress * Math.PI * SWELL_SPEED);
    return s * s;
  }
  return 0;
}

// The 5-second ear-to-ear glide for the sweep layer. In buildWav's pan
// convention -1 = hard left and +1 = hard right, so pan = -cos gives: left ear
// at 0 s, right ear at 2.5 s, back to the left ear at 5 s. The phase is warped
// by SWEEP_SKEW so the left ear holds 1 second longer than the right (centre
// crossings at 1.5 s and 3.5 s). The warp is periodic and smooth (C1), so the
// glide is still continuous with no cusp or click at the loop seam.
function sweepPanAt(index) {
  const tau = index / SWEEP_SAMPLES;
  // Warp the time axis of this ONE cycle: u(0) = 0, u(1) = 1 and the middle
  // (the pan's centre crossing) sits later by extra/2, so the drone stays in
  // the left ear 1 extra (file) second per cycle. The smooth periodic skew
  // stays under the warp so the pan still crosses centre at 1.5 s / 3.5 s of
  // the skewed clock (left 3 s, right 2 s) BEFORE the extra second is added.
  const x = tau - SWEEP_SKEW * Math.sin(2 * Math.PI * tau);
  const mid = 0.5 + SWEEP_FILE_EXTRA_SECONDS / (2 * SWEEP_SECONDS);
  const u = x < mid ? (x / mid) * 0.5 : 0.5 + ((x - mid) / (1 - mid)) * 0.5;
  return -Math.cos(2 * Math.PI * u);
}

// Total pan of the sweep layer at sample index: just the smooth glide scaled
// by SWEEP_PAN (kept inside the range by its own amplitude). The swell's
// up-and-down is carried by the volume and the pitch, not by shoving the pan
// sideways, so the glide stays symmetric and never pushes suddenly to one ear.
function sweepLayerPanAt(index) {
  return sweepPanAt(index) * SWEEP_PAN;
}

// The "om" glides the other way round the head: the exact opposite of the
// sweep's position. When the sweep (drone) sits in the right ear the om sits
// in the left ear, and when the sweep is in the left ear the om is in the
// right — so the two drift against each other across the head.
function omLayerPanAt(index) {
  return -sweepLayerPanAt(index) * (OM_PAN / SWEEP_PAN);
}



// Cumulative swell level (in seconds of file time) at every sample index. The
// element hum's pitch is a frequency that changes with the swell: the wave is
// sin(2π · f(t) · t) only if f is fixed; with a gliding f the phase has to be
// the integral of f(t) dt, or the wave jumps when the frequency changes. This
// table is that integral: phaseCyclesAt(i) gives how many extra cycles the
// swell has added by sample i (0 at the start of the file, a whole number at
// the end).
const SWELL_INTEGRAL = new Float64Array(TOTAL_SAMPLES + 1);
for (let i = 0; i < TOTAL_SAMPLES; i += 1) {
  SWELL_INTEGRAL[i + 1] = SWELL_INTEGRAL[i] + swellLevelAt(i / SAMPLE_RATE) / SAMPLE_RATE;
}

// Extra phase (in radians) for the element hum at sample index i: 2π · f · (t +
// extraCycles), where extraCycles is the accumulated integral of the level,
// i.e. the true phase of a gliding tone.
function glidingPhaseAt(voice, index) {
  const t = index / SAMPLE_RATE;
  return 2 * Math.PI * (voice.frequency * t + (voice.peakFrequency - voice.frequency) * SWELL_INTEGRAL[index]);
}

// The thin "pin" tone that tightens as the fast swell climbs toward a peak.
// Its pitch rises from PIN_FREQUENCY toward PIN_PEAK_FREQUENCY (one octave
// higher) as the swell level goes 0 → 1, and its gain fades in with the
// swell: the harder the swell, the thinner and more pinched it sounds — right
// up to the end of the minute. Phase is integrated the same way as the element
// hum, so the glide is smooth and loop-exact (a whole number of extra cycles
// over the 180 s loop).
function pinPhaseAt(index) {
  const t = index / SAMPLE_RATE;
  return 2 * Math.PI * (PIN_FREQUENCY * t + (PIN_PEAK_FREQUENCY - PIN_FREQUENCY) * SWELL_INTEGRAL[index]);
}

function smoothstep(x) {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
}

// Quartic ease — gentler shoulders than smoothstep (zero first AND second
// slope at both ends), used for the pin's release so the last fade has no
// visible bend at its start or finish.
function smootherstep(x) {
  const c = clamp(x, 0, 1);
  return c * c * c * (c * (c * 6 - 15) + 10);
}

// The pin's envelope: eased in with the swell, then released long and softly at
// the end of the swell (the end of the minute) so the ping fades into the
// drone as a smooth tail — C2 continuous at the hand-over points, so there is
// no kink when it lands. The release uses smootherstep over the last half of
// the swell, giving a long, even fade instead of a quick drop.
function pinEnvelopeAt(level, progress) {
  if (level <= 0) return 0;
  const easeIn = smoothstep(level);
  // As the swell drops back to the base at the end of the minute (progress>0.5),
  // the pin keeps ringing under the drone and is released gently.
  const tailStart = 1 - PIN_END_SMOOTH;
  const end = progress > tailStart
    ? 1 - smootherstep((progress - tailStart) / PIN_END_SMOOTH)
    : 1;
  return easeIn * end;
}

function swellProgressAt(t) {
  const elapsed = timerElapsedAt(t);
  for (const swell of SWELLS) {
    if (elapsed < swell.start || elapsed > swell.end) continue;
    return (elapsed - swell.start) / (swell.end - swell.start);
  }
  return 0;
}

function pinMixAt(index, level) {
  if (level <= 0) return 0;
  const t = index / SAMPLE_RATE;
  const progress = swellProgressAt(t);
  const envelope = pinEnvelopeAt(level, progress);
  if (envelope <= 0) return 0;
  const phase = pinPhaseAt(index);
  let mix = 0;
  for (let n = 0; n < PIN_PARTIALS.length; n += 1) {
    // Higher partials get quieter (1 / n^1.2) so the stack stays bright and
    // pointed rather than buzzy; the lowest partial carries the ring. The
    // partial numbers are stretched (PIN_PARTIALS) to match a metal pin.
    const harmonic = PIN_PARTIALS[n];
    mix += Math.sin(phase * harmonic) / (harmonic ** 1.2);
  }
  // A soft flutter that only opens up at the top of the swell: at level 0 it is
  // 1 (no effect), at level 1 it swings ±12 % for a ringing "ping". It eases
  // out over the last half of the swell so the hand-over at the end of the
  // minute is smooth and the peak does not chatter.
  const flutterIn = smoothstep(level);
  const flutterFade = progress > 1 - PIN_FLUTTER_FADE
    ? 1 - smootherstep((progress - (1 - PIN_FLUTTER_FADE)) / PIN_FLUTTER_FADE)
    : 1;
  const flutterDepth = PIN_FLUTTER_DEPTH * flutterIn * flutterFade;
  const flutter = 1 + flutterDepth * Math.sin(2 * Math.PI * PIN_FLUTTER_HZ * t);
  return mix * envelope * flutter;
}

// ---------------------------------------------------------------------------
// Spring ring: a bright metallic "spring / bwoing" ping rings out at the
// start of the spin sound (the first boom of the loop, file 0 s) and again in
// every 2 s boom beat afterwards — it sits right before each boom and decays
// quickly, so the boom lands while the spring is still ringing. It is a small
// inharmonic steel-spring partial stack that snaps up in pitch, wobbles (the
// classic spring twang) and decays into the drone. Its fast up-down motion is
// on a free-running clock (not restarted on the 2 s beat — the beat is not a
// whole number of spring cycles), starting at the peak so the motion is
// continuous across each new boom. The first few ms fade in and the tail runs
// to zero, so the loop still starts clean.
// ---------------------------------------------------------------------------
const SPRING_START_SECONDS = 0; // first ring starts at the loop start (boom 0)
const SPRING_ATTACK_US = 6; // quick snap (microseconds)
const SPRING_DECAY = 0.30; // exponential tail time constant (s), tighter and snappier
// Total ring time per boom, zero after this. 2 s = BOOM_SECONDS, so one ring
// reaches from each boom to the next (the boom beats line up with the ring).
const SPRING_LENGTH = 2; // total ring time (s), zero after this
const SPRING_BASE_HZ = 1320; // base partial of the spring (~E6)
const SPRING_PARTIALS = [1, 1.59, 2.14, 2.83, 3.51, 4.27, 5.18];
const SPRING_GAIN = 2.4; // level over the drone (scaled by MASTER_GAIN)
const SPRING_WOBBLE_HZ = 22; // spring twang flutter
const SPRING_WOBBLE_DEPTH = 0.3; // ±30 % gain wobble, decays faster than tail
const SPRING_DROP = 0.35; // starting pitch is 35 % above the base (bwoing snap)
const SPRING_WHIP_TAU = 0.045; // the pitch settles faster (~0.045 s) after the snap
// Fast up-down motion of the spring ring: the spring now "boings" quickly
// instead of a slow ring — a much faster twang wobble (both pitch and gain
// flutter rise and fall fast) and a tighter, shorter tail so the action lands
// tight and snappy. Higher and faster so the spring visibly (audibly) moves
// up and down before each boom.
const SPRING_FAST_PITCH_DEPTH = 0.10; // ±10 % fast up-down pitch swing on the ring
const SPRING_FAST_PITCH_HZ = 46; // fast up-down pitch flutter rate (same as gain flutter)
const SPRING_FAST_FLUTTER_HZ = 46; // quick up-down gain flutter on the ring
const SPRING_FAST_FLUTTER_DEPTH = 0.62; // ±62 % fast gain up-down at the start
const SPRING_FAST_FLUTTER_DECAY = 0.24; // flutter fades within ~0.25 s (fast)
const SPRING_RING_GAIN = 0.38; // level of the later rings (one in each 2 s boom beat) — lowered so the ring blends into the boom instead of reading as a separate sound

// Sample of the spring ring at time t (seconds in the file): one ring per 2 s
// boom beat, starting at the beat, so it rings just before the next boom.
// Zero outside the ring window. Mono (centred in both ears), like the drone.
function springSampleAt(index) {
  const ringStart = Math.floor(index / BOOM_SAMPLES) * BOOM_SAMPLES;
  const ringTau = (index - ringStart) / SAMPLE_RATE;
  if (ringTau > SPRING_LENGTH) return 0;
  // The first ring is the opening one; every later ring (one per boom beat) is
  // ducked a little so the stacked rings never push the mix into clipping.
  const ringGain = ringStart === 0 ? 1 : SPRING_RING_GAIN;
  const fileT = index / SAMPLE_RATE;
  const t = fileT - SPRING_START_SECONDS;
  const attack = Math.min(1, ringTau / (SPRING_ATTACK_US * 1e-6));
  const decay = Math.exp(-ringTau / SPRING_DECAY) * Math.max(0, 1 - ringTau / SPRING_LENGTH) ** 1.5;
  // Whip: the pitch starts SPRING_DROP above the base and falls to it with
  // time constant SPRING_WHIP_TAU (spring "bwoing"). f(t) = f0 (1 + drop·e^{-t/τ}),
  // whose integrated phase is f0 · (t + drop·τ·(1 - e^{-t/τ})) — smooth, no click.
  const pitchOffset = SPRING_DROP * SPRING_WHIP_TAU * (1 - Math.exp(-ringTau / SPRING_WHIP_TAU));
  // Fast up-down pitch flutter on the free-running file clock: the spring's
  // pitch rapidly rises and falls while the ring settles (integrated so there
  // is no phase jump):
  // ∫ A·e^{-t/τ}·sin(ωt) dt = A·(τ/(1+(ωτ)²))·(e^{-t/τ}(-sin ωt - ωτ cos ωt) + ωτ).
  const fpAmp = SPRING_FAST_PITCH_DEPTH / (2 * Math.PI * SPRING_BASE_HZ);
  const fpW = 2 * Math.PI * SPRING_FAST_PITCH_HZ;
  const fpTau = SPRING_FAST_FLUTTER_DECAY;
  // The integrated flutter offset is a difference of two small terms; keep the
  // larger one and guard the small one so the subtraction loses no precision.
  const fpSmall = Math.exp(-t / fpTau)
    * (-Math.sin(fpW * t) - fpW * fpTau * Math.cos(fpW * t));
  const fpPitchOffset = fpAmp * (fpTau / (1 + (fpW * fpTau) ** 2))
    * ((fpW * fpTau) + Math.max(fpSmall, -fpW * fpTau));
  let mix = 0;
  for (let n = 0; n < SPRING_PARTIALS.length; n += 1) {
    const harmonic = SPRING_PARTIALS[n];
    const cycles = harmonic * SPRING_BASE_HZ * (t + pitchOffset + fpPitchOffset);
    const sign = n % 2 === 0 ? 1 : -1; // alternating phase keeps the snap crisp
    mix += sign * Math.sin(2 * Math.PI * cycles) / (harmonic ** 1.1);
  }
  const wobble = 1 + SPRING_WOBBLE_DEPTH * Math.exp(-ringTau / 0.25) * Math.sin(2 * Math.PI * SPRING_WOBBLE_HZ * ringTau);
  // Fast up-down gain flutter: the spring ring bounces quickly (up-down-up-down)
  // right after the snap and settles fast, giving the rapid spring motion.
  const flutter = 1
    + SPRING_FAST_FLUTTER_DEPTH
      * Math.exp(-ringTau / SPRING_FAST_FLUTTER_DECAY)
      * Math.sin(2 * Math.PI * SPRING_FAST_FLUTTER_HZ * t);
  return mix * attack * decay * wobble * flutter * ringGain;
}

// One boom pulse every BOOM_SECONDS: a smooth 45 ms attack into a sub-bass
// sine that falls from 120 Hz to 42 Hz while decaying over ~0.9 s (the heard
// "boooom"), repeated every 2 s. The pulse is a whole number of cycles over
// the 180 s loop, and the envelope reaches zero at each seam, so no click.
function boomSampleAt(index) {
  const phase = (index % BOOM_SAMPLES) / BOOM_SAMPLES;
  const tau = phase * BOOM_SECONDS;
  const attack = Math.min(1, tau / 0.045);
  const envelope = attack * attack * Math.exp(-tau / BOOM_DECAY);
  const cycles = BOOM_END_HZ * tau
    + (BOOM_START_HZ - BOOM_END_HZ) * 0.12 * (1 - Math.exp(-tau / 0.12));
  return Math.sin(2 * Math.PI * cycles) * envelope;
}

// One short "bit" every BOOM_SECONDS, layered on the boom's beat: a 45 ms
// mid-band burst (900 Hz + a soft 1800 Hz harmonic) with a smooth attack and
// release, so it gives the hum a clear ticking/bit sound without clicking.
function humBitSampleAt(index) {
  const tau = (index % BIT_SAMPLES) / SAMPLE_RATE;
  if (tau > BIT_BURST * 2.5) return 0;
  const attack = Math.min(1, tau / 0.004);
  const release = Math.max(0, 1 - tau / BIT_BURST);
  const envelope = attack * release * release;
  const tone = Math.sin(2 * Math.PI * BIT_HZ * tau)
    + 0.35 * Math.sin(2 * Math.PI * BIT_HARMONIC_HZ * tau);
  return tone * envelope;
}

// Sample at time t (seconds) without the loop-edge fade — the fade is applied
// once, after the stereo channels are built, so it stays in step for both.
function rawSampleAt(index) {
  const t = index / SAMPLE_RATE;
  const level = swellLevelAt(t);
  const spring = springSampleAt(index);

  // Tune 1 (main) — the original tool drone. Centred in both ears.
  let droneMix = 0;
  for (const partial of DRONE_BODY_QUANTIZED) {
    droneMix += Math.sin(2 * Math.PI * partial.frequency * t) * partial.gain;
  }
  const breath = 1 + DRONE_BREATHE_DEPTH * Math.sin(2 * Math.PI * DRONE_BREATHE_HZ * t);
  droneMix *= breath;
  let shimmerMix = 0;
  for (const partial of SHIMMER_QUANTIZED) {
    const tremolo = 0.5 + 0.5 * Math.sin(2 * Math.PI * partial.tremoloRate * t);
    shimmerMix += Math.sin(2 * Math.PI * partial.frequency * t) * partial.gain * tremolo;
  }
  // Higher partials of the main drone and the element hum fade out as the
  // swell rises (a gentle low-pass), so the hum narrows and crisps up toward
  // the pin at the end of the minute.
  const crisp = 1 - PIN_CRISP * level;
  const mainGain = (1 - DRONE_LEVEL_RANGE + DRONE_LEVEL_RANGE * level) * crisp;

  // Tune 0 (deep) — the sub-bass drone. Centred in both ears.
  let deepMix = 0;
  for (const partial of DEEP_BODY_QUANTIZED) {
    deepMix += Math.sin(2 * Math.PI * partial.frequency * t) * partial.gain;
  }
  const deepGain = 1 - DRONE_LEVEL_RANGE + DRONE_LEVEL_RANGE * level;

  // Tune 2 / 3 (element hum) — one pulsing note per periodic-table element.
  // The pitch glides with the swell through the phase integral above, so the
  // glide is smooth (no jump when the frequency changes).
  let elementMix = 0;
  for (const voice of VOICES) {
    const pulse = 0.55 + 0.45 * Math.sin(2 * Math.PI * voice.pulseRate * t + voice.atomicNumber);
    elementMix += Math.sin(glidingPhaseAt(voice, index)) * voice.weight * pulse;
  }
  elementMix /= TOTAL_WEIGHT;
  const elementGain = (1 - ELEMENT_LEVEL_RANGE + ELEMENT_LEVEL_RANGE * level) * crisp;

  // Base "om om om" layer — breathing 110/165/220 Hz body underneath. The
  // breath envelope sin² is 0 at 0 s and 1 at 1.5 s of each 3 s cycle (zero
  // slope, no click) and completes 60 whole breaths over the 180 s loop.
  let omMix = 0;
  for (const partial of OM_BODY_QUANTIZED) {
    omMix += Math.sin(2 * Math.PI * partial.frequency * t) * partial.gain;
  }
  const omBreath = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / OM_BREATH_SECONDS);
  const omGain = (1 - DRONE_LEVEL_RANGE + DRONE_LEVEL_RANGE * level) * (0.08 + 0.92 * omBreath);

  // Slow global swell over the loop keeps the hum from sounding flat.
  const swell = 0.8 + 0.2 * Math.sin(2 * Math.PI * (1 / DURATION_SECONDS) * t + Math.PI / 2);
  const unit = AMPLITUDE * swell;

  const boomGain = 1 - DRONE_LEVEL_RANGE + DRONE_LEVEL_RANGE * level;
  const omLayer = omMix * unit * OM_GAIN * omGain;
  return {
    deep: deepMix * unit * DEEP_GAIN * deepGain,
    main: (droneMix * 0.5 + shimmerMix * 0.7) * unit * DRONE_GAIN * mainGain,
    om: omLayer,
    boom: boomSampleAt(index) * unit * BOOM_GAIN * boomGain,
    bit: humBitSampleAt(index) * unit * BIT_GAIN * boomGain,
    hum: elementMix * 0.95 * unit * HUM_GAIN * elementGain,
    sweep: elementMix * 0.95 * unit * SWEEP_GAIN * elementGain,
    pin: pinMixAt(index, level) * unit * PIN_GAIN * boomGain,
    spring: spring * unit * SPRING_GAIN,
  };
}

// The fade keeps the loop ends silent (20 ms) so players that do not loop
// gaplessly do not click. Applied to the whole stereo mix once.
function edgeFadeAt(index) {
  const fadeSamples = Math.round(SAMPLE_RATE * 0.02);
  const edge = Math.min(index, TOTAL_SAMPLES - 1 - index);
  return clamp(edge / fadeSamples, 0, 1);
}

function buildWav() {
  const channels = 2;
  const dataSize = TOTAL_SAMPLES * channels * 2; // 16-bit stereo
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(channels, 22); // stereo
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * channels * 2, 28); // byte rate
  buffer.writeUInt16LE(channels * 2, 32); // block align
  buffer.writeUInt16LE(16, 34); // bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < TOTAL_SAMPLES; i += 1) {
    const { deep, main, om, boom, bit, hum, sweep, pin, spring } = rawSampleAt(i);
    const fade = edgeFadeAt(i);
    // Deep, main, the centred hum, boom, bit and pin stay identical in both
    // ears. The sweep layer and the "om" layer are both panned with an
    // equal-power pan (constant loudness) ear to ear, but in opposite
    // directions: when the sweep (drone) is in the right ear the om is in the
    // left ear, and the other way round — the two glide against each other.
    const angle = (sweepLayerPanAt(i) + 1) * (Math.PI / 4);
    const omAngle = (omLayerPanAt(i) + 1) * (Math.PI / 4);
    const centred = deep + main + boom + bit + hum + pin + spring;
    const left = clamp((centred + om * Math.cos(omAngle) + sweep * Math.cos(angle)) * MASTER_GAIN * fade, -1, 1);
    const right = clamp((centred + om * Math.sin(omAngle) + sweep * Math.sin(angle)) * MASTER_GAIN * fade, -1, 1);
    const offset = 44 + i * 4;
    buffer.writeInt16LE(Math.round(left * 32767), offset);
    buffer.writeInt16LE(Math.round(right * 32767), offset + 2);
  }
  return buffer;
}

const outDir = path.join(__dirname, '..', 'assets', 'audio');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'spin-loop.wav');
fs.writeFileSync(outFile, buildWav());
const stat = fs.statSync(outFile);
console.log(
  `wrote ${path.relative(process.cwd(), outFile)} (${stat.size} bytes): stereo, ${DURATION_SECONDS}s loop, deep drone + main drone + om base (breath every ${OM_BREATH_SECONDS}s) + centred element hum (${VOICES.length} voices) + ${SWEEP_SECONDS}s ear-to-ear sweep + thin pin tone at the swell peaks, ${SWELL_SPEED}x-fast up-and-down swells at 3:00, 6:00 and 9:00 of the ${PHASE_SPAN_SECONDS}s timer`,
);

// Checks on the finished file. t is the position in the file and "timer" is
// the elapsed time it corresponds to when the loop is started at 10:00 (the
// 10-minute timer; GameScreen starts the loop at 10:00 - time left).
const samples = fs.readFileSync(outFile);
function rmsAt(seconds, lengthSeconds = 0.25) {
  const start = Math.round(seconds * SAMPLE_RATE);
  const end = Math.min(start + Math.round(lengthSeconds * SAMPLE_RATE), TOTAL_SAMPLES);
  let power = 0;
  for (let i = start; i < end; i += 1) {
    const left = samples.readInt16LE(44 + i * 4) / 32768;
    const right = samples.readInt16LE(46 + i * 4) / 32768;
    power += (left * left + right * right) / 2;
  }
  return Math.sqrt(power / (end - start));
}
function timerAt(fileSeconds) {
  const totalSeconds = Math.round((fileSeconds / DURATION_SECONDS) * PHASE_SPAN_SECONDS);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}
console.log('  loudness every 15 s (file time → timer time elapsed):');
for (let t = 0; t < DURATION_SECONDS; t += 15) {
  const level = rmsAt(t);
  console.log(
    `    t=${String(t).padStart(3)}s  timer ${timerAt(t)}  RMS ${level.toFixed(3)} ${'#'.repeat(Math.round(level * 40))}`,
  );
}
// Check the loop seam: last samples should join the first ones without a jump.
const seam = Math.abs(rmsAt(DURATION_SECONDS - 0.5) - rmsAt(0));
console.log(`  loop seam loudness difference: ${seam.toFixed(3)} (should be small)`);
let peak = 0;
for (let i = 0; i < TOTAL_SAMPLES; i += 1) {
  peak = Math.max(
    peak,
    Math.abs(samples.readInt16LE(44 + i * 4) / 32768),
    Math.abs(samples.readInt16LE(46 + i * 4) / 32768),
  );
}
console.log(`  peak sample: ${peak.toFixed(3)} (below 1.0 = no clipping)`);

// Check the ear-to-ear sweep: the loudness difference between the ears at the
// start (left), at 2.5 s (right) and at 5 s (left) of a sweep.
function earBalanceAt(t, lengthSeconds = 0.05) {
  const start = Math.round(t * SAMPLE_RATE);
  const end = start + Math.round(lengthSeconds * SAMPLE_RATE);
  let leftPower = 0;
  let rightPower = 0;
  for (let i = start; i < end; i += 1) {
    const left = samples.readInt16LE(44 + i * 4) / 32768;
    const right = samples.readInt16LE(46 + i * 4) / 32768;
    leftPower += left * left;
    rightPower += right * right;
  }
  return Math.sqrt(rightPower / (end - start)) - Math.sqrt(leftPower / (end - start));
}
console.log('  ear-to-ear sweep (right minus left ear energy, + = right louder):');
for (const t of [0.05, 1.3, 2.55, 3.8, 5.05]) {
  const balance = earBalanceAt(t);
  console.log(
    `    t=${t.toFixed(2)}s  ${balance > 0 ? 'right' : 'left'} ear louder (${balance.toFixed(3)})`,
  );
}

// Check the swell shape: level (0 base, 1 peak) at the key timer marks. With
// SWELL_SPEED = 2 the peaks are at :15 and :45 of each minute (:30 is back at
// the base between them).
const probes = [0, 60, 120, 180, 195, 210, 225, 240, 300, 360, 375, 390, 405, 420, 480, 540, 555, 570, 585, 599];
console.log('  swell level (0 = base, 1 = peak) by timer time:');
for (const timerSeconds of probes) {
  const t = (timerSeconds / PHASE_SPAN_SECONDS) * DURATION_SECONDS;
  const level = swellLevelAt(t);
  console.log(
    `    timer ${timerAt(t).padStart(4)}  level ${level.toFixed(3)} ${'#'.repeat(Math.round(level * 20))}`,
  );
}
