import type { OpenClockDefinition } from "../types";
import { Sweep, sweepTheme } from "./designs/Sweep";
import { Chrono, chronoTheme } from "./designs/Chrono";
import { SplitFlap, splitFlapTheme } from "./designs/SplitFlap";
import { Odometer, odometerTheme } from "./designs/Odometer";
import { Tally, tallyTheme } from "./designs/Tally";
import { Pebbles, pebblesTheme } from "./designs/Pebbles";
import { Laps, lapsTheme } from "./designs/Laps";
import { Broadside, broadsideTheme } from "./designs/Broadside";
import { Pulse, pulseTheme } from "./designs/Pulse";
import { Waveform, waveformTheme } from "./designs/Waveform";
import { Log, logTheme } from "./designs/Log";
import { Neon, neonTheme } from "./designs/Neon";
import { Chip, chipTheme } from "./designs/Chip";
import { Breath, breathTheme } from "./designs/Breath";
import { Lunar, lunarTheme } from "./designs/Lunar";
import { Diurnal, diurnalTheme } from "./designs/Diurnal";
import { Tempo, tempoTheme } from "./designs/Tempo";
import { Rotor, rotorTheme } from "./designs/Rotor";
import { Pace, paceTheme } from "./designs/Pace";
import { Distance, distanceTheme } from "./designs/Distance";
import { Rings, ringsTheme } from "./designs/Rings";
import { Wax, waxTheme } from "./designs/Wax";
import { Tokens, tokensTheme } from "./designs/Tokens";
import { Words, wordsTheme } from "./designs/Words";
import { Ticker, tickerTheme } from "./designs/Ticker";
import { Elevator, elevatorTheme } from "./designs/Elevator";
import { Arcade, arcadeTheme } from "./designs/Arcade";
import { Binary, binaryTheme } from "./designs/Binary";
import { Echo, echoTheme } from "./designs/Echo";
import { Line, lineTheme } from "./designs/Line";
import { Dominoes, dominoesTheme } from "./designs/Dominoes";
import { Coil, coilTheme } from "./designs/Coil";
import { Constellation, constellationTheme } from "./designs/Constellation";
import { Deck, deckTheme } from "./designs/Deck";
import { Passes, passesTheme } from "./designs/Passes";
import { CometDial, cometDialTheme } from "./designs/CometDial";
import { Vu, vuTheme } from "./designs/Vu";
import { Blink, blinkTheme } from "./designs/Blink";
import { Zen, zenTheme } from "./designs/Zen";
import { Comet, cometTheme } from "./designs/Comet";

/**
 * The open roster (ADR 47): ISA's forty faces, in sheet order — the fourth
 * design sheet, drawn open-ended and implemented that way. This registry and
 * the countdown one (`../registry.ts`) never share an import scope; the mode
 * seam (ADR 48) is what keeps a build from bundling both. Seventeen ids
 * repeat names from the countdown roster on purpose — the namespaces are
 * different apps with different blobs, and renaming Sweep-the-stopwatch to
 * dodge Sweep-the-countdown would falsify the sheet for a clash that cannot
 * occur.
 */
