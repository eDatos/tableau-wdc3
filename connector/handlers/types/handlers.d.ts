import type { HandlerInput } from "@tableau/taco-toolkit/dist/shared/types/handler-input";
import { FetchOptions } from "@tableau/taco-toolkit/handlers";
import { JsonStatDatasetSchema } from "jsonstat-toolkit";

import { Codes, EdatosIndicatorMetadata } from "@handlers/types/edatos-api";

////////////////////////////
/******** Codelists *******/
////////////////////////////

export interface CodelistData {
  url: string;

  /**
   * Configuration that determines how the codelist is to be transformed.
   */
  dataProcessingOptions: CodelistProcessingOptions;
}

export interface CodelistFetcherResult {
  tableName: string;
  codes: Codes;

  recodeTableName?: string;
  recodeCodes?: Codes;

  dataProcessingOptions: CodelistProcessingOptions;
}

export interface CodelistProcessingOptions {
  /**
   * Adds additional tables to relate a codelist to another codelist. // TODO: explain this better
   */
  recode: boolean;

  /**
   * In case recode is true, the url of the codelist to recode is provided.
   */
  selectedRecodeCodelistUrl?: string;

  /**
   * Adds a column with the translation of the dimension code in the language of the codelist.
   */
  showLabels: boolean;
}

export interface CodelistFetchOptions extends FetchOptions {
  handlerInput: HandlerInput<CodelistData>;
}

////////////////////////////
/******** Datasets ********/
////////////////////////////

/**
 * Set of options applied during the transformation of a dataset into Tableau tables.
 */
export interface DatasetProcessingOptions {
  /**
   * Measures are transformed to columns. When enabled, instead of having a single observations column
   * (with header id defined by {@link OBS_HEADER_ID}), the table will have a column for each measure.
   *
   * See how tables are transformed:
   * <pre>
   *   │ D1│ D2│  M │OBS│
   *   ├───┼───┼────┼───┤        │ D1│ D2│ M1│ M2│
   *   │ A │ B │ M1 │1.0│        ├───┼───┼───┼───┤
   *   │ A │ B │ M2 │2.0│   =>   │ A │ B │1.0│2.0│
   *   │ X │ Y │ M1 │3.0│        │ X │ Y │3.0│4.0│
   *   │ X │ Y │ M2 │4.0│
   * </pre>
   */
  measuresAsColumns: boolean;

  /**
   * Adds a table for each dimension of the dataset (except measure dimensions). Each of those
   * additional tables contains a single column with dimension codes.
   */
  starModel: boolean;

  /**
   * Datasets can contain temporal information in different formats or granularities.
   * When enabled, this option transform these information into a common date format
   * (`DD-MM-YYYY`) on a new column.
   */
  recodeDates: boolean;

  /**
   * Adds a column with the translation of the dimension code in the language of the dataset.
   */
  showLabels: boolean;

  /**
   * Dataset labels language.
   */
  lang?: string;
}

/**
 * Data provided by the application frontend to fetch and process datasets.
 */
export interface DatasetData {
  /**
   * Dataset URL to fetch. URL doesn't have any predefined format and can come directly from user input, sanitization
   * may be required to process the dataset correctly.
   */
  url: string;

  /**
   * Configuration that determines how the dataset is to be transformed.
   */
  dataProcessingOptions: DatasetProcessingOptions;
}

export interface DatasetFetchOptions extends FetchOptions {
  handlerInput: HandlerInput<DatasetData>;
}

export interface DatasetFetcherResult {
  /**
   * Name of the table, already translated
   */
  tableName: string;

  /**
   * Must be a JSON-stat object.
   */
  dataset: JsonStatDatasetSchema;

  /**
   * See {@link DatasetProcessingOptions}
   */
  dataProcessingOptions: DatasetProcessingOptions;
}

////////////////////////////
/******* Indicators *******/
////////////////////////////

export interface IndicatorFetchOptions extends FetchOptions {
  handlerInput: HandlerInput<IndicatorData>;
}

export interface IndicatorData {
  /**
   * Indicator URL to fetch. URL doesn't have any predefined format and can come directly from user input, sanitization
   * may be required to process correctly.
   */
  url: string;

  /**
   * Configuration that determines how the indicator is to be transformed.
   */
  dataProcessingOptions: IndicatorProcessingOptions;
}

/**
 * Set of options applied during the transformation of a dataset into Tableau tables.
 */
export interface IndicatorProcessingOptions {
  /**
   * Measures are transformed to columns. When enabled, instead of having a single observations column
   * (with header id defined by {@link OBS_HEADER_ID}), the table will have a column for each measure.
   *
   * See how tables are transformed:
   * <pre>
   *   │ D1│ D2│  M │OBS│
   *   ├───┼───┼────┼───┤        │ D1│ D2│ M1│ M2│
   *   │ A │ B │ M1 │1.0│        ├───┼───┼───┼───┤
   *   │ A │ B │ M2 │2.0│   =>   │ A │ B │1.0│2.0│
   *   │ X │ Y │ M1 │3.0│        │ X │ Y │3.0│4.0│
   *   │ X │ Y │ M2 │4.0│
   * </pre>
   */
  measuresAsColumns: boolean;

  /**
   * Adds a table for each dimension of the indicator (except measure dimensions). Each of those
   * additional tables contains a single column with dimension codes.
   */
  starModel: boolean;

  /**
   * Indicators can contain temporal information in different formats or granularities.
   * When enabled, this option transform these information into a common date format
   * (`DD-MM-YYYY`) on a new column.
   */
  recodeDates: boolean;

  /**
   * Adds a column with the translation of the dimension code in the default language of the indicator.
   */
  showLabels: boolean;

  /**
   * Shows columns with granularity for time and geographic dimensions.
   */
  showGranularity: boolean;
}

export interface IndicatorFetcherResult {
  /**
   * Indicator metadata in eDatos format.
   */
  metadata: EdatosIndicatorMetadata;

  /**
   * Name of the table, already translated
   */
  tableName: string;

  /**
   * Must be a JSON-stat object.
   */
  indicator: JsonStatDatasetSchema;

  /**
   * See {@link IndicatorProcessingOptions}
   */
  dataProcessingOptions: IndicatorProcessingOptions;
}
