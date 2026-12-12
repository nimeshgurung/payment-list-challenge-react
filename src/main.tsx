import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { initObservability } from "@/common/observability";

async function startDevelopmentServices() {
  if (!import.meta.env.DEV) {
    return;
  }

  await initObservability();

  const { worker } = await import("./mocks/browser");
  await worker.start();
}

function renderApp() {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

startDevelopmentServices().finally(renderApp);
