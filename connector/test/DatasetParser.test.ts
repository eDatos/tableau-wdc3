import { describe, expect, it } from "@jest/globals";
import { ParseOptions } from "@tableau/taco-toolkit/dist/sdk/handlers";

import DatasetParser from "@handlers/DatasetParser";
import { DatasetFetcherResult, DatasetProcessingOptions } from "@handlers/types/handlers";

import dataset_C00010A_000002 from "./assets/dataset_C00010A_000002";

function deepSort(obj: any) {
  const sortArray = (arr) => arr.sort((a, b) => (JSON.stringify(a) > JSON.stringify(b) ? 1 : -1));
  let clonedObj = JSON.parse(JSON.stringify(obj));
  if (Array.isArray(clonedObj)) {
    clonedObj = sortArray(clonedObj);
    for (let i = 0; i < clonedObj.length; i++) {
      if (clonedObj[i] !== null && (typeof clonedObj[i] === "object" || Array.isArray(clonedObj[i]))) {
        clonedObj[i] = deepSort(clonedObj[i]);
      }
    }
  } else if (typeof clonedObj === "object" && clonedObj !== null) {
    for (const key in clonedObj) {
      if (clonedObj[key] !== null) {
        clonedObj[key] = deepSort(clonedObj[key]);
      }
    }
  }
  return clonedObj;
}

function getTemplateDataContainer(): ParseOptions {
  return {
    dataContainer: {
      metadata: {
        name: "",
        sourceType: "",
      },
      tables: [],
    },
    handlerInput: {
      data: {},
      fetcher: "DatasetFetcher",
      parser: "DatasetParser",
    },
  };
}

function getFetcherResultWithOptions(
  dataset: DatasetFetcherResult,
  dataProcessingOptions: Partial<DatasetProcessingOptions> = {},
) {
  const defaultValues: DatasetProcessingOptions = {
    measuresAsColumns: false,
    showLabels: false,
    recodeDates: false,
    starModel: false,
    lang: "es",
  };
  dataset.dataProcessingOptions = { ...defaultValues, ...dataProcessingOptions };
  return dataset;
}

const DATASET_TEST_CASES = [dataset_C00010A_000002];

for (const datasetCase of DATASET_TEST_CASES) {
  const {
    input,
    outputNoOptionsSelected,
    outputMeasuresAsColumns,
    outputStarModel,
    outputMeasureAsDimensionWithStarModel,
  } = datasetCase;

  describe(`Dataset parser: ${input.dataset.extension?.datasetId}`, () => {
    const datasetParser = new DatasetParser();

    it("no options selected", () => {
      const fetcherResult = getFetcherResultWithOptions(input);
      const parsedDataset = datasetParser.parse(fetcherResult, getTemplateDataContainer());
      const { tables } = parsedDataset;
      expect(deepSort(tables)).toEqual(deepSort(outputNoOptionsSelected));
    });

    it("measures as columns", () => {
      const fetcherResult = getFetcherResultWithOptions(input, { measuresAsColumns: true });
      const parsedDataset = datasetParser.parse(fetcherResult, getTemplateDataContainer());
      const { tables } = parsedDataset;
      expect(deepSort(tables)).toEqual(deepSort(outputMeasuresAsColumns));
    });

    it("star model", () => {
      const fetcherResult = getFetcherResultWithOptions(input, { starModel: true });
      const parsedDataset = datasetParser.parse(fetcherResult, getTemplateDataContainer());
      const { tables } = parsedDataset;
      expect(deepSort(tables)).toEqual(deepSort(outputStarModel));
    });

    it("measure as columns & star model", () => {
      const fetcherResult = getFetcherResultWithOptions(input, { measuresAsColumns: true, starModel: true });
      const parsedDataset = datasetParser.parse(fetcherResult, getTemplateDataContainer());
      const { tables } = parsedDataset;
      expect(deepSort(tables)).toEqual(deepSort(outputMeasureAsDimensionWithStarModel));
    });
  });
}
