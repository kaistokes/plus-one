import type { WeightLadder } from './types';

export const plates: WeightLadder = { kind: 'step', step: 2.5 };
export const bar: WeightLadder = { kind: 'step', step: 5 };
export const stack: WeightLadder = { kind: 'step', step: 5 };
export const pushdownStack: WeightLadder = {
  kind: 'list',
  values: [2.5, 5, 7.5, 10, 12.5, 15, 17.5, 21.25, 25, 28.75, 32.5, 36.25, 40, 43.75, 47.5],
};
export const selectStack: WeightLadder = {
  kind: 'list',
  values: [5, 10, 15, 20, 25, 32, 39, 46, 53, 60, 67, 74, 81, 88, 95],
};

const DUMBBELL_ABOVE_10_STEP = 2.5;
export const dumbbells: WeightLadder = {
  kind: 'list',
  values: [
    ...Array.from({ length: 10 }, (_, i) => i + 1),
    ...Array.from({ length: 16 }, (_, i) => 10 + (i + 1) * DUMBBELL_ABOVE_10_STEP),
  ],
};

export const calfPressStack: WeightLadder = {
  kind: 'list',
  values: Array.from({ length: 20 }, (_, i) => 5 + i * 10),
};
const SELECT_ADD_ON = 2.5;
export const select138Stack: WeightLadder = {
  kind: 'list',
  values: Array.from({ length: 20 }, (_, i) => 5 + i * 7).flatMap((plate) => [
    plate,
    plate + SELECT_ADD_ON,
    plate + 2 * SELECT_ADD_ON,
  ]),
};
export const hipAbductionStack: WeightLadder = {
  kind: 'list',
  values: Array.from({ length: 9 }, (_, i) => (i + 1) * 7),
};
export const heldPlate: WeightLadder = { kind: 'list', values: [2.5, 5, 10, 15, 20, 25] };

export const reps = { min: 5, max: 8 };
export const trunkReps = { min: 8, max: 12 };
