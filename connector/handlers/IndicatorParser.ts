// prettier-ignore
import {
  ColumnHeader,
  ColumnRole,
  DataContainer,
  DataRow,
  DataTable,
  DataType, log,
  ParseOptions,
  Parser,
} from '@tableau/taco-toolkit/handlers'
import JSONstat, { type JsonStatDataset, Value } from "jsonstat-toolkit";

import { EdatosIndicatorMetadata } from "@handlers/types/edatos-api";
import { IndicatorFetcherResult, IndicatorProcessingOptions } from "@handlers/types/handlers";
import { calculateDateSdmx } from "@handlers/utils/recode-dates-sdmx";
import { getLocalisedString } from "@handlers/utils/utils";

export const OBS_HEADER_ID = "OBSERVACIONES";
const LABEL_ALIAS_SUFFIX = " (etiqueta)";
const LABEL_ID_SUFFIX = "_LABEL";

export default class IndicatorParser extends Parser<IndicatorFetcherResult> {
  parse(fetcherResult: IndicatorFetcherResult, parseOptions: ParseOptions): DataContainer {
    const { indicator, metadata, tableName, dataProcessingOptions } = fetcherResult;

    const jsonStatDataset = JSONstat(indicator);
    if (jsonStatDataset.class !== "dataset") {
      throw new Error(`object is not a dataset, class "${jsonStatDataset.class}" detected`);
    }

    const containerBuilder = Parser.createContainerBuilder(parseOptions.dataContainer);
    const { tableBuilder } = containerBuilder.getTable("Indicador: " + tableName);

    tableBuilder.setId("indicator");

    const columnHeaders = this.getColumnHeaders(jsonStatDataset, dataProcessingOptions);
    const rows = this.getRows(jsonStatDataset, metadata, dataProcessingOptions);

    tableBuilder.addColumnHeaders(columnHeaders);
    tableBuilder.addRows(rows);

    if (dataProcessingOptions.starModel) {
      containerBuilder.appendTables(this.getStarModel(jsonStatDataset, dataProcessingOptions));
    }

    return containerBuilder.getDataContainer();
  }

  private getColumnHeaders(
    dataset: JsonStatDataset,
    dataProcessingOptions: IndicatorProcessingOptions,
  ): ColumnHeader[] {
    let headers: ColumnHeader[];

    if (dataProcessingOptions.measuresAsColumns) {
      headers = this.getHeadersWithMeasuresAsColumns(dataset, dataProcessingOptions);
    } else {
      headers = this.getHeadersWithObsColumn(dataset, dataProcessingOptions);
    }

    if (dataProcessingOptions.recodeDates) {
      headers.push(this.getRecodeDatesHeader());
    }

    if (dataProcessingOptions.showGranularity) {
      headers.push(...this.getGranularityColumns(dataProcessingOptions));
    }

    return headers;
  }

  private getRows(
    dataset: JsonStatDataset,
    metadata: EdatosIndicatorMetadata,
    dataProcessingOptions: IndicatorProcessingOptions,
  ): DataRow[] {
    let rows: DataRow[];

    if (dataProcessingOptions.measuresAsColumns) {
      rows = this.getRowsWithMeasuresAsColumns(dataset, dataProcessingOptions);
    } else {
      rows = this.getRowsWithObsColumn(dataset, dataProcessingOptions);
    }

    if (dataProcessingOptions.recodeDates) {
      rows = this.getRecodeDatesRows(dataset, rows);
    }

    if (dataProcessingOptions.showGranularity) {
      rows = this.getGranularityRows(metadata, rows, dataProcessingOptions);
    }

    return rows;
  }

  private getHeadersWithObsColumn(dataset: JsonStatDataset, dataProcessingOptions: IndicatorProcessingOptions) {
    const headers: ColumnHeader[] = [];
    for (const dimensionId of dataset.id!) {
      headers.push({
        id: dimensionId,
        alias: dataset.Dimension(dimensionId)?.label ?? "",
        columnRole: ColumnRole.Dimension,
        dataType: DataType.String,
      });

      if (dataProcessingOptions.showLabels) {
        headers.push({
          id: dimensionId + LABEL_ID_SUFFIX,
          alias: dataset.Dimension(dimensionId)?.label
            ? dataset.Dimension(dimensionId)?.label + LABEL_ALIAS_SUFFIX
            : "",
          columnRole: ColumnRole.Dimension,
          dataType: DataType.String,
        });
      }
    }

    // extra header for observations is required to show numeric values in the table
    headers.push({
      id: OBS_HEADER_ID,
      alias: dataset.label ?? "",
      columnRole: ColumnRole.Measure,
      dataType: DataType.Float,
    });
    return headers;
  }

