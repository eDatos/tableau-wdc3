import React, { ReactElement, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { CaretSortIcon } from "@radix-ui/react-icons";
import { useQuery } from "@tanstack/react-query";

import { Indicators, Subjects } from "@handlers/types/edatos-api";
import { IndicatorData, IndicatorProcessingOptions } from "@handlers/types/handlers";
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
import { useIndicatorsExternalUrl } from "@app/hooks/useMetadata";
import i18n from "@app/i18n/i18n";

type FormValues = {
  fetchMethod: "selector" | "url";
  indicatorUrlInput: string;
  selectedSubjectCode: string;
  selectedIndicatorUrl: string;
  dataProcessingOptions: IndicatorProcessingOptions;
};

export default function Indicators(): ReactElement {
  const { t } = useTranslation();
  const { isConnectorSubmitting, isConnectorInitializing, handleConnectorSubmit } = useConnector<IndicatorData>();

  const form = useForm<FormValues>({
    defaultValues: {
      fetchMethod: "selector",
      indicatorUrlInput: "",
      selectedSubjectCode: "",
      selectedIndicatorUrl: "",
      dataProcessingOptions: {
        measuresAsColumns: true,
        starModel: true,
        recodeDates: true,
        showGranularity: true,
        showLabels: false,
      },
    },
    mode: "all",
  });

  const fetchMethod = form.watch("fetchMethod");
  const selectedSubjectCode = form.watch("selectedSubjectCode");
  const selectedIndicatorUrl = form.watch("selectedIndicatorUrl");

  const currentLang = i18n.language;

  function onSubmit(values: FormValues) {
    handleConnectorSubmit([
      {
        fetcher: "IndicatorFetcher",
        parser: "IndicatorParser",
        data: {
          url: values.fetchMethod === "selector" ? values.selectedIndicatorUrl : values.indicatorUrlInput,
          dataProcessingOptions: values.dataProcessingOptions,
        },
      },
    ]);
  }

  function parseSrmEndpoint(srmEndpoint: string) {
    const url = new URL(srmEndpoint);
    url.pathname += "/v1.0/subjects";
    return url.toString();
  }

  function parseIndicatorsEndpoint(indicatorsEndpoint: string) {
    if (!selectedSubjectCode) {
      throw Error("There's no selected subject");
    }
    const url = new URL(indicatorsEndpoint);
    url.pathname += "/v1.0/indicators";
    url.searchParams.set("q", `subjectCode EQ '${selectedSubjectCode}'`);
    url.searchParams.set("limit", "1000");
    url.searchParams.set("orderBy", "ID ASC");
    return url.toString();
  }

  const { data: indicatorsEndpoint } = useIndicatorsExternalUrl();
  const { status: subjectsStatus, data: subjects } = useQuery({
    queryKey: ["subjects", indicatorsEndpoint],
    queryFn: async (): Promise<Subjects> => {
      const finalEndpoint = parseSrmEndpoint(indicatorsEndpoint!);
      const response = await fetch(finalEndpoint);
      if (!response.ok) {
        throw new Error(`Could not get subjects: ${response.statusText}`);
      }
      return (await response.json()) as Subjects;
    },
    enabled: !!indicatorsEndpoint,
  });

  useEffect(() => {
    if (subjects?.items?.[0]?.code && !selectedSubjectCode) {
      form.setValue("selectedSubjectCode", subjects.items[0].code);
    }
  }, [subjects, selectedSubjectCode, form]);

  const { status: indicatorStatus, data: indicators } = useQuery({
    queryKey: ["indicators", selectedSubjectCode, indicatorsEndpoint],
    queryFn: async (): Promise<Indicators> => {
      const finalEndpoint = parseIndicatorsEndpoint(indicatorsEndpoint!);
      const response = await fetch(finalEndpoint);
      if (!response.ok) {
        throw new Error(`Could not get indicators: ${response.statusText}`);
      }
      return (await response.json()) as Indicators;
    },
    enabled: !!selectedSubjectCode && !!indicatorsEndpoint,
  });

  useEffect(() => {
    if (indicators?.items?.[0]?.selfLink && !selectedIndicatorUrl) {
      form.setValue("selectedIndicatorUrl", indicators.items[0].selfLink);
    }
  }, [indicators, selectedIndicatorUrl, form]);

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
                        <FormLabel>{t("edatosWdcApis.form.indicatorUrl")}</FormLabel>
                      </FormItem>
                      {fetchMethod === "url" && (
                        <FormField
                          name="indicatorUrlInput"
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
                        <FormLabel>{t("edatosWdcApis.form.selectIndicator")}</FormLabel>
                      </FormItem>
                      {fetchMethod === "selector" && (
                        <div>
                          <FormField
                            name="selectedSubjectCode"
                            control={form.control}
                            rules={{
                              required: { value: true, message: t("edatosWdcApis.form.mustSelectValue") },
                            }}
                            disabled={subjectsStatus === "pending"}
                            render={({ field }) => (
                              <FormItem className="mt-3">
                                <FormLabel className="mb-2 block">{t("edatosWdcApis.form.subject")}</FormLabel>
                                <FormControl>
                                  <Combobox
                                    {...field}
                                    icon={subjectsStatus === "pending" ? <Spinner /> : <CaretSortIcon />}
                                  >
                                    {subjects?.items.map((subject) => (
                                      <ComboboxItem key={subject.code} value={subject.code}>
                                        {getLocalisedString(subject.title, currentLang)}
                                      </ComboboxItem>
                                    ))}
                                  </Combobox>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            name="selectedIndicatorUrl"
                            control={form.control}
                            rules={{
                              required: { value: true, message: t("edatosWdcApis.form.mustSelectValue") },
                            }}
                            disabled={indicatorStatus === "pending"}
                            render={({ field }) => (
                              <FormItem className="mt-3.5">
                                <FormLabel className="mb-2 block">{t("edatosWdcApis.form.indicator")}</FormLabel>
                                <FormControl>
                                  <Combobox
                                    {...field}
                                    icon={indicatorStatus === "pending" ? <Spinner /> : <CaretSortIcon />}
                                  >
                                    {indicators?.items?.map((indicator) => (
                                      <ComboboxItem key={indicator.code} value={indicator.selfLink}>
                                        {getLocalisedString(indicator.title, currentLang)}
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
              name="dataProcessingOptions.showGranularity"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel>{t("edatosWdcApis.form.showGranularity")}</FormLabel>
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
                </FormItem>
              )}
            />
          </FormSectionContent>
        </FormSection>
        <Button
          type="submit"
          loading={indicatorStatus === "pending" || isConnectorInitializing || isConnectorSubmitting}
          disabled={indicatorStatus === "pending"}
          variant="accent"
        >
          <SaveIcon />
          {t("edatosWdcApis.form.getData")}
        </Button>
      </form>
    </Form>
  );
}
