/** A and B keep their ids from the old two-plan rotation, so logged sessions still parse. */
export type PlanId = 'A' | 'B' | 'C' | 'D';

export type ExerciseId =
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

export type LoadUnit = 'kg/side' | 'kg/hand' | 'kg bar' | 'kg stack' | 'kg plate';

export type WeightLadder =
  | { kind: 'step'; step: number }
  | { kind: 'list'; values: readonly number[] };

export interface Load {
  weight: number;
  reps: number;
}

export interface Exercise {
  id: ExerciseId;
  name: string;
  sets: number;
  repRange: { min: number; max: number };
  unit: LoadUnit;
  weights: WeightLadder;
  startWeight: number;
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

export interface AppData {
  version: 1;
  sessions: Session[];
}

export const emptyData: AppData = { version: 1, sessions: [] };
