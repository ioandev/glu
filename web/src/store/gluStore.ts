"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_ALERT_DURATION_SECONDS,
  DEFAULT_ALERT_SOUND_ID,
  resolveAlertDurationSeconds,
  resolveAlertSound,
} from "@/lib/alertSounds";
import { IS_OPEN_TIMER } from "@/lib/appMode";
import { DEFAULT_DURATION_MS, MIN_TOTAL_MS } from "@/lib/time";
import {
  DEFAULT_LOCALE_PREFERENCE,
  resolveLocalePreference,
  type LocalePreference,
} from "@/lib/locale";
import { DEFAULT_CHROME_ID, type ChromeId } from "@/chrome/types";
import { CLOCKS, DEFAULT_CLOCK_ID, resolveClock } from "@mode/clocks";
import type { TodoistSource } from "@/components/todoist/types";
import { createVersionedKeyStorage, CURRENT_BLOB_VERSION } from "./storage";
import {
  ARCHIVE_CAP_DAYS,
  commentThresholdMs,
  DEFAULT_COMMENT_THRESHOLD_MINUTES,
  DEFAULT_SECTION_ITEM_LIMIT,
  OUTBOX_CAP,
  ENVIRONMENT_KEYS,
  resolveAlertPromptsUsed,
  resolveCommentThresholdMinutes,
  resolveSectionItemLimit,
  SOUND_ENVIRONMENT_KEYS,
  type DayRecord,
  type EnvironmentKey,
  type EnvironmentState,
  type FocusedTask,
  type OutboxEntry,
  type RunEndEvent,
  type RunEndKind,
  type SessionRecord,
  type TimerStatus,
} from "./types";

/**
 * The persisted partition — this object *is* the `glu:vN` blob (ADR 02).
 * The per-frame display value is deliberately absent: it is derived from `endAt`,
 * and putting it here would turn every tick into a localStorage write.
 */
