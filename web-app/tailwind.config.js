/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0D131F",
        sea: "#151D2A",
        surface: "#1B2538",
        borderSea: "#2C3B57",
        gold: "#FFB703",
        goldLight: "#FFD166",
        crimson: "#EF233C",
        emeraldWin: "#06D6A0",
      },
    },
  },
  plugins: [],
};
