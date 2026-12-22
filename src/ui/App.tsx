import { useState } from 'react';
import { blankProgram, copyOfProgram, type ProgramDraft } from '../domain/program';
import { activeSession, newEntry, startSession } from '../domain/schedule';
import { CalendarSheet } from './CalendarSheet';
import { FinishScreen } from './FinishScreen';
import { HomeScreen } from './HomeScreen';
import { changeScreen } from './motion';
import { PlanEditor } from './PlanEditor';
import { ProgressSheet } from './ProgressSheet';
import { SettingsSheet } from './SettingsSheet';
import { useStore } from './useStore';
import { WelcomeScreen } from './WelcomeScreen';
import { WorkoutScreen } from './WorkoutScreen';

export function App() {
  const store = useStore();
  const [inWorkout, setInWorkout] = useState<boolean | null>(null);
  /** The lift both the home and workout screens are on. Null means the first one with a set left. */
  const [lift, setLift] = useState<number | null>(null);
  const [finishedId, setFinishedId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [draft, setDraft] = useState<ProgramDraft | null>(null);
  if (!store.loaded) return null;

  const active = activeSession(store.data);
  const firstOpen = active ? Math.max(0, active.entries.findIndex((e) => e.sets.some((s) => !s.actual))) : 0;
  const at = lift ?? firstOpen;
  const finished = store.data.sessions.find((s) => s.id === finishedId);
  const isNew = !store.data.program && store.data.sessions.length === 0;

  return (
    <>
      {isNew ? (
        <WelcomeScreen
          onBuild={() => setDraft(blankProgram())}
          onReadyMade={() => setDraft(copyOfProgram(store.data, 'kg'))}
          onRestore={() => setSettingsOpen(true)}
        />
      ) : finished ? (
        <FinishScreen data={store.data} session={finished} onDone={() => changeScreen(() => setFinishedId(null))} />
      ) : (inWorkout ?? Boolean(active)) && active ? (
        <WorkoutScreen
          data={store.data}
          session={active}
          lift={Math.min(at, active.entries.length - 1)}
          onLift={setLift}
          onSet={(entry, set, actual) => store.dispatch({ type: 'setActual', sessionId: active.id, entry, set, actual })}
          onStep={(entry, set, field, dir, fallback) =>
            store.dispatch({ type: 'step', sessionId: active.id, entry, set, field, dir, fallback })
          }
          onSwap={(entry, exercise) =>
            store.dispatch({ type: 'swap', sessionId: active.id, entry, replacement: newEntry(store.data, exercise) })
          }
          onFinish={() =>
            changeScreen(() => {
              store.closeSession(active.id, 'finished');
              setFinishedId(active.id);
              setInWorkout(false);
              setLift(null);
            })
          }
          onLeave={() => changeScreen(() => setInWorkout(false))}
        />
      ) : (
        <HomeScreen
          data={store.data}
          status={store.status}
          unsynced={store.unsynced}
          lift={at}
          onLift={setLift}
          onStart={(plan) =>
            changeScreen(() => {
              store.dispatch({ type: 'start', session: startSession(store.data, plan, new Date(), crypto.randomUUID()) });
              setInWorkout(true);
            })
          }
          onResume={() => changeScreen(() => setInWorkout(true))}
          onDiscard={(id) => {
            if (!confirm('Discard this session? Its sets won’t count.')) return;
            store.closeSession(id, 'discarded');
            setLift(null);
          }}
          onSettings={() => setSettingsOpen(true)}
          onCalendar={() => setCalendarOpen(true)}
          onProgress={() => setProgressOpen(true)}
        />
      )}
      {progressOpen && <ProgressSheet data={store.data} onClose={() => setProgressOpen(false)} />}
      {calendarOpen && <CalendarSheet data={store.data} onClose={() => setCalendarOpen(false)} />}
      {settingsOpen && (
        <SettingsSheet
          data={store.data}
          config={store.config}
          status={store.status}
          onSave={(c) => void store.updateConfig(c)}
          onSyncNow={store.requestSync}
          onEditPlans={() => {
            setSettingsOpen(false);
            setDraft(copyOfProgram(store.data));
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {draft && (
        <PlanEditor
          initial={draft}
          onSave={(program) => {
            store.saveProgram(program);
            setDraft(null);
            setLift(null);
          }}
          onClose={() => setDraft(null)}
        />
      )}
    </>
  );
}
