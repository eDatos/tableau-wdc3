import React, { useContext } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Institute, InstituteContext } from "@app/InstituteContext";

const ISTAC_LOGO =
  "https://www3.gobiernodecanarias.org/aplicaciones/appsistac/organisations/istac/common/logo_istac.png";
const IBESTAT_LOGO = "https://ibestat.es/edatos/apps/organisations/ibestat/common/logo_ibestat.png";
const IESTADIS_LOGO = "https://iestadis.edatos.io/apps/organisations/iecm/common/logo_iecm.jpg";

const InstituteLanding = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setInstitute } = useContext(InstituteContext);

  const handleSelect = (instituteId: Institute) => {
    setInstitute(instituteId);
    navigate("/home");
  };

  return (
    <div className="bg-white flex min-h-screen flex-col items-center justify-center">
      <h1 className="mb-12 text-4xl font-medium text-gray-800 drop-shadow-lg">{t("selectInstitute.title")}</h1>
      <div className="flex flex-col gap-8 md:flex-row">
        <button
          key="istac-pro"
          onClick={() => handleSelect("istac-pro")}
          className="bg-white flex flex-col items-center justify-center rounded-2xl border-2 border-sky-400 px-10 py-6 shadow-xl transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-sky-200"
        >
          <img src={ISTAC_LOGO} alt="ISTAC" className="h-32 w-64 object-contain" />
          <span className="text-md mt-4 font-semibold uppercase text-gray-700">{t("selectInstitute.istac")}</span>
        </button>
        <button
          key="ibestat-pro"
          onClick={() => handleSelect("ibestat-pro")}
          className="bg-white flex flex-col items-center justify-center rounded-2xl border-2 border-orange-400 px-10 py-6 shadow-xl transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-orange-200"
        >
          <img src={IBESTAT_LOGO} alt="IBESTAT" className="h-32 w-64 object-contain" />
          <span className="text-md mt-4 font-semibold uppercase text-gray-700">{t("selectInstitute.ibestat")}</span>
        </button>
        <button
          key="iestadis-pro"
          onClick={() => handleSelect("iestadis-pro")}
          className="bg-white flex flex-col items-center justify-center rounded-2xl border-2 border-red-500 px-10 py-6 shadow-xl transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-red-200"
        >
          <img src={IESTADIS_LOGO} alt="IESTADIS" className="h-32 w-64 object-contain" />
          <span className="text-md mt-4 font-semibold uppercase text-gray-700">{t("selectInstitute.iestadis")}</span>
        </button>
      </div>
    </div>
  );
};

export default InstituteLanding;
