import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";
import { OPEN_CLOCKS, OPEN_CLOCK_BY_ID } from "./open/registry";
import { HOUR, MINUTE, SECOND } from "@/lib/time";
import type { OpenClockProps } from "./types";

/**
 * The open roster (ADR 47) — one story per design, plus the grid. Mirrors
 * `Clocks.stories.tsx` with one deliberate difference: the time control is
 * `elapsedMs` and it has no denominator to pair with, because the roster
 * doesn't either.
 */
function OpenClockStage({ id, ...props }: OpenClockProps & { id: string }) {
  const Component = OPEN_CLOCK_BY_ID[id].component;
  return (
    <div style={{ width: "min(72vw, 420px)", height: "min(72vh, 560px)" }}>
      <Component {...props} />
    </div>
  );
}

const meta = {
  title: "Clocks/Open",
  component: OpenClockStage,
  parameters: { layout: "centered" },
  args: {
    id: "sweep",
    elapsedMs: 754 * SECOND,
    session: 3,
    showSession: true,
    state: "running" as const,
  },
  argTypes: {
    id: { control: "select", options: OPEN_CLOCKS.map((c) => c.id) },
    // Sub-second step for the same reason as the countdown control (ADR 07):
    // dragging across one second shows whether geometry moves or jumps. The
    // range runs to three hours because an open run legitimately does.
    elapsedMs: { control: { type: "range", min: 0, max: 3 * HOUR, step: 100 } },
    session: { control: { type: "number", min: 0, max: 30 } },
    showSession: { control: "boolean" },
    state: {
      control: "inline-radio",
      options: ["idle", "running", "paused"],
    },
  },
} satisfies Meta<typeof OpenClockStage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Generated per clock so the sidebar lists every design by name. */
const perClock = Object.fromEntries(
  OPEN_CLOCKS.map((clock) => [clock.name.replace(/[^A-Za-z]/g, ""), { args: { id: clock.id } }]),
) as Record<string, Story>;

export const Sweep = perClock.Sweep;
export const Chrono = perClock.Chrono;
export const SplitFlap = perClock.SplitFlap;
export const Odometer = perClock.Odometer;
export const Tally = perClock.Tally;
export const Pebbles = perClock.Pebbles;
export const Laps = perClock.Laps;
export const Broadside = perClock.Broadside;
export const Pulse = perClock.Pulse;
export const Waveform = perClock.Waveform;
export const Log = perClock.Log;
export const Neon = perClock.Neon;
export const Chip = perClock.Chip;
export const Breath = perClock.Breath;
export const Lunar = perClock.Lunar;
export const Diurnal = perClock.Diurnal;
export const Tempo = perClock.Tempo;
export const Rotor = perClock.Rotor;
export const Pace = perClock.Pace;
export const Distance = perClock.Distance;
export const Rings = perClock.Rings;
export const Wax = perClock.Wax;
export const Tokens = perClock.Tokens;
export const Words = perClock.Words;
export const Ticker = perClock.Ticker;
export const Elevator = perClock.Elevator;
export const Arcade = perClock.Arcade;
export const Binary = perClock.Binary;
export const Echo = perClock.Echo;
export const Line = perClock.Line;
export const Dominoes = perClock.Dominoes;
export const Coil = perClock.Coil;
export const Constellation = perClock.Constellation;
export const Deck = perClock.Deck;
export const Passes = perClock.Passes;
export const CometDial = perClock.Cometdial;
export const VU = perClock.VU;
export const Blink = perClock.Blink;
export const Zen = perClock.Zen;
export const Comet = perClock.Comet;

/** The digits at the growth boundaries — the formatter's whole story. */
export const GrowthBoundaries: Story = {
  args: { id: "sweep" },
  render: (args) => (
    <div style={{ display: "flex", gap: 16 }}>
      {[0, 754 * SECOND, 59 * MINUTE + 59 * SECOND, HOUR].map((elapsed) => (
        <div key={elapsed} style={{ width: 240, height: 320 }}>
          <OpenClockStage {...args} elapsedMs={elapsed} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("0:00")).toBeInTheDocument();
    await expect(canvas.getByText("12:34")).toBeInTheDocument();
    await expect(canvas.getByText("59:59")).toBeInTheDocument();
    await expect(canvas.getByText("1:00:00")).toBeInTheDocument();
  },
};

/** The whole roster at a glance. */
export const AllOpenClocks: Story = {
  parameters: { layout: "fullscreen", a11y: { test: "todo" } },
  render: (args) => (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
        gap: 16,
        padding: 16,
      }}
    >
      {OPEN_CLOCKS.map((clock) => (
        <figure key={clock.id} style={{ margin: 0 }}>
          <div style={{ height: 300 }}>
            <OpenClockStage {...args} id={clock.id} />
          </div>
          <figcaption style={{ fontSize: 12, paddingTop: 6, color: "var(--glu-muted)" }}>
            {clock.name}
          </figcaption>
        </figure>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll("figure")).toHaveLength(OPEN_CLOCKS.length);
  },
};
