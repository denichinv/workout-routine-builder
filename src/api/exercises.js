function exercisesPath(personal) {
  return personal ? "/api/account/exercises" : "/api/exercises";
}
export async function fetchExercises(signal, personal = false) {
  const response = await fetch(exercisesPath(personal), { signal });

  if (personal && response.status === 401) {
    throw new Error("Your session expired. Refresh to sign in again.");
  }
  if (!response.ok) {
    throw new Error("Could not load exercises. Please try again.");
  }
  const exercises = await response.json();

  if (
    !Array.isArray(exercises) ||
    !exercises.every(
      (exercise) =>
        exercise !== null &&
        Number.isInteger(exercise.id) &&
        typeof exercise.name === "string" &&
        exercise.name.trim().length > 0,
    )
  ) {
    throw new Error("The server returned invalid exercise data.");
  }

  return exercises;
}

export async function createExercise(name, personal = false) {
  const response = await fetch(exercisesPath(personal), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(
      error?.message || "Could not add exercise. Please try again.",
    );
  }

  return response.json();
}
export async function importExercises(exercises, signal) {
  const response = await fetch("/api/exercises/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ exercises }),
    signal,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(
      error?.message || "Could not import exercises. Please try again.",
    );
  }

  return response.json();
}

export async function deleteExercise(id, personal = false) {
  const response = await fetch(`${exercisesPath(personal)}/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(
      error?.message || "Could not delete exercise. Please try again.",
    );
  }
}
