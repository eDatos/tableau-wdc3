// prettier-ignore
import { Fetcher, FetchUtils, log } from '@tableau/taco-toolkit/handlers'
import { JsonStatDatasetSchema } from "jsonstat-toolkit";

import { IndicatorFetcherResult, IndicatorFetchOptions } from "@handlers/types/handlers";

export default class IndicatorFetcher extends Fetcher {
  async *fetch({ handlerInput }: IndicatorFetchOptions): AsyncGenerator<IndicatorFetcherResult> {
    const { url, dataProcessingOptions } = handlerInput.data;
    log(`Fetching indicator metadata and data at ${url}`);
    const metaReq = FetchUtils.fetchJson(url);
    // fetchArrayBuffer is used instead of fetchJson because the latter forces an Accept: application/json header
    // that conflicts with _type=jsonstat query in indicators.
    const dataReq = FetchUtils.fetchArrayBuffer(url + "/data", {
      query: {
        _type: "jsonstat",
      },
    });
    const [meta, data] = await Promise.all([metaReq, dataReq]);
    const string = Buffer.from(data).toString("utf8");
    const indicator = JSON.parse(string) as JsonStatDatasetSchema;
    yield {
      metadata: meta,
      tableName: indicator.label ?? "indicator",
      indicator,
      dataProcessingOptions: dataProcessingOptions,
    };
  }
}
