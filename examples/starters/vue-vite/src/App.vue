<script setup lang="ts">
import { ref } from 'vue';
const province = ref('ilocos-norte');
</script>

<template>
  <main class="pt-app pt-container pt-stack" style="padding-block: 2rem">
    <pt-card variant="capiz" accent="tayum" padding="lg">
      <h1 slot="header" class="pt-display">Pinta + Vue 3 Starter</h1>
      <pt-combobox
        label="Province"
        :value="province"
        @pt-change="(e: CustomEvent<{ value: string }>) => (province = e.detail.value)"
      >
        <option value="ilocos-norte">Ilocos Norte</option>
        <option value="iloilo">Iloilo</option>
        <option value="south-cotabato">South Cotabato</option>
      </pt-combobox>
      <p class="pt-muted">Selected: {{ province }}</p>
    </pt-card>
  </main>
</template>
