import React from "react";

import properties from "@app/config/properties.json";

export type Institute = keyof typeof properties.endpoint.metadata;
export const DEFAULT_INSTITUTE: Institute = "istac-pro";
// https://stackoverflow.com/questions/41030361/how-to-update-react-context-from-inside-a-child-component
export const InstituteContext = React.createContext<{
  institute: Institute;
  setInstitute: React.Dispatch<React.SetStateAction<Institute>>;
}>({
  institute: DEFAULT_INSTITUTE,
  setInstitute: () => {},
});
