<template>
  <div>
    <button @click="query">Query</button>
    <output>{{ title }}</output>
  </div>
</template>

<script setup lang="ts">
const title = ref<string>()

const query = async () => {
  title.value = (await queryCollection('content').first())?.title
}
</script>
