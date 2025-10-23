import eslint from "@eslint/js";
import { configs as ReactQueryConfigs, rules as ReactQueryRules } from "@tanstack/eslint-plugin-query";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unusedImports from "eslint-plugin-unused-imports";
import tseslint from "typescript-eslint";

import handlerImports from "./custom-eslint-plugins/handler-imports.mjs";

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: {
      "simple-import-sort": simpleImportSort,
    },
    rules: {
      "simple-import-sort/imports": [
        "warn",
        {
          groups: [
            ["^\\u0000"],
            ["^node:.*"],
            ["^react", "^@?\\w"],
            ["^(@chakra-ui)(/.*|$)"],
            ["@handlers.*"],
            ["@app.*", "^\\.(\\.)+?/"],
          ],
        },
      ],
      "simple-import-sort/exports": "warn",
    },
  },
  {
    plugins: {
      "unused-imports": unusedImports,
    },
    rules: {
      "no-unused-vars": "off",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "warn",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    rules: {
      "padding-line-between-statements": [
        "warn",
        { blankLine: "always", prev: "import", next: "*" },
        { blankLine: "any", prev: "import", next: "import" },
      ],
    },
  },

  {
    plugins: {
      "@tanstack/eslint-plugin-query": { rules: ReactQueryRules, configs: ReactQueryConfigs },
    },
    rules: {
      "@tanstack/eslint-plugin-query/exhaustive-deps": "error",
      "@tanstack/eslint-plugin-query/no-rest-destructuring": "warn",
      "@tanstack/eslint-plugin-query/stable-query-client": "error",
    },
  },
  {
    files: ["handlers/*Parser.ts", "handlers/*Fetcher.ts"],
    plugins: {
      "handler-imports": handlerImports,
    },
    rules: {
      "handler-imports/fix-handler-imports": "warn",
    },
  },
  {
    files: ["scripts/**/*.mjs", "scripts/**/*.js"],
    languageOptions: {
      globals: {
        console: "readonly",
        process: "readonly",
        __dirname: "readonly",
        __filename: "readonly",
      },
    },
  },
);
