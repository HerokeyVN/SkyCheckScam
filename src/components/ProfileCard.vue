<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PublicProfile } from '../domain/types'
import { toDisplayProfile } from '../domain/presentation'
import { safeExternalUrl } from '../domain/url'
import Icon from './Icon.vue'
import StatusChip from './StatusChip.vue'
const props = defineProps<{ profile: PublicProfile; preview?: boolean }>()
const { t } = useI18n()
const d = computed(() => toDisplayProfile(props.profile))
const catIcon = (c: string) => c === 'unauthorized_linking' ? 'link' : c === 'account_compromise' ? 'shield' : 'user'
</script>
<template>
  <article class="surface profile-card report-card" :class="{ preview }">
    <header class="card-head">
      <strong class="card-title">{{ d.primaryName ?? t('db.recordFallback', { id: d.id }) }}</strong>
      <span class="chip id-chip">{{ profile.id }}</span>
    </header>
    <p class="badges">
      <span class="badge" :class="'cat-' + profile.categories[0]"><Icon :name="catIcon(profile.categories[0])" :size="13" />{{ t('category.' + profile.categories[0]) }}</span>
      <StatusChip :status="profile.status" />
    </p>
    <dl class="fields">
      <div v-if="profile.fbUID.length" class="field">
        <dt><Icon name="user" :size="14" /> {{ t('detail.uid') }}</dt>
        <dd>{{ profile.fbUID.join(', ') }}</dd>
      </div>
      <div v-if="profile.phone" class="field">
        <dt><Icon name="phone" :size="14" /> {{ t('detail.phone') }}</dt>
        <dd>{{ profile.phone }}</dd>
      </div>
      <div v-if="profile.bank.length" class="field">
        <dt><Icon name="bank" :size="14" /> {{ t('detail.bank') }}</dt>
        <dd>{{ profile.bank.map(b => b.bankName + ' ' + b.bankNumber).join('; ') }}</dd>
      </div>
      <div v-if="profile.mailMasked" class="field">
        <dt><Icon name="mail" :size="14" /> {{ t('detail.mail') }}</dt>
        <dd>{{ profile.mailMasked }}</dd>
      </div>
    </dl>
    <div class="card-foot">
      <a v-if="safeExternalUrl(profile.linkWarn)" class="warn-link" :href="safeExternalUrl(profile.linkWarn)!" target="_blank" rel="noopener noreferrer">
        {{ t('detail.warn') }} <Icon name="external" :size="14" />
      </a>
      <span v-else></span>
      <RouterLink class="detail-link" :to="{ name: 'report-detail', params: { id: profile.id } }">
        {{ t('db.detail') }} <Icon name="chevron" :size="15" />
      </RouterLink>
    </div>
  </article>
</template>
<style scoped>
.profile-card{display:flex;flex-direction:column;gap:var(--sp-3);padding:var(--sp-4);height:100%}
.profile-card.preview .card-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.profile-card.preview .fields .field:nth-of-type(n+3){display:none}
.profile-card.preview .field dd{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--sp-2)}
.card-title{font-size:1.02rem;line-height:1.35;letter-spacing:-.01em;overflow-wrap:anywhere}
.id-chip{flex:0 0 auto;font-variant-numeric:tabular-nums}
.badges{display:flex;flex-wrap:wrap;gap:6px;margin:0}
.fields{display:flex;flex-direction:column;gap:var(--sp-2);margin:0}
.field{display:grid;gap:1px}
.field dt{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-caption);color:var(--muted);font-weight:600}
.field dt .icon{width:14px;height:14px}
.field dd{margin:0;font-size:var(--fs-small);line-height:var(--lh-small);overflow-wrap:anywhere}
.card-foot{margin-top:auto;padding-top:var(--sp-2);display:flex;align-items:center;justify-content:space-between;gap:var(--sp-3)}
.warn-link{display:inline-flex;align-items:center;gap:5px;color:var(--accent-strong);text-decoration:none;font-size:var(--fs-small);font-weight:500}
.warn-link:hover{text-decoration:underline}
.detail-link{display:inline-flex;align-items:center;gap:3px;color:var(--accent-strong);text-decoration:none;
  font-size:var(--fs-small);font-weight:600;padding:.45rem .2rem .45rem .6rem;border-radius:8px;white-space:nowrap}
.detail-link .icon{transition:transform var(--ease)}
.detail-link:hover .icon{transform:translateX(3px)}
</style>