export interface GluPersistedState {
  status: TimerStatus;
  /** Epoch ms the current run ends at; only meaningful while `running`. */
  endAt: number | null;
  /** Authoritative remaining ms when *not* running. */
  remaining: number;
  /** The current run's total ms — what progress fractions are drawn against. */
  total: number;
  /** The last preset the user chose; Stop and `n` reset to this. */
  selectedDuration: number;
  /** Identity of the current run; ADR 05's idempotency key. */
  runId: string | null;
  /** Actual running time accumulated across pauses (ADR 14, amended into 02). */
  ranMs: number;
  /** When the current running stretch began; null unless `running`. */
  runningSince: number | null;
  environment: EnvironmentState;
  /** ADR 15: additive preference field, default `studio-quiet`. */
  chromeThemeId: ChromeId;
  /** ADR 08: the gallery's position — the same fact as "which clock". */
  activeClockId: string;
  /** ADR 08: display preference about session data, lives with the session UI. */
  showSessionOnClock: boolean;
  /**
   * ADR 08 amendment: the gallery's discovery hint has been closed for good.
   * Below `sm` the chevrons are gone, so the swipe needs to be *told*, once.
   */
  swipeHintDismissed: boolean;
  /**
   * ADR 08 amendment: a run has been started on this device, ever. One-way, and
   * the gate on the phone's scroll-affordance arrow — the arrow answers "there
   * is more below the clock", which is a question you only have before your
   * first run. It cannot be derived from the session archive: a run that was
   * started and stopped records nothing, and "New day" empties what it would
   * read from.
   */
  hasStartedRun: boolean;
  /**
   * ADR 31: the visitor has passed the welcome gate on this device. One-way,
   * and the only thing standing between `/glu` and the app shell.
   *
   * `false` is a claim about a *first visit*, so it may only be reached by
   * having no blob at all — see the `merge` and `migrate` options below, where
   * an older blob missing this field resolves to `true`. Absent-means-false
   * (the ADR 19 additive-blob default) would greet every existing user with a
   * landing page for an app they have been using for a month.
   */
  hasEnteredApp: boolean;
  /** ADR 17 (amended): hold the screen awake for as long as GLU is open. */
  stayAwakeAlways: boolean;
  /** ADR 17: hold it while a run is on the clock, plus the 5-minute grace. */
  stayAwakeWhileRunning: boolean;
  /**
   * ADR 40: which of the nine end-of-run sounds plays, and how long GLU keeps
   * playing it (`0` = the sound's own length, once). Both default to ADR 18's
   * shipped behaviour, so the rows exist to move off it rather than to
   * establish it.
   */
  alertSoundId: string;
  alertDurationSeconds: number;
  /**
   * ADR 41: how many times GLU has put the browser's notification prompt in
   * front of this user, unasked. The blob's first **quota** rather than a
   * preference or a record — three, then the automatic ask stops for good and
   * Settings is the only remaining door.
   *
   * It counts *our attempts*, not their answers: granting or denying moves
   * `Notification.permission` off `default` and the guard never reaches here,
   * so in practice this is a dismissal budget. Absent means zero, which is the
   * correct reading — a blob with no counter has spent no asks.
   */
  alertPromptsUsed: number;
  /**
   * ADR 41 (amended): GLU's own half of "notify me when a session ends". The
   * browser permission is the other half and cannot be revoked from script, so
   * without this the Settings switch could only ever be turned *on* — and a
   * control with one direction is not a switch. On by default: a granted
   * permission means the user already said yes.
   */
  notifyOnSessionEnd: boolean;
  /** ADR 27: let the time comment say how the run was spent. On by default. */
  commentEnvironment: boolean;
  /**
   * ADR 28: minutes a run must exceed before it posts a comment. Defaults to
   * ADR 14's hard-coded minute, so the shipped behaviour is the default.
   */
  commentThresholdMinutes: number;
  /**
   * ADR 39: how many tasks one section run renders before the rest hide behind
   * `+N more`. `SECTION_ITEM_LIMIT_ALL` (0) is no ceiling, and is the default.
   */
  sectionItemLimit: number;
  /**
   * ADR 44: the chosen language, or `"auto"` to keep following the browser.
   *
   * **A mirror, not a source.** The language that actually renders comes from
   * the `glu-locale` cookie, resolved on the server before first paint — this
   * field cannot drive rendering, because `skipHydration: true` means it does
   * not exist yet when the page paints. It is here so the Settings row can show
   * which option is selected, and so the choice survives a cleared cookie.
   */
  locale: LocalePreference;
  /** ADR 12: the chosen task source. Survives logout (ADR 19). */
  todoistSource: TodoistSource | null;
  /** ADR 14: the pinned task. Survives logout (ADR 19). */
  focusedTask: FocusedTask | null;
  /** ADR 14: time comments awaiting their grace deadline or a retry. */
  outbox: OutboxEntry[];
  /** ADR 05: the current seating. Its length is the visible count. */
  day: DayRecord;
  /** ADR 05: previous days, most recent last, capped at 90. Local-only. */
  archive: DayRecord[];
  /**
   * ADR 05's idempotency ledger. Both paths into `finished` (the live tick and
   * the restored-while-away branch) funnel through one recorder, and the
   * persisted `finished` state carries its `runId` — so a second reload is a
   * no-op instead of a double count.
   */
  recordedRunIds: string[];
}

export interface GluState extends GluPersistedState {
  setPreset: (durationMs: number) => void;
  /**
   * ± minutes. Two meanings, decided by whether a run is in flight (ADR 32):
   * running or paused it trims *this* run and leaves `selectedDuration` alone;
   * idle or finished it selects the *next* run's length, which is what the
   * custom rung in the preset row then shows.
   */
  adjust: (deltaMs: number) => void;
  start: () => void;
  pause: () => void;
  togglePause: () => void;
  stop: () => void;
  /** ADR 06 `n`: abandon the current run, start a fresh one, record nothing. */
  restart: () => void;
  /** Called by the tick loop and by rehydration when `endAt` has passed. */
  finish: () => void;
  toggleEnvironment: (key: EnvironmentKey) => void;
  setChromeTheme: (id: ChromeId) => void;
  setActiveClock: (id: string) => void;
  /** Moves `step` places through the registry, wrapping at both ends. */
  flipClock: (step: number) => void;
  setShowSessionOnClock: (value: boolean) => void;
  /** One-way: a hint the user has closed never comes back. */
  dismissSwipeHint: () => void;
  /** ADR 31, one-way: passing the welcome gate is not something you undo. */
  enterApp: () => void;
  setStayAwakeAlways: (value: boolean) => void;
  setStayAwakeWhileRunning: (value: boolean) => void;
  /** Both store resolved values: an unknown id never reaches the blob. */
  setAlertSoundId: (id: string) => void;
  setAlertDurationSeconds: (seconds: number) => void;
  /**
   * ADR 41, one-way: GLU has just raised the notification prompt by itself.
   * Never reset — not by "New day", not by logout, not by a fresh run.
   */
  noteAlertPrompt: () => void;
  /** ADR 41 (amended): GLU's own mute for session-end notifications. */
  setNotifyOnSessionEnd: (value: boolean) => void;
  setCommentEnvironment: (value: boolean) => void;
  /** Stores a resolved value: an off-ladder minute never reaches the blob. */
  setCommentThresholdMinutes: (minutes: number) => void;
  /** ADR 39, same rule: an off-ladder limit never reaches the blob. */
  setSectionItemLimit: (limit: number) => void;
  /**
   * ADR 44, same rule: an unknown locale never reaches the blob.
   *
   * This writes the *mirror* only. The cookie is what actually changes the
   * language, and `LanguageRow` writes both — see the comment there for why the
   * store cannot own the cookie.
   */
  setLocalePreference: (preference: string) => void;
  setTodoistSource: (source: TodoistSource | null) => void;
  setFocusedTask: (task: FocusedTask | null) => void;
  enqueueComment: (entry: OutboxEntry) => void;
  /** Undo: removes the entry before it is ever sent. */
  dropOutboxEntry: (runId: string) => void;
  /** Commits an entry early — used when a second run end displaces it. */
  commitOutboxEntry: (runId: string) => void;
  markOutboxAttempt: (runId: string) => void;
  /** Archives the outgoing day (if non-empty) and empties the current one. */
  newDay: () => void;
}

