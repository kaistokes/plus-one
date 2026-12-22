interface Props {
  onBuild: () => void;
  onReadyMade: () => void;
  onRestore: () => void;
}

export function WelcomeScreen({ onBuild, onReadyMade, onRestore }: Props) {
  return (
    <main className="screen">
      <div className="scroll" style={{ justifyContent: 'center', padding: '0 20px' }}>
        <h1 className="title">Set up your plans</h1>
        <p style={{ margin: 0, lineHeight: 1.5, color: 'var(--stone)' }}>
          Choose the exercises for each gym day. After your first workout, the app gives you a weight and reps to beat on
          every set.
        </p>
      </div>
      <button className="btn-primary" onClick={onBuild}>Choose my exercises</button>
      <button className="btn-secondary" onClick={onReadyMade}>Start from a four-day split</button>
      <button className="btn-text" onClick={onRestore}>Restore from a GitHub backup</button>
    </main>
  );
}
