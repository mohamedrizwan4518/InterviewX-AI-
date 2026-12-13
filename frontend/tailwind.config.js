/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#050811",
          900: "#090E1A",
          850: "#0D1526",
          800: "#111C33",
          700: "#1A2947",
        },
        charcoal: {
          900: "#12151C",
          800: "#1A1F2B",
          700: "#262D3D",
        },
        brand: {
          500: "#2563EB",
          400: "#3B82F6",
          300: "#60A5FA",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};
