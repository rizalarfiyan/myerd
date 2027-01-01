import { defineStore } from 'pinia'
import type { Diagnostic } from '@/domain/schema/types'
export const useEditorStore = defineStore('editor', {
  state: () => ({
    source: '',
    valid: '',
    revision: 0,
    parsing: false,
    spinner: false,
    error: undefined as Diagnostic | undefined,
    line: 1,
    selected: 0,
    column: 1,
  }),
})
