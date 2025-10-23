import React, { ReactElement, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { CaretSortIcon, ChevronDownIcon } from "@radix-ui/react-icons";
import { useQuery } from "@tanstack/react-query";

import { Codelists, VariableFamilies, Variables } from "@handlers/types/edatos-api";
import { CodelistData, CodelistProcessingOptions } from "@handlers/types/handlers";
import { getLocalisedString } from "@handlers/utils/utils";

import { Combobox, ComboboxItem } from "@app/components/Combobox";
import { FormSection, FormSectionContent, FormSectionTitle } from "@app/components/FormSection";
import { SaveIcon } from "@app/components/icons/SaveIcon";
import { Spinner } from "@app/components/Spinner";
import { Button } from "@app/components/ui/button";
import { Checkbox } from "@app/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@app/components/ui/form";
import { Input } from "@app/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@app/components/ui/radio-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@app/components/ui/tooltip";
import useConnector from "@app/hooks/useConnector";
import { useSrmExternalUrl } from "@app/hooks/useMetadata";
import i18n from "@app/i18n/i18n";

type FormValues = {
  fetchMethod: "selector" | "url";
  codelistUrlInput: string;
  selectedVariableFamilyId: string;
  selectedVariableUrn: string;
  selectedCodelistUrl: string;
  dataProcessingOptions: CodelistProcessingOptions;
};

export default function Codelists(): ReactElement {
  const { t } = useTranslation();
  const { isConnectorSubmitting, isConnectorInitializing, handleConnectorSubmit } = useConnector<CodelistData>();

  const form = useForm<FormValues>({
    defaultValues: {
      fetchMethod: "selector",
      codelistUrlInput: "",
      selectedVariableFamilyId: "",
      selectedVariableUrn: "",
      selectedCodelistUrl: "",
      dataProcessingOptions: {
        recode: false,
        showLabels: false,
        selectedRecodeCodelistUrl: "",
      },
    },
    mode: "all",
  });

  const fetchMethod = form.watch("fetchMethod");
  const selectedVariableFamilyId = form.watch("selectedVariableFamilyId");
  const selectedVariableUrn = form.watch("selectedVariableUrn");
  const selectedCodelistUrl = form.watch("selectedCodelistUrl");
  const dataProcessingOptions = form.watch("dataProcessingOptions");

  const currentLang = i18n.language;

  function onSubmit(values: FormValues) {
    handleConnectorSubmit([
      {
        fetcher: "CodelistFetcher",
        parser: "CodelistParser",
        data: {
          url: values.fetchMethod === "selector" ? values.selectedCodelistUrl : values.codelistUrlInput,
          dataProcessingOptions: values.dataProcessingOptions,
        },
      },
    ]);
  }

  function parseVariableFamiliesEndpoint(srmEndpoint: string) {
    const url = new URL(srmEndpoint);
    url.pathname += "/v1.0/variablefamilies.json";
    url.searchParams.set("limit", "1000");
    url.searchParams.set("orderBy", "ID ASC");
    return url.toString();
  }

  const { data: srmEndpoint } = useSrmExternalUrl();
  const { status: variableFamiliesStatus, data: variableFamilies } = useQuery({
    queryKey: ["variableFamilies", srmEndpoint],
    queryFn: async (): Promise<VariableFamilies> => {
      const finalEndpoint = parseVariableFamiliesEndpoint(srmEndpoint!);
      const response = await fetch(finalEndpoint);
      if (!response.ok) {
        throw new Error(`Could not get variable families: ${response.statusText}`);
      }
      return (await response.json()) as VariableFamilies;
    },
    enabled: !!srmEndpoint,
  });

  useEffect(() => {
    if (variableFamilies?.variableFamily?.[0]?.id && !selectedVariableFamilyId) {
      form.setValue("selectedVariableFamilyId", variableFamilies.variableFamily[0].id);
    }
  }, [variableFamilies, selectedVariableFamilyId, form]);

  function parseVariablesEndpoint(srmEndpoint: string) {
    const url = new URL(srmEndpoint);
    url.pathname += `/v1.0/variablefamilies/${selectedVariableFamilyId}/variables.json`;
    url.searchParams.set("limit", "1000");
    url.searchParams.set("orderBy", "ID ASC");
    return url.toString();
  }

  const { status: variablesStatus, data: variables } = useQuery({
    queryKey: ["variables", selectedVariableFamilyId, srmEndpoint],
    queryFn: async (): Promise<Variables> => {
      const finalEndpoint = parseVariablesEndpoint(srmEndpoint!);
      const response = await fetch(finalEndpoint);
      if (!response.ok) {
        throw new Error(`Could not get variables: ${response.statusText}`);
      }
      return (await response.json()) as Variables;
    },
    enabled: !!selectedVariableFamilyId && !!srmEndpoint,
  });

  useEffect(() => {
    if (variables?.variable?.[0]?.urn && !selectedVariableUrn) {
      form.setValue("selectedVariableUrn", variables.variable[0].urn);
    }
  }, [variables, selectedVariableUrn, form]);

  function parseCodelistsEndpoint(srmEndpoint: string) {
    const url = new URL(srmEndpoint);
    url.pathname += `/v1.0/codelists.json`;
    url.searchParams.set("limit", "1000");
    url.searchParams.set("orderBy", "ID ASC");
    url.searchParams.set("query", `VARIABLE_URN EQ "${selectedVariableUrn}" AND LATEST EQ "true"`);
    return url.toString();
  }

  const { status: codelistsStatus, data: codelists } = useQuery({
    queryKey: ["codelists", selectedVariableUrn, srmEndpoint],
    queryFn: async (): Promise<Codelists> => {
      const finalEndpoint = parseCodelistsEndpoint(srmEndpoint!);
      const response = await fetch(finalEndpoint);
      if (!response.ok) {
        throw new Error(`Could not get codelists: ${response.statusText}`);
      }
      return (await response.json()) as Codelists;
    },
    enabled: !!selectedVariableUrn && !!srmEndpoint,
  });

  useEffect(() => {
    if (codelists?.codelist?.[0]?.selfLink?.href && !selectedCodelistUrl) {
      form.setValue("selectedCodelistUrl", codelists.codelist[0].selfLink.href);
    }
  }, [codelists, selectedCodelistUrl, form]);

  useEffect(() => {
    if (codelists && codelists.total >= 2) {
      form.setValue(
        "dataProcessingOptions.selectedRecodeCodelistUrl",
        codelists?.codelist.find((codelist) => codelist.selfLink.href !== selectedCodelistUrl)?.selfLink.href,
      );
    } else {
      form.setValue("dataProcessingOptions.recode", false);
      form.setValue("dataProcessingOptions.selectedRecodeCodelistUrl", "");
    }
  }, [dataProcessingOptions.recode, selectedCodelistUrl]);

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
                        <FormLabel>{t("edatosWdcApis.form.codelistUrl")}</FormLabel>
                      </FormItem>
                      {fetchMethod === "url" && (
                        <FormField
                          control={form.control}
                          name="codelistUrlInput"
                          rules={{
                            minLength: {
                              value: 3,
                              message: t("edatosWdcApis.form.validation.UrlTooShort"),
                            },
                          }}
                          render={({ field }) => (
                            <FormItem className="mb-2">
                              <FormLabel>{t("edatosWdcApis.form.url")}</FormLabel>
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
                        <FormLabel>{t("edatosWdcApis.form.selectCodelist")}</FormLabel>
                      </FormItem>
                      {fetchMethod === "selector" && (
                        <div>
                          <FormField
                            name="selectedVariableFamilyId"
                            control={form.control}
                            rules={{
                              required: { value: true, message: t("edatosWdcApis.form.mustSelectValue") },
                            }}
                            disabled={variableFamiliesStatus === "pending"}
                            render={({ field }) => (
                              <FormItem className="mt-3">
                                <FormLabel className="mb-2 block">{t("edatosWdcApis.form.variableFamily")}</FormLabel>
                                <FormControl>
                                  <Combobox
                                    {...field}
                                    icon={variableFamiliesStatus === "pending" ? <Spinner /> : <CaretSortIcon />}
                                  >
                                    {variableFamilies?.variableFamily.map((variableFamily) => (
                                      <ComboboxItem key={variableFamily.id} value={variableFamily.id}>
                                        {getLocalisedString(variableFamily.name, currentLang)}
                                      </ComboboxItem>
                                    ))}
                                  </Combobox>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            name="selectedVariableUrn"
                            control={form.control}
                            rules={{
                              required: { value: true, message: t("edatosWdcApis.form.mustSelectValue") },
                            }}
                            disabled={variablesStatus === "pending"}
                            render={({ field }) => (
                              <FormItem className="mt-3.5">
                                <FormLabel className="mb-2 block">{t("edatosWdcApis.form.variable")}</FormLabel>
                                <FormControl>
                                  <Combobox
                                    {...field}
                                    icon={variablesStatus === "pending" ? <Spinner /> : <CaretSortIcon />}
                                  >
                                    {variables?.variable?.map((variable) => (
                                      <ComboboxItem key={variable.id} value={variable.urn}>
                                        {getLocalisedString(variable.name, currentLang)}
                                      </ComboboxItem>
                                    ))}
                                  </Combobox>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            name="selectedCodelistUrl"
                            control={form.control}
                            rules={{
                              required: { value: true, message: t("edatosWdcApis.form.mustSelectValue") },
                            }}
                            disabled={codelistsStatus === "pending"}
                            render={({ field }) => (
                              <FormItem className="mt-3.5">
                                <FormLabel className="mb-2 block">{t("edatosWdcApis.form.codelist")}</FormLabel>
                                <FormControl>
                                  <Combobox
                                    {...field}
                                    icon={codelistsStatus === "pending" ? <Spinner /> : <CaretSortIcon />}
                                  >
                                    {codelists?.codelist?.map((codelist) => (
                                      <ComboboxItem key={codelist.urn} value={codelist.selfLink.href}>
                                        {getLocalisedString(codelist.name, currentLang)}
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
              name="dataProcessingOptions.recode"
              control={form.control}
              disabled={!codelists?.codelist || codelists?.codelist.length < 2}
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <TooltipProvider>
                      <Tooltip delayDuration={0}>
                        <TooltipTrigger asChild>
                          <div>
                            <Checkbox
                              disabled={field.disabled}
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </div>
                        </TooltipTrigger>
                        {field.disabled && (
                          <TooltipContent>
                            <p>{t("edatosWdcApis.form.validation.noCodelistsEnoughToRecode")}</p>
                          </TooltipContent>
                        )}
                      </Tooltip>
                    </TooltipProvider>
                  </FormControl>
                  <FormLabel>{t("edatosWdcApis.form.recode")}</FormLabel>
                </FormItem>
              )}
            />

            {dataProcessingOptions.recode && form.watch("selectedCodelistUrl") && (
              <FormField
                name="dataProcessingOptions.selectedRecodeCodelistUrl"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Combobox {...field} icon={codelistsStatus === "pending" ? <Spinner /> : <ChevronDownIcon />}>
                        {codelists?.codelist
                          .filter((codelist) => codelist.selfLink.href !== selectedCodelistUrl)
                          .map((codelist) => (
                            <ComboboxItem key={codelist.urn} value={codelist.selfLink.href}>
                              {getLocalisedString(codelist.name, currentLang)}
                            </ComboboxItem>
                          ))}
                      </Combobox>
                    </FormControl>
                  </FormItem>
                )}
              />
            )}
            <FormSectionTitle variant="subsection">{t("edatosWdcApis.form.labeling")}</FormSectionTitle>

            <FormField
              name="dataProcessingOptions.showLabels"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel>{t("edatosWdcApis.form.addLanguages")}</FormLabel>
                </FormItem>
              )}
            />
          </FormSectionContent>
        </FormSection>
        <Button
          type="submit"
          loading={codelistsStatus === "pending" || isConnectorInitializing || isConnectorSubmitting}
          disabled={codelistsStatus === "pending"}
          variant="accent"
        >
          <SaveIcon />
          {t("edatosWdcApis.form.getData")}
        </Button>
      </form>
    </Form>
  );
}
