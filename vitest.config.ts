import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      reporters: ["junit", "verbose"],
      environment: "jsdom",
      globals: true,
      setupFiles: ["./vitest.setup.ts"],
      outputFile: {
        junit: "./junit.xml",
      },
      coverage: {
        provider: "v8",
        reporter: ["text", "json", "html"],
      },
    },
  }),
);
