import "./i18n/i18n";

import React from "react";
import ReactDOM from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { getApiKey } from "@app/hooks/useMetadata";
import { DEFAULT_INSTITUTE, Institute, InstituteContext, InstituteLanguageMap } from "@app/InstituteContext";
import Home from "@app/routes/Home";
import InstituteLanding from "@app/routes/InstituteLanding";

function createApiKeyHeaderInterceptor(apiKey?: string) {
  type FetchType = typeof window.fetch;
  const originalFetch = window.fetch.bind(window) as FetchType;

  window.fetch = (...args: Parameters<FetchType>): ReturnType<FetchType> => {
    const input = args[0];
    const init = args[1];

    const incomingHeaders = init?.headers ?? (input instanceof Request ? input.headers : undefined);
    const headers = new Headers(incomingHeaders);

    if (apiKey != null) {
      headers.set("api-key", apiKey);
    }

    const newInit: RequestInit = { ...(init ?? {}), headers };

    if (input instanceof Request) {
      const newRequest = new Request(input, newInit);
      return originalFetch(newRequest);
    }

    return originalFetch(input, newInit);
  };
}

export default function App(): React.ReactElement {
  const [queryClient] = React.useState(() => new QueryClient());
  const [institute, setInstitute] = React.useState<Institute>(DEFAULT_INSTITUTE);
  const [instituteLanguages, setInstituteLanguages] = React.useState<InstituteLanguageMap>({} as InstituteLanguageMap);

  const setInstituteLanguage = React.useCallback((institute: Institute, language: string) => {
    setInstituteLanguages((prev) => ({
      ...prev,
      [institute]: language,
    }));
  }, []);

  const getInstituteLanguage = React.useCallback(
    (institute: Institute) => {
      return instituteLanguages[institute];
    },
    [instituteLanguages],
  );

  createApiKeyHeaderInterceptor(getApiKey());

  // HashRouter is required because packing the app with TACO generates ramdom URLs
  const router = createMemoryRouter([
    {
      path: "/",
      element: <InstituteLanding />,
    },
    {
      path: "/home",
      element: <Home />,
    },
  ]);

  return (
    <InstituteContext.Provider
      value={{ institute, setInstitute, instituteLanguages, setInstituteLanguage, getInstituteLanguage }}
    >
      <React.StrictMode>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </React.StrictMode>
    </InstituteContext.Provider>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root")!);
root.render(<App />);
