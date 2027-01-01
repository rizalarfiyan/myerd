<script setup lang="ts">
import SelectButton from 'primevue/selectbutton'
import Select from 'primevue/select'
import type { Grouping, Scope } from '@/domain/schema/search'
const scope = defineModel<Scope>('scope', { required: true })
const grouping = defineModel<Grouping>('grouping', { required: true })
</script>
<template>
  <SelectButton
    v-model="scope"
    :options="['All', 'Tables', 'Columns']"
    :allow-empty="false"
    fluid
    size="small"
    aria-label="Search in"
  />
  <div class="flex items-center justify-between text-sm">
    <label for="search-grouping" class="text-muted">Group by</label>
    <Select
      input-id="search-grouping"
      size="small"
      v-model="grouping"
      :options="['Schema', 'Table group']"
      aria-label="Group by"
      class="w-40"
    />
  </div>
</template>
