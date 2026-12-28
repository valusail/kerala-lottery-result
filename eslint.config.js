const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  { ignores: ['dist/', '.expo/', 'android/', 'ios/', 'docs/'] },
  ...expoConfig,
  prettier,
  {
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-var': 'error',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'off',
    },
  },
]);
