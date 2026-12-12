import "@testing-library/jest-dom/vitest";
import { configureGlobal } from "fast-check";

configureGlobal({ seed: 20261212, numRuns: 200 });
