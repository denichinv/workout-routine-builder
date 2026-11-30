import { createHash } from "node:crypto";
import { Router } from "express";
import {
  createEmptyWeeklyPlan,
  normalizeWeeklyPlan,
} from "../src/data/weekly-plan.js";
import database from "./turso.js";

const router = Router();

async function readPlan(googleUserId) {
  const { rows } = await database.execute({
    sql: "SELECT routine_json FROM account_weekly_plans WHERE google_user_id = ?",
    args: [googleUserId],
  });

  return rows[0]?.routine_json ?? null;
}

function planVersion(sessionToken, storedJson) {
  return createHash("sha256")
    .update(JSON.stringify(["weekly-plan", sessionToken, storedJson]))
    .digest("hex");
}

router.get("/", async (req, res) => {
  const storedJson = await readPlan(res.locals.googleUserId);

  return res.json({
    routine:
      storedJson === null ? createEmptyWeeklyPlan() : JSON.parse(storedJson),
    version: planVersion(req.cookies.workout_session, storedJson),
  });
});

router.put("/", async (req, res) => {
  const routine = normalizeWeeklyPlan(req.body?.routine);

  if (!routine) {
    return res.status(400).json({
      message: "Send all seven days with valid exercises, sets, and reps.",
    });
  }

  const { googleUserId } = res.locals;
  const sessionToken = req.cookies.workout_session;
  const previousJson = await readPlan(googleUserId);
  const conflict = { message: "The plan or session changed. Reload the page." };

  if (req.body.version !== planVersion(sessionToken, previousJson)) {
    return res.status(409).json(conflict);
  }

  const nextJson = JSON.stringify(routine);
  const result = await database.execute({
    sql: `INSERT INTO account_weekly_plans (google_user_id, routine_json)
          VALUES (?, ?)
          ON CONFLICT (google_user_id) DO UPDATE
          SET routine_json = excluded.routine_json
          WHERE account_weekly_plans.routine_json = ?`,
    args: [googleUserId, nextJson, previousJson],
  });

  if (result.rowsAffected === 0) {
    return res.status(409).json(conflict);
  }

  return res.json({ version: planVersion(sessionToken, nextJson) });
});

export default router;
