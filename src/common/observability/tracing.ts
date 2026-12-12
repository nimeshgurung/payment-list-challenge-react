import { SpanStatusCode, trace } from "@opentelemetry/api";
import type { Span } from "@opentelemetry/api";

type Attributes = Record<string, string | number | boolean>;

const tracer = () => trace.getTracer("payments-app");

function recordFailure(span: Span, error: unknown) {
  const exception = error instanceof Error ? error : String(error);

  span.recordException(exception);
  span.setStatus({ code: SpanStatusCode.ERROR });
}

export const measure =
  <Args extends unknown[], Result>(
    name: string,
    pickAttributes: (...args: Args) => Attributes,
    run: (...args: Args) => Promise<Result>,
  ) =>
  async (...args: Args): Promise<Result> => {
    const span = tracer().startSpan(name, { attributes: pickAttributes(...args) });

    try {
      return await run(...args);
    } catch (error) {
      recordFailure(span, error);
      throw error;
    } finally {
      span.end();
    }
  };

export function reportError(error: unknown, attributes: Attributes = {}) {
  const span = tracer().startSpan("error", { attributes });

  recordFailure(span, error);
  span.end();
}

export const createTracker =
  <Events extends Record<string, Attributes>>(scope: string) =>
  <Name extends keyof Events & string>(name: Name, attributes: Events[Name]) => {
    tracer().startSpan(`${scope}.${name}`, { attributes }).end();
  };
