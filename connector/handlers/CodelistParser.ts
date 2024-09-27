// prettier-ignore
import {
  AsyncParser,
  type ColumnHeader,
  ColumnRole,
  type DataContainer, DataContainerBuilder,
  type DataRow,
  DataType,
  type ParseOptions,
} from '@tableau/taco-toolkit/handlers'

import { Codes } from "@handlers/types/edatos-api";
import { type CodelistFetcherResult, CodelistProcessingOptions } from "@handlers/types/handlers";
import { getLocalisedString } from "@handlers/utils/utils";

/**
 * Codelists only contain one table with three columns referring to the codes: code
 * (aka id in the API) name, and parent.
 */
export default class CodelistParser extends AsyncParser<CodelistFetcherResult> {
  async parse(fetchResult: CodelistFetcherResult, parseOptions: ParseOptions): Promise<DataContainer> {
    const containerBuilder = AsyncParser.createContainerBuilder(parseOptions.dataContainer);
    const { tableBuilder } = containerBuilder.getTable(fetchResult.tableName);
    const rows = this.getRows(fetchResult.codes, fetchResult.dataProcessingOptions);

    tableBuilder.addColumnHeaders(
      this.getColumnHeaders(fetchResult.dataProcessingOptions, this.extractAvailableLanguages(fetchResult.codes)),
    );
    tableBuilder.addRows(rows);

    if (fetchResult.dataProcessingOptions.recode) {
      this.addRecodeTables(containerBuilder, fetchResult);
    }

    return containerBuilder.getDataContainer();
  }

  getColumnHeaders(dataProcessingOptions: CodelistProcessingOptions, langs: string[]): ColumnHeader[] {
    const columns = [
      { id: "origin_code", dataType: DataType.String, columnRole: ColumnRole.Dimension, alias: "Código origen" }, // TODO: i18n?
      { id: "origin_parent", dataType: DataType.String, columnRole: ColumnRole.Dimension, alias: "Padre origen" },
    ];
    if (dataProcessingOptions.showLabels) {
      for (const lang of langs) {
        columns.push({
          id: `origin_name_${lang}`,
          dataType: DataType.String,
          columnRole: ColumnRole.Dimension,
          alias: `Nombre origen (${lang})`,
        });
      }
    } else {
      columns.push({
        id: "origin_name",
        dataType: DataType.String,
        columnRole: ColumnRole.Dimension,
        alias: "Nombre origen",
      });
    }
    return columns;
  }

  getRecodeColumnHeaders(dataProcessingOptions: CodelistProcessingOptions, langs: string[]): ColumnHeader[] {
    const columns = [
      { id: "recode_code", dataType: DataType.String, columnRole: ColumnRole.Dimension, alias: "Código recodificado" }, // TODO: i18n?
      { id: "recode_parent", dataType: DataType.String, columnRole: ColumnRole.Dimension, alias: "Padre recodificado" },
    ];
    if (dataProcessingOptions.showLabels) {
      for (const lang of langs) {
        columns.push({
          id: `recode_name_${lang}`,
          dataType: DataType.String,
          columnRole: ColumnRole.Dimension,
          alias: `Nombre recodificado (${lang})`,
        });
      }
    } else {
      columns.push({
        id: "recode_name",
        dataType: DataType.String,
        columnRole: ColumnRole.Dimension,
        alias: "Nombre recodificado",
      });
    }
    return columns;
  }

  getIntersectionColumnHeaders() {
    return [
      { id: "origin_code", alias: "Código origen", dataType: DataType.String, columnRole: ColumnRole.Dimension },
      { id: "recode_code", alias: "Código recodificado", dataType: DataType.String, columnRole: ColumnRole.Dimension },
    ];
  }

  getRows(codes: Codes, dataProcessingOptions: CodelistProcessingOptions): DataRow[] {
    const rows: DataRow[] = [];
    for (const code of codes.code) {
      const row = {
        origin_code: code.id,
        origin_parent: code.parent ? code.parent.substring(code.parent.lastIndexOf(".") + 1) : null,
      };
      if (dataProcessingOptions.showLabels) {
        for (const text of code.name.text) {
          row[`origin_name_${text.lang}`] = text.value ?? null;
        }
      } else {
        row["origin_name"] = getLocalisedString(code.name, "es") ?? null;
      }
      rows.push(row);
    }
    return rows;
  }

  getRecodeRows(codes: Codes, dataProcessingOptions: CodelistProcessingOptions): DataRow[] {
    const rows: DataRow[] = [];
    for (const code of codes.code) {
      const row = {
        recode_code: code.id,
        recode_parent: code.parent ? code.parent.substring(code.parent.lastIndexOf(".") + 1) : null,
      };
      if (dataProcessingOptions.showLabels) {
        for (const text of code.name.text) {
          row[`recode_name_${text.lang}`] = text.value ?? null;
        }
      } else {
        row["recode_name"] = getLocalisedString(code.name, "es") ?? null;
      }
      rows.push(row);
    }
    return rows;
  }

  private addRecodeTables(containerBuilder: DataContainerBuilder, fetchResult: CodelistFetcherResult) {
    const { dataProcessingOptions, tableName, recodeTableName, recodeCodes } = fetchResult;

    if (!recodeCodes || !recodeTableName) {
      throw Error("cannot parse recode table without data");
    }

    const { tableBuilder: secondCodelist } = containerBuilder.getTable(recodeTableName);
    secondCodelist.addColumnHeaders(
      this.getRecodeColumnHeaders(dataProcessingOptions, this.extractAvailableLanguages(recodeCodes)),
    );
    secondCodelist.addRows(this.getRecodeRows(recodeCodes, dataProcessingOptions));

    const { tableBuilder: intersection } = containerBuilder.getTable(`Intersección: ${tableName}`);
    intersection.addColumnHeaders(this.getIntersectionColumnHeaders());
    intersection.addRows(this.getIntersectionRows(fetchResult));
  }

  private getIntersectionRows(fetchResult: CodelistFetcherResult): DataRow[] {
    const rows: DataRow[] = [];
    for (let i = 0; i < fetchResult.codes.code.length; i++) {
      const code = fetchResult.codes.code[i];
      const recodeCode = fetchResult.recodeCodes?.code.find(
        (recCode) => recCode.variableElement?.id === code.variableElement?.id,
      );
      rows.push({
        origin_code: code.id,
        recode_code: recodeCode?.id ?? null,
      });
    }
    return rows;
  }

  extractAvailableLanguages(codes: Codes): string[] {
    return codes.code?.[0].name.text.map((text) => text.lang) || [];
  }
}
