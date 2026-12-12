import type { FormEvent } from "react";
import { t } from "@/common/i18n";
import { ClearButton, FilterRow, SearchButton, SearchInput } from "@/common/ui";

type SearchFormProps = {
  draft: string;
  canClear: boolean;
  onDraftChange: (text: string) => void;
  onSubmit: () => void;
  onClear: () => void;
};

export const SearchForm = ({
  draft,
  canClear,
  onDraftChange,
  onSubmit,
  onClear,
}: SearchFormProps) => {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <search>
      <form onSubmit={submit}>
        <FilterRow>
          <SearchInput
            type="search"
            aria-label={t("SEARCH_LABEL")}
            placeholder={t("SEARCH_PLACEHOLDER")}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
          />
          <SearchButton type="submit">{t("SEARCH_BUTTON")}</SearchButton>
          {canClear && (
            <ClearButton type="button" onClick={onClear}>
              {t("CLEAR_FILTERS")}
            </ClearButton>
          )}
        </FilterRow>
      </form>
    </search>
  );
};
