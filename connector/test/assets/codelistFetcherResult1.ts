import { CodelistFetcherResult } from "@handlers/types/handlers";

const codelistFetcherResult1: CodelistFetcherResult = {
  tableName: "Tipo de convocatoria electoral",
  codes: {
    code: [
      {
        id: "CABILDO",
        urn: "urn:sdmx:org.sdmx.infomodel.codelist.Code=ISTAC:CL_TIPO_CONVOCATORIA_ELECTORAL(01.000).CABILDO",
        name: { text: [{ value: "Cabildos insulares", lang: "es" }] },
      },
      {
        id: "CONGRESO",
        urn: "urn:sdmx:org.sdmx.infomodel.codelist.Code=ISTAC:CL_TIPO_CONVOCATORIA_ELECTORAL(01.000).CONGRESO",
        name: { text: [{ value: "Elecciones a cortes generales (Congreso)", lang: "es" }] },
      },
      {
        id: "MUNICIPALES",
        urn: "urn:sdmx:org.sdmx.infomodel.codelist.Code=ISTAC:CL_TIPO_CONVOCATORIA_ELECTORAL(01.000).MUNICIPALES",
        name: { text: [{ value: "Municipales", lang: "es" }] },
      },
    ],
    offset: 0,
    kind: "structuralResources#codes",
    total: 3,
    limit: 1000,
    selfLink:
      "https://estadisticas.arte-consultores.com/structural-resources/v1.0/codelists/ISTAC/CL_TIPO_CONVOCATORIA_ELECTORAL/01.000/codes.json?fields+=variableElements",
  },
  dataProcessingOptions: {
    showLabels: false,
    recode: false,
  },
};

export default codelistFetcherResult1;
