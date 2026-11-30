import { useCallback, useState } from "react";
import Planner from "./components/Planner";
import ExerciseLibrary from "./components/ExerciseLibrary";
import AccountControls from "./components/AccountControls";
import useWeeklyPlan from "./useWeeklyPlan.js";

function App({ googleClientId }) {
  const [sessionStatus, setSessionStatus] = useState(
    googleClientId ? "checking" : "guest",
  );
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [libraryRevision, setLibraryRevision] = useState(0);

  const {
    routine,
    updateRoutine,
    resetAccountPlan,
    reloadPlan,
    discardChanges,
    retrySave,
    dirty,
    invalid,
    isSaving,
    loadError,
    saveProblem,
  } = useWeeklyPlan(sessionStatus);

  const isAccount = sessionStatus === "account";
  const canEdit = routine !== null && !isSigningOut;

  const handleSessionChange = useCallback(
    (status) => {
      if (status !== "account") resetAccountPlan();
      setSessionStatus(status);
    },
    [resetAccountPlan],
  );
  // functions
  const handleRoutineChange = (day, index, field, value) => {
    updateRoutine((prev) => {
      const updatedDay = [...prev[day]];
      updatedDay[index] = {
        ...updatedDay[index],
        [field]: value === "" ? "" : Number(value),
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

    updateRoutine((prev) => ({
      ...prev,
      [day]: [...prev[day], newExercise],
    }));
  };

  const handleRemove = (day, index) => {
    updateRoutine((prev) => ({
      ...prev,
      [day]: prev[day].filter((_, i) => i !== index),
    }));
  };

  function reloadAccountData() {
    reloadPlan();
    setLibraryRevision((revision) => revision + 1);
  }

  const trainingDays = Object.values(routine ?? {}).filter(
    (day) => day.length > 0,
  ).length;

  let planMessage = "Checking your session…";

  if (sessionStatus === "unavailable") {
    planMessage = "Refresh to load your weekly plan.";
  }

  if (isAccount) {
    planMessage = "Saved to your account.";
    if (!routine) planMessage = "Loading your weekly plan…";
    if (dirty || isSaving) planMessage = "Saving your weekly plan…";
    if (invalid) {
      planMessage = "Enter whole numbers of at least 1 for sets and reps.";
    }
    if (saveProblem === "retry") {
      planMessage = "Could not confirm that your plan was saved.";
    }
    if (saveProblem === "reload") {
      planMessage = "Your saved plan or session changed.";
    }
    if (loadError) planMessage = loadError;
  }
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
            onSessionChange={handleSessionChange}
            signOutBlocked={dirty || isSaving}
            isSigningOut={isSigningOut}
            setIsSigningOut={setIsSigningOut}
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
              {routine ? trainingDays : "–"}
              <span> / 7</span>
            </strong>
            <span>days planned</span>
          </div>
        </section>
        <div className="workspace">
          <ExerciseLibrary
            key={`${sessionStatus}:${libraryRevision}`}
            sessionStatus={sessionStatus}
            onAddExercise={canEdit ? handleAddExercise : undefined}
          />
          <Planner
            routine={routine}
            disabled={!canEdit}
            handleRemove={handleRemove}
            onChange={handleRoutineChange}
          >
            {sessionStatus !== "guest" && (
              <div className="custom-exercise">
                <p role={loadError || saveProblem ? "alert" : "status"}>
                  {planMessage}
                </p>
                {loadError && (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={reloadAccountData}
                  >
                    Retry loading plan
                  </button>
                )}
                {saveProblem === "retry" && (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={retrySave}
                  >
                    Retry save
                  </button>
                )}
                {saveProblem === "reload" && (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={reloadAccountData}
                  >
                    Discard changes and reload plan
                  </button>
                )}
                {!isSaving &&
                  saveProblem !== "reload" &&
                  (invalid || saveProblem) && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={discardChanges}
                    >
                      Discard unsaved changes
                    </button>
                  )}
              </div>
            )}
          </Planner>
        </div>
      </main>
      <footer className="app-footer">
        <span>Plan. Train. Repeat.</span>
        {sessionStatus === "guest" && (
          <span>Your workout data is saved automatically in your browser.</span>
        )}
      </footer>
    </div>
  );
}

export default App;
