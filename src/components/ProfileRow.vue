<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PublicProfile } from '../domain/types'
import { toDisplayProfile } from '../domain/presentation'
import { safeExternalUrl } from '../domain/url'
import Icon from './Icon.vue'
import StatusChip from './StatusChip.vue'
// Compact list row for database scanning: identity first, then a one-line
// identifier summary, category, verification state and actions. Built from the
// presentation model - raw stored fields are never dumped into the row.
const props = defineProps<{ profile: PublicProfile }>()
const { t } = useI18n()
const d = computed(() => toDisplayProfile(props.profile))
const catIcon = (c: string) => c === 'unauthorized_linking' ? 'link' : c === 'account_compromise' ? 'shield' : 'user'
const partIcon = (type: string) => type === 'uid' ? 'user' : type === 'phone' ? 'phone' : type === 'bank' ? 'bank' : 'mail'
</script>
<template>
  <article class="surface report-card profile-row">
    <div class="row-main">
      <strong class="row-name">{{ d.primaryName ?? t('db.recordFallback', { id: d.id }) }}</strong>
      <span class="chip id-chip">{{ d.id }}</span>
    </div>
    <p class="row-ids">
      <template v-if="d.identifiers.length">
        <span v-for="part in d.identifiers" :key="part.type" class="id-part">
          <Icon :name="partIcon(part.type)" :size="13" />
          <span v-if="part.type === 'bank'">{{ t('detail.bank') }} ×{{ part.count }}</span>
          <span v-else>{{ part.value }}<span v-if="part.count > 1" class="id-more"> +{{ part.count - 1 }}</span></span>
        </span>
      </template>
      <span v-else class="muted">{{ t('db.noIdentifiers') }}</span>
    </p>
    <div class="row-meta">
      <span class="badge" :class="'cat-' + d.categories[0]"><Icon :name="catIcon(d.categories[0])" :size="13" />{{ t('category.' + d.categories[0]) }}</span>
      <StatusChip :status="d.status" />
    </div>
    <div class="row-actions">
      <a v-if="d.hasEvidence" class="icon-action" :href="safeExternalUrl(profile.linkWarn)!" target="_blank" rel="noopener noreferrer" :aria-label="t('db.evidence')" :title="t('db.evidence')">
        <Icon name="external" :size="16" />
      </a>
      <RouterLink class="icon-action detail-action" :to="{ name: 'report-detail', params: { id: d.id } }" :aria-label="t('db.detail')">
        <Icon name="chevron" :size="17" />
      </RouterLink>
    </div>
  </article>
</template>
<style scoped>
.profile-row{display:grid;grid-template-columns:minmax(190px,1.25fr) minmax(220px,1.8fr) auto auto;align-items:center;
  gap:var(--sp-2) var(--sp-4);padding:var(--sp-3) var(--sp-4)}
.row-main{display:flex;align-items:center;gap:var(--sp-2);min-width:0}
.row-name{font-size:.98rem;line-height:1.3;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.id-chip{flex:0 0 auto;font-variant-numeric:tabular-nums}
.row-ids{display:flex;flex-wrap:wrap;gap:4px var(--sp-3);margin:0;min-width:0;font-size:var(--fs-small);color:var(--muted)}
.id-part{display:inline-flex;align-items:center;gap:5px;min-width:0}
.id-part span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px}
.id-more{opacity:.75}
.row-meta{display:flex;align-items:center;gap:var(--sp-3)}
.row-actions{display:flex;align-items:center;gap:2px}
.icon-action{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:var(--r-sm);color:var(--accent-strong);text-decoration:none}
.icon-action:hover{background:var(--hover)}
.detail-action .icon{transition:transform var(--ease)}
.detail-action:hover .icon{transform:translateX(2px)}
@media (max-width:860px){
  .profile-row{grid-template-columns:1fr auto;grid-template-areas:'main actions' 'ids ids' 'meta meta';row-gap:var(--sp-2)}
  .row-main{grid-area:main}
  .row-ids{grid-area:ids}
  .row-meta{grid-area:meta}
  .row-actions{grid-area:actions}
  .row-name{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
}
</style>