/**
 * Resolves ADR 31's gate flag for a blob that was actually read from storage.
 *
 * The rule in one line: **possessing a blob is proof of a prior visit.** A blob
 * predating this ADR has no opinion on the field, and the only honest reading
 * of that silence is "this person has been here" — they cannot have persisted a
 * clock choice, a session archive or a Todoist source without getting past a
 * gate that did not exist yet.
 */
const enteredBefore = (state: Partial<GluPersistedState>): boolean =>
  state.hasEnteredApp ?? true;

export const emptyEnvironment = (): EnvironmentState =>
  Object.fromEntries(ENVIRONMENT_KEYS.map((k) => [k, false])) as EnvironmentState;

export const initialPersistedState = (): GluPersistedState => ({
  status: "idle",
  endAt: null,
  remaining: DEFAULT_DURATION_MS,
  total: DEFAULT_DURATION_MS,
  selectedDuration: DEFAULT_DURATION_MS,
  runId: null,
  ranMs: 0,
  runningSince: null,
  environment: emptyEnvironment(),
  chromeThemeId: DEFAULT_CHROME_ID,
  activeClockId: DEFAULT_CLOCK_ID,
  showSessionOnClock: true,
  swipeHintDismissed: false,
  hasStartedRun: false,
  // The one place a genuine first visit is decided. Every path that *reads* a
  // blob overrides this (ADR 31).
  hasEnteredApp: false,
  // Defaults *are* the ADR 17 policy: the run holds the screen, nothing else
  // does. Both toggles exist to move off that default, not to establish it.
  stayAwakeAlways: false,
  stayAwakeWhileRunning: true,
  // ADR 40: the default *is* ADR 18's chime, played once — nobody who never
  // opens the row hears a change.
  alertSoundId: DEFAULT_ALERT_SOUND_ID,
  alertDurationSeconds: DEFAULT_ALERT_DURATION_SECONDS,
  // ADR 41: a fresh profile has spent nothing, and so has every blob written
  // before the field existed.
  alertPromptsUsed: 0,
  // The permission is the gate; this is only GLU's own mute, so it starts open.
  notifyOnSessionEnd: true,
  // ADR 27's owner call: the data already exists, it is the user's own, and it
  // goes to the user's own task — so the comment says how the run was spent
  // unless they say otherwise.
  commentEnvironment: true,
  // ADR 28: the default *is* ADR 14's threshold. The row exists to move off
  // one minute, not to establish it (the ADR 17 pattern for a setting that
  // makes existing behaviour adjustable).
  commentThresholdMinutes: DEFAULT_COMMENT_THRESHOLD_MINUTES,
  // ADR 39: All. The row exists to put a ceiling on a long section, not to
  // establish one for everybody who never opens it.
  sectionItemLimit: DEFAULT_SECTION_ITEM_LIMIT,
  // ADR 44: follow the browser until told otherwise. Absent from every blob
  // written before this ADR, which reads as Automatic — the behaviour those
  // users already had.
  locale: DEFAULT_LOCALE_PREFERENCE,
  todoistSource: null,
  focusedTask: null,
  outbox: [],
  day: { startedAt: 0, sessions: [] },
  archive: [],
  recordedRunIds: [],
});

