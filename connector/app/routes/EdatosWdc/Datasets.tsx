import React, { ReactElement, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { CaretSortIcon } from "@radix-ui/react-icons";
import { useQuery } from "@tanstack/react-query";

import { Datasets, Operations } from "@handlers/types/edatos-api";
import { DatasetData, DatasetProcessingOptions } from "@handlers/types/handlers";
import { getLocalisedString } from "@handlers/utils/utils";

import { Combobox, ComboboxItem } from "@app/components/Combobox";
import { FormSection, FormSectionContent, FormSectionTitle } from "@app/components/FormSection";
import { SaveIcon } from "@app/components/icons/SaveIcon";
import { Spinner } from "@app/components/Spinner";
import { Button } from "@app/components/ui/button";
import { Checkbox } from "@app/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@app/components/ui/form";
import { Input } from "@app/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@app/components/ui/radio-group";
import useConnector from "@app/hooks/useConnector";
import { useStatisticalOperationsExternalUrl, useStatisticalResourcesExternalUrl } from "@app/hooks/useMetadata";
import i18n from "@app/i18n/i18n";

type FormValues = {
  fetchMethod: "selector" | "url";
  datasetUrlInput: string;
  selectedOperationUrn: string;
  selectedDatasetUrl: string;
  dataProcessingOptions: DatasetProcessingOptions;
};

export default function Datasets(): ReactElement {
  const { t } = useTranslation();
  const { isConnectorSubmitting, isConnectorInitializing, handleConnectorSubmit } = useConnector<DatasetData>();

  const form = useForm<FormValues>({
    defaultValues: {
      fetchMethod: "selector",
      datasetUrlInput: "",
      selectedOperationUrn: "",
      selectedDatasetUrl: "",
      dataProcessingOptions: {
        measuresAsColumns: true,
        starModel: true,
        recodeDates: true,
        showLabels: false,
        lang: "",
      },
    },
    mode: "all",
  });

  const fetchMethod = form.watch("fetchMethod");
  const selectedOperationUrn = form.watch("selectedOperationUrn");
  const selectedDatasetUrl = form.watch("selectedDatasetUrl");
  const dataProcessingOptions = form.watch("dataProcessingOptions");

  const currentLang = i18n.language;

  function onSubmit(values: FormValues) {
    handleConnectorSubmit([
      {
        fetcher: "DatasetFetcher",
        parser: "DatasetParser",
        data: {
          url: values.fetchMethod === "selector" ? values.selectedDatasetUrl : values.datasetUrlInput,
          dataProcessingOptions: values.dataProcessingOptions,
        },
      },
    ]);
  }

  function parseOperationsEndpoint(operationsEndpoint: string) {
    const url = new URL(operationsEndpoint);
    url.pathname += "/v1.0/operations.json";
    url.searchParams.set("query", 'STATUS EQ "PRODUCTION"');
    url.searchParams.set("limit", "1000");
    url.searchParams.set("orderBy", "ID ASC");
    return url.toString();
  }

  function parseDatasetsEndpoint(datasetsEndpoint: string) {
    if (!selectedOperationUrn) {
      throw Error("There's no selected operation");
    }
    const url = new URL(datasetsEndpoint);
    url.pathname += "/v1.0/datasets.json";
    url.searchParams.set(
      "query",
      `IS_LAST_VERSION EQ 'true' AND STATISTICAL_OPERATION_URN EQ '${selectedOperationUrn}'`,
    );
    url.searchParams.set("limit", "1000");
    url.searchParams.set("orderBy", "ID ASC");
    return url.toString();
  }

  const { data: operationsEndpoint } = useStatisticalOperationsExternalUrl();
  const { status: operationsStatus, data: operations } = useQuery({
    queryKey: ["operations", operationsEndpoint],
    queryFn: async (): Promise<Operations> => {
      const finalEndpoint = parseOperationsEndpoint(operationsEndpoint!);
      const response = await fetch(finalEndpoint);
      if (!response.ok) {
        throw new Error(`Could not get operations: ${response.statusText}`);
      }
      return (await response.json()) as Operations;
    },
    enabled: !!operationsEndpoint,
  });

  useEffect(() => {
    if (operations?.operation?.[0]?.urn && !selectedOperationUrn) {
      form.setValue("selectedOperationUrn", operations.operation[0].urn);
    }
  }, [operations, selectedOperationUrn, form]);

  const { data: datasetsEndpoint } = useStatisticalResourcesExternalUrl();
  const { status: datasetsStatus, data: datasets } = useQuery({
    queryKey: ["datasets", selectedOperationUrn, datasetsEndpoint],
    queryFn: async (): Promise<Datasets> => {
      const finalEndpoint = parseDatasetsEndpoint(datasetsEndpoint!);
      const response = await fetch(finalEndpoint);
      if (!response.ok) {
        throw new Error(`Could not get datasets: ${response.statusText}`);
      }
      return (await response.json()) as Datasets;
    },
    enabled: !!selectedOperationUrn && !!datasetsEndpoint,
  });

  useEffect(() => {
    if (datasets?.dataset?.[0]?.selfLink?.href && !selectedDatasetUrl) {
      form.setValue("selectedDatasetUrl", datasets.dataset[0].selfLink.href);
    }
  }, [datasets, selectedDatasetUrl, form]);

  const { status: languagesStatus, data: langs } = useQuery({
    queryKey: ["langs", selectedDatasetUrl],
    queryFn: async (): Promise<string[]> => {
      const dataset = await (await fetch(selectedDatasetUrl + ".json?fields=-data")).json();
      const languagesList = dataset.metadata.languages.resource.map((resource) => resource.id.toLowerCase());
      return languagesList;
    },
    enabled: !!selectedDatasetUrl,
  });

  useEffect(() => {
    if (langs?.[0]) {
      form.setValue("dataProcessingOptions.lang", langs[0]);
    }
  }, [langs, form]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FormSection>
          <FormSectionTitle variant="section">{t("edatosWdcApis.form.selectData")}</FormSectionTitle>
          <FormSectionContent>
            <FormField
              name="fetchMethod"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="my-2 flex flex-col gap-2"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="url" />
                        </FormControl>
                        <FormLabel>{t("edatosWdcApis.form.datasetUrl")}</FormLabel>
                      </FormItem>
                      {fetchMethod === "url" && (
                        <FormField
                          name="datasetUrlInput"
                          control={form.control}
                          rules={{
                            minLength: {
                              value: 3,
                              message: t("edatosWdcApis.form.validation.UrlTooShort"),
                            },
                          }}
                          render={({ field }) => (
                            <FormItem className="mb-2">
                              <FormLabel>{t("edatosWdcApis.form.url")}</FormLabel>
                              <FormDescription>{t("edatosWdcApis.form.dataMustBeJsonStat")}</FormDescription>
                              <FormControl>
                                <Input {...field}></Input>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="selector" />
                        </FormControl>
                        <FormLabel>{t("edatosWdcApis.form.selectDataset")}</FormLabel>
                      </FormItem>
                      {fetchMethod === "selector" && (
                        <div>
                          <FormField
                            name="selectedOperationUrn"
                            control={form.control}
                            rules={{
                              required: { value: true, message: t("edatosWdcApis.form.mustSelectValue") },
                            }}
                            disabled={operationsStatus === "pending"}
                            render={({ field }) => (
                              <FormItem className="mt-3">
                                <FormLabel className="mb-2 block">
                                  {t("edatosWdcApis.form.statisticalOperation")}
                                </FormLabel>
                                <FormControl>
                                  <Combobox
                                    {...field}
                                    icon={operationsStatus === "pending" ? <Spinner /> : <CaretSortIcon />}
                                  >
                                    {operations?.operation.map((operation) => (
                                      <ComboboxItem key={operation.urn} value={operation.urn}>
                                        {getLocalisedString(operation.name, currentLang)}
                                      </ComboboxItem>
                                    ))}
                                  </Combobox>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            name="selectedDatasetUrl"
                            control={form.control}
                            rules={{
                              required: { value: true, message: t("edatosWdcApis.form.mustSelectValue") },
                            }}
                            disabled={datasetsStatus === "pending"}
                            render={({ field }) => (
                              <FormItem className="mt-3.5">
                                <FormLabel className="mb-2 block">{t("edatosWdcApis.form.datasets")}</FormLabel>
                                <FormControl>
                                  <Combobox
                                    {...field}
                                    icon={datasetsStatus === "pending" ? <Spinner /> : <CaretSortIcon />}
                                  >
                                    {datasets?.dataset?.map((dataset) => (
                                      <ComboboxItem key={dataset.urn} value={dataset.selfLink.href}>
                                        {getLocalisedString(dataset.name, currentLang)}
                                      </ComboboxItem>
                                    ))}
                                  </Combobox>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      )}
                    </RadioGroup>
                  </FormControl>
                </FormItem>
              )}
            />
          </FormSectionContent>
        </FormSection>

        <FormSection className="mb-3.5">
          <FormSectionTitle variant="section">{t("edatosWdcApis.form.responseFormat")}</FormSectionTitle>
          <FormSectionContent className="space-y-2">
            <FormSectionTitle variant="subsection">{t("edatosWdcApis.form.dataModel")}</FormSectionTitle>

            <FormField
              name="dataProcessingOptions.measuresAsColumns"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel>{t("edatosWdcApis.form.measuresAsColumns")}</FormLabel>
                </FormItem>
              )}
            />

            <FormField
              name="dataProcessingOptions.starModel"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel>{t("edatosWdcApis.form.starModel")}</FormLabel>
                </FormItem>
              )}
            />

            <FormSectionTitle variant="subsection">{t("edatosWdcApis.form.labeling")}</FormSectionTitle>

            <FormField
              name="dataProcessingOptions.recodeDates"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel>{t("edatosWdcApis.form.recodeDates")}</FormLabel>
                </FormItem>
              )}
            />

            <FormField
              name="dataProcessingOptions.showLabels"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel>{t("edatosWdcApis.form.showLabels")}</FormLabel>

                  {dataProcessingOptions.showLabels && (
                    <FormField
                      name="dataProcessingOptions.lang"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Combobox {...field} icon={languagesStatus === "pending" ? <Spinner /> : <CaretSortIcon />}>
                              {langs?.map((lang) => (
                                <ComboboxItem key={lang} value={lang}>
                                  {t(`lang.${lang}`)}
                                </ComboboxItem>
                              ))}
                            </Combobox>
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  )}
                </FormItem>
              )}
            />
          </FormSectionContent>
        </FormSection>
        <Button
          type="submit"
          loading={
            (datasetsStatus === "pending" && fetchMethod === "selector") ||
            isConnectorInitializing ||
            isConnectorSubmitting
          }
          disabled={datasetsStatus === "pending" && fetchMethod === "selector"}
          variant="accent"
        >
          <SaveIcon />
          {t("edatosWdcApis.form.getData")}
        </Button>
      </form>
    </Form>
  );
}
