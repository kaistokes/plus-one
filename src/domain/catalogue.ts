import type { Exercise, ExerciseId, Plan, PlanId, WeightLadder } from './types';

const plates: WeightLadder = { kind: 'step', step: 2.5 };
const bar: WeightLadder = { kind: 'step', step: 5 };
const stack: WeightLadder = { kind: 'step', step: 5 };
const pushdownStack: WeightLadder = {
  kind: 'list',
  values: [2.5, 5, 7.5, 10, 12.5, 15, 17.5, 21.25, 25, 28.75, 32.5, 36.25, 40, 43.75, 47.5],
};
const selectStack: WeightLadder = {
  kind: 'list',
  values: [5, 10, 15, 20, 25, 32, 39, 46, 53, 60, 67, 74, 81, 88, 95],
};

const DUMBBELL_ABOVE_10_STEP = 2.5;
const dumbbells: WeightLadder = {
  kind: 'list',
  values: [
    ...Array.from({ length: 10 }, (_, i) => i + 1),
    ...Array.from({ length: 16 }, (_, i) => 10 + (i + 1) * DUMBBELL_ABOVE_10_STEP),
  ],
};

const calfPressStack: WeightLadder = {
  kind: 'list',
  values: Array.from({ length: 20 }, (_, i) => 5 + i * 10),
};
const SELECT_ADD_ON = 2.5;
const select138Stack: WeightLadder = {
  kind: 'list',
  values: Array.from({ length: 20 }, (_, i) => 5 + i * 7).flatMap((plate) => [
    plate,
    plate + SELECT_ADD_ON,
    plate + 2 * SELECT_ADD_ON,
  ]),
};
const hipAbductionStack: WeightLadder = {
  kind: 'list',
  values: Array.from({ length: 9 }, (_, i) => (i + 1) * 7),
};
const heldPlate: WeightLadder = { kind: 'list', values: [2.5, 5, 10, 15, 20, 25] };

const reps = { min: 5, max: 8 };
const trunkReps = { min: 8, max: 12 };

