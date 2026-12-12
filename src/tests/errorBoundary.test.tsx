import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { reportError } from "@/common/observability";
import { I18N } from "@/constants/i18n";

vi.mock("@/modules/payments", () => ({
  PaymentsPage: () => {
    throw new Error("render failed");
  },
}));

vi.mock("@/common/observability", () => ({
  reportError: vi.fn<(error: unknown, attributes?: Record<string, string>) => void>(),
}));

afterEach(() => vi.restoreAllMocks());

describe("app error boundary", () => {
  it("keeps the app shell, shows the generic message and reports the error once", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(<App />);

    expect(screen.getByRole("heading", { level: 1, name: I18N.APP_TITLE })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(I18N.SOMETHING_WENT_WRONG);
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(new Error("render failed"), {
      source: "react.render",
    });
  });
});
