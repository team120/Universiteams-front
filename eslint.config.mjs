import nextPlugin from '@next/eslint-plugin-next'
import queryPlugin from '@tanstack/eslint-plugin-query'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import prettierConfig from 'eslint-config-prettier'
import reactPlugin from 'eslint-plugin-react'
import unusedImportsPlugin from 'eslint-plugin-unused-imports'

export default [
  {
    ignores: ['.next/', 'out/', 'build/', 'coverage/', 'next-env.d.ts'],
  },
  reactPlugin.configs.flat.recommended,
  {
    plugins: { '@next/next': nextPlugin },
    rules: nextPlugin.configs.recommended.rules,
  },
  ...tsPlugin.configs['flat/recommended'],
  ...queryPlugin.configs['flat/recommended'],
  prettierConfig,
  {
    plugins: { 'unused-imports': unusedImportsPlugin },
    rules: {
      'unused-imports/no-unused-imports': 'error',
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
]
