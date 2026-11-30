import defaultExercises from "../src/data/exercises.js";
import database from "./turso.js";

const starterNames = JSON.stringify(defaultExercises.map(({ name }) => name));

async function ensureAccountExerciseLibrary(googleUserId) {
  const existing = await database.execute({
    sql: "SELECT 1 FROM account_exercise_libraries WHERE google_user_id = ?",
    args: [googleUserId],
  });

  if (existing.rows.length > 0) return;

  await database.batch(
    [
      {
        sql: `INSERT INTO account_exercise_libraries (google_user_id)
              VALUES (?) ON CONFLICT (google_user_id) DO NOTHING`,
        args: [googleUserId],
      },
      {
        sql: `INSERT INTO account_exercises (google_user_id, name)
              SELECT ?, value FROM json_each(?)
              WHERE changes() = 1
              ORDER BY key`,
        args: [googleUserId, starterNames],
      },
    ],
    "write",
  );
}

export async function listAccountExercises(googleUserId) {
  await ensureAccountExerciseLibrary(googleUserId);

  const result = await database.execute({
    sql: `SELECT id, name FROM account_exercises
          WHERE google_user_id = ? ORDER BY id`,
    args: [googleUserId],
  });

  return result.rows;
}

export async function createAccountExercise(googleUserId, name) {
  await ensureAccountExerciseLibrary(googleUserId);

  const result = await database.execute({
    sql: "INSERT INTO account_exercises (google_user_id, name) VALUES (?, ?)",
    args: [googleUserId, name],
  });

  return { id: Number(result.lastInsertRowid), name };
}

export async function deleteAccountExercise(googleUserId, id) {
  const result = await database.execute({
    sql: "DELETE FROM account_exercises WHERE id = ? AND google_user_id = ?",
    args: [id, googleUserId],
  });

  return result.rowsAffected === 1;
}
