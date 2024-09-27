/****************************************
 ******* Statistical Resources API ******
 ****************************************/
export interface Datasets extends EdatosList {
  dataset: Dataset[];
}

export interface Dataset {
  id: string;
  kind: string;
  name: InternationalString;
  selfLink: SelfLink;
  urn: string;
  visualizerHtmlLink: string;
}

/*****************************
 ******* Operations API ******
 *****************************/

export interface Operations extends EdatosList {
  operation: Operation[];
}

export interface Operation extends ExternalItem {}

/*****************************
 ********** SRM API **********
 *****************************/

export interface VariableFamilies extends EdatosList {
  variableFamily: VariableFamily[];
}

export interface VariableFamily extends ExternalItem {}

export interface Variables extends EdatosList {
  variable: Variable[];
}

export interface Variable extends ExternalItem {}

export interface Codelists extends EdatosList {
  codelist: Codelist[];
}

export interface Codelist extends ExternalItem {}

export interface Codes extends EdatosList {
  code: Code[];
}

export interface Code {
  parent?: string;
  id: string;
  urn: string;
  name: InternationalString;
  variableElement?: ExternalItem;
}

/*****************************
 ******* Indicators API ******
 *****************************/

export interface Indicators extends EdatosList {
  items: Indicator[];
}

export interface Indicator {
  id: string;
  kind: string;
  selfLink: string;
  code: string;
  version: string;
  title: IndicatorI18n;
  subjectCode: string;
  subjectTitle: IndicatorI18n;
}

export interface Subjects {
  items: Subject[];
  kind: string;
  total: number;
  selfLink: string;
}

export interface Subject {
  id: string;
  kind: string;
  code: string;
  title: IndicatorI18n;
}

export interface EdatosIndicatorMetadata {
  id: string;
  kind: string;
  selfLink: string;
  parentLink: Link;
  code: string;
  version: string;
  title: IndicatorI18n;
  subjectCode: string;
  dimension: MetadataDimensionMap;
  attribute: AttributeMap;
  childLink: Link;
  subjectTitle: IndicatorI18n;
  decimalPlaces: number;
}

export interface AttributeMap {
  [key: string]: Attribute;
}

export interface Attribute {
  code: string;
  title: IndicatorI18n;
  attachmentLevel: string;
}

export interface Link {
  kind: string;
  href: string;
}

export interface MetadataDimensionMap {
  GEOGRAPHICAL: GeographicalDimension;
  TIME: TimeDimension;
  MEASURE: MeasureDimension;
}

export interface GeographicalDimension {
  code: string;
  granularity: Granularity[];
  representation: GeographicalRepresentation[];
}

export interface TimeDimension {
  code: string;
  granularity: Granularity[];
  representation: TimeRepresentation[];
}

export interface MeasureDimension {
  code: string;
  representation: Representation[];
}

export interface Granularity {
  code: string;
  title: IndicatorI18n;
}
export interface Representation {
  code: string;
  title: IndicatorI18n;
  granularityCode: string;
}

export interface GeographicalRepresentation extends Representation {}

export interface TimeRepresentation extends Representation {}

export interface Representation {
  code: string;
  title: IndicatorI18n;
  quantity: Quantity;
}

export interface Quantity {
  type: string;
  unit: IndicatorI18n;
  unitSymbol: string;
  unitSymbolPosition: string;
  decimalPlaces: number;
  unitMultiplier?: IndicatorI18n;
  isPercentage?: boolean;
  baseQuantityLink?: IndicatorLink;
}

export interface IndicatorLink {
  title: IndicatorI18n;
  kind: string;
  href: string;
}

export type IndicatorI18n = Record<string, string> & Record<"__default__", string>;

/*****************************
 *********** Common **********
 *****************************/

export interface ExternalItem {
  id: string;
  urn: string;
  selfLink: SelfLink;
  name: InternationalString;
  kind: string;
}

export interface EdatosList {
  kind: string;
  total: number;
  limit: number;
  offset: number;
  selfLink: string;
}

export interface InternationalString {
  text: Text[];
}

export interface Text {
  value: string;
  lang: string;
}

export interface SelfLink {
  kind: string;
  href: string;
}
