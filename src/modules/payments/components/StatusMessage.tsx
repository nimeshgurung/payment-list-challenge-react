import { EmptyBox, ErrorBox } from "@/common/ui";
import type { PaymentsStatus } from "../types";

type StatusMessageProps = Extract<PaymentsStatus, { message: string }>;

export const StatusMessage = ({ kind, message }: StatusMessageProps) =>
  kind === "error" ? (
    <ErrorBox role="alert">{message}</ErrorBox>
  ) : (
    <EmptyBox as="output">{message}</EmptyBox>
  );
