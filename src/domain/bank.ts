import { bar, dumbbells, heldPlate, plates, reps, stack, trunkReps } from './equipment';
import type { ExerciseSpec, LoadUnit, Muscle, WeightLadder } from './types';

const ladders: Record<LoadUnit, WeightLadder> = {
  'kg bar': bar,
  'kg/hand': dumbbells,
  'kg/side': plates,
  'kg stack': stack,
  'kg plate': heldPlate,
  'kg added': plates,
};

const lift = (name: string, muscle: Muscle, unit: LoadUnit, startWeight: number, sets = 3): ExerciseSpec => ({
  name,
  muscle,
  sets,
  repRange: muscle === 'Core' ? trunkReps : reps,
  unit,
  weights: ladders[unit],
  startWeight,
});

/** Lifts to choose from beyond the ones in the built-in split. An id is stored in logs, so never rename one. */
export const bank = {
  'incline-bench-press': lift('Incline bench press', 'Chest', 'kg bar', 40),
  'decline-bench-press': lift('Decline bench press', 'Chest', 'kg bar', 40),
  'smith-bench-press': lift('Smith machine bench press', 'Chest', 'kg/side', 10),
  'smith-incline-press': lift('Smith machine incline press', 'Chest', 'kg/side', 10),
  'db-bench-press': lift('Dumbbell bench press', 'Chest', 'kg/hand', 14),
  'db-incline-press': lift('Incline dumbbell press', 'Chest', 'kg/hand', 12),
  'machine-chest-press': lift('Chest press machine', 'Chest', 'kg stack', 30),
  'cable-fly': lift('Cable fly', 'Chest', 'kg stack', 10, 2),
  'db-fly': lift('Dumbbell fly', 'Chest', 'kg/hand', 8, 2),
  'chest-dip': lift('Chest dip', 'Chest', 'kg added', 0),

  'pull-up': lift('Pull-up', 'Back', 'kg added', 0),
  'chin-up': lift('Chin-up', 'Back', 'kg added', 0),
  'close-grip-pulldown': lift('Close-grip pulldown', 'Back', 'kg stack', 40),
  'seated-cable-row': lift('Seated cable row', 'Back', 'kg stack', 40),
  'barbell-row': lift('Barbell row', 'Back', 'kg bar', 40),
  'db-row': lift('Single-arm dumbbell row', 'Back', 'kg/hand', 16),
  'chest-supported-row': lift('Chest-supported row', 'Back', 'kg/side', 15),
  't-bar-row': lift('T-bar row', 'Back', 'kg plate', 20),
  'machine-row': lift('Seated row machine', 'Back', 'kg stack', 40),
  deadlift: lift('Deadlift', 'Back', 'kg bar', 60),
  'barbell-shrug': lift('Barbell shrug', 'Back', 'kg bar', 60, 2),

  'overhead-press': lift('Barbell overhead press', 'Shoulders', 'kg bar', 30),
  'db-shoulder-press': lift('Dumbbell shoulder press', 'Shoulders', 'kg/hand', 12),
  'machine-shoulder-press': lift('Shoulder press machine, stack', 'Shoulders', 'kg stack', 20),
  'arnold-press': lift('Arnold press', 'Shoulders', 'kg/hand', 10),
  'cable-lateral-raise': lift('Cable lateral raise', 'Shoulders', 'kg stack', 5, 2),
  'db-rear-delt-fly': lift('Dumbbell rear delt fly', 'Shoulders', 'kg/hand', 6, 2),
  'reverse-pec-deck': lift('Reverse pec deck', 'Shoulders', 'kg stack', 20, 2),
  'face-pull': lift('Face pull', 'Shoulders', 'kg stack', 15, 2),
  'upright-row': lift('Upright row', 'Shoulders', 'kg bar', 20, 2),

  'barbell-curl': lift('Barbell curl', 'Biceps', 'kg bar', 20, 2),
  'ez-bar-curl': lift('EZ bar curl', 'Biceps', 'kg bar', 20, 2),
  'hammer-curl': lift('Hammer curl', 'Biceps', 'kg/hand', 10, 2),
  'incline-db-curl': lift('Incline dumbbell curl', 'Biceps', 'kg/hand', 8, 2),
  'cable-curl': lift('Cable curl', 'Biceps', 'kg stack', 15, 2),
  'concentration-curl': lift('Concentration curl', 'Biceps', 'kg/hand', 8, 2),

  'rope-pushdown': lift('Rope pushdown', 'Triceps', 'kg stack', 15, 2),
  'overhead-cable-extension': lift('Overhead cable extension', 'Triceps', 'kg stack', 15, 2),
  'skull-crusher': lift('Skull crusher', 'Triceps', 'kg bar', 20, 2),
  'close-grip-bench': lift('Close-grip bench press', 'Triceps', 'kg bar', 40),
  'db-overhead-extension': lift('Dumbbell overhead extension', 'Triceps', 'kg/hand', 12, 2),
  'triceps-dip': lift('Triceps dip', 'Triceps', 'kg added', 0),

  'back-squat': lift('Back squat', 'Quads', 'kg bar', 40),
  'front-squat': lift('Front squat', 'Quads', 'kg bar', 40),
  'smith-squat': lift('Smith machine squat', 'Quads', 'kg/side', 15),
  'goblet-squat': lift('Goblet squat', 'Quads', 'kg/hand', 16),
  'leg-press': lift('Leg press', 'Quads', 'kg/side', 40),
  'bulgarian-split-squat': lift('Bulgarian split squat', 'Quads', 'kg/hand', 10),
  'walking-lunge': lift('Walking lunge', 'Quads', 'kg/hand', 10),
  'step-up': lift('Dumbbell step-up', 'Quads', 'kg/hand', 10),

  'seated-leg-curl': lift('Seated leg curl', 'Hamstrings', 'kg stack', 25, 2),
  'db-rdl': lift('Dumbbell Romanian deadlift', 'Hamstrings', 'kg/hand', 16),
  'good-morning': lift('Good morning', 'Hamstrings', 'kg bar', 20),
  'nordic-curl': lift('Nordic curl', 'Hamstrings', 'kg added', 0, 2),

  'barbell-hip-thrust': lift('Barbell hip thrust', 'Glutes', 'kg bar', 60),
  'cable-kickback': lift('Cable glute kickback', 'Glutes', 'kg stack', 10, 2),
  'sumo-deadlift': lift('Sumo deadlift', 'Glutes', 'kg bar', 60),
  'hip-adduction': lift('Hip adduction', 'Glutes', 'kg stack', 30, 2),

  'standing-calf-raise': lift('Standing calf raise', 'Calves', 'kg stack', 40, 2),
  'seated-calf-raise': lift('Seated calf raise', 'Calves', 'kg/side', 10, 2),
  'smith-calf-raise': lift('Smith machine calf raise', 'Calves', 'kg/side', 20, 2),

  'cable-crunch': lift('Cable crunch', 'Core', 'kg stack', 20),
  'machine-crunch': lift('Ab crunch machine', 'Core', 'kg stack', 20),
  'hanging-leg-raise': lift('Hanging leg raise', 'Core', 'kg added', 0),
  'decline-sit-up': lift('Decline sit-up', 'Core', 'kg added', 0),
  'pallof-press': lift('Pallof press, each side', 'Core', 'kg stack', 10),
} satisfies Record<string, ExerciseSpec>;
