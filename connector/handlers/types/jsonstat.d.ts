declare module "jsonstat-toolkit" {
  import { ISTAC_TIME_GRANULARITY_CODE } from "@handlers/utils/edatos";
  /**
   * Creates a jsonstat instance from an external input in the JSON-stat format.
   *
   * @param res It can be an object in the JSON-stat format, the string "version" or a string representing a URL.
   * When an object is specified, it processes it to build a jsonstat instance (the kind of object you need to
   * apply the methods in this documentation).
   */
  export default function JSONstat(res: JSONStat2): jsonstat;

  /**
   * When a URL is specified, JSONstat returns a promise that in case of
   * fulfillment will resolve to a jsonstat instance.
   *
   * @param res URL of the JSON-stat object.
   * @param init When res is a URL, an options object can be specified containing
   * the settings to apply to the request. See {@link fetch} method to know the available
   * properties of init.
   * @param typedArray Since version 1.4, the JSON-stat Javascript Toolkit supports
   * typed arrays. If an object that uses a typed array for the value property is
   * passed to JSONstat, it will keep the type once converted into a jsonstat instance.
   * typedArray is used to store the value property as a typed array of the specified type.
   * It must be a valid TypedArray constructor. See
   * https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/TypedArray
   * The type is kept when a subset is created using Dice() (or Slice()) or
   * when dataset information is exported using toTable() ("objarr" type
   * without by).
   */
  export default function JSONstat(res: string, init?: RequestInit, typedArray?: TypedArray): Promise<jsonstat>;

  /**
   * When the string "version" is specified, the JSON-stat Javascript Toolkit
   * version is returned.
   */
  export default function JSONstat(res: "version"): string;

  export type jsonstat = JsonStatBundle | JsonStatDataset | JsonStatCollection;

  export interface JsonStatCollection extends BasicInfo, UpdatedNSource, LinkNHref, Extension {
    class: "collection";
  }

  export interface JsonStatBundle extends DatasetRoot {
    class: "bundle";

    /**
     * Optional error information. The properties of this object depend on the
     * provider
     */
    error?: unknown;
  }

  interface Item {
    Item(o: unknown): unknown;
  }

  interface Traversing {
    /**
     * Modifies a jsonstat instance of class "dataset" applying a filter (creates a subset).
     * @param filter This parameter is used to define a subset of the original dataset by
     * keeping only the specified dimension categories. It does not remove any dimension
     * from the original dataset: it only removes categories.
     *
     * The filter can be specified as an object where properties are dimensions
     * IDs and values are arrays of categories IDs (like in JSON-stat for Eurostat) or as
     * an array of arrays (pairs of dimension ID / category IDs).
     * @param opts output configuration. See {@link DiceOpts}
     * @returns It returns a JsonStatDataset instance or a string when the
     * {@link opts.stringify} option is true.
     */
    Dice<T extends DiceOpts = { stringify: false }>(
      filter: Record<string, string[]> | Array<[string, string[]]>,
      opts?: T,
    ): T["stringify"] extends true ? string : JsonStatDataset;

    /**
     * Converts information from a jsonstat instance into tabular form.
     *
     * Warning: DataTable declares explicitly the type of the values.
     * JSON-stat does not, so this information must be inferred. Generally,
     * it can safely be assumed that values are numbers. Currently, toTable
     * only performs a very naïf test: if the first value is a number (or null),
     * it will assign a type of number; otherwise, it will assign a type of string.
     * @param opts output configuration. See {@link ToTableOpts}
     */
    toTable<T extends ToTableOpts = { type: "array" }>(
      opts?: T,
    ): T["type"] extends keyof TableReturnType ? TableReturnType[T["type"]] : unknown;

    /**
     * Modifies a jsonstat instance of class "dataset" applying a filter (creates a subset)
     * @param filter This parameter is used to define a subset of the original dataset by
     * freezing one or several dimensions by one of its categories. It does not remove any
     * dimension of the original dataset: it only makes the selected dimensions constant
     * (single category dimensions).
     *
     * The filter can be specified as an object where properties are dimensions IDs and
     * values are categories IDs or as an array of arrays (pairs of dimension ID / category ID).
     *
     * Warning: Keep in mind that this is performed by actually modifying the original
     * dataset. If you want to keep it, clone it first.
     *
     * @returns It returns a dataset instance identical to the original one but with some dimensions
     * "flattened". When filter is wrong, null is returned.
     * @deprecated in version 1.1. Use {@link Traversing.Dice} instead.
     */
    Slice(filter: object): JsonStatDataset | null;
  }

  type TableReturnType = {
    arrobj: Record<string, Value>[];
    objarr: { value: Value[]; status?: string[]; [dimId: string]: any[] | undefined };
    object: {
      cols: {
        id?: string;
        label?: string;
        type: "boolean" | "number" | "string" | "date" | "datetime" | "timeofday";
      }[];
      rows: { c: { v: Value; f?: string }[] }[];
    };
    array: Value[][];
  };

  interface ToTableOpts {
    /**
     * It determines the form of the return value.
     *
     * `arrobj` returns an array of objects, if {@link meta} is false, where the key is
     * the dimension ID, value or status (columns) and the value can be the category
     * label or ID.
     * <pre>
     * [
     *   { "age" : "total", "concept" : "population", "country": "Canada", "sex": "total", "value" : 34880.5, "year" : "2012"},
     *   { "age" : "total", "concept" : "population", "country": "Canada", "sex": "male", "value" : 17309.1, "year" : "2012"},
     *   { "age" : "total", "concept" : "population", "country": "Canada", "sex": "female", "value" : 17571.3, "year" : "2012"},
     *   ...
     * ]
     * </pre>
     *
     * If {@link meta} is true, it returns an object of objects:
     * <pre>
     * {
     *   "meta": {
     *     "label": "Population by sex and age group. Canada. 2012",
     *     "source": "Statistics Canada, CANSIM, table 051-0001",
     *     "updated": "2012-09-27",
     *     "id": ["country", "year", "age", "concept", "sex"],
     *     "status": false,
     *     "unit": false,
     *     "by": "sex",
     *     "bylabel": false,
     *     "drop": ["year", "country"],
     *     "prefix": "",
     *     "comma": false,
     *     "dimensions": {
     *       "sex": {
     *         "label": "sex",
     *         "role": "classification",
     *         "categories": {
     *           "id": [ "T", "M", "F"],
     *           "label": [ "total", "male", "female" ]
     *         }
     *       },
     *       "age": { ... },
     *       "concept": { ... },
     *       "country": { ... },
     *       "year": { ... }
     *     }
     *   },
     *
     *   "data": [
     *     ...
     *   ]
     * }
     * </pre>
     *
     * `objarr` has the same options of `arrobj` but, instead of using an array of objects,
     * it expresses data as an object where each property (table column) is an array.
     * This table structure is often known as column-oriented arrays or columnar format.
     * <pre>
     * {
     *   "value": [5.943826289, 5.39663128, 5.044790587, ...],
     *   "status": [null, null, null, ...],
     *   "year": ["2003", "2004", "2005", ...],
     *   "area": ["AU", "AU", "AU", ...],
     *   "concept": ["UNR", "UNR", "UNR", ...]
     * }
     * </pre>
     *
     * `array` returns an array of arrays. The first element in the array
     * contains the column labels or IDs. The next elements can use category labels or IDs
     * <pre>
     * [
     *   [ "country", "year", "age group", "concepts", "sex", "Value" ],
     *   [ "Canada", "2012", "total", "population", "total", 34880.5 ],
     *   [ "Canada", "2012", "total", "population", "male", 17309.1 ],
     *   ...
     * ]
     * </pre>
     *
     * `object` returns an object of arrays in the Google DataTable format.
     * <pre>
     * {
     *  "cols" : [ ... ],
     *  "rows" : [ ... ]
     * }
     * </pre>
     *
     *  @default "array"
     */
    type?: keyof TableReturnType;

    /**
     * It determines whether the status of each
     * value is included in the return value.
     * @default false
     */
    status?: boolean;

    /**
     *  It determines whether categories are identified
     *  by label or by ID in the return value.
     *  @default "label"
     */
    content?: "id" | "label";

    /**
     *  Default value is label except when type is `arrobj` or `objarr`. It
     *  determines whether dimensions, value and status are identified by label
     *  or by ID in the return value. When a valid by is specified, field is
     *  ignored and set to id.
     *
     *  Important note: if set to `id`, {@link vlabel} and {@link slabel} are
     *  automatically set to `value` and `status`, respectively.
     */
    field?: "id" | "label";

    /**
     * It determines the label of the value field. If {@link field} is set to `id` this option
     * is not respected and `"value"` will be set as vlabel.
     * @default "Value"
     */
    vlabel?: string;

    /**
     * Only available when status is true. It determines the label of the status field.
     * If {@link field} is set to `id` this option is not respected and `"status"` will
     * be set as slabel.
     * @default "Status"
     */
    slabel?: string;

    /**
     * Only available when type is arrobj or objarr.
     * It determines whether unit information is included in the output. When
     * true, each object in the array includes a unit property with all the
     * unit information attached to a value by the provider. It is assumed that
     * there is only a dimension with role metric in the dataset (or at least
     * only one with unit information).
     * @default false
     */
    unit?: boolean;

    /**
     * Only available when type is `arrobj` or `objarr`. It determines the
     * structure of the output. When meta is true, metadata is included in
     * the output, which takes the form of an object with two properties:
     * "meta" and "data". The latter contains the same array of objects
     * that is returned when meta is false.
     * @default false
     */
    meta?: boolean;

    /**
     * Only available when type is `arrobj` or `objarr`. It must be the ID of
     * an existing dimension; otherwise, it will be ignored. When a valid by is
     * specified, a property is created for each category of the by dimension
     * (the "value" property is "transposed" by the by dimension). When a valid
     * by is specified, field, status and unit are ignored.
     */
    by?: string;

    /**
     * Only available when type is arrobj or objarr. When
     * true, the categories of the by dimension are identified, once
     * transposed, by their label instead of their ID.
     * @default false
     */
    bylabel?: boolean;

    /**
     * Only available when type is arrobj or objarr. When values are
     * transposed using the by option, category IDs end up being used as
     * properties, side by side with dimension IDs. To avoid collision, a
     * prefix can be specified to be added at the beginning of each new
     * property created by the transposition. When no valid by has been
     * specified, the prefix property is ignored.
     */
    prefix?: string;

    /**
     * Only available when type is arrobj or objarr. This property is used to
     * provide dimension IDs not to be included in the output. Invalid
     * dimension IDs and non-single category dimensions are ignored. When no
     * valid by is specified, the drop property is ignored.
     */
    drop?: string[];

    /**
     * Only available when type is arrobj or objarr.
     * When true, values are represented as strings instead of numbers with
     * comma as the decimal mark.
     * @default false
     */
    comma?: boolean;
  }

  /**
   * Configuration object for {@link Traversing.Dice}
   */
  interface DiceOpts {
    /**
     * The subset is created by modifying the original dataset. This parameter
     * determines whether the original dataset is kept or modified.
     * To create a new dataset and keep unchanged the original one, use true.
     * @default false
     */
    clone?: boolean;

    /**
     * Filters are positive statements: they state what you want. Sometimes
     * it is shorter to use a negative statement (antifilter). Instead of
     * specifying what you want to keep, an antifilter states what you do
     * not want and shall be dropped.
     *
     * This boolean parameter determines whether the filter parameter is in fact
     * an antifilter and must be read negatively. Use true to provide the dimension
     * categories that you want to drop from the dataset instead of those that you
     * want to keep.
     * @default false
     */
    drop?: boolean;

    /**
     * When true, the Dice method returns a JSON-stat string.
     * This option can be used to convert JSON-stat<2.0 documents to JSON-stat 2.0.
     * By default, when stringify is true, the JSON-stat properties value and status
     * (if present) are returned in array form. Options {@link ovalue} and {@link ostatus}
     * allow you to change this.
     * @default false
     */
    stringify?: boolean;

    /**
     * When true, the value property is returned as an object instead of an array.
     * This option is ignored if {@link stringify} is false.
     * @default false
     */
    ovalue?: boolean;

    /**
     * When true, the status (if present) property is returned as an object instead of an array.
     *
     * This option is ignored if {@link stringify} is false.
     * @default false
     */
    ostatus?: boolean;
  }

  export interface JsonStatDataset
    extends DatasetRoot,
      DimensionRoot,
      Traversing,
      BasicInfo,
      LinkNHref,
      Extension,
      UpdatedNSource {
    class: "dataset";

    /**
     * Number of values in the dataset.
     * It is the number of cells in the cube, even if they are empty (missing
     * values).
     */
    n: number;

    /**
     * It contains the number (integer) of categories (possible values)
     * of each dimension in the dataset. It has the same number of elements and
     * in the same order as in id.
     */
    size: number[];

    /**
     * It contains the data sorted according to the dataset dimensions. It
     * usually takes the form of an array where missing values are expressed as
     * nulls.
     *
     * When too many cube cells are empty (sparse cube), the value array is
     * populated with nulls. To avoid this, the value property can take the
     * form of an object.
     *
     * Value order follows the “What does not change, first” criterion.
     * According to this criterion, values are ordered by combination of
     * category dimensions keeping fixed the first categories of the first
     * dimensions and iterating through the categories of the last dimension in
     * the id array (and so forth).
     *
     * For example, if we have three dimensions (A, B and C) with 3, 2 and 4
     * categories respectively, the values should be ordered iterating first by
     * the 4 categories of C, then by the 2 categories of B and finally by the
     * 3 categories of A:
     *
     * <pre>
     * A1B1C1   A1B1C2   A1B1C3   A1B1C4
     * A1B2C1   A1B2C2   A1B2C3   A1B2C4
     *
     * A2B1C1   A2B1C2   A2B1C3   A1B1C4
     * A2B2C1   A2B2C2   A2B2C3   A2B2C4
     *
     * A3B1C1   A3B1C2   A3B1C3   A3B1C4
     * A3B2C1   A3B2C2   A3B2C3   A3B2C4
     * </pre>
     *
     * This flattening method is known as row-major order.
     *
     * The value property is required, but it can be an empty array (for
     * example, when a dataset response is used to only disseminate metadata).
     */
    value: Array<Value> | Array<never> | Record<string, number>;

    /**
     * As a property of a dataset, status of its values.
     *
     * Meaning can be assigned to the status codes using {@link extension}.
     */
    status: Array<string> | null;

    /**
     * Dimensions with role time, geo, metric or with unspecified role
     * (classification). null if role information was not included in the
     * response; otherwise, object with four keys (time, geo, metric and
     * classification). The value of every key is an array of dimensions IDs
     * (or null if no dimension has the specified role).
     */
    role: Role | null;
  }

  interface DatasetRoot extends DimensionRoot, Data, Traversing {
    /**
     * Gets dataset information from a jsonstat ("bundle", "collection", "dataset") instance
     * @returns array of jsonstat instances: one for each dataset
     */
    Dataset(): JsonStatDataset[];

    /**
     * Gets dataset information from a jsonstat ("bundle", "collection", "dataset") instance
     * @param dsid positive integer (access by index in the datasets id array)
     * @returns a jsonstat instance, when a valid dsid is specified; null otherwise
     */
    Dataset(dsid: number): JsonStatDataset | null;

    /**
     * Gets dataset information from a jsonstat ("bundle", "collection", "dataset") instance
     * @param dsid dataset id
     * @returns a jsonstat instance, when a valid dsid is specified; null otherwise
     */
    Dataset(dsid: string): JsonStatDataset | null;
  }

  interface UpdatedNSource {
    /**
     * It is the update date of the dataset or collection. String representing
     * a date in an ISO 8601 format recognized by the Javascript {@link Date}
     * object.
     */
    updated: string | null;

    /**
     * Dataset or collection source.
     */
    source: string | null;
  }

  interface DimensionRoot {
    /**
     * Gets dimension information from a jsonstat instance
     * @returns an array of jsonstat instances: one for each dimension
     */
    Dimension(): Dimension[];

    /**
     * Gets dimension information from a jsonstat instance
     * @param dimId It can be a positive integer (access by index in the
     * dimensions id array) or a string (access by ID).
     * @returns a Dimension object if valid dimId, null otherwise
     */
    Dimension(dimId: number | string): Dimension | null;

    /**
     * Gets dimension information from a jsonstat instance
     * @param dimId is used to filter dimensions with a particular role.
     * @returns If dimid is a valid object, it returns an array of jsonstat instances:
     * one for each dimension with the selected role.
     */
    Dimension(dimId: { role: keyof Role }): Dimension[] | null;

    /**
     * Gets dimension information from a jsonstat instance
     * @param dimId It can be a positive integer (access by index in the
     * dimensions id array) or a string (access by ID).
     * @param instance true by default, if it's set to false it will return
     * an array of category labels for dimension dimid
     * @returns a Dimension object if valid dimId, null otherwise
     */
    Dimension(dimId: number | string, instance: boolean): string[] | Dimension | null;

    /**
     * Gets dimension information from a jsonstat instance
     * @param dimId is used to filter dimensions with a particular role.
     * @param instance true by default, if it's set to false it will return
     * an array of arrays (one for each selected dimension) of category labels.
     * @returns If dimid is a valid object, it returns an array of jsonstat instances:
     * one for each dimension with the selected role. If instance it's set to false
     * it will return an array of arrays (one for each selected dimension) of category labels.
     */
    Dimension(dimId: { role: keyof Role }, instance: boolean): string[][] | Dimension[] | null;
  }

  interface LinkNHref {
    href: string | null;
    link: JsonStatLinkSchema | null;
  }

  interface Extension {
    extension: JsonStatExtensionSchema;
  }

  interface Dimension extends CategoryRoot, BasicInfo, LinkNHref, Extension {
    class: "dimension";
    id: string[];
    role: keyof Role;
    hierarchy: boolean;
  }

  interface CategoryRoot {
    /**
     * Gets category information from a jsonstat instance
     * @returns an array of jsonstat instances: one for each category.
     */
    Category(): Category[];

    /**
     * Gets category information from a jsonstat instance
     * @param catid It can be a positive integer (access by index in the categories id array)
     * or a string (access by ID).
     * @returns When a valid catid is specified, it returns a Category instance.
     * If catid is not valid, a null is returned.
     */
    Category(catid: number | string | null): Category | null;
  }

  interface Category extends BasicInfo {
    class: "category";
    index: number;
    note: Record<string, (string | null)[]> | null;
    unit: Unit | null;
    coordinates: string | null;
  }

  interface BasicInfo {
    class: string;
    id: string[] | null;
    length: number;
    note: Record<string, (string | null)[]> | string[] | null;
    label: string | null;
  }

  interface Data {
    /**
     * Gets data information from a jsonstat instance
     * @returns an array of value-status objects (one object per datum in the dataset).
     */
    Data(): ValueNStatus[];

    /**
     * Gets data information from a jsonstat instance
     * @param dataid correct size (number of dimensions) and valid category indices. Otherwise, a null is returned
     * @param [status=true] If status is false, value-status objects will be replaced by simple
     * values (usually a number; Data() returns whatever was included in the cell by the provider:
     * number, string, null...)
     */
    Data(dataid: number | number[], status?: boolean): ValueNStatus | Value | null;

    /**
     * Gets data information from a jsonstat instance
     * @param dataid a dimension is ignored if its ID or the ID of its category is
     * invalid. If all dimensions/categories are correctly specified, the result is a value-status
     * object. Take into account that constant dimensions (that is, single category dimensions)
     * are not required. Therefore, to get a value-status object, you need to validly select a
     * category for all the non-constant dimensions. If you do not validly select a category of
     * a non-constant dimension (from now on, the free dimension), the return value will be an
     * array of value-status objects: one for each category in the free dimension (slice). Objects
     * will be ordered in the free dimension category order. If there is more than one free dimension,
     * a null will be returned.
     * @param [status=true] If status is false, value-status objects will be replaced by simple
     * values (usually a number; Data() returns whatever was included in the cell by the provider:
     * number, string, null...)
     */
    Data(dataid: Record<string, string>, status?: boolean): ValueNStatus[] | Value | null;
  }

  type Role = {
    geo: string[];
    time: string[];
    metric: string[];
    classification: string[];
  };
  type Unit = {
    [k: string]: {
      label?: string;
      decimals?: number;
      position?: "start" | "end";
      symbol?: string;
      [k: string]: unknown;
    };
  };

  type Value = number | string | null;
  type ValueNStatus = { value: Value; status: string | null };

  /**
   * https://stackoverflow.com/a/53926269
   */
  type TypedArray =
    | Int8Array
    | Uint8Array
    | Uint8ClampedArray
    | Int16Array
    | Uint16Array
    | Int32Array
    | Uint32Array
    | Float32Array
    | Float64Array
    | BigInt64Array
    | BigUint64Array;

  /**
   * This is version 1.04 of the JSON-stat 2.0 Schema (2018-09-05 10:55)
   */
  export type JSONStat2 = JsonStatDatasetSchema | JsonStatDimensionSchema | JSONStatCollectionSchema;

  export type JsonStatDatasetSchema = {
    class: "dataset";
    version: "2.0";
    href?: string;
    label?: string;
    note?: string[];
    link?: JsonStatLinkSchema;
    updated?: string;
    source?: string;
    error?: unknown[];
    extension?: JsonStatExtensionSchema;
    id: string[];
    size: number[];
    role?: {
      time?: string[];
      geo?: string[];
      metric?: string[];
    };
    dimension: {
      [k: string]: {
        href?: string;
        label?: string;
        note?: string[];
        link?: JsonStatLinkSchema;
        extension?: JsonStatExtensionSchema;
        category: JsonStatCategorySchema;
      };
    };
    value:
      | Value[]
      | {
          [k: string]: Value;
        };
    status?:
      | string
      | (string | null)[]
      | {
          [k: string]: string;
        };
  };
  export type JsonStatDimensionSchema = {
    class: "dimension";
    version: "2.0";
    href?: string;
    label?: string;
    note?: string[];
    link?: JsonStatLinkSchema;
    updated?: string;
    source?: string;
    error?: unknown[];
    extension?: JsonStatExtensionSchema;
    category: JsonStatCategorySchema;
  };
  export type JSONStatCollectionSchema = {
    class: "collection";
    version: "2.0";
    href?: string;
    label?: string;
    note?: string[];
    link: {
      item?: {
        type?: string;
        class?: "dataset" | "collection" | "dimension";
        href?: string;
        label?: string;
        note?: string[];
        link?: JsonStatLinkSchema;
        updated?: string;
        source?: string;
        extension?: JsonStatExtensionSchema;
        category?: JsonStatCategorySchema;
        id?: string[];
        size?: number[];
        role?: {
          time?: string[];
          geo?: string[];
          metric?: string[];
        };
        dimension?: {
          [k: string]: {
            href?: string;
            label?: string;
            note?: string[];
            link?: JsonStatLinkSchema;
            extension?: JsonStatExtensionSchema;
            category: JsonStatCategorySchema;
          };
        };
        value?:
          | Value[]
          | {
              [k: string]: Value;
            };
        status?:
          | string
          | (string | null)[]
          | {
              [k: string]: string;
            };
      }[];
    };
    updated?: string;
    source?: string;
    error?: unknown[];
    extension?: JsonStatExtensionSchema;
  };

  interface JsonStatLinkSchema {
    /**
     * This interface was referenced by `Link`'s JSON-Schema definition
     * via the `patternProperty`
     * "^(about|alternate|appendix|archives|author|blocked-by|bookmark|canonical|chapter|collection|contents|copyright|create-form|current|derivedfrom|describedby|describes|disclosure|dns-prefetch|duplicate|edit|edit-form|edit-media|enclosure|first|glossary|help|hosts|hub|icon|index|item|last|latest-version|license|lrdd|memento|monitor|monitor-group|next|next-archive|nofollow|noreferrer|original|payment|pingback|preconnect|predecessor-version|prefetch|preload|prerender|prev|preview|previous|prev-archive|privacy-policy|profile|related|replies|search|section|self|service|start|stylesheet|subsection|successor-version|tag|terms-of-service|timegate|timemap|type|up|version-history|via|webmention|working-copy|working-copy-of)$".
     */
    [k: string]: {
      type?: string;
      class?: "dataset" | "collection" | "dimension";
      href?: string;
      label?: string;
      note?: string[];
      link?: JsonStatLinkSchema;
      updated?: string;
      source?: string;
      extension?: JsonStatExtensionSchema;
      category?: JsonStatCategorySchema;
      id?: string[];
      size?: number[];
      role?: {
        time?: string[];
        geo?: string[];
        metric?: string[];
      };
      dimension?: {
        [k: string]: {
          href?: string;
          label?: string;
          note?: string[];
          link?: JsonStatLinkSchema;
          extension?: JsonStatExtensionSchema;
          category: JsonStatCategorySchema;
        };
      };
      value?:
        | Value[]
        | {
            [k: string]: Value;
          };
      status?:
        | string
        | (string | null)[]
        | {
            [k: string]: string;
          };
    }[];
  }

  export interface JsonStatExtensionSchema {
    datasetId: string;
    datasetUrn: string;
    lang: string;
    survey: string | null;
    publishers: string | null;
    dataProviders: string | null;
    dataProvidersAnnotations: string | null;
    dimension: JsonStatExtensionDimension;
  }

  export interface JsonStatExtensionDimension {
    [dimensionId: string]: JsonStatExtensionDimensionObject;
  }

  export type JsonStatExtensionDimensionObject =
    | {
        temporalGranularity: { [dimValueId: string]: keyof typeof ISTAC_TIME_GRANULARITY_CODE };
      }
    | {
        geographicGranularity: { [dimValueId: string]: string };
      };

  interface JsonStatCategorySchema {
    index?:
      | string[]
      | {
          [k: string]: number;
        };
    label?: {
      [k: string]: string;
    };
    note?: {
      [k: string]: string[];
    };
    unit?: {
      [k: string]: {
        label?: string;
        decimals?: number;
        position?: "start" | "end";
        [k: string]: unknown;
      };
    };
    coordinates?: {
      [k: string]: [] | [number] | [number, number];
    };
    child?: {
      [k: string]: string[];
    };
  }
}