export const exercises: Record<ExerciseId, Exercise> = {
  'incline-press': {
    id: 'incline-press',
    name: 'Incline chest press',
    sets: 3,
    repRange: reps,
    unit: 'kg/side',
    weights: plates,
    startWeight: 20,
  },
  'high-row': {
    id: 'high-row',
    name: 'High to low row',
    sets: 2,
    repRange: reps,
    unit: 'kg/side',
    weights: plates,
    startWeight: 20,
  },
  'db-lateral-raise': {
    id: 'db-lateral-raise',
    name: 'Seated lateral raise',
    sets: 2,
    repRange: reps,
    unit: 'kg/hand',
    weights: dumbbells,
    startWeight: 6,
  },
  'db-curl': {
    id: 'db-curl',
    name: 'Seated dumbbell curl',
    sets: 2,
    repRange: reps,
    unit: 'kg/hand',
    weights: dumbbells,
    startWeight: 10,
  },
  'cable-pushdown': {
    id: 'cable-pushdown',
    name: 'Single-arm pushdown',
    sets: 2,
    repRange: reps,
    unit: 'kg stack',
    weights: pushdownStack,
    startWeight: 10,
  },
  'bench-press': {
    id: 'bench-press',
    name: 'Bench press',
    sets: 3,
    repRange: reps,
    unit: 'kg bar',
    weights: bar,
    startWeight: 40,
  },
  'lat-pulldown': {
    id: 'lat-pulldown',
    name: 'Lat pulldown',
    sets: 3,
    repRange: reps,
    unit: 'kg stack',
    weights: stack,
    startWeight: 40,
  },
  'machine-lateral-raise': {
    id: 'machine-lateral-raise',
    name: 'Lateral raise machine',
    sets: 2,
    repRange: reps,
    unit: 'kg stack',
    weights: selectStack,
    startWeight: 10,
  },
  'machine-preacher-curl': {
    id: 'machine-preacher-curl',
    name: 'Preacher curl machine',
    sets: 2,
    repRange: reps,
    unit: 'kg stack',
    weights: selectStack,
    startWeight: 10,
  },
  'shoulder-press': {
    id: 'shoulder-press',
    name: 'Shoulder press',
    sets: 3,
    repRange: reps,
    unit: 'kg/side',
    weights: plates,
    startWeight: 10,
  },
  'lat-pullover': {
    id: 'lat-pullover',
    name: 'Cable lat pullover',
    sets: 2,
    repRange: reps,
    unit: 'kg stack',
    weights: pushdownStack,
    startWeight: 15,
  },
  'db-shrug': {
    id: 'db-shrug',
    name: 'Dumbbell shrug',
    sets: 2,
    repRange: reps,
    unit: 'kg/hand',
    weights: dumbbells,
    startWeight: 20,
  },
  'pec-deck': {
    id: 'pec-deck',
    name: 'Pec deck',
    sets: 2,
    repRange: reps,
    unit: 'kg stack',
    weights: select138Stack,
    startWeight: 26,
  },
  'calf-press': {
    id: 'calf-press',
    name: 'Calf press',
    sets: 2,
    repRange: reps,
    unit: 'kg stack',
    weights: calfPressStack,
    startWeight: 35,
  },
  'leg-extension': {
    id: 'leg-extension',
    name: 'Leg extension',
    sets: 2,
    repRange: reps,
    unit: 'kg stack',
    weights: select138Stack,
    startWeight: 26,
  },
  'hack-squat': {
    id: 'hack-squat',
    name: 'Hack squat',
    sets: 3,
    repRange: reps,
    unit: 'kg/side',
    weights: plates,
    startWeight: 20,
  },
  'back-raise': {
    id: 'back-raise',
    name: '45° back raise',
    sets: 2,
    repRange: reps,
    unit: 'kg plate',
    weights: heldPlate,
    startWeight: 5,
  },
  'cable-woodchop': {
    id: 'cable-woodchop',
    name: 'Cable woodchop, each side',
    sets: 3,
    repRange: trunkReps,
    unit: 'kg stack',
    weights: pushdownStack,
    startWeight: 10,
  },
  'hip-thrust': {
    id: 'hip-thrust',
    name: 'Hip thrust machine',
    sets: 3,
    repRange: reps,
    unit: 'kg/side',
    weights: plates,
    startWeight: 20,
  },
  'hip-abduction': {
    id: 'hip-abduction',
    name: 'Hip abduction',
    sets: 2,
    repRange: reps,
    unit: 'kg stack',
    weights: hipAbductionStack,
    startWeight: 28,
  },
  rdl: {
    id: 'rdl',
    name: 'Romanian deadlift',
    sets: 2,
    repRange: reps,
    unit: 'kg bar',
    weights: bar,
    startWeight: 60,
  },
  'lying-leg-curl': {
    id: 'lying-leg-curl',
    name: 'Lying leg curl',
    sets: 2,
    repRange: reps,
    unit: 'kg stack',
    weights: selectStack,
    startWeight: 20,
  },
  'db-side-bend': {
    id: 'db-side-bend',
    name: '45° side bend, each side',
    sets: 3,
    repRange: trunkReps,
    unit: 'kg/hand',
    weights: dumbbells,
    startWeight: 15,
  },
};

export const plans: Record<PlanId, Plan> = {
  A: {
    id: 'A',
    name: 'Upper A',
    region: 'upper',
    exercises: ['incline-press', 'lat-pulldown', 'high-row', 'machine-lateral-raise', 'machine-preacher-curl', 'cable-pushdown'],
  },
  B: {
    id: 'B',
    name: 'Upper B',
    region: 'upper',
    exercises: ['shoulder-press', 'lat-pullover', 'db-shrug', 'pec-deck', 'db-curl', 'cable-pushdown'],
  },
  C: {
    id: 'C',
    name: 'Lower A',
    region: 'lower',
    exercises: ['calf-press', 'leg-extension', 'hack-squat', 'back-raise', 'cable-woodchop'],
  },
  D: {
    id: 'D',
    name: 'Lower B',
    region: 'lower',
    exercises: ['calf-press', 'hip-thrust', 'hip-abduction', 'rdl', 'lying-leg-curl', 'db-side-bend'],
  },
};

/** The week, indexed by `Date.getDay()` (Sunday is 0). Days without a plan are rest or cardio. */
export const week: readonly (PlanId | null)[] = [null, 'A', 'C', null, 'B', 'D', null];

export const rotation: readonly PlanId[] = ['A', 'C', 'B', 'D'];

const swapPairs: readonly [ExerciseId, ExerciseId][] = [
  ['bench-press', 'incline-press'],
  ['db-curl', 'machine-preacher-curl'],
  ['machine-lateral-raise', 'db-lateral-raise'],
];

export const alternativeOf = (id: ExerciseId): ExerciseId | undefined =>
  swapPairs.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []))[0];
