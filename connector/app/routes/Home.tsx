import React from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";

import { InstituteSelector } from "@app/components/InstituteSelector";
import { Alert, AlertDescription } from "@app/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@app/components/ui/tabs";
import { CONNECTION } from "@app/connector";
import { useFooterUrl, useHeaderUrl, useI18nCookieId } from "@app/hooks/useMetadata";
import { InstituteContext } from "@app/InstituteContext";
import Codelists from "@app/routes/EdatosWdc/Codelists";
import Datasets from "@app/routes/EdatosWdc/Datasets";
import Indicators from "@app/routes/EdatosWdc/Indicators";

function updateLangCookieValue(i18nCookieId: string | undefined, lang: string) {
  // The selector takes the value from the cookie to show selected language after reload
  document.cookie = i18nCookieId + "=" + lang + "; Path=/; Max-Age=31536000";
}

const Home = (): React.JSX.Element => {
  const initializedInstitutes = React.useRef<Set<string>>(new Set());
  const { t, i18n } = useTranslation();
  const { data: i18nCookieId } = useI18nCookieId();
  const { institute, setInstituteLanguage, getInstituteLanguage } = React.useContext(InstituteContext);

  function updateLang(lang: string) {
    i18n.changeLanguage(lang).then(() => {
      console.log(`lang changed to ${lang}`);
    });
    updateLangCookieValue(i18nCookieId, lang);
    setInstituteLanguage(institute, lang);
  }

  React.useEffect(() => {
    const savedLanguage = getInstituteLanguage(institute);
    if (savedLanguage) {
      updateLang(savedLanguage);
    }
  }, [institute]);

  const { data: headerUrl } = useHeaderUrl(t("general.appName"));
  const {
    data: executionEnded,
    isSuccess,
    fetchStatus,
  } = useQuery({
    queryKey: [headerUrl],
    queryFn: async () => {
      const response = await CONNECTION.get(headerUrl!, { bypassCorsPolicy: true });
      const header = document.querySelector("header");
      if (header) {
        header.replaceChildren(document.createRange().createContextualFragment(response.text));
        if (!initializedInstitutes.current.has(institute)) {
          updateLang(Edatos.i18n.getDefaultLanguage());
          initializedInstitutes.current.add(institute);
        }

        // language change is controlled manually by this event, since
        // centralization doesn't work in this version of the WDC and
        // reloads are not allowed because they close the app
        Edatos.i18n.onLanguageChange((event: Event) => {
          if (event.target instanceof HTMLSelectElement) {
            const lang = event.target.selectedOptions[0].value;
            updateLang(lang);
          }
        });
      }
      return true;
    },
    enabled: !!headerUrl && !!i18nCookieId,
  });

  const { data: footerUrl } = useFooterUrl();
  useQuery({
    queryKey: [footerUrl],
    queryFn: async () => {
      const response = await CONNECTION.get(footerUrl!, { bypassCorsPolicy: true });
      const footer = document.querySelector("footer");
      if (footer) {
        footer.innerHTML = response.text;
      }
      return null;
    },
    enabled: !!footerUrl,
  });

  if (fetchStatus === "fetching") {
    return <div>{t("messages.loading")}...</div>;
  }

  return (
    <div>
      <InstituteSelector showOnEdatosHeader={isSuccess && executionEnded} />
      <h1 className="m-4">Tableau</h1>
      <p className="m-4">{t("edatosWdcApis.intro.descTableau")}</p>
      <p className="m-4">{t("edatosWdcApis.intro.descWDC")}</p>
      <p className="m-4">{t("edatosWdcApis.intro.listOfConnectors")}</p>
      <Tabs defaultValue="datasets">
        <TabsList>
          <TabsTrigger value="indicators">{t("edatosWdcApis.indicators.title")}</TabsTrigger>
          <TabsTrigger value="datasets">{t("edatosWdcApis.datasets.title")}</TabsTrigger>
          <TabsTrigger value="codelists">{t("edatosWdcApis.codelists.title")}</TabsTrigger>
        </TabsList>
        <TabsContent value="indicators" className="p-3">
          <Alert>
            <AlertDescription>{t("edatosWdcApis.indicators.description")}</AlertDescription>
          </Alert>
          <Indicators />
        </TabsContent>
        <TabsContent value="datasets" className="p-3">
          <Alert>
            <AlertDescription>{t("edatosWdcApis.datasets.description")}</AlertDescription>
          </Alert>
          <Datasets />
        </TabsContent>
        <TabsContent value="codelists" className="p-3">
          <Alert>
            <AlertDescription>{t("edatosWdcApis.codelists.description")}</AlertDescription>
          </Alert>
          <Codelists />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Home;
