module.exports = {
  '*.{json,md,yml,yaml}': 'prettier --write',
  '*.{ts}': ['eslint --fix', 'prettier --write'],
}
