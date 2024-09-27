// prettier-ignore
import { Fetcher, FetchUtils, log } from '@tableau/taco-toolkit/handlers'
import { JsonStatDatasetSchema } from "jsonstat-toolkit";

import { DatasetFetcherResult, DatasetFetchOptions } from "@handlers/types/handlers";

export default class DatasetFetcher extends Fetcher {
  async *fetch({ handlerInput }: DatasetFetchOptions): AsyncGenerator<DatasetFetcherResult> {
    const { data } = handlerInput;
    const { url, dataProcessingOptions } = data;

    log(`Fetching dataset at ${url}`);
    const dataset = await FetchUtils.fetchJson<JsonStatDatasetSchema>(url, {
      query: {
        _type: "jsonstat",
        lang: dataProcessingOptions.showLabels && dataProcessingOptions.lang ? dataProcessingOptions.lang : "es",
      },
    });
    yield {
      tableName: dataset.label ?? "dataset",
      dataset: dataset,
      dataProcessingOptions: dataProcessingOptions,
    };
  }
}
