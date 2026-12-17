/** @type {import('prettier').Config & import('prettier-plugin-tailwindcss').PluginOptions} */
export default {
  printWidth: 100,
  singleQuote: true,
  trailingComma: 'all',
  plugins: ['prettier-plugin-tailwindcss'],
  tailwindStylesheet: './src/styles/globals.css',
  tailwindFunctions: ['cn', 'cva'],
  // Keeps wide tables compact, so that a change in one row does not touch all the others.
  overrides: [{ files: '*.md', options: { proseWrap: 'never' } }],
};
