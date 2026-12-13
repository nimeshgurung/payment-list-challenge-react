import { t } from "@/common/i18n";
import { PaginationButton, PaginationRow } from "@/common/ui";

type PaginationProps = {
  page: number;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

export const Pagination = ({
  page,
  canGoPrevious,
  canGoNext,
  onPrevious,
  onNext,
}: PaginationProps) => (
  <PaginationRow>
    <PaginationButton type="button" disabled={!canGoPrevious} onClick={onPrevious}>
      {t("PREVIOUS_BUTTON")}
    </PaginationButton>
    <span aria-live="polite">
      {t("PAGE_LABEL")} {page}
    </span>
    <PaginationButton type="button" disabled={!canGoNext} onClick={onNext}>
      {t("NEXT_BUTTON")}
    </PaginationButton>
  </PaginationRow>
);
