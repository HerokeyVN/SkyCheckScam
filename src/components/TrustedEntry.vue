<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { TrustedEntry } from '../domain/trusted'
import Icon from './Icon.vue'
const props = defineProps<{ entry: TrustedEntry; compact?: boolean }>()
const { t } = useI18n()
const copiedUid = ref('')
async function copyUid(uid: string) {
  try { await navigator.clipboard.writeText(uid); copiedUid.value = uid; setTimeout(() => { if (copiedUid.value === uid) copiedUid.value = '' }, 1600) } catch { /* clipboard unavailable */ }
}
</script>
<template>
  <article class="tentry" :class="{ compact }">
    <div class="tentry-main">
      <div class="tentry-head">
        <strong class="tentry-name">{{ entry.name }}</strong>
        <span class="chip">{{ entry.id }}</span>
        <span class="chip chip-status"><Icon name="shield" :size="13" /> {{ t('trusted2.communityListed') }}</span>
      </div>
      <div v-if="entry.roles.length" class="tentry-roles">
        <span v-for="r in entry.roles" :key="r" class="chip chip-role">{{ r }}</span>
      </div>
      <div v-for="uid in entry.uids" :key="uid" class="tentry-uid">
        <span class="muted">{{ t('trusted2.uid') }}</span> <code>{{ uid }}</code>
        <button type="button" class="copy-btn" :aria-label="t('trusted2.copyUid')" @click="copyUid(uid)"><Icon name="copy" :size="14" /> {{ copiedUid === uid ? t('trusted2.copied') : t('trusted2.copyUid') }}</button>
      </div>
      <p v-if="entry.usernames.length" class="muted small">Username: {{ entry.usernames.join(', ') }}</p>
      <p v-if="entry.lastReviewed" class="muted small">{{ t('trusted2.reviewed') }}: {{ entry.lastReviewed }}</p>
      <p v-if="entry.verificationSource" class="muted small">{{ t('trusted2.source') }}: {{ entry.verificationSource }}</p>
    </div>
    <div class="tentry-action">
      <a v-if="entry.profileUrl" class="btn primary" :href="entry.profileUrl" target="_blank" rel="noopener noreferrer"><Icon name="facebook" :size="16" /> {{ t('trusted2.viewFb') }}</a>
      <span v-else class="muted small">{{ t('trusted2.noLink') }}</span>
    </div>
  </article>
</template>
<style scoped>
.tentry{display:flex;gap:1rem;justify-content:space-between;align-items:flex-start;padding:.85rem 1rem;border:1px solid var(--border);border-radius:var(--r-md);background:var(--report-card-bg);border-color:var(--report-card-border);backdrop-filter:blur(var(--report-card-blur)) saturate(125%);-webkit-backdrop-filter:blur(var(--report-card-blur)) saturate(125%)}
.tentry-head{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}
.tentry-name{font-size:1rem}
.chip-status{color:var(--ok)}
.tentry-roles{display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.35rem}
.chip-role{background:var(--accent-soft);color:var(--accent-ink);border-color:transparent}
.tentry-uid{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;margin-top:.4rem;font-size:.88rem}
.tentry-uid code{font-size:.86rem;word-break:break-all}
.copy-btn{display:inline-flex;align-items:center;gap:.3rem;border:1px solid var(--border);background:var(--surface-muted);color:var(--ink);border-radius:999px;padding:.18rem .6rem;font-size:.78rem;cursor:pointer;min-height:28px}
.tentry-action{flex:none;padding-top:.1rem}
.tentry.compact{padding:.65rem .8rem}
@media (max-width:640px){.tentry{flex-direction:column;gap:.55rem}.tentry-action{padding-top:0}}
</style>
