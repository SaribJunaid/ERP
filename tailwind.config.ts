import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#06141B",
        navy: "#11212D",
        slate: { DEFAULT: "#253745", 50: "#F5F7F7", 100: "#ECEFEF", 150: "#E3E7E7" },
        steel: "#4A5C6A",
        silver: "#9BA8AB",
        offwhite: "#CCD0CF",
        canvas: "#F3F5F5",
        accent: { DEFAULT: "#1F9D6B", soft: "#E6F4EE", dark: "#157A52" },
        wa: { bg: "#EFEAE2", out: "#D9FDD3", green: "#25D366" },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(6,20,27,0.04), 0 1px 3px rgba(6,20,27,0.06)",
        pop: "0 10px 30px -10px rgba(6,20,27,0.25), 0 4px 10px -4px rgba(6,20,27,0.1)",
      },
      borderRadius: { xl: "0.75rem", "2xl": "1rem" },
      keyframes: {
        fadeIn: { from: { opacity: "0", transform: "translateY(4px)" }, to: { opacity: "1", transform: "none" } },
        slideIn: { from: { transform: "translateX(100%)" }, to: { transform: "none" } },
        blink: { "0%,80%,100%": { opacity: "0.2" }, "40%": { opacity: "1" } },
      },
      animation: {
        fadeIn: "fadeIn .25s ease-out both",
        slideIn: "slideIn .3s cubic-bezier(.2,.8,.2,1) both",
        blink: "blink 1.4s infinite both",
      },
    },
  },
  plugins: [],
};
export default config;
