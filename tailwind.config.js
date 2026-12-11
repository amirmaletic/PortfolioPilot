/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      colors: {
        ink: { DEFAULT: "#16212e", soft: "#4a5869", faint: "#8a96a5" },
        brand: { DEFAULT: "#1f5eff", soft: "#e8efff", dark: "#1546c4" },
        ok: { DEFAULT: "#17915a", soft: "#e3f5ec" },
        warn: { DEFAULT: "#c77700", soft: "#fff3dd" },
        bad: { DEFAULT: "#d23a3a", soft: "#fde8e8" },
      },
    },
  },
  plugins: [],
};
