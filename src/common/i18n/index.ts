import { I18N } from "@/constants/i18n";

export const t = (key: keyof typeof I18N): string => I18N[key];
