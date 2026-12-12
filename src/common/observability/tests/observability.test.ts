import { SpanStatusCode, trace } from "@opentelemetry/api";
import {
  InMemorySpanExporter,
  SimpleSpanProcessor,
  WebTracerProvider,
} from "@opentelemetry/sdk-trace-web";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTracker, initObservability, measure, reportError } from "../index";

type CartEvents = {
  item_added: { quantity: number };
};

function recordSpans() {
  const exporter = new InMemorySpanExporter();
  const provider = new WebTracerProvider({ spanProcessors: [new SimpleSpanProcessor(exporter)] });

  trace.setGlobalTracerProvider(provider);
  return exporter;
}

const double = measure(
  "math.double",
  (value: number) => ({ value }),
  async (value: number) => value * 2,
);

const explode = measure(
  "math.explode",
  () => ({}),
  async (): Promise<number> => {
    throw new Error("boom");
  },
);

afterEach(() => {
  trace.disable();
  vi.restoreAllMocks();
});

describe("observability", () => {
  it("returns the wrapped result and stays silent when nothing is registered", async () => {
    await expect(double(4)).resolves.toBe(8);
  });

  it("records one span per measured call with the picked attributes", async () => {
    const exporter = recordSpans();

    await double(4);

    const spans = exporter.getFinishedSpans();
    expect(spans).toHaveLength(1);
    expect(spans[0]?.name).toBe("math.double");
    expect(spans[0]?.attributes).toEqual({ value: 4 });
    expect(spans[0]?.status.code).toBe(SpanStatusCode.UNSET);
  });

  it("marks the span as failed and rethrows when the measured call throws", async () => {
    const exporter = recordSpans();

    await expect(explode()).rejects.toThrow("boom");

    const spans = exporter.getFinishedSpans();
    expect(spans).toHaveLength(1);
    expect(spans[0]?.status.code).toBe(SpanStatusCode.ERROR);
    expect(spans[0]?.events[0]?.name).toBe("exception");
  });

  it("names a tracked event after its scope and carries only its attributes", () => {
    const exporter = recordSpans();
    const track = createTracker<CartEvents>("cart");

    track("item_added", { quantity: 2 });

    const spans = exporter.getFinishedSpans();
    expect(spans[0]?.name).toBe("cart.item_added");
    expect(spans[0]?.attributes).toEqual({ quantity: 2 });
  });

  it.each([new Error("broken"), "plain text"])("reports %s as a failed span", (failure) => {
    const exporter = recordSpans();

    reportError(failure, { source: "test" });

    const spans = exporter.getFinishedSpans();
    expect(spans[0]?.status.code).toBe(SpanStatusCode.ERROR);
    expect(spans[0]?.attributes).toEqual({ source: "test" });
    expect(spans[0]?.events[0]?.name).toBe("exception");
  });

  it("prints spans to the console and reports uncaught errors once initialised", async () => {
    const printed = vi.spyOn(console, "dir").mockImplementation(() => undefined);

    await initObservability();
    window.dispatchEvent(new ErrorEvent("error", { error: new Error("uncaught") }));

    await vi.waitFor(() => expect(printed).toHaveBeenCalledTimes(1));
    expect(printed.mock.calls[0]?.[0]).toMatchObject({
      name: "error",
      attributes: { source: "window.error" },
    });
  });
});
