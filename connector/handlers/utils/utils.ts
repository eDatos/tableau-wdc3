import { IndicatorI18n, InternationalString } from "@handlers/types/edatos-api";

export function getLocalisedString(name: IndicatorI18n, lang?: string): string;
export function getLocalisedString(name: InternationalString, lang: string): string | null;
export function getLocalisedString(name: InternationalString | IndicatorI18n, lang?: string): string | null {
  if (!name) {
    return null;
  }

  if (lang && isInternationalString(name)) {
    return name.text.find((text) => text.lang.toLowerCase() === lang.toLowerCase())?.value || null;
  } else if ("__default__" in name) {
    return lang && lang in name ? name[lang] : name.__default__;
  }

  return null;
}

function isInternationalString(name: InternationalString | IndicatorI18n): name is InternationalString {
  return "text" in name && Array.isArray(name.text);
}
