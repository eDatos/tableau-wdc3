import React from "react";

import properties from "@app/config/properties.json";

export type Institute = keyof typeof properties.endpoint.metadata;
export type InstituteLanguageMap = Record<Institute, string | undefined>;

export const DEFAULT_INSTITUTE: Institute = "istac-pro";

// https://stackoverflow.com/questions/41030361/how-to-update-react-context-from-inside-a-child-component
export const InstituteContext = React.createContext<{
  institute: Institute;
  setInstitute: React.Dispatch<React.SetStateAction<Institute>>;
  instituteLanguages: InstituteLanguageMap;
  setInstituteLanguage: (institute: Institute, language: string) => void;
  getInstituteLanguage: (institute: Institute) => string | undefined;
}>({
  institute: DEFAULT_INSTITUTE,
  setInstitute: () => {},
  instituteLanguages: {} as InstituteLanguageMap,
  setInstituteLanguage: () => {},
  getInstituteLanguage: () => undefined,
});
