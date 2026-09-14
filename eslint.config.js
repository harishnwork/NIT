export default [
  {
    ignores: ['node_modules/**', 'data/**']
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module'
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-console': 'error',
      semi: ['error', 'always'],
      quotes: ['error', 'single']
    }
  }
];
