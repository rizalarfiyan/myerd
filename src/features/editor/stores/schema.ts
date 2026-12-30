import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { empty } from '@/domain/schema/types'
export const useSchemaStore = defineStore('schema', () => ({ snapshot: shallowRef(empty()) }))
