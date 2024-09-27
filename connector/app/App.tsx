import "./i18n/i18n";

import React from "react";
import ReactDOM from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { DEFAULT_INSTITUTE, Institute, InstituteContext } from "@app/InstituteContext";
import Home from "@app/routes/Home";

export default function App(): React.ReactElement {
  const [queryClient] = React.useState(() => new QueryClient());
  const [institute, setInstitute] = React.useState<Institute>(DEFAULT_INSTITUTE);

  // HashRouter is required because packing the app with TACO generates ramdom URLs
  const router = createMemoryRouter([
    {
      path: "/",
      element: <Home />,
    },
  ]);

  return (
    <InstituteContext.Provider value={{ institute, setInstitute }}>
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
