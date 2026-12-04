<script setup lang="ts">
import { m as motion } from 'motion-v'
import { entrance } from '../animations/tokens'
// One-shot entrance wrapper for grid items (report cards): fade + 8px rise with a
// small capped stagger. Mount-based only - no exit choreography, no replay loops.
withDefaults(defineProps<{ index?: number }>(), { index: 0 })
</script>
<template>
  <motion.div class="reveal-cell" v-bind="entrance(index)">
    <slot />
  </motion.div>
</template>
<style scoped>
.reveal-cell{min-width:0}
</style>
