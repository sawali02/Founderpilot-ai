const tokens = (name, levels) => Object.fromEntries(levels.map(level => [level, `rgb(var(--${name}-${level}) / <alpha-value>)`]));
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        panel: "rgb(var(--panel) / <alpha-value>)",
        slate: tokens("slate", [50,100,200,300,400,500,600,700,800,900]),
        indigo: tokens("indigo", [50,100,200,300,500,600,700,800]),
        emerald: tokens("emerald", [50,200,600,700,800]),
        amber: tokens("amber", [50,200,600,800]),
        red: tokens("red", [50,200,700,800,900]),
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgb(0 0 0 / .09)",
        lift: "0 12px 36px rgb(0 0 0 / .15)",
        glow: "0 8px 24px -6px rgb(111 85 249 / .48)",
      },
    },
  },
};
