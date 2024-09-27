// prettier-ignore
import { Fetcher, FetchUtils, log } from '@tableau/taco-toolkit/handlers'

import { type CodelistFetcherResult, CodelistFetchOptions } from "@handlers/types/handlers";
import { getLocalisedString } from "@handlers/utils/utils";

export default class CodelistFetcher extends Fetcher {
  async *fetch({ handlerInput }: CodelistFetchOptions): AsyncGenerator<CodelistFetcherResult> {
    const { data } = handlerInput;

    const codelistUrl = data.url;
    const codesUrl = codelistUrl + "/codes?fields=+variableElement";

    log(`Fetching codelist at ${codelistUrl} and codes at ${codesUrl}`);
    const [codelist, codes] = await Promise.all([FetchUtils.fetchJson(codelistUrl), FetchUtils.fetchJson(codesUrl)]);

    if (data.dataProcessingOptions.recode) {
      const recodeCodelistUrl = data.dataProcessingOptions.selectedRecodeCodelistUrl;
      if (!recodeCodelistUrl) {
        throw Error("no url for recode codelist was provided");
      }

      const recodeCodesUrl = recodeCodelistUrl + "/codes";
      log(`Fetching recodification codelist at ${recodeCodelistUrl} and codes at ${recodeCodesUrl}`);
      const [recodeCodelist, recodeCodes] = await Promise.all([
        FetchUtils.fetchJson(recodeCodelistUrl),
        FetchUtils.fetchJson(recodeCodesUrl),
      ]);
      yield {
        tableName: getLocalisedString(codelist.name, "es")!, // TODO: centralize lang
        recodeTableName: getLocalisedString(recodeCodelist.name, "es")!,
        codes,
        recodeCodes,
        dataProcessingOptions: data.dataProcessingOptions,
      };
    } else {
      yield {
        tableName: getLocalisedString(codelist.name, "es")!, // TODO: centralize lang
        codes: codes,
        dataProcessingOptions: data.dataProcessingOptions,
      };
    }
  }
}
