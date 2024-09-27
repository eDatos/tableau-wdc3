import React from "react";
import { useQuery, UseQueryResult } from "@tanstack/react-query";

import properties from "@app/config/properties.json";
import { CONNECTION } from "@app/connector";
import { InstituteContext } from "@app/InstituteContext";

export type MetadataResult = UseQueryResult<string, Error>;

const metadataStore: Record<string, string> = {};

function getProperties(): typeof properties {
  return properties;
}

export function useMetadata(
  metadataKey: string,
  queryParameters: Record<string, string> | null = null,
): MetadataResult {
  const { institute } = React.useContext(InstituteContext);

  return useQuery({
    queryKey: [metadataKey, queryParameters, institute],
    queryFn: async () => {
      try {
        if (metadataStore[metadataKey + queryParameters + institute] != null) {
          return metadataStore[metadataKey + queryParameters + institute];
        }

        const properties = getProperties();
        const metadataEndpoint = properties.endpoint.metadata[institute];
        const url = new URL(`properties/${metadataKey}.json`, metadataEndpoint);

        const res = await CONNECTION.get(url.toString(), { bypassCorsPolicy: true });
        const json = res.body;

        metadataStore[metadataKey + queryParameters + institute] = json.value;
        let queryUrl = json.value;
        if (queryParameters && Object.keys(queryParameters).length > 0) {
          queryUrl += "?" + new URLSearchParams(queryParameters).toString();
        }

        return queryUrl;
      } catch (err) {
        throw err instanceof Error ? err : new Error("An error occurred");
      }
    },
  });
}

export function useHeaderUrl(): MetadataResult {
  const properties = getProperties();
  return useMetadata(
    properties.endpoint.layout.metadataKey.header.key,
    properties.endpoint.layout.metadataKey.header.parameters,
  );
}

export function useFooterUrl(): MetadataResult {
  const properties = getProperties();
  return useMetadata(
    properties.endpoint.layout.metadataKey.footer.key,
    properties.endpoint.layout.metadataKey.footer.parameters,
  );
}

export function useStatisticalResourcesExternalUrl(): MetadataResult {
  const properties = getProperties();
  return useMetadata(properties.endpoint["statistical-resources"].metadataKey.EXTERNAL);
}

export function useStatisticalOperationsExternalUrl(): MetadataResult {
  const properties = getProperties();
  return useMetadata(properties.endpoint.operations.metadataKey.EXTERNAL);
}

export function useSrmExternalUrl(): MetadataResult {
  const properties = getProperties();
  return useMetadata(properties.endpoint["structural-resources"].metadataKey.EXTERNAL);
}

export function useIndicatorsExternalUrl(): MetadataResult {
  const properties = getProperties();
  return useMetadata(properties.endpoint.indicators.metadataKey);
}
