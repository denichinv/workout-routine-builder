export const weekDays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export function createEmptyWeeklyPlan() {
  return Object.fromEntries(weekDays.map((day) => [day, []]));
}

function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function normalizeWeeklyPlan(value) {
  if (
    !value ||
    typeof value !== "object" ||
    Object.keys(value).length !== weekDays.length
  ) {
    return null;
  }

  const routine = createEmptyWeeklyPlan();

  for (const day of weekDays) {
    if (!Array.isArray(value[day])) return null;

    for (const exercise of value[day]) {
      const { id, name, sets, reps } = exercise ?? {};
      const cleanName = typeof name === "string" ? name.trim() : "";

      if (
        !isPositiveInteger(id) ||
        !isPositiveInteger(sets) ||
        !isPositiveInteger(reps) ||
        cleanName.length === 0 ||
        cleanName.length > 100
      ) {
        return null;
      }

      routine[day].push({ id, name: cleanName, sets, reps });
    }
  }

  return routine;
}