// ---------------------------------------------------------------------------
// Run-end event bus
// ---------------------------------------------------------------------------

type RunEndListener = (event: RunEndEvent) => void;
const runEndListeners = new Set<RunEndListener>();

/**
 * Run ends emitted before anything was listening, kept until something is.
 *
 * The restored-expired path fires `finish()` from *inside* `rehydrate()`, and
 * the app shell — with it ADR 14's listener — mounts one render later, because
 * the gate in front of `/glu` renders nothing until hydration resolves. So the
 * one run end that nobody can afford to miss (a run that ended while the app
 * was closed) was emitted into an empty room: the session recorded, the time
 * comment vanished, and no bar ever appeared to say so.
 *
 * A buffer rather than a re-ordering, because the ordering is not ours to
 * promise — any future gate, splash or lazy boundary reintroduces the same
 * race. Two entries is generous: one load can restore exactly one expired run.
 */
const RUN_END_BUFFER = 2;
let unheardRunEnds: RunEndEvent[] = [];

/** Subscribe to run-end events (ADR 02 amendment; consumed by ADR 14). */
export function onRunEnd(listener: RunEndListener): () => void {
  runEndListeners.add(listener);
  // Replay is once, to the first subscriber: a second listener joining later
  // must not receive a run end the first one already handled.
  if (unheardRunEnds.length > 0) {
    const replay = unheardRunEnds;
    unheardRunEnds = [];
    for (const event of replay) listener(event);
  }
  return () => {
    runEndListeners.delete(listener);
  };
}

function emitRunEnd(event: RunEndEvent) {
  if (runEndListeners.size === 0) {
    unheardRunEnds = [...unheardRunEnds, event].slice(-RUN_END_BUFFER);
    return;
  }
  for (const listener of [...runEndListeners]) listener(event);
}

