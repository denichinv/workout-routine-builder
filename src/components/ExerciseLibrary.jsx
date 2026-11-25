import { useEffect, useState } from "react";
import ExerciseList from "./ExerciseList";
import {
  fetchExercises,
  importExercises,
  createExercise,
  deleteExercise,
} from "../api/exercises.js";

export default function ExerciseLibrary({ sessionStatus, onAddExercise }) {
  const personal = sessionStatus === "account";
  const ready = personal || sessionStatus === "guest";
  const [exercises, setExercises] = useState(null);
  const [error, setError] = useState("");
  const [request, setRequest] = useState(0);

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();

    async function load() {
      try {
        const saved = personal
          ? null
          : localStorage.getItem("custom-exercises");
        const shouldImport =
          saved !== null &&
          localStorage.getItem("exercise-library-imported") !== "true";

        const items = shouldImport
          ? await importExercises(JSON.parse(saved), controller.signal)
          : await fetchExercises(controller.signal, personal);

        if (controller.signal.aborted) return;

        if (shouldImport) {
          localStorage.setItem("exercise-library-imported", "true");
        }

        setExercises(items);
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      }
    }

    load();
    return () => controller.abort();
  }, [personal, ready, request]);

  async function addExercise(name) {
    const exercise = await createExercise(name, personal);
    setExercises((previous) => [...previous, exercise]);
  }

  async function removeExercise(id) {
    await deleteExercise(id, personal);
    setExercises((previous) =>
      previous.filter((exercise) => exercise.id !== id),
    );
  }

  const libraryTitle = personal
    ? "Personal Exercise Library"
    : "Exercise Library";
  const sessionUnavailable = sessionStatus === "unavailable";

  if (error || sessionUnavailable) {
    return (
      <section className="panel" aria-label={libraryTitle}>
        <div className="custom-exercise">
          <p role="alert">
            {error || "Refresh the page to load your exercises."}
          </p>
          {!sessionUnavailable && (
            <button
              className="primary-button"
              onClick={() => {
                setError("");
                setRequest((previous) => previous + 1);
              }}
            >
              Retry
            </button>
          )}
        </div>
      </section>
    );
  }

  if (exercises === null) {
    return (
      <section className="panel" aria-label={libraryTitle}>
        <div className="panel-heading">
          <p role="status">Loading exercises…</p>
        </div>
      </section>
    );
  }

  return (
    <ExerciseList
      title={libraryTitle}
      exercises={exercises}
      onAddExercise={onAddExercise}
      onAddCustomExercise={addExercise}
      onDeleteExercise={removeExercise}
    />
  );
}
