const fixHandlerImports = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Enforce Tableau WDC handlers imports to use single quotes and no semicolon, to prevent a bug in parsing.",
    },
    fixable: "code",
    schema: [],
  },
  create(context) {
    return {
      "ImportDeclaration:exit"(node) {
        const sourceValue = node.source.raw;
        const lastToken = context.getLastToken(node);
        if (node.type === "ImportDeclaration" && sourceValue.includes("@tableau/taco-toolkit")) {
          if (lastToken.value === ";") {
            context.report({
              node,
              message: "Don't use semicolon in import statements in handlers folder.",
              fix(fixer) {
                return fixer.remove(lastToken);
              },
            });
          }
          if (sourceValue.includes("\"")) {
            context.report({
              node,
              message: "Don't use double quotes in import statements in handlers folder.",
              fix(fixer) {
                const range = [node.source.range[0], node.source.range[1]];
                return fixer.replaceTextRange(range, sourceValue.replaceAll("\"", "'"));
              },
            });
          }
          const commentsBefore = context.getCommentsBefore(node);
          const lastComment = commentsBefore[commentsBefore.length - 1];
          const hasPrettierIgnore = lastComment && lastComment.value.trim() === "prettier-ignore";
          if (!hasPrettierIgnore) {
            context.report({
              node,
              message: "Add prettier-ignore comment to prevent Prettier from removing fixes.",
              fix(fixer) {
                return fixer.insertTextBefore(node, "// prettier-ignore\n");
              },
            });
          }
        }
      },
    };
  },
};

const plugin = {
  rules: {
    "fix-handler-imports": fixHandlerImports,
  },
};
export default plugin;