/** Test seam: the bus is module state, so it outlives a store reset. */
export function resetRunEndBus() {
  unheardRunEnds = [];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let runCounter = 0;
/** Deterministic enough to be testable, unique enough to key idempotency on. */
function mintRunId(now: number): string {
  runCounter += 1;
  return `run-${now}-${runCounter}`;
}

/** Remaining ms right now, whichever state we are in. */
export function liveRemaining(state: GluPersistedState, now: number): number {
  if (state.status === "running" && state.endAt !== null) {
    return Math.max(0, state.endAt - now);
  }
  return Math.max(0, state.remaining);
}

/**
 * `ranMs` including the stretch currently in progress.
 *
 * The stretch is capped at `endAt`: on the restored-expired path the app may
 * open hours after the run ended, and hours of closed-tab time are not
 * attention (ADR 14's gotcha). In ISA `endAt` is always null, so the cap is
 * inert and an open run accumulates real wall-clock time — which is what a
 * stopwatch is, and why ADR 48 leans on the log threshold rather than the
 * clock to keep junk out of the archive.
 */
export function accumulatedRanMs(state: GluPersistedState, now: number): number {
  if (state.status !== "running" || state.runningSince === null) return state.ranMs;
  const until = state.endAt !== null ? Math.min(now, state.endAt) : now;
  return state.ranMs + Math.max(0, until - state.runningSince);
}

/**
 * ADR 05: recording is idempotent, keyed by run. Produced in exactly one place,
 * so both entry paths into `finished` — the live tick and the
 * restored-while-away branch — agree by construction. Returns an empty patch
 * when this run has already been recorded.
 */
function sessionPatch(
  state: GluPersistedState,
  event: RunEndEvent,
): Partial<GluPersistedState> {
  if (state.recordedRunIds.includes(event.runId)) return {};
  const record: SessionRecord = {
    endedAt: event.endedAt,
    // ADR 48: ISA has no planned length to record, and the honest number is
    // the one it already bills Todoist for — the time actually run.
    durationMs: IS_OPEN_TIMER ? event.ranMs : event.totalMs,
    // Completion snapshot: start-state is stale the moment the user toggles
    // mid-run, so the freshest truth wins (ADR 05).
    environment: { ...state.environment },
  };
  return {
    day: {
      startedAt: state.day.startedAt || event.endedAt,
      sessions: [...state.day.sessions, record],
    },
    // Bounded ledger: idempotency only has to survive reloads, not forever.
    recordedRunIds: [...state.recordedRunIds, event.runId].slice(-50),
  };
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useGluStore = create<GluState>()(
  persist(
    (set, get) => ({
      ...initialPersistedState(),

      setPreset: (durationMs) =>
        set((state) => {
          // ISA has no preset row to call this (ADR 48); defensive, not reachable.
          if (IS_OPEN_TIMER) return {};
          const now = Date.now();
          const base = {
            selectedDuration: durationMs,
            total: durationMs,
            remaining: durationMs,
          };
          if (state.status === "running") {
            return { ...base, endAt: now + durationMs };
          }
          return base;
        }),

      adjust: (deltaMs) => {
        const state = get();
        const now = Date.now();

        // ADR 48: in ISA, ± has ONE meaning against ADR 32's two — it shifts
        // *elapsed*. There is no length to choose, so the only question ± can
        // answer is "I forgot to start it" / "I forgot to pause it". Because
        // `ranMs` is what gets recorded and billed (ADR 14), this edits
        // exactly the number that will be logged. At idle there is no run to
        // correct, and `AdjustRow` is not rendered there (ADR 37).
        if (IS_OPEN_TIMER) {
          if (state.status !== "running" && state.status !== "paused") return;
          const next = Math.max(0, accumulatedRanMs(state, now) + deltaMs);
          set({
            ranMs: next,
            // Re-anchoring is what makes the shift stick: the running stretch
            // is measured from `runningSince`, so folding it into `ranMs`
            // without moving the anchor would count it twice.
            runningSince: state.status === "running" ? now : null,
          });
          return;
        }

        // ADR 32: with no run in flight, ± is not trimming anything — it is
        // choosing how long the *next* run will be. That choice has to land in
        // `selectedDuration`, or Start, Stop and `n` each read it straight back
        // off, which is exactly how a −1 at 00:00 used to vanish.
        if (state.status === "idle" || state.status === "finished") {
          // The base is whatever Start would give you this instant: `remaining`
          // while idle, the selected duration once a run has finished — a
          // finished run's `remaining` is 0, and 0 − 1 min answers no question
          // anyone asked. And the floor is one minute, not completion: ADR 02's
          // "subtracting past zero completes the timer" is a rule about a run,
          // and there is no run here to complete.
          const base =
            state.status === "finished" ? state.selectedDuration : Math.max(0, state.remaining);
          const next = Math.max(MIN_TOTAL_MS, base + deltaMs);
          set({
            // Leaving `finished` is the point, not tidiness: 03:00 under a
            // "Done" treatment, inside a takeover that stays flooded because
            // the status says finished (ADR 21), is three lies for the price of
            // one boolean. The shape written here is the one Stop produces from
            // the same state — the finished run's session and run-end event are
            // already recorded, inside `finish()`, idempotently.
            status: "idle",
            selectedDuration: next,
            total: next,
            remaining: next,
            endAt: null,
            runId: null,
            ranMs: 0,
            runningSince: null,
          });
          return;
        }

        const current = liveRemaining(state, now);
        const nextRemaining = Math.max(0, current + deltaMs);
        const nextTotal = Math.max(state.total + deltaMs, nextRemaining, MIN_TOTAL_MS);

        if (nextRemaining === 0) {
          // Subtracting past zero completes the timer (ADR 02).
          set({ total: nextTotal, remaining: 0, endAt: state.endAt });
          get().finish();
          return;
        }

        set({
          total: nextTotal,
          remaining: nextRemaining,
          endAt: state.status === "running" ? now + nextRemaining : null,
        });
      },

      start: () => {
        const state = get();
        const now = Date.now();

        if (state.status === "paused" && state.runId) {
          // Resume: same run, clock restarted from the frozen remaining.
          // ISA has no end to schedule (ADR 48) — `runningSince` is the whole
          // of its clock.
          set({
            status: "running",
            endAt: IS_OPEN_TIMER ? null : now + state.remaining,
            runningSince: now,
            // Already true unless the blob predates the field and was persisted
            // mid-run; setting it on every entry into `running` is what makes
            // "a run has been started" true by construction rather than by
            // remembering to stamp each branch correctly.
            hasStartedRun: true,
          });
          return;
        }
        if (state.status === "running") return;

        // idle or finished → a brand new run at the selected duration (ADR 05).
        const total = state.status === "finished" ? state.selectedDuration : state.total;
        const remaining = state.status === "finished" ? state.selectedDuration : state.remaining;
        set({
          status: "running",
          total,
          remaining,
          endAt: IS_OPEN_TIMER ? null : now + remaining,
          runId: mintRunId(now),
          ranMs: 0,
          runningSince: now,
          hasStartedRun: true,
        });
      },

      pause: () => {
        const state = get();
        if (state.status !== "running") return;
        const now = Date.now();
        set({
          status: "paused",
          remaining: liveRemaining(state, now),
          ranMs: accumulatedRanMs(state, now),
          endAt: null,
          runningSince: null,
        });
      },

      togglePause: () => {
        const status = get().status;
        if (status === "running") get().pause();
        else if (status === "paused") get().start();
      },

      stop: () => {
        const state = get();
        const now = Date.now();
        const inFlight = state.status === "running" || state.status === "paused";

        /**
         * ADR 48: in ISA, Stop **is** the completion. ADR 05's "only `finished`
         * counts" is a law about a countdown — there, stopping early means the
         * run fell short of something. Here there is nothing to fall short of,
         * so the run the user ended is the run that happened.
         *
         * The floor is ADR 28's "Minimum time to log", the same number that
         * already decides whether a run earns a Todoist comment: a fifteen-
         * second start/stop records no dot and no comment. One rule, one
         * setting, one number the user picked — rather than a second hidden
         * constant nobody could see.
         */
        const event =
          IS_OPEN_TIMER && inFlight && state.runId ? runEndEvent(state, now, "stopped") : null;
        const records =
          event !== null && event.ranMs >= commentThresholdMs(state.commentThresholdMinutes);

        set({
          status: "idle",
          total: state.selectedDuration,
          remaining: state.selectedDuration,
          endAt: null,
          runId: null,
          ranMs: 0,
          runningSince: null,
          ...(records ? sessionPatch(state, event!) : {}),
        });

        // The listeners hear about every ended run either way (ADR 14 applies
        // its own threshold); only the session record is gated above.
        if (event) emitRunEnd(event);
        else if (inFlight) endRun(state, now, "stopped");
      },

      restart: () => {
        const state = get();
        const now = Date.now();
        if (state.status === "running" || state.status === "paused") {
          endRun(state, now, "restarted");
        }
        // One transition, one write: abandon and start collapse into a single
        // set. In ISA this is the one way to abandon a run without recording
        // it, since Stop now counts (ADR 48).
        set({
          status: "running",
          total: state.selectedDuration,
          remaining: state.selectedDuration,
          endAt: IS_OPEN_TIMER ? null : now + state.selectedDuration,
          runId: mintRunId(now),
          ranMs: 0,
          runningSince: now,
          hasStartedRun: true,
        });
      },

      finish: () => {
        const state = get();
        // ISA never reaches `finished` — nothing expires (ADR 48). Defensive.
        if (IS_OPEN_TIMER) return;
        if (state.status === "finished") return;
        const now = Date.now();
        const event = state.runId ? runEndEvent(state, now, "finished") : null;

        // One transition, one write (ADR 02): the finished state and the session
        // record land in a single `set`.
        set({
          status: "finished",
          remaining: 0,
          endAt: null,
          ranMs: accumulatedRanMs(state, now),
          runningSince: null,
          ...(event ? sessionPatch(state, event) : {}),
        });

        if (event) emitRunEnd(event);
      },

      toggleEnvironment: (key) =>
        set((state) => ({ environment: nextEnvironment(state.environment, key) })),

      setChromeTheme: (id) => set({ chromeThemeId: id }),

      setActiveClock: (id) => set({ activeClockId: resolveClock(id).id }),

      flipClock: (step) =>
        set((state) => {
          const current = CLOCKS.findIndex((c) => c.id === resolveClock(state.activeClockId).id);
          // `(i + n) % n` — the negative-index classic (ADR 08).
          const next = (current + step + CLOCKS.length) % CLOCKS.length;
          return { activeClockId: CLOCKS[next].id };
        }),

      setShowSessionOnClock: (value) => set({ showSessionOnClock: value }),

      dismissSwipeHint: () => set({ swipeHintDismissed: true }),

      enterApp: () => set({ hasEnteredApp: true }),

      setStayAwakeAlways: (value) => set({ stayAwakeAlways: value }),

      setStayAwakeWhileRunning: (value) => set({ stayAwakeWhileRunning: value }),

      setAlertSoundId: (id) => set({ alertSoundId: resolveAlertSound(id).id }),

      setAlertDurationSeconds: (seconds) =>
        set({ alertDurationSeconds: resolveAlertDurationSeconds(seconds) }),

      // Resolved on the way in as well as on the way out: an increment off a
      // corrupt value must land on 1, not on `NaN` (ADR 41).
      noteAlertPrompt: () =>
        set((state) => ({ alertPromptsUsed: resolveAlertPromptsUsed(state.alertPromptsUsed) + 1 })),

      setNotifyOnSessionEnd: (value) => set({ notifyOnSessionEnd: value }),

      setCommentEnvironment: (value) => set({ commentEnvironment: value }),

      setCommentThresholdMinutes: (minutes) =>
        set({ commentThresholdMinutes: resolveCommentThresholdMinutes(minutes) }),

      setSectionItemLimit: (limit) =>
        set({ sectionItemLimit: resolveSectionItemLimit(limit) }),

      setLocalePreference: (preference) =>
        set({ locale: resolveLocalePreference(preference) }),

      setTodoistSource: (source) => set({ todoistSource: source }),

      setFocusedTask: (task) => set({ focusedTask: task }),

      enqueueComment: (entry) =>
        set((state) => {
          // Idempotent per run: a run posts at most one comment, ever.
          if (state.outbox.some((existing) => existing.runId === entry.runId)) return {};
          return { outbox: [...state.outbox, entry].slice(-OUTBOX_CAP) };
        }),

      dropOutboxEntry: (runId) =>
        set((state) => ({ outbox: state.outbox.filter((entry) => entry.runId !== runId) })),

      commitOutboxEntry: (runId) =>
        set((state) => ({
          outbox: state.outbox.map((entry) =>
            entry.runId === runId ? { ...entry, postAfter: 0 } : entry,
          ),
        })),

      markOutboxAttempt: (runId) =>
        set((state) => {
          // Stamping the attempt time is what makes the backoff a backoff:
          // `isDue` counts from here, not from the entry's fixed `postAfter`.
          const now = Date.now();
          return {
            outbox: state.outbox.map((entry) =>
              entry.runId === runId
                ? { ...entry, attempts: entry.attempts + 1, lastAttemptAt: now }
                : entry,
            ),
          };
        }),

      newDay: () =>
        set((state) => {
          const now = Date.now();
          // Archive before clearing: a reset that destroys the only tracked data
          // contradicts the product's reason to exist (ADR 05).
          const archive =
            state.day.sessions.length > 0
              ? [...state.archive, state.day].slice(-ARCHIVE_CAP_DAYS)
              : state.archive;
          // Deliberately does not touch the timer or the environment toggles —
          // a new day doesn't move the user to a new room.
          return { archive, day: { startedAt: now, sessions: [] } };
        }),
    }),
    {
      name: "glu",
      version: CURRENT_BLOB_VERSION,
      /**
       * The fallback matters, and it is an ADR 31 concern rather than an ADR 03
       * one. A blob that will not parse still *exists*, and its existence is the
       * proof of a prior visit the welcome gate reads — so returning `null` here
       * would answer a corrupted archive by showing a month-old user a landing
       * page for the app they use daily. Clean defaults (ADR 03's rule) plus the
       * one fact the key itself carries.
       */
      storage: createVersionedKeyStorage<GluPersistedState>(() => ({
        state: { ...initialPersistedState(), hasEnteredApp: true },
        version: CURRENT_BLOB_VERSION,
      })),
      // localStorage does not exist during SSR; hydration happens in a mount
      // effect instead, which is what keeps first paint free of mismatches.
      skipHydration: true,
      partialize: (state): GluPersistedState => ({
        status: state.status,
        endAt: state.endAt,
        remaining: state.remaining,
        total: state.total,
        selectedDuration: state.selectedDuration,
        runId: state.runId,
        ranMs: state.ranMs,
        runningSince: state.runningSince,
        environment: state.environment,
        chromeThemeId: state.chromeThemeId,
        activeClockId: state.activeClockId,
        showSessionOnClock: state.showSessionOnClock,
        swipeHintDismissed: state.swipeHintDismissed,
        hasStartedRun: state.hasStartedRun,
        hasEnteredApp: state.hasEnteredApp,
        stayAwakeAlways: state.stayAwakeAlways,
        stayAwakeWhileRunning: state.stayAwakeWhileRunning,
        alertSoundId: state.alertSoundId,
        alertDurationSeconds: state.alertDurationSeconds,
        alertPromptsUsed: state.alertPromptsUsed,
        notifyOnSessionEnd: state.notifyOnSessionEnd,
        commentEnvironment: state.commentEnvironment,
        commentThresholdMinutes: state.commentThresholdMinutes,
        sectionItemLimit: state.sectionItemLimit,
        locale: state.locale,
        todoistSource: state.todoistSource,
        focusedTask: state.focusedTask,
        outbox: state.outbox,
        day: state.day,
        archive: state.archive,
        recordedRunIds: state.recordedRunIds,
      }),
      migrate: (persisted, fromVersion) => {
        // v1 → v2: day/archive/ledger added empty; every v1 field survives, which
        // is exactly why the version field exists — an upgrade must never wipe a
        // running timer (ADR 05). Migration happens on read; the v2 write-back
        // then happens once.
        const state = (persisted ?? {}) as Partial<GluPersistedState>;
        if (fromVersion < 2) {
          return {
            ...initialPersistedState(),
            ...state,
            day: { startedAt: 0, sessions: [] },
            archive: [],
            recordedRunIds: [],
            // A v1 blob is the strongest possible evidence of a prior visit
            // (ADR 31). Note this cannot be left to the additive default: the
            // spread above has already set it to `false`.
            hasEnteredApp: enteredBefore(state),
          } as GluPersistedState;
        }
        // The additive-blob pattern (ADR 19): a field added at the same version
        // arrives absent from older blobs and picks up its default here, which
        // is why the wake-lock preferences needed no version bump.
        return {
          ...initialPersistedState(),
          ...state,
          hasEnteredApp: enteredBefore(state),
        } as GluPersistedState;
      },

      /**
       * **Why the welcome gate needs this and not just `migrate`** (ADR 31):
       * `migrate` runs only when the stored version differs from
       * `CURRENT_BLOB_VERSION`. Every existing user holds a *v2* blob, so their
       * load never touches `migrate` at all — the field would arrive absent,
       * fall back to `initialPersistedState()`'s `false`, and put a landing
       * page in front of an app they already use. `merge` is the one hook that
       * sees every stored blob, migrated or not.
       *
       * Note the `!persisted` guard: `merge` is also called with `undefined`
       * when storage held nothing, and that case — no blob anywhere — is
       * exactly the genuine first visit the gate exists for.
       */
      merge: (persisted, current) => {
        if (!persisted) return current;
        const state = persisted as Partial<GluPersistedState>;
        return { ...current, ...state, hasEnteredApp: enteredBefore(state) };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) return;
        settleAfterRehydrate();
      },
    },
  ),
);

function runEndEvent(
  state: GluPersistedState,
  now: number,
  endKind: RunEndKind,
): RunEndEvent {
  return {
    runId: state.runId!,
    ranMs: accumulatedRanMs(state, now),
    endKind,
    totalMs: state.total,
    endedAt: now,
  };
}

/**
 * A run that stops being current without completing: nothing is recorded (only
 * `finished` counts — ADR 05), but ADR 14's listeners still hear about it.
 */
function endRun(state: GluPersistedState, now: number, endKind: RunEndKind) {
  if (!state.runId) return;
  emitRunEnd(runEndEvent(state, now, endKind));
}

/**
 * The ran-out-while-away branch (ADR 02): a restored `running` state whose
 * `endAt` is already in the past loads straight into `finished`, silently. It
 * is its own branch at load — not something the tick loop discovers.
 */
export function settleAfterRehydrate(now: number = Date.now()) {
  const state = useGluStore.getState();
  if (state.status === "running" && state.endAt !== null && state.endAt <= now) {
    state.finish();
  }
}

/**
 * The Silence rule lives in exactly one function (ADR 02): Silence clears the
 * four sound environments, any of them clears Silence, Headphones is orthogonal.
 */
export function nextEnvironment(
  current: EnvironmentState,
  key: EnvironmentKey,
): EnvironmentState {
  const next: EnvironmentState = { ...current, [key]: !current[key] };
  if (key === "silence" && next.silence) {
    for (const soundKey of SOUND_ENVIRONMENT_KEYS) next[soundKey] = false;
  } else if ((SOUND_ENVIRONMENT_KEYS as readonly string[]).includes(key) && next[key]) {
    next.silence = false;
  }
  return next;
}

/** Test seam: reset the store to a clean slate. */
export function resetGluStore() {
  useGluStore.setState(initialPersistedState());
  // Otherwise a run end buffered by one test replays into the next one's first
  // subscriber, which is a confusing way to learn about module state.
  resetRunEndBus();
}
