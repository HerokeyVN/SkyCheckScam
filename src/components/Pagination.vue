<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { pageItems } from '../domain/pagination'
import Icon from './Icon.vue'
const props = defineProps<{ page: number; pages: number }>()
const emit = defineEmits<{ change: [page: number] }>()
const { t } = useI18n()
const compact = ref(false)
const mq = window.matchMedia('(max-width: 640px)')
function sync() { compact.value = mq.matches }
onMounted(() => { sync(); mq.addEventListener('change', sync) })
onUnmounted(() => mq.removeEventListener('change', sync))
const items = computed(() => pageItems(props.page, props.pages, compact.value))
function go(n: number) { if (n >= 1 && n <= props.pages && n !== props.page) emit('change', n) }
</script>
<template>
  <nav v-if="pages > 1" class="pagination glass" :aria-label="t('db.paginationLabel')">
    <button type="button" class="pg-btn" :disabled="page <= 1" :aria-label="t('db.prevPage')" @click="go(page - 1)"><Icon name="caret-left" :size="16" /></button>
    <template v-for="(it, i) in items" :key="i">
      <span v-if="it === 'ellipsis'" class="pg-ellipsis" aria-hidden="true">…</span>
      <button v-else type="button" class="pg-btn" :class="{ active: it === page }" :aria-current="it === page ? 'page' : undefined" @click="go(it)">{{ it }}</button>
    </template>
    <button type="button" class="pg-btn" :disabled="page >= pages" :aria-label="t('db.nextPage')" @click="go(page + 1)"><Icon name="chevron" :size="16" /></button>
  </nav>
</template>
<style scoped>
.pagination{display:flex;gap:.3rem;align-items:center;justify-content:center;flex-wrap:wrap;margin:var(--sp-5) auto var(--sp-2);padding:.4rem .5rem;border-radius:999px;width:fit-content;max-width:100%}
.pg-btn{min-width:40px;min-height:40px;padding:.3rem .55rem;border:1px solid transparent;border-radius:999px;background:transparent;color:var(--ink);font-size:.92rem;font-variant-numeric:tabular-nums;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background .18s ease,color .18s ease}
.pg-btn:hover:not(:disabled):not(.active){background:var(--surface-muted)}
.pg-btn.active{background:var(--accent-soft);color:var(--accent-ink);font-weight:700;border-color:var(--border)}
.pg-btn:disabled{opacity:.38;cursor:default}
.pg-btn:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.pg-ellipsis{color:var(--muted);padding:0 .15rem;user-select:none}
@media (prefers-reduced-motion: reduce){.pg-btn{transition:none}}
</style>
