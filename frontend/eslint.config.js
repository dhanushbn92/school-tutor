import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // Fast refresh only matters for files that mostly hold components. These
    // two are a thin wrapper over a library (shadcn select) and the auth
    // context, where exporting the hook or the aliases next to the provider is
    // the normal shape.
    files: ['src/components/ui/select.tsx', 'src/lib/auth.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
])
