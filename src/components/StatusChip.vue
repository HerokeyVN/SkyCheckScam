<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { ReviewStatus } from '../domain/types'
// Compact verification state. Legacy-published records (currently the whole
// dataset) get a short dot label - the full explanation lives at page level -
// while any other status keeps its full label because it differs per record.
defineProps<{ status: ReviewStatus }>()
const { t } = useI18n()
</script>
<template>
  <span v-if="status === 'legacy_published'" class="status-chip"><span class="status-dot" aria-hidden="true"></span>{{ t('statusShort.legacy_published') }}</span>
  <span v-else class="badge status-full">{{ t('status.' + status) }}</span>
</template>
<style scoped>
.status-chip{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-caption);color:var(--muted);font-weight:550;white-space:nowrap}
.status-dot{width:7px;height:7px;border-radius:50%;background:var(--accent);opacity:.75;flex:0 0 auto}
.status-full{border:1px solid var(--glass-border);color:var(--muted);background:transparent}
</style>
