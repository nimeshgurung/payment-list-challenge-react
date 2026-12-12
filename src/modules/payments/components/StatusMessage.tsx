import { EmptyBox, ErrorBox } from "@/common/ui";

type StatusMessageProps = {
  kind: "empty" | "error";
  message: string;
};

export const StatusMessage = ({ kind, message }: StatusMessageProps) =>
  kind === "error" ? (
    <ErrorBox role="alert">{message}</ErrorBox>
  ) : (
    <EmptyBox as="output">{message}</EmptyBox>
  );
