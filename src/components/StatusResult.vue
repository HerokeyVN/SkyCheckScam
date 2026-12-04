<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { DetectionStatus } from '../features/scanner/detection/types'
import Icon from './Icon.vue'

// The ONLY public face of the detection engine: one of three states with a
// generic supporting line. No reasons, rules, scores or excerpts ever render.
const props = defineProps<{ status: DetectionStatus }>()
const { t } = useI18n()
const title = computed(() => props.status === 'warning' ? t('scan.stateWarning') : props.status === 'no_detection' ? t('scan.stateNone') : t('scan.stateIns'))
const sub = computed(() => props.status === 'warning' ? t('scan.stateWarningSub') : props.status === 'no_detection' ? t('scan.stateNoneSub') : t('scan.stateInsSub'))
</script>
<template>
  <div class="result pop-in" :class="'st-' + status" role="status">
    <Icon name="shield" :size="26" weight="duotone" />
    <div><strong>{{ title }}</strong><p class="muted">{{ sub }}</p></div>
  </div>
</template>
<style scoped>
.result{display:flex;gap:.8rem;align-items:flex-start;border:1px solid var(--border);border-radius:var(--r-md);padding:.9rem 1rem;margin-top:.8rem;background:var(--surface-muted)}
.result p{margin:.15rem 0 0}
.result.st-warning{border-color:rgba(217,164,65,.55)}
.result.st-no_detection{border-color:rgba(110,180,120,.45)}
</style>
