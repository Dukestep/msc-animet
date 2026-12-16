/**
 * .eslint.js
 *
 * ESLint configuration file.
 */

// The rules of eslint-config-vuetify, without that preset itself: it
// extends @vue/eslint-config-typescript, which needs TypeScript installed
// although the project is plain JavaScript. Its formatting rules are left
// out, as Prettier decides formatting.
module.exports = {
  root: true,
  env: {
    node: true,
  },
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  extends: [
    'plugin:vue/vue3-recommended',
    'standard',
    './.eslintrc-auto-import.json',
    // Last, so Prettier alone decides formatting.
    'prettier',
  ],
  rules: {
    'no-var': 'error',
    complexity: ['error', 32],
    'no-console': 'off',
    // allow debugger during development
    'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'off',
    'no-return-assign': 'off',
    'no-unused-vars': 'error',
    'no-empty': 'error',
    'no-return-await': 'warn',
    'object-shorthand': ['error', 'always'],
    'prefer-const': [
      'error',
      {
        destructuring: 'all',
        ignoreReadBeforeAssign: true,
      },
    ],
    'no-prototype-builtins': 'off',
    'no-void': 'off',
    'no-case-declarations': 'off',
    'sort-imports': [
      'warn',
      {
        ignoreDeclarationSort: true,
        ignoreCase: true,
      },
    ],
    'vue/require-default-prop': 'off',
    'vue/require-prop-types': 'off',
    'vue/one-component-per-file': 'off',
    'vue/custom-event-name-casing': [
      'error',
      { ignores: ['/^[a-z]+(?:-[a-z]+)*:[a-z]+(?:-[a-z]+)*$/u'] },
    ],
    'vue/attributes-order': ['error', { alphabetical: true }],
    'vue/multi-word-component-names': 'off',
  },
  overrides: [
    {
      files: '**/*.vue',
      rules: {
        // This rule doesn't allow empty event listeners
        'vue/valid-v-on': 'off',
        'vue/no-v-html': 'off',
        'vue/valid-v-slot': ['error', { allowModifiers: true }],
      },
    },
  ],
}
