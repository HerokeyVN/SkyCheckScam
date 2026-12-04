<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SearchHit } from '../domain/types'
import ProfileCard from './ProfileCard.vue'
import Reveal from './Reveal.vue'
import Icon from './Icon.vue'
// The single shared UID assistance panel, used by the Smart Checker and the
// Homepage. It never sends the user's input anywhere: the external tool
// opens only on click, with no data attached, and the UID is pasted back
// here by the user.
defineProps<{ hits?: SearchHit[] }>()
const emit = defineEmits<{ checkUid: [uid: string] }>()
const { t } = useI18n()
const uidInput = ref('')
function submit() { if (uidInput.value.trim()) emit('checkUid', uidInput.value.trim()) }
</script>
<template>
  <div class="guide-panel pop-in">
    <p class="guide-lead">{{ t('check2.uidUnknownLine') }}</p>
    <h3 class="sub-title"><Icon name="shield" :size="18" /> {{ t('check2.guideTitle') }}</h3>
    <p class="muted">{{ t('check2.guideDesc') }}</p>
    <ol class="steps">
      <li>{{ t('check2.step1') }}</li>
      <li>{{ t('check2.step2') }}</li>
      <li>{{ t('check2.step3') }}</li>
    </ol>
    <p><a class="btn" href="https://id.traodoisub.com/" target="_blank" rel="noopener noreferrer"><Icon name="external" :size="16" /> {{ t('check2.openTool') }}</a></p>
    <p class="muted small">{{ t('check2.thirdParty') }}</p>
    <form class="row" @submit.prevent="submit">
      <input class="input" v-model="uidInput" inputmode="numeric" :placeholder="t('check2.uidPlaceholder')" :aria-label="t('check2.uidSearch')" />
      <button class="btn primary">{{ t('check2.uidSearch') }}</button>
    </form>
    <div v-if="hits && hits.length">
      <h3 class="sub-title">{{ t('check2.refsTitle') }}</h3>
      <p class="muted small">{{ t('check2.refsNote') }}</p>
      <div class="cards-grid"><Reveal v-for="(h, i) in hits" :key="h.profile.id" :index="i"><ProfileCard :profile="h.profile" /></Reveal></div>
    </div>
  </div>
</template>
<style scoped>
.guide-panel{border:1px solid var(--border);border-radius:var(--r-md);padding:.9rem 1rem;margin-top:.7rem;background:var(--surface-muted)}
.guide-lead{font-weight:600;margin:.1rem 0 .4rem}
.guide-panel .steps{margin:.4rem 0 .6rem;padding-left:1.25rem}
.guide-panel .steps li{margin:.15rem 0}
.sub-title{display:flex;align-items:center;gap:.4rem;font-size:.98rem;margin:.7rem 0 .35rem}
</style>
