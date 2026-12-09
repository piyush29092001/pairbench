/** @type {import('tailwindcss').Config} */
export default {
  content: [ "./index.html", "./src/**/*.{js,ts,jsx,tsx}" ],
  theme: {
    extend: {
      fontFamily: {
        sans: [ '"IBM Plex Sans"', 'system-ui', 'sans-serif' ],
        mono: [ '"JetBrains Mono"', 'ui-monospace', 'monospace' ],
      },
      colors: {
        // Light app surfaces
        paper: '#F4F2ED',
        card: '#FFFFFF',
        line: '#E3DFD6',
        ink: '#1C1B18',
        muted: '#6E6A61',
        // Accent: warm vermilion
        brand: { DEFAULT: '#D9481C', hover: '#BF3D14', soft: '#FBE9E1' },
        // Workspace (dark) surfaces
        night: { DEFAULT: '#161513', panel: '#1E1D1A', raise: '#27251F', line: '#33302A', text: '#E8E4DA', dim: '#8F897C' },
        mint: '#5FB38A',
      },
      borderRadius: { md: '6px' },
    },
  },
  plugins: [],
}
