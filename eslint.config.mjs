import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const fsdPublicApi = {
  patterns: [
    {
      group: ["@/entities/*/**", "@/features/*/**", "@/widgets/*/**"],
      message: "Import the slice public API (index.ts), not internals.",
    },
  ],
};

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: ["app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", fsdPublicApi],
    },
  },
  {
    files: ["entities/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          ...fsdPublicApi.patterns,
          {
            group: ["@/features/*", "@/widgets/*", "@/app/*"],
            message: "entities cannot import upper FSD layers.",
          },
        ],
      }],
    },
  },
  {
    files: ["shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          {
            group: ["@/entities/*", "@/features/*", "@/widgets/*", "@/app/*"],
            message: "shared cannot import upper FSD layers.",
          },
        ],
      }],
    },
  },
  {
    files: ["features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          ...fsdPublicApi.patterns,
          {
            group: ["@/widgets/*", "@/app/*"],
            message: "features cannot import widgets or app.",
          },
        ],
      }],
    },
  },
  {
    files: ["widgets/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          ...fsdPublicApi.patterns,
          {
            group: ["@/app/*"],
            message: "widgets cannot import app.",
          },
        ],
      }],
    },
  },
  {
    rules: {
      "no-tabs": "error",
      "no-mixed-spaces-and-tabs": "error",
      "no-trailing-spaces": "error",
      "eol-last": "error",
      "no-multiple-empty-lines": ["error", { "max": 1, "maxEOF": 1 }],
      "object-curly-spacing": ["error", "always"],
      "array-bracket-spacing": ["error", "never"],
      "comma-spacing": ["error", { "before": false, "after": true }],
      "semi-spacing": ["error", { "before": false, "after": true }],
      "space-before-blocks": ["error", "always"],
      "space-before-function-paren": ["error", {
        "anonymous": "always",
        "named": "never",
        "asyncArrow": "always"
      }],
      "keyword-spacing": ["error", { "before": true, "after": true }],
      "arrow-spacing": ["error", { "before": true, "after": true }]
    }
  }
];

export default eslintConfig;
