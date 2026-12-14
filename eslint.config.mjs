import js from '@eslint/js'
import globals from 'globals'

const lines = { skipBlankLines: true, skipComments: true }

export default [
  // The self-contained distribution is compared byte-for-byte to a fresh build by npm run lint.
  { ignores: ['skills/view-tree-3d/assets/view-tree-3d.js', 'test-results/**'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { ecmaVersion: 2022 },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' },
    rules: {
      'max-lines': ['error', { max: 300, ...lines }],
      'max-lines-per-function': ['error', { max: 60, ...lines, IIFEs: true }],
      complexity: ['error', 12],
      'max-depth': ['error', 4],
      'max-params': ['error', 5],
      'eqeqeq': ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-throw-literal': 'error',
      'no-empty': 'error',
      'no-return-assign': ['error', 'except-parens'],
      'no-self-compare': 'error',
      'no-unneeded-ternary': 'error',
      'no-useless-return': 'error',
    },
  },
  {
    files: ['src/**/*.{js,mjs}', 'examples/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['src/index.mjs'],
    languageOptions: { globals: { module: 'readonly' } },
  },
  {
    files: ['scripts/**/*.mjs', 'skills/**/scripts/**/*.mjs'],
    languageOptions: { globals: globals.nodeBuiltin },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    files: ['test/**/*.cjs', '.agents/skills/**/scripts/**/*.cjs'],
    languageOptions: { globals: globals.browser },
  },
]
