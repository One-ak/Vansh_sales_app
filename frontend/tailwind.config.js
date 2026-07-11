/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eefdf9",
          100: "#c6f7ee",
          200: "#8feee0",
          500: "#0f9f8f",
          600: "#0f766e",
          700: "#115e59",
          900: "#103f3b"
        },
        ink: {
          900: "#101828"
        }
      },
      boxShadow: {
        panel: "0 12px 40px rgba(15, 23, 42, 0.08)"
      }
    }
  },
  plugins: []
};
