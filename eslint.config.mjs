import { FlatCompat } from "@eslint/eslintrc";
import tsParser from "@typescript-eslint/parser";

// ZEM Labs ESLint config (flat config, ESLint 9).
// The Next.js recommended config ships in legacy .eslintrc format, so we
// bridge it with FlatCompat and add the TypeScript parser so that `interface`,
// generics and type casts in .ts files parse correctly.
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

export default [
  {
    files: ["**/*.{js,mjs,cjs,jsx,ts,tsx}"],
    ignores: [".next/**", "node_modules/**", "storage/**", ".qa/**", "prisma/dev.db"],
  },
  ...compat.extends("next/core-web-vitals"),
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
      },
    },
  },
  {
    files: ["**/*.{js,mjs,cjs,jsx,ts,tsx}"],
    rules: {
      "no-console": "warn",
      "no-debugger": "warn",
      "@next/next/no-img-element": "off",
    },
  },
];