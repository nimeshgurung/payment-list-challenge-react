import { reportError } from "./tracing";

export async function initObservability() {
  const { ConsoleSpanExporter, SimpleSpanProcessor, WebTracerProvider } =
    await import("@opentelemetry/sdk-trace-web");

  new WebTracerProvider({
    spanProcessors: [new SimpleSpanProcessor(new ConsoleSpanExporter())],
  }).register();

  window.addEventListener("error", (event) => {
    reportError(event.error ?? event.message, { source: "window.error" });
  });
  window.addEventListener("unhandledrejection", (event) => {
    reportError(event.reason, { source: "window.unhandledrejection" });
  });
}
