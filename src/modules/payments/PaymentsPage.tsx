import { t } from "@/common/i18n";
import { Container, Spinner, Title } from "@/common/ui";
import { PaymentsTable } from "./components/PaymentsTable";
import { usePaymentsPage } from "./hooks/usePaymentsPage";

export const PaymentsPage = () => {
  const { isLoading, rows } = usePaymentsPage();

  return (
    <Container>
      <Title>{t("PAGE_TITLE")}</Title>
      {isLoading ? <Spinner aria-hidden="true" /> : <PaymentsTable rows={rows} />}
    </Container>
  );
};
