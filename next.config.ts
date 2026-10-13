import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Los PDF/DOCX del entregable académico no deben entrar al bundle.
  outputFileTracingExcludes: {
    "*": ["./entregable/**", "./software II/**", "./docs/**", "./storage/**"],
  },
};

export default nextConfig;
