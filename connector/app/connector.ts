import Connector from "@tableau/taco-toolkit";
import { ConnectorRequestOptions } from "@tableau/taco-toolkit/dist/sdk/app/connector-types";
import * as ajax from "@tableau/taco-toolkit/dist/shared/app-transport/ajax";

import properties from "@app/config/properties.json";

export let CONNECTOR_INITIALIZED = false;

export const CONNECTION = new Connector(() => {
  CONNECTOR_INITIALIZED = true;
});

(function patchConnectionWithApiKeyHeader() {
  const originalGet = CONNECTION.get.bind(CONNECTION);
  CONNECTION.get = async function (url: string, requestOptions?: ConnectorRequestOptions): Promise<ajax.AjaxResponse> {
    const incomingHeaders = requestOptions?.headers;
    const headers = Object.assign({ "api-key": properties.apiKey }, incomingHeaders);
    const options = { ...requestOptions, headers };
    return originalGet(url, options);
  };
})();
