import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTypescript,
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      // Generado por Next.js: contiene un triple-slash reference válido.
      "next-env.d.ts",
      "entregable/**",
      "software II/**",
      "prisma/**",
    ],
  },
];

export default eslintConfig;
