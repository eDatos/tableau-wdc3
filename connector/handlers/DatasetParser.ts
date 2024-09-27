// prettier-ignore
import {
  ColumnHeader,
  ColumnRole,
  DataContainer,
  DataRow,
  DataTable,
  DataType,
  ParseOptions,
  Parser,
} from '@tableau/taco-toolkit/handlers'
import JSONstat, { type JsonStatDataset, Value } from "jsonstat-toolkit";

import { DatasetFetcherResult, DatasetProcessingOptions } from "@handlers/types/handlers";
import { calculateDateSdmx } from "@handlers/utils/recode-dates-sdmx";

export const OBS_HEADER_ID = "OBSERVACIONES";
const LABEL_ALIAS_SUFFIX = " (etiqueta)";
const LABEL_ID_SUFFIX = "_LABEL";

export default class DatasetParser extends Parser<DatasetFetcherResult> {
  parse(fetcherResult: DatasetFetcherResult, parseOptions: ParseOptions): DataContainer {
    const { dataset, tableName, dataProcessingOptions } = fetcherResult;

    const jsonStatDataset = JSONstat(dataset);
    if (jsonStatDataset.class !== "dataset") {
      throw new Error(`object is not a dataset, class "${jsonStatDataset.class}" detected`);
    }

    const containerBuilder = Parser.createContainerBuilder(parseOptions.dataContainer);
    const { tableBuilder } = containerBuilder.getTable("Cubo: " + tableName);

    tableBuilder.setId("dataset");

    const columnHeaders = this.getColumnHeaders(jsonStatDataset, dataProcessingOptions);
    const rows = this.getRows(jsonStatDataset, dataProcessingOptions);

    tableBuilder.addColumnHeaders(columnHeaders);
    tableBuilder.addRows(rows);

    if (dataProcessingOptions.starModel) {
      containerBuilder.appendTables(this.getStarModel(jsonStatDataset, dataProcessingOptions));
    }

    return containerBuilder.getDataContainer();
  }

  private getColumnHeaders(dataset: JsonStatDataset, dataProcessingOptions: DatasetProcessingOptions): ColumnHeader[] {
    let headers: ColumnHeader[];

    if (dataProcessingOptions.measuresAsColumns) {
      headers = this.getHeadersWithMeasuresAsColumns(dataset, dataProcessingOptions);
    } else {
      headers = this.getHeadersWithObsColumn(dataset, dataProcessingOptions);
    }

    if (dataProcessingOptions.recodeDates) {
      headers.push(this.getRecodeDatesHeader());
    }

    return headers;
  }

  private getRows(dataset: JsonStatDataset, dataProcessingOptions: DatasetProcessingOptions): DataRow[] {
    let rows: DataRow[];

    if (dataProcessingOptions.measuresAsColumns) {
      rows = this.getRowsWithMeasuresAsColumns(dataset, dataProcessingOptions);
    } else {
      rows = this.getRowsWithObsColumn(dataset, dataProcessingOptions);
    }

    if (dataProcessingOptions.recodeDates) {
      rows = this.getRecodeDatesRows(dataset, rows);
    }

    return rows;
  }

  private getHeadersWithObsColumn(dataset: JsonStatDataset, dataProcessingOptions: DatasetProcessingOptions) {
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

  private getHeadersWithMeasuresAsColumns(dataset: JsonStatDataset, dataProcessingOptions: DatasetProcessingOptions) {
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

  private getRowsWithObsColumn(dataset: JsonStatDataset, dataProcessingOptions: DatasetProcessingOptions): DataRow[] {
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
    dataProcessingOptions: DatasetProcessingOptions,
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

  private getStarModel(dataset: JsonStatDataset, dataProcessingOptions: DatasetProcessingOptions): DataTable[] {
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
}
