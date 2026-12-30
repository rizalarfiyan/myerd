<script setup lang="ts">
import { ref } from 'vue'
import { useMonacoEditor } from '../composables/useMonacoEditor'
const el = ref<HTMLElement>()
const { action, jump } = useMonacoEditor(el)
defineExpose({ action, jump })
</script>
<template><div ref="el" class="min-h-0 flex-1 overflow-hidden" /></template>
