<script setup lang="ts">
const token = ref<string>()
</script>

<template>
  <main>
    <NuxtTurnstile v-model="token" />
    <output>{{ token }}</output>
  </main>
</template>
