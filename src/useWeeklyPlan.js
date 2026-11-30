import { useCallback, useEffect, useState } from "react";
import {
  createEmptyWeeklyPlan,
  normalizeWeeklyPlan,
} from "./data/weekly-plan.js";

const planUrl = "/api/account/weekly-plan";
const guestKey = "weekly-plan";

function readGuestRoutine() {
  try {
    return (
      JSON.parse(localStorage.getItem(guestKey)) ?? createEmptyWeeklyPlan()
    );
  } catch {
    return createEmptyWeeklyPlan();
  }
}

export default function useWeeklyPlan(sessionStatus) {
  const [guestRoutine, setGuestRoutine] = useState(readGuestRoutine);
  const [accountPlan, setAccountPlan] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveProblem, setSaveProblem] = useState("");

  const isGuest = sessionStatus === "guest";
  const isAccount = sessionStatus === "account";
  const accountRoutine = accountPlan?.routine ?? null;
  const routine = isAccount ? accountRoutine : isGuest ? guestRoutine : null;
  const dirty =
    isAccount && accountPlan !== null && routine !== accountPlan.savedRoutine;
  const invalid = dirty && normalizeWeeklyPlan(routine) === null;

  useEffect(() => {
    if (isGuest) localStorage.setItem(guestKey, JSON.stringify(guestRoutine));
  }, [guestRoutine, isGuest]);

  useEffect(() => {
    if (!isAccount) return;
    const controller = new AbortController();

    async function loadPlan() {
      try {
        const response = await fetch(planUrl, { signal: controller.signal });

        if (response.status === 401) {
          if (!controller.signal.aborted) {
            setLoadError(
              "Your session ended. Refresh the page to sign in again.",
            );
          }
          return;
        }

        if (!response.ok) throw new Error("Could not load the plan.");

        const data = await response.json();
        const loaded = normalizeWeeklyPlan(data.routine);
        if (!loaded || typeof data.version !== "string") {
          throw new Error("Invalid plan response.");
        }

        if (!controller.signal.aborted) {
          setAccountPlan({
            routine: loaded,
            savedRoutine: loaded,
            version: data.version,
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoadError("Could not load your weekly plan.");
        }
      }
    }

    loadPlan();
    return () => controller.abort();
  }, [isAccount, loadAttempt]);

  useEffect(() => {
    if (!dirty || invalid || isSaving || saveProblem) return;
    const { routine: sent, version } = accountPlan;
    const cleaned = normalizeWeeklyPlan(sent);

    async function save() {
      setIsSaving(true);

      try {
        const response = await fetch(planUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ routine: cleaned, version }),
        });

        if (response.status === 409 || response.status === 401) {
          setSaveProblem("reload");
          return;
        }

        if (!response.ok) throw new Error("Could not save the plan.");

        const result = await response.json();
        if (typeof result.version !== "string") {
          throw new Error("Invalid save response.");
        }

        setAccountPlan((current) => ({
          ...current,
          savedRoutine: sent,
          version: result.version,
        }));
      } catch {
        setSaveProblem("retry");
      } finally {
        setIsSaving(false);
      }
    }

    const timer = setTimeout(save, 350);
    return () => clearTimeout(timer);
  }, [accountPlan, dirty, invalid, isSaving, saveProblem]);

  useEffect(() => {
    if (!dirty && !isSaving) return;

    function warnUnsaved(event) {
      event.preventDefault();
      event.returnValue = true;
    }

    window.addEventListener("beforeunload", warnUnsaved);
    return () => window.removeEventListener("beforeunload", warnUnsaved);
  }, [dirty, isSaving]);

  function updateRoutine(update) {
    if (isGuest) setGuestRoutine(update);

    if (isAccount) {
      setAccountPlan((current) =>
        current ? { ...current, routine: update(current.routine) } : current,
      );
    }
  }

  const resetAccountPlan = useCallback(() => {
    setAccountPlan(null);
    setLoadError("");
    setSaveProblem("");
  }, []);

  function reloadPlan() {
    resetAccountPlan();
    setLoadAttempt((count) => count + 1);
  }

  function discardChanges() {
    setAccountPlan((current) => ({
      ...current,
      routine: current.savedRoutine,
    }));
    setSaveProblem("");
  }

  return {
    routine,
    updateRoutine,
    resetAccountPlan,
    reloadPlan,
    discardChanges,
    retrySave: () => setSaveProblem(""),
    dirty,
    invalid,
    isSaving,
    loadError,
    saveProblem,
  };
}
