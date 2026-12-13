import { Component } from "react";
import type { ReactNode } from "react";
import { t } from "@/common/i18n";
import { reportError } from "@/common/observability";
import { ErrorBox } from "@/common/ui";

type AppErrorBoundaryProps = {
  children: ReactNode;
};

type AppErrorBoundaryState = {
  hasFailed: boolean;
};

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasFailed: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasFailed: true };
  }

  componentDidCatch(error: unknown) {
    reportError(error, { source: "react.render" });
  }

  render() {
    if (this.state.hasFailed) {
      return <ErrorBox role="alert">{t("SOMETHING_WENT_WRONG")}</ErrorBox>;
    }

    return this.props.children;
  }
}
