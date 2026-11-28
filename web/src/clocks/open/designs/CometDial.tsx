import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1aj (fourth set) — sixty dots on a dial, the current second bright and
 * a trail of twelve fading behind it, native dark. The trail steps per whole
 * second on purpose, exactly as the mockup does — the motion is the tick.
 */
export const cometDialTheme: ClockTheme = {
  light: {
    background: "#eff3f1",
    ink: "#17211e",
    accent: "#0b8a63",
    onAccent: "#ffffff",
    muted: "#4f5e59",
  },
  dark: {
    background: "#16181d",
    ink: "#f2f4f1",
    accent: "#7ee8c7",
    onAccent: "#06251b",
    muted: "#8b93a0",
  },
};

const DOTS = 60;
const TRAIL = 12;

export function CometDial({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const second = p.elapsedSeconds % 60;

  return (
    <ClockFrame theme={cometDialTheme} accent={accent} state={state}>
      <div className={classes.center}>
        <div style={{ position: "relative", width: "76cqmin", height: "76cqmin" }}>
          <svg
            viewBox="0 0 260 260"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          >
            {Array.from({ length: DOTS }, (_, i) => {
              const angle = (i * 6 * Math.PI) / 180;
              const distance = (second - i + DOTS) % DOTS;
              return (
                <circle
                  key={i}
                  cx={130 + 122 * Math.sin(angle)}
                  cy={130 - 122 * Math.cos(angle)}
                  r={4}
                  fill="var(--clk-accent)"
                  opacity={distance <= TRAIL ? Math.max(0.04, 1 - distance * 0.08) : 0.1}
                />
              );
            })}
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "2cqmin",
            }}
          >
            <span className={`${classes.time} ${open.mono}`} style={{ fontSize: "11cqmin" }}>
              {p.time}
            </span>
            <span className={classes.label}>{stateLabel(state, "openCometDialLabel")}</span>
          </div>
        </div>
      </div>
    </ClockFrame>
  );
}
