import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'], theme: { extend: { colors: { ink: '#1E2825', muted: '#748078', paper: '#F8F7F3', forest: '#245447', mint: '#E8F0E9', gold: '#D8A84E', line: '#E8E7E1' }, fontFamily: { sans: ['Arial', 'sans-serif'] } } }, plugins: [] };
export default config;
