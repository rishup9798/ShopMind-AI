/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#F7F8FA",
        surface: "#FFFFFF",
        "text-primary": "#17212B",
        "text-secondary": "#687586",
        navy: "#142B3B",
        green: { DEFAULT: "#277C61", light: "#E8F5F0" },
        border: "#E5E9EE",
        warning: { DEFAULT: "#D99A35", light: "#FEF3DC" },
        error: { DEFAULT: "#C65C5C", light: "#FCEAEA" },
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      boxShadow: {
        sm: "0 1px 2px rgba(23, 33, 43, 0.06)",
        DEFAULT: "0 1px 3px rgba(23, 33, 43, 0.08), 0 1px 2px rgba(23, 33, 43, 0.04)",
        md: "0 4px 6px rgba(23, 33, 43, 0.07), 0 2px 4px rgba(23, 33, 43, 0.04)",
        lg: "0 10px 15px rgba(23, 33, 43, 0.08), 0 4px 6px rgba(23, 33, 43, 0.04)",
      },
    },
  },
  plugins: [],
}
