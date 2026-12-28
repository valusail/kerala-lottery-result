module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [2, 'always', ['feat', 'fix', 'refactor', 'style', 'test', 'docs', 'chore', 'perf']],
    'scope-enum': [
      2,
      'always',
      ['home', 'history', 'check', 'settings', 'draw-detail', 'components', 'api', 'theme', 'router', 'build', 'crash'],
    ],
    'subject-case': [0],
    'subject-max-length': [2, 'always', 50],
    'header-max-length': [2, 'always', 100],
    'body-max-line-length': [0],
  },
};