  private getHeadersWithMeasuresAsColumns(dataset: JsonStatDataset, dataProcessingOptions: IndicatorProcessingOptions) {
    if (!dataset.role) {
      throw new Error("dataset role is not present");
    }

    const dimensionHeaders: ColumnHeader[] = this.getDimensionIds(dataset, false).flatMap((dimId) => {
      const headers = [
        {
          id: dimId,
          alias: dataset.Dimension(dimId)?.label ?? "",
          columnRole: ColumnRole.Dimension,
          dataType: DataType.String,
        },
      ];

      if (dataProcessingOptions.showLabels) {
        headers.push({
          id: dimId + LABEL_ID_SUFFIX,
          alias: dataset.Dimension(dimId)?.label ? dataset.Dimension(dimId)?.label + LABEL_ALIAS_SUFFIX : "",
          columnRole: ColumnRole.Dimension,
          dataType: DataType.String,
        });
      }

      return headers;
    });

    const measureHeaders: ColumnHeader[] = [];
    for (const dimId of dataset.role.metric) {
      for (const catId of dataset.Dimension(dimId)?.id || []) {
        const header = {
          id: catId,
          alias: dataset.Dimension(dimId)?.Category(catId)?.label ?? "",
          columnRole: ColumnRole.Measure,
          dataType: DataType.Float,
        };
        measureHeaders.push(header);
      }
    }

    return [...dimensionHeaders, ...measureHeaders];
  }

  private getRowsWithObsColumn(dataset: JsonStatDataset, dataProcessingOptions: IndicatorProcessingOptions): DataRow[] {
    const table = dataset.toTable({ type: "array", content: "id", field: "id" });
    const columnTitles = table.shift();
    const obsHeaderIndex = columnTitles?.indexOf("value");

    const rows: DataRow[] = [];
    for (let i = 0; i < table.length; i++) {
      const row = {};

      for (let columnIndex = 0; columnIndex < columnTitles!.length && columnIndex !== obsHeaderIndex; columnIndex++) {
        const header = columnTitles![columnIndex];
        row[header!] = table[i][columnIndex];
      }

      if (dataProcessingOptions.showLabels) {
        const nonMetricHeaders = this.getDimensionIds(dataset);
        for (const header of nonMetricHeaders) {
          const categoryId = row[header];
          row[header + LABEL_ID_SUFFIX] = dataset.Dimension(header)?.Category(categoryId)?.label ?? null;
        }
      }

      row[OBS_HEADER_ID] = table[i][obsHeaderIndex!];
      rows.push(row);
    }
    return rows;
  }

  private getRowsWithMeasuresAsColumns(
    dataset: JsonStatDataset,
    dataProcessingOptions: IndicatorProcessingOptions,
  ): DataRow[] {
    // datasets (in eDatos) only have one dimension measure
    const metricDimension = dataset.role?.metric[0];
    if (!metricDimension) {
      throw new Error("no metric dimension in dataset");
    }
    const table = dataset.toTable({ by: metricDimension, type: "arrobj", content: "id" });

    if (dataProcessingOptions.showLabels) {
      const nonMetricHeaders = this.getDimensionIds(dataset, false);
      return table.map((row) => {
        for (const header of nonMetricHeaders) {
          const categoryId = row[header];
          row[header + LABEL_ID_SUFFIX] = dataset.Dimension(header)?.Category(categoryId)?.label ?? null;
        }
        return row;
      });
    } else {
      return table;
    }
  }

  private getDimensionIds(dataset: JsonStatDataset, includeMetric = true) {
    if (!dataset.role) {
      throw new Error("dataset role is not present");
    }
    return [
      ...(dataset.role.geo || []),
      ...(dataset.role.classification || []),
      ...(dataset.role.time || []),
      ...((includeMetric && dataset.role.metric) || []),
    ];
  }

  private getStarModel(dataset: JsonStatDataset, dataProcessingOptions: IndicatorProcessingOptions): DataTable[] {
    const tables: DataTable[] = [];
    let index = 1;
    for (const dimensionId of dataset.id!) {
      const dimension = dataset.Dimension(dimensionId);

      if (dataProcessingOptions.measuresAsColumns && dimension?.role === "metric") {
        continue;
      }

      const columns = [
        {
          id: dimensionId,
          alias: dimension?.label ?? "",
          columnRole: ColumnRole.Dimension,
          dataType: DataType.String,
        },
      ];
      if (dataProcessingOptions.showLabels) {
        columns.push({
          id: dimensionId + LABEL_ID_SUFFIX,
          alias: dimension?.label ? dimension.label + LABEL_ALIAS_SUFFIX : "",
          columnRole: ColumnRole.Dimension,
          dataType: DataType.String,
        });
      }

      const rows =
        dimension?.id.map((catId) => {
          const row: { [p: string]: Value } = {
            [dimensionId]: catId,
          };
          if (dataProcessingOptions.showLabels) {
            row[dimensionId + LABEL_ID_SUFFIX] = dataset.Dimension(dimensionId)?.Category(catId)?.label ?? null;
          }
          return row;
        }) ?? [];

      const table: DataTable = {
        columns,
        id: dimensionId,
        name: dimension?.label != null ? `${this.getFormattedTableIndex(index)} ${dimension.label}` : "",
        properties: {},
        rows,
      };

      tables.push(table);
      index++;
    }

    return tables;
  }

