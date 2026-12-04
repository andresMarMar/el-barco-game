/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cinzel"', "Georgia", "Cambria", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        abyss: "#070B13",
        navy: "#0B1220",
        sea: "#111A2B",
        deck: "#162136",
        surface: "#1B2840",
        borderSea: "#283956",
        gold: "#FFB703",
        goldLight: "#FFD166",
        amberGlow: "#F59E0B",
        parchment: "#FCF6E3",
        crimson: "#EF233C",
        crimsonDeep: "#9F1239",
        emeraldWin: "#06D6A0",
      },
    },
  },
  plugins: [],
};
