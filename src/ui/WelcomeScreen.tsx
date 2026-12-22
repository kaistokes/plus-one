import { Landscape } from './scene/Landscape';
import type { SceneLift, SceneModel } from './scene/scene';

interface Props {
  onBuild: () => void;
  onReadyMade: () => void;
  onRestore: () => void;
}

const ahead = [1.02, 1.2, 1.08, 1.3, 1.12].map((target, i): SceneLift => ({ id: `ahead-${i}`, done: [false], past: [1], target, raised: false }));
const model: SceneModel = { view: 'range', key: 'welcome', at: 0, hour: 0, lifts: ahead };

export function WelcomeScreen({ onBuild, onReadyMade, onRestore }: Props) {
  return (
    <main className="screen welcome">
      <Landscape model={model} />
      <div className="sky">
        <div className="headline">
          <h1>Set up your plans</h1>
          <p>
            Choose the exercises for each gym day. After your first workout, the app gives you a weight and reps to beat on
            every set.
          </p>
        </div>
      </div>
      <div className="page">
        <button className="btn-primary" onClick={onBuild}>Choose my exercises</button>
        <button className="btn-secondary" onClick={onReadyMade}>Start from a four-day split</button>
        <button className="btn-text" onClick={onRestore}>Restore from a GitHub backup</button>
      </div>
    </main>
  );
}
