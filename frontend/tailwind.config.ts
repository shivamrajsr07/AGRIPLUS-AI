import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        field: "#0f5132",
        leaf: "#2e7d32",
        soil: "#7a4f2a",
        sun: "#f7b32b",
        water: "#168aad",
        coral: "#e76f51",
      },
      boxShadow: {
        soft: "0 16px 45px rgba(12, 33, 24, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
