import { useEffect, useState } from "react";
import Planner from "./components/Planner";
import ExerciseLibrary from "./components/ExerciseLibrary";
import AccountControls from "./components/AccountControls";
function App({ googleClientId }) {
  const [sessionStatus, setSessionStatus] = useState(
    googleClientId ? "checking" : "guest",
  );
  const [routine, setRoutine] = useState(() => {
    const saved = localStorage.getItem("weekly-plan");
    return saved
      ? JSON.parse(saved)
      : {
          Monday: [],
          Tuesday: [],
          Wednesday: [],
          Thursday: [],
          Friday: [],
          Saturday: [],
          Sunday: [],
        };
  });

  // functions
  const handleRoutineChange = (day, index, field, value) => {
    setRoutine((prev) => {
      const updatedDay = [...prev[day]];
      updatedDay[index] = {
        ...updatedDay[index],
        [field]: Number(value),
      };
      return {
        ...prev,
        [day]: updatedDay,
      };
    });
  };

  const handleAddExercise = (day, exercise) => {
    const newExercise = {
      ...exercise,
      sets: 3,
      reps: 10,
    };

    setRoutine((prev) => ({
      ...prev,
      [day]: [...prev[day], newExercise],
    }));
  };

  const handleRemove = (day, index) => {
    setRoutine((prev) => ({
      ...prev,
      [day]: prev[day].filter((_, i) => i !== index),
    }));
  };

  useEffect(() => {
    localStorage.setItem("weekly-plan", JSON.stringify(routine));
  }, [routine]);
  const trainingDays = Object.values(routine).filter(
    (day) => day.length > 0,
  ).length;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#weekly-plan">
        Skip to weekly plan
      </a>
      <header className="app-header">
        <div className="wordmark" aria-label="Workout Routine Builder">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          WORKOUT<span className="wordmark-light"> / ROUTINE BUILDER</span>
        </div>
        {googleClientId && (
          <AccountControls
            clientId={googleClientId}
            sessionStatus={sessionStatus}
            onSessionChange={setSessionStatus}
          />
        )}
      </header>
      <main>
        <section className="page-intro" aria-labelledby="page-title">
          <div>
            <p className="eyebrow">YOUR TRAINING, PLANNED.</p>
            <h1 id="page-title">Workout Routine Builder</h1>
            <p className="intro-copy">
              Build a week you can stick to. Choose your movements, set your
              reps, make it yours.
            </p>
          </div>
          <div className="week-summary">
            <strong>
              {trainingDays}
              <span> / 7</span>
            </strong>
            <span>days planned</span>
          </div>
        </section>
        <div className="workspace">
          <ExerciseLibrary
            key={sessionStatus}
            sessionStatus={sessionStatus}
            onAddExercise={handleAddExercise}
          />
          <Planner
            routine={routine}
            handleRemove={handleRemove}
            onChange={handleRoutineChange}
          />
        </div>
      </main>
      <footer className="app-footer">
        <span>Plan. Train. Repeat.</span>
        <span>Your workout data is saved automatically in your browser.</span>
      </footer>
    </div>
  );
}

export default App;
