import { format } from "date-fns/format";

const DATE_TIME_PATTERN = "dd/MM/yyyy, HH:mm:ss";

export function formatDate(value: string): string {
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? value : format(date, DATE_TIME_PATTERN);
}
