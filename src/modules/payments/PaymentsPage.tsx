import { t } from "@/common/i18n";
import { Container, Spinner, Title } from "@/common/ui";
import { PaymentsTable } from "./components/PaymentsTable";
import { SearchForm } from "./components/SearchForm";
import { usePaymentsPage } from "./hooks/usePaymentsPage";

export const PaymentsPage = () => {
  const { search, isLoading, rows } = usePaymentsPage();

  return (
    <Container>
      <Title>{t("PAGE_TITLE")}</Title>
      <SearchForm {...search} />
      {isLoading ? <Spinner aria-hidden="true" /> : <PaymentsTable rows={rows} />}
    </Container>
  );
};
