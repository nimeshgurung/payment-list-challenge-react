import { t } from "@/common/i18n";
import { Container, Spinner, Title } from "@/common/ui";
import { PaymentsTable } from "./components/PaymentsTable";
import { SearchForm } from "./components/SearchForm";
import { StatusMessage } from "./components/StatusMessage";
import { usePaymentsPage } from "./hooks/usePaymentsPage";

export const PaymentsPage = () => {
  const { search, status, rows } = usePaymentsPage();

  return (
    <Container>
      <Title>{t("PAGE_TITLE")}</Title>
      <SearchForm {...search} />
      {status.kind === "loading" && <Spinner aria-hidden="true" />}
      {status.kind === "ready" && <PaymentsTable rows={rows} />}
      {"message" in status && <StatusMessage kind={status.kind} message={status.message} />}
    </Container>
  );
};
