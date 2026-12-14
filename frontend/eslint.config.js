import js from "@eslint/js";
import hooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import ts from "typescript-eslint";

/** Folders may only import from folders below them: app > features > components > ui > lib. */
const ban = (group, message) => ({
  "no-restricted-imports": ["error", { patterns: [{ group, message }] }],
});

const token = "Use a token from styles/tokens.css, not a raw value.";
const rawValue = String.raw`/#[0-9a-fA-F]{3,8}\b|\[[^\]]*\d(px|rem|em|ms)\b/`;

export default defineConfig(
  globalIgnores(["dist", "playwright-report", "src/lib/api/types", "test-results"]),
  js.configs.recommended,
  ts.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
    },
  },
  { files: ["*.js"], extends: [ts.configs.disableTypeChecked] },
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [hooks.configs.flat.recommended],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: `Literal[value=${rawValue}]`, message: token },
        { selector: `TemplateElement[value.raw=${rawValue}]`, message: token },
      ],
    },
  },
  {
    files: ["src/features/**"],
    rules: ban(
      ["@/features/*", "@/app/*", "../../*"],
      "Features import from ui/, components/ and lib/, never from another feature.",
    ),
  },
  {
    files: ["src/components/**"],
    rules: ban(["@/features/*", "@/app/*"], "Shared components cannot depend on a feature."),
  },
  {
    files: ["src/components/ui/**"],
    rules: ban(
      ["@/features/*", "@/app/*", "@/components/*", "!@/components/ui"],
      "Primitives import only from ui/ and lib/.",
    ),
  },
  {
    files: ["src/lib/**"],
    rules: ban(["@/features/*", "@/app/*", "@/components/*"], "lib/ cannot depend on UI."),
  },
);
