import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50: "#eff8ff", 100: "#dbeefe", 500: "#1686c8", 600: "#0873b3", 700: "#075d91", 900: "#0d2c45" },
        support: "#0d2c45",
        accent: "#14b8a6"
      },
      boxShadow: { soft: "0 12px 40px rgba(15, 42, 65, .08)" }
    }
  },
  plugins: []
};

export default config;