  private getFormattedTableIndex(index: number): string {
    return index < 10 ? `0${index}` : index.toString();
  }

  private getRecodeDatesHeader(): ColumnHeader {
    return {
      id: "RECODED_DATE",
      alias: "Periodo recalculado",
      columnRole: ColumnRole.Dimension,
      dataType: DataType.Date,
    };
  }

  private getRecodeDatesRows(dataset: JsonStatDataset, rows: DataRow[]): DataRow[] {
    if (!dataset.role?.time) {
      throw new Error("dataset has no time dimension");
    }

    const temporalDimIds = dataset.role.time;
    for (const row of rows) {
      for (const temporalDimId of temporalDimIds) {
        const temporalValue = row[temporalDimId];
        row["RECODED_DATE"] = calculateDateSdmx(temporalValue);
      }
    }

    return rows;
  }

  private getGranularityColumns(dataProcessingOptions: IndicatorProcessingOptions): ColumnHeader[] {
    const columns = [
      {
        id: "GEOGRAPHICAL_GRANULARITY",
        alias: "Granularidad geográfica",
        columnRole: ColumnRole.Dimension,
        dataType: DataType.String,
      },
      {
        id: "TIME_GRANULARITY",
        alias: "Granularidad temporal",
        columnRole: ColumnRole.Dimension,
        dataType: DataType.String,
      },
    ];

    if (dataProcessingOptions.showLabels) {
      columns.push(
        {
          id: "GEOGRAPHICAL_GRANULARITY_LABEL",
          alias: "Granularidad geográfica (etiqueta)",
          columnRole: ColumnRole.Dimension,
          dataType: DataType.String,
        },
        {
          id: "TIME_GRANULARITY_LABEL",
          alias: "Granularidad temporal (etiqueta)",
          columnRole: ColumnRole.Dimension,
          dataType: DataType.String,
        },
      );
    }

    return columns;
  }

  private getGranularityRows(
    metadata: EdatosIndicatorMetadata,
    rows: DataRow[],
    dataProcessingOptions: IndicatorProcessingOptions,
  ) {
    const geographicalGranularities = metadata.dimension.GEOGRAPHICAL.representation.reduce((obj, rep) => {
      obj[rep.code] = rep.granularityCode;
      return obj;
    }, {});

    const temporalGranularities = metadata.dimension.TIME.representation.reduce((obj, rep) => {
      obj[rep.code] = rep.granularityCode;
      return obj;
    }, {});

    const geographicalGranularitiesTitles = metadata.dimension.GEOGRAPHICAL.granularity.reduce((obj, granularity) => {
      obj[granularity.code] = granularity.title;
      return obj;
    }, {});

    const temporalGranularitiesTitles = metadata.dimension.TIME.granularity.reduce((obj, granularity) => {
      obj[granularity.code] = granularity.title;
      return obj;
    }, {});

    log(temporalGranularitiesTitles);
    for (const row of rows) {
      const geoValue = row["GEOGRAPHICAL"];
      const timeValue = row["TIME"];

      if (typeof geoValue === "string") {
        row["GEOGRAPHICAL_GRANULARITY"] = geographicalGranularities[geoValue];
        if (dataProcessingOptions.showLabels) {
          row["GEOGRAPHICAL_GRANULARITY_LABEL"] = getLocalisedString(
            geographicalGranularitiesTitles[geographicalGranularities[geoValue]],
          );
        }
      }

      if (typeof timeValue === "string") {
        row["TIME_GRANULARITY"] = temporalGranularities[timeValue];
        if (dataProcessingOptions.showLabels) {
          row["TIME_GRANULARITY_LABEL"] = getLocalisedString(
            temporalGranularitiesTitles[temporalGranularities[timeValue]],
          );

          log(timeValue);
          log(temporalGranularities[timeValue]);
          log(temporalGranularitiesTitles[temporalGranularities[timeValue]]);
        }
      }
    }
    return rows;
  }
}
