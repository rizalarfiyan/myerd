import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginOxlint from 'eslint-plugin-oxlint'
import skipFormatting from 'eslint-config-prettier/flat'

import type { Rule } from 'eslint'

// Count conditionals in their nearest function or individual Vue binding.
const ternaries: Rule.RuleModule = {
  meta: { type: 'suggestion', schema: [] },
  create(context) {
    const totals = new WeakMap<object, number>()
    const visitors: Rule.RuleListener = {
      ConditionalExpression(node) {
        let scope = node.parent
        while (scope) {
          const kind: string = scope.type
          if (kind === 'ConditionalExpression') {
            context.report({
              node,
              message: 'Replace nested ternaries with a named condition or a lookup.',
            })
            return
          }
          if (
            [
              'FunctionExpression',
              'FunctionDeclaration',
              'ArrowFunctionExpression',
              'VExpressionContainer',
              'Program',
            ].includes(kind)
          )
            break
          if (!scope.parent) break
          scope = scope.parent
        }
        if (!scope) return
        const count = (totals.get(scope) ?? 0) + 1
        totals.set(scope, count)
        if (count > 2)
          context.report({
            node,
            message: 'Use at most two ternaries per function or template expression.',
          })
      },
    }
    const services = context.sourceCode.parserServices as {
      defineTemplateBodyVisitor?: (
        template: Rule.RuleListener,
        script: Rule.RuleListener,
      ) => Rule.RuleListener
    }
    return services.defineTemplateBodyVisitor?.(visitors, visitors) ?? visitors
  },
}

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  {
    files: ['src/**/*.{vue,ts}'],
    plugins: { local: { rules: { ternaries } } },
    rules: { 'local/ternaries': 'error' },
  },
  skipFormatting,
)
