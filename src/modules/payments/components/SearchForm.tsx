import type { FormEvent } from "react";
import { t } from "@/common/i18n";
import { ClearButton, FilterRow, SearchButton, SearchInput, Select } from "@/common/ui";

type SearchFormProps = {
  draft: string;
  currency: string;
  currencies: string[];
  canClear: boolean;
  onDraftChange: (text: string) => void;
  onSubmit: () => void;
  onCurrencyChange: (currency: string) => void;
  onClear: () => void;
};

export const SearchForm = ({
  draft,
  currency,
  currencies,
  canClear,
  onDraftChange,
  onSubmit,
  onCurrencyChange,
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
            name="search"
            aria-label={t("SEARCH_LABEL")}
            placeholder={t("SEARCH_PLACEHOLDER")}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
          />
          <Select
            name="currency"
            aria-label={t("CURRENCY_FILTER_LABEL")}
            value={currency}
            onChange={(event) => onCurrencyChange(event.target.value)}
          >
            <option value="">{t("CURRENCIES_OPTION")}</option>
            {currencies.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </Select>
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
