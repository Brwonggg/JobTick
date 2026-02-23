import type { Config } from 'tailwindcss'

const config: Config = {
    content: [
        './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
        './src/components/**/*.{js,ts,jsx,tsx,mdx}',
        './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#F9FAFB',
                },
                accent: {
                    DEFAULT: '#8A8DFF',
                },
                textPrimary: {
                    DEFAULT: '#2E2E2E',
                    light: '#C5C5C5'
                }
            },
            fontFamily: {
                sans: ['Inter', '"SF Pro Display"', '"Helvetica Neue"', 'sans-serif'],
            },
            boxShadow: {
                'glass-card': '0 8px 32px rgba(0, 0, 0, 0.04)',
                'glass-panel': '0 4px 16px rgba(0, 0, 0, 0.02)',
            },
        },
    },
    plugins: [],
}

export default config;
