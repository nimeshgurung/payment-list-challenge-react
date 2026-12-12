import type { ReactNode } from "react";
import { t } from "@/common/i18n";
import {
  StatusBadge,
  Table,
  TableBodyWrapper,
  TableCell,
  TableHeader,
  TableHeaderRow,
  TableHeaderWrapper,
  TableRow,
  TableWrapper,
} from "@/common/ui";
import type { PaymentRow } from "../state/selectors";

const columns = [
  "TABLE_HEADER_PAYMENT_ID",
  "TABLE_HEADER_DATE",
  "TABLE_HEADER_AMOUNT",
  "TABLE_HEADER_CUSTOMER",
  "TABLE_HEADER_CURRENCY",
  "TABLE_HEADER_STATUS",
] as const;

type PaymentsTableProps = {
  rows: PaymentRow[];
  isRefreshing: boolean;
  footer: ReactNode;
};

export const PaymentsTable = ({ rows, isRefreshing, footer }: PaymentsTableProps) => (
  <TableWrapper>
    <Table aria-label={t("PAGE_TITLE")} aria-busy={isRefreshing}>
      <TableHeaderWrapper>
        <TableHeaderRow>
          {columns.map((column) => (
            <TableHeader key={column} scope="col">
              {t(column)}
            </TableHeader>
          ))}
        </TableHeaderRow>
      </TableHeaderWrapper>
      <TableBodyWrapper>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{row.id}</TableCell>
            <TableCell>{row.date}</TableCell>
            <TableCell>{row.amount}</TableCell>
            <TableCell>{row.customer}</TableCell>
            <TableCell>{row.currency}</TableCell>
            <TableCell>
              <StatusBadge $status={row.status}>{row.status}</StatusBadge>
            </TableCell>
          </TableRow>
        ))}
      </TableBodyWrapper>
    </Table>
    {footer}
  </TableWrapper>
);
