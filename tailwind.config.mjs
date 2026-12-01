/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#1d4ed8',
          dark: '#0f172a',
          secondary: '#1e3a8a',
          accent: '#25d366',
          light: '#ffffff',
        }
      }
    },
  },
  plugins: [],
};
