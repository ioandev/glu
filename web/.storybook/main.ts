import path from "node:path";
import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/nextjs-vite";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  addons: ["@storybook/addon-vitest", "@storybook/addon-a11y", "@storybook/addon-docs"],
  framework: "@storybook/nextjs-vite",
  staticDirs: ["../public"],
  // ADR 48's mode seam. Storybook is pinned to the countdown module, like
  // vitest: both rosters have their own stories that import their registry
  // directly, so the alias only decides what the *app* components render.
  viteFinal: (viteConfig) => {
    viteConfig.resolve ??= {};
    viteConfig.resolve.alias = {
      ...viteConfig.resolve.alias,
      "@mode/clocks": path.join(dirname, "../src/clocks/mode/countdown.ts"),
      "@mode/frame": path.join(dirname, "../src/clocks/mode/countdownFrame.tsx"),
    };
    return viteConfig;
  },
};
export default config;
