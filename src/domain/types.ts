import type { bank } from './bank';

/** A and B keep their ids from the old two-plan rotation, so logged sessions still parse. */
export type BuiltInPlanId = 'A' | 'B' | 'C' | 'D';

/** A built-in plan's id, or the generated id of a plan the user made. */
export type PlanId = string;

export type CoreExerciseId =
  | 'incline-press'
  | 'high-row'
  | 'db-lateral-raise'
  | 'db-curl'
  | 'cable-pushdown'
  | 'bench-press'
  | 'lat-pulldown'
  | 'machine-lateral-raise'
  | 'machine-preacher-curl'
  | 'shoulder-press'
  | 'lat-pullover'
  | 'db-shrug'
  | 'pec-deck'
  | 'calf-press'
  | 'leg-extension'
  | 'hack-squat'
  | 'back-raise'
  | 'cable-woodchop'
  | 'hip-thrust'
  | 'hip-abduction'
  | 'rdl'
  | 'lying-leg-curl'
  | 'db-side-bend';

export type ExerciseId = CoreExerciseId | keyof typeof bank;

export const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'] as const;
export type Muscle = (typeof MUSCLES)[number];

export type LoadUnit = 'kg added' | 'kg/side' | 'kg/hand' | 'kg bar' | 'kg stack' | 'kg plate';

export type WeightLadder =
  | { kind: 'step'; step: number }
  | { kind: 'list'; values: readonly number[] };

export interface Load {
  weight: number;
  reps: number;
}

export interface ExerciseSpec {
  name: string;
  muscle: Muscle;
  sets: number;
  repRange: { min: number; max: number };
  unit: LoadUnit;
  weights: WeightLadder;
  startWeight: number;
}

export interface Exercise extends ExerciseSpec {
  id: ExerciseId;
}

export type Region = 'upper' | 'lower';

export interface Plan {
  id: PlanId;
  name: string;
  region: Region;
  exercises: readonly ExerciseId[];
}

export interface SetLog {
  target: Load | null;
  actual: Load | null;
}

export interface Entry {
  exercise: ExerciseId;
  sets: SetLog[];
}

export type SessionStatus = 'active' | 'finished' | 'discarded';

export interface Session {
  id: string;
  plan: PlanId;
  date: string;
  startedAt: string;
  updatedAt: string;
  status: SessionStatus;
  entries: Entry[];
}

export interface CustomPlan {
  id: PlanId;
  name: string;
  exercises: ExerciseId[];
}

/** `kg` moves every lift 1 kg at a time. `machines` follows the stacks measured in the catalogue. */
export type WeightSteps = 'kg' | 'machines';

export interface Program {
  updatedAt: string;
  steps: WeightSteps;
  plans: CustomPlan[];
  /** Indexed by `Date.getDay()`, like the built-in week. */
  week: (PlanId | null)[];
}

export interface AppData {
  version: 1;
  sessions: Session[];
  /** Absent until the user makes their own plans. The built-in split applies until then. */
  program?: Program;
}

export const emptyData: AppData = { version: 1, sessions: [] };
