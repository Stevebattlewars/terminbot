import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lumivon: {
          50: "#eef7ff",
          100: "#d9edff",
          500: "#3b82f6",
          600: "#2563eb",
          900: "#0f172a",
        },
      },
      boxShadow: {
        glow: "0 0 80px rgba(37, 99, 235, 0.18)",
      },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};

export default config;