export const OPEN_CLOCKS: OpenClockDefinition[] = [
  { id: "sweep", name: "Sweep", component: Sweep, theme: sweepTheme, showsSession: true, nativeScheme: "light" },
  { id: "chrono", name: "Chrono", component: Chrono, theme: chronoTheme, showsSession: false, nativeScheme: "dark" },
  { id: "splitflap", name: "SplitFlap", component: SplitFlap, theme: splitFlapTheme, showsSession: false, nativeScheme: "light" },
  { id: "odometer", name: "Odometer", component: Odometer, theme: odometerTheme, showsSession: false, nativeScheme: "dark" },
  { id: "tally", name: "Tally", component: Tally, theme: tallyTheme, showsSession: false, nativeScheme: "light" },
  { id: "pebbles", name: "Pebbles", component: Pebbles, theme: pebblesTheme, showsSession: true, nativeScheme: "light" },
  { id: "laps", name: "Laps", component: Laps, theme: lapsTheme, showsSession: true, nativeScheme: "dark" },
  { id: "broadside", name: "Broadside", component: Broadside, theme: broadsideTheme, showsSession: false, nativeScheme: "dark" },
  { id: "pulse", name: "Pulse", component: Pulse, theme: pulseTheme, showsSession: false, nativeScheme: "dark" },
  { id: "waveform", name: "Waveform", component: Waveform, theme: waveformTheme, showsSession: true, nativeScheme: "dark" },
  { id: "log", name: "Log", component: Log, theme: logTheme, showsSession: false, nativeScheme: "dark" },
  { id: "neon", name: "Neon", component: Neon, theme: neonTheme, showsSession: false, nativeScheme: "dark" },
  { id: "chip", name: "Chip", component: Chip, theme: chipTheme, showsSession: false, nativeScheme: "light" },
  { id: "breath", name: "Breath", component: Breath, theme: breathTheme, showsSession: false, nativeScheme: "light" },
  { id: "lunar", name: "Lunar", component: Lunar, theme: lunarTheme, showsSession: false, nativeScheme: "dark" },
  { id: "diurnal", name: "Diurnal", component: Diurnal, theme: diurnalTheme, showsSession: true, nativeScheme: "dark" },
  { id: "tempo", name: "Tempo", component: Tempo, theme: tempoTheme, showsSession: false, nativeScheme: "light" },
  { id: "rotor", name: "Rotor", component: Rotor, theme: rotorTheme, showsSession: false, nativeScheme: "light" },
  { id: "pace", name: "Pace", component: Pace, theme: paceTheme, showsSession: true, nativeScheme: "dark" },
  { id: "distance", name: "Distance", component: Distance, theme: distanceTheme, showsSession: true, nativeScheme: "light" },
  { id: "rings", name: "Rings", component: Rings, theme: ringsTheme, showsSession: false, nativeScheme: "light" },
  { id: "wax", name: "Wax", component: Wax, theme: waxTheme, showsSession: false, nativeScheme: "dark" },
  { id: "tokens", name: "Tokens", component: Tokens, theme: tokensTheme, showsSession: true, nativeScheme: "dark" },
  { id: "words", name: "Words", component: Words, theme: wordsTheme, showsSession: false, nativeScheme: "dark" },
  { id: "ticker", name: "Ticker", component: Ticker, theme: tickerTheme, showsSession: false, nativeScheme: "light" },
  { id: "elevator", name: "Elevator", component: Elevator, theme: elevatorTheme, showsSession: false, nativeScheme: "dark" },
  { id: "arcade", name: "Arcade", component: Arcade, theme: arcadeTheme, showsSession: true, nativeScheme: "dark" },
  { id: "binary", name: "Binary", component: Binary, theme: binaryTheme, showsSession: false, nativeScheme: "dark" },
  { id: "echo", name: "Echo", component: Echo, theme: echoTheme, showsSession: false, nativeScheme: "dark" },
  { id: "line", name: "Line", component: Line, theme: lineTheme, showsSession: false, nativeScheme: "light" },
  { id: "dominoes", name: "Dominoes", component: Dominoes, theme: dominoesTheme, showsSession: false, nativeScheme: "light" },
  { id: "coil", name: "Coil", component: Coil, theme: coilTheme, showsSession: false, nativeScheme: "light" },
  { id: "constellation", name: "Constellation", component: Constellation, theme: constellationTheme, showsSession: true, nativeScheme: "dark" },
  { id: "deck", name: "Deck", component: Deck, theme: deckTheme, showsSession: false, nativeScheme: "light" },
  { id: "passes", name: "Passes", component: Passes, theme: passesTheme, showsSession: false, nativeScheme: "dark" },
  { id: "cometdial", name: "Comet dial", component: CometDial, theme: cometDialTheme, showsSession: false, nativeScheme: "dark" },
  { id: "vu", name: "VU", component: Vu, theme: vuTheme, showsSession: true, nativeScheme: "light" },
  { id: "blink", name: "Blink", component: Blink, theme: blinkTheme, showsSession: false, nativeScheme: "dark" },
  { id: "zen", name: "Zen", component: Zen, theme: zenTheme, showsSession: false, nativeScheme: "light" },
  { id: "comet", name: "Comet", component: Comet, theme: cometTheme, showsSession: true, nativeScheme: "dark" },
];

/** ADR 42's law, extended: the roster's size is derived, never written down. */
export const OPEN_CLOCK_COUNT = OPEN_CLOCKS.length;

export const OPEN_CLOCK_BY_ID: Record<string, OpenClockDefinition> = Object.fromEntries(
  OPEN_CLOCKS.map((clock) => [clock.id, clock]),
);

/** Sheet position 1a — same rule that made Halo the countdown default. */
export const DEFAULT_OPEN_CLOCK_ID = "sweep";

/** Unknown ids fall back rather than throw, same contract as `resolveClock`. */
export function resolveOpenClock(id: string | null | undefined): OpenClockDefinition {
  return (id && OPEN_CLOCK_BY_ID[id]) || OPEN_CLOCK_BY_ID[DEFAULT_OPEN_CLOCK_ID];
}
