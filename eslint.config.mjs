import globals from "globals";

// Lint mínimo: las dos reglas que la auditoría encontró rotas. No impone
// estilo (el proyecto no usa un formateador aparte).
export default [
  {
    files: ["src/**/*.js", "scripts/**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      "no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-useless-assignment": "error",
    },
  },
];
