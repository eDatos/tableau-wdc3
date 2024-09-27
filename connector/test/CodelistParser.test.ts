import { describe, expect, it } from "@jest/globals";
import { DataRow } from "@tableau/taco-toolkit/handlers";

import CodelistParser from "@handlers/CodelistParser";

import codelistFetcherResult1 from "./assets/codelistFetcherResult1";
import CodelistFetcherResult1 from "./assets/codelistFetcherResult1";

describe("Codelist Parser", () => {
  const codelistParser = new CodelistParser();

  describe("headers", () => {
    const columnHeaders = codelistParser.getColumnHeaders(
      CodelistFetcherResult1.dataProcessingOptions,
      codelistParser.extractAvailableLanguages(codelistFetcherResult1.codes),
    );

    it("should return basic column headers", () => {
      expect(columnHeaders).toBeTruthy();
    });

    it("should contain three headers", () => {
      expect(columnHeaders.length).toBe(3);
    });

    it("should contain objects with id, dataType, columnRole and alias", () => {
      for (const header of columnHeaders) {
        expect(header).toHaveProperty("id");
        expect(header).toHaveProperty("dataType");
        expect(header).toHaveProperty("columnRole");
        expect(header).toHaveProperty("alias");
      }
    });
  });

  describe("rows", () => {
    const dataRows: DataRow[] = codelistParser.getRows(
      codelistFetcherResult1.codes,
      codelistFetcherResult1.dataProcessingOptions,
    );

    it("should return an array of rows parsed into DataRow format", () => {
      expect(dataRows).toStrictEqual([
        {
          origin_code: "CABILDO",
          origin_name: "Cabildos insulares",
          origin_parent: null,
        },
        {
          origin_code: "CONGRESO",
          origin_name: "Elecciones a cortes generales (Congreso)",
          origin_parent: null,
        },
        {
          origin_code: "MUNICIPALES",
          origin_name: "Municipales",
          origin_parent: null,
        },
      ]);
    });
  });
});
