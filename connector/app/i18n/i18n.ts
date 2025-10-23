import { initReactI18next } from "react-i18next";
import i18n from "i18next";

import ca from "./ca.json";
import en from "./en.json";
import es from "./es.json";

export function getBrowserLanguage(): string {
  const browserLang = navigator.language || (navigator as any).userLanguage || "es";
  const lang = browserLang.split("-")[0].toLowerCase();
  console.log("setting lang from browser: ", lang);
  return lang;
}

void i18n // pass the i18n instance to react-i18next.
  .use(initReactI18next)
  // init i18next
  // for all options read: https://www.i18next.com/overview/configuration-options
  .init({
    debug: true,
    lng: getBrowserLanguage(),
    fallbackLng: "es",
    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },
    resources: {
      es: {
        translation: es,
      },
      en: {
        translation: en,
      },
      ca: {
        translation: ca,
      },
    },
  });

export default i18n;
