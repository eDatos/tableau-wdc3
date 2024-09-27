import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx,html}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
    },
    extend: {
      colors: {
        darkblue: {
          100: "var(--edatos-color-dark-blue-100)",
          50: "var(--edatos-color-dark-blue-50)",
          25: "var(--edatos-color-dark-blue-25)",
          10: "var(--edatos-color-dark-blue-10)",
          5: "var(--edatos-color-dark-blue-5)",
        },
        lightblue: {
          100: "var(--edatos-color-light-blue-100)",
          50: "var(--edatos-color-light-blue-50)",
          25: "var(--edatos-color-light-blue-25)",
          10: "var(--edatos-color-light-blue-10)",
          5: "var(--edatos-color-light-blue-5)",
        },
        purple: {
          100: "var(--edatos-color-purple-100)",
          50: "var(--edatos-color-purple-50)",
          25: "var(--edatos-color-purple-25)",
        },
        green: {
          100: "var(--edatos-color-green-100)",
          50: "var(--edatos-color-green-50)",
          25: "var(--edatos-color-green-25)",
        },
        sand: {
          100: "var(--edatos-color-sand-100)",
          50: "var(--edatos-color-sand-50)",
          25: "var(--edatos-color-sand-25)",
        },
        orange: {
          100: "var(--edatos-color-orange-100)",
          50: "var(--edatos-color-orange-50)",
          25: "var(--edatos-color-orange-25)",
        },
        yellow: {
          100: "var(--edatos-color-yellow-100)",
          50: "var(--edatos-color-yellow-50)",
          25: "var(--edatos-color-yellow-25)",
        },
        red: {
          100: "var(--edatos-color-red-100)",
          50: "var(--edatos-color-red-50)",
          25: "var(--edatos-color-red-25)",
        },
        black: {
          100: "var(--edatos-color-black-100)",
        },
        gray: {
          80: "var(--edatos-color-gray-80)",
          60: "var(--edatos-color-gray-60)",
          40: "var(--edatos-color-gray-40)",
          20: "var(--edatos-color-gray-20)",
          5: "var(--edatos-color-gray-5)",
        },
        white: {
          100: "var(--edatos-color-white-100)",
        },

        card: {
          DEFAULT: "var(--edatos-color-white-100)",
          foreground: "var(--edatos-color-white-100)",
        },
      },
      borderRadius: {
        DEFAULT: "var(--edatos-border-radius)",
        md: "calc(var(--edatos-border-radius) + 2px)",
        lg: "calc(var(--edatos-border-radius) + 4px)",
      },
      fontFamily: {
        sans: ["Open Sans", "sans-serif"],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        spinner: {
          "0%": { opacity: "1" },
          to: { opacity: "0.15" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        spinner: "spinner 1.2s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
