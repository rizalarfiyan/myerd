<script setup lang="ts">
import { TanStackDevtools } from '@tanstack/vue-devtools'
import { hotkeysDevtoolsPlugin } from '@tanstack/vue-hotkeys-devtools'
const plugins = [hotkeysDevtoolsPlugin()]
</script>
<template><TanStackDevtools :plugins="plugins" /></template>
