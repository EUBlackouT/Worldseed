import { defineConfig } from "vite";

export default defineConfig({
  // Relative asset paths so the built game also loads from file:// inside
  // the Electron desktop wrapper.
  base: "./",
});
