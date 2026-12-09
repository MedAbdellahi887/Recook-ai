const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), surface: v("surface"), sunken: v("sunken"), line: v("line"),
        ink: v("ink"), muted: v("muted"),
        accent: { DEFAULT: v("accent"), hover: v("accent-hover"), fg: v("accent-fg"), soft: v("accent-soft"), ink: v("accent-ink") },
        success: v("success"),
        danger: { DEFAULT: v("danger"), hover: v("danger-hover"), fg: v("danger-fg"), soft: v("danger-soft") },
        inverse: { DEFAULT: v("inverse"), fg: v("inverse-fg") },
      },
      borderRadius: { sm: "var(--radius-sm)", md: "var(--radius-md)", lg: "var(--radius-lg)" },
      transitionDuration: { fast: "var(--dur-fast)", base: "var(--dur-base)" },
      transitionTimingFunction: { out: "var(--ease-out)" },
      fontFamily: { sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"], display: ["Fraunces", "Georgia", "serif"] },
      boxShadow: { pop: "0 12px 32px -12px rgb(var(--c-ink) / 0.25)" },
    },
  },
};
