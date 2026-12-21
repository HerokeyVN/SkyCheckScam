<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { loadDataset } from '../infrastructure/repository'
import { toDisplayProfile, warnLinks } from '../domain/presentation'
import type { PublicProfile } from '../domain/types'
import { SKY_PROVIDERS } from '../domain/linking'
import Icon from '../components/Icon.vue'
const providerName = (id: string) => SKY_PROVIDERS.find(p => p.id === id)?.name ?? id
const ctrlKey = (v: string) => 'detail.ctrl' + (v === 'owner' ? 'Owner' : v === 'other' ? 'Other' : v === 'shared' ? 'Shared' : 'Unknown')
const authKey = (v: string) => 'detail.auth' + (v === 'authorized' ? 'Yes' : v === 'unauthorized' ? 'No' : v === 'not_applicable' ? 'Na' : 'Unknown')
const { t } = useI18n(); const route = useRoute()
const profile = ref<PublicProfile | null>(null); const loaded = ref(false); const error = ref(false)
const display = () => profile.value ? toDisplayProfile(profile.value) : null
onMounted(async () => { try { const d = await loadDataset(); profile.value = d.profiles.find(p => p.id === route.params.id) || null } catch { error.value = true } finally { loaded.value = true } })
const catIcon = (c: string) => c === 'unauthorized_linking' ? 'link' : c === 'account_compromise' ? 'shield' : 'user'
</script>
<template>
  <RouterLink class="back-link" to="/database"><Icon name="chevron" :size="15" class="back-icn" />{{ t('detail.back') }}</RouterLink>
  <p v-if="!loaded" class="surface card state">{{ t('common.loading') }}</p>
  <p v-else-if="error" class="surface card state">{{ t('common.error') }}</p>
  <article v-else-if="profile" class="surface card detail report-card">
    <header class="detail-head">
      <h1 class="detail-title">{{ display()?.primaryName ?? t('db.recordFallback', { id: profile.id }) }}</h1>
      <span class="chip id-chip">{{ profile.id }}</span>
    </header>
    <p class="badges">
      <span class="badge" :class="'cat-' + profile.categories[0]"><Icon :name="catIcon(profile.categories[0])" :size="13" />{{ t('category.' + profile.categories[0]) }}</span>
      <span class="badge status">{{ t('status.' + profile.status) }}</span>
    </p>
    <p class="muted allegation">{{ t('detail.allegation') }}</p>
    <section v-if="profile.links?.length" class="links-box">
      <h2 class="links-title"><Icon name="link" :size="16" /> {{ t('detail.linksTitle') }}</h2>
      <ul class="plain links-list">
        <li v-for="(l, i) in profile.links" :key="i" class="link-row">
          <p class="link-head"><strong>{{ providerName(l.provider) }}</strong><span class="link-id">{{ l.identifier || t('detail.unknown') }}</span></p>
          <p class="link-meta muted">{{ t('detail.linkController') }}: {{ t(ctrlKey(l.controlledBy)) }} · {{ t('detail.linkAuth') }}: {{ t(authKey(l.authorization)) }}</p>
        </li>
      </ul>
    </section>
    <dl class="fields">
      <div v-if="display()?.nameRejected" class="field">
        <dt><Icon name="user" :size="14" /> {{ t('detail.originalName') }}</dt>
        <dd class="raw-name">{{ profile.fbName }}</dd>
      </div>
      <div class="field">
        <dt><Icon name="user" :size="14" /> {{ t('detail.realName') }}</dt>
        <dd>{{ profile.realName || t('detail.unknown') }}</dd>
      </div>
      <div class="field">
        <dt><Icon name="phone" :size="14" /> {{ t('detail.phone') }}</dt>
        <dd>{{ profile.phone || t('detail.unknown') }}</dd>
      </div>
      <div class="field">
        <dt><Icon name="user" :size="14" /> {{ t('detail.uid') }}</dt>
        <dd>{{ profile.fbUID.length ? profile.fbUID.join(', ') : t('detail.unknown') }}</dd>
      </div>
      <div class="field">
        <dt><Icon name="mail" :size="14" /> {{ t('detail.mail') }}</dt>
        <dd>{{ profile.mailMasked || t('detail.unknown') }}</dd>
      </div>
      <div class="field">
        <dt><Icon name="bank" :size="14" /> {{ t('detail.bank') }}</dt>
        <dd><ul class="plain"><li v-for="(b, i) in profile.bank" :key="i">{{ b.bankName }} - {{ b.bankNumber }} - {{ b.name }}</li><li v-if="!profile.bank.length">{{ t('detail.unknown') }}</li></ul></dd>
      </div>
      <div class="field">
        <dt><Icon name="link" :size="14" /> {{ t('detail.warn') }}</dt>
        <dd><ul v-if="warnLinks(profile).length" class="plain warn-list"><li v-for="url in warnLinks(profile)" :key="url"><a class="warn-link" :href="url" target="_blank" rel="noopener noreferrer">{{ url }} <Icon name="external" :size="14" /></a></li></ul><span v-else>{{ t('detail.unknown') }}</span></dd>
      </div>
    </dl>
    <p class="appeal-row"><RouterLink class="btn primary" to="/appeal">{{ t('detail.appeal') }}</RouterLink></p>
  </article>
  <p v-else class="surface card state">{{ t('detail.notFound') }}</p>
</template>
<style scoped>
.back-link{display:inline-flex;align-items:center;gap:3px;color:var(--accent-strong);text-decoration:none;
  font-weight:600;font-size:var(--fs-small);padding:.5rem .4rem .5rem 0;border-radius:8px}
.back-icn{transform:rotate(180deg)}
.back-link:hover{text-decoration:underline}
.state{margin-top:var(--sp-3)}
.detail{margin-top:var(--sp-2);max-width:var(--read-max);padding:var(--sp-5)}
.detail-head{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--sp-3)}
.detail-title{font-size:var(--fs-h1);line-height:var(--lh-h1);margin:0;overflow-wrap:anywhere}
.id-chip{flex:0 0 auto;font-variant-numeric:tabular-nums}
.badges{display:flex;flex-wrap:wrap;gap:6px;margin:var(--sp-3) 0}
.allegation{margin:0 0 var(--sp-4)}
.links-box{border-top:1px solid var(--glass-border);padding:var(--sp-3) 0 var(--sp-1)}
.links-title{font-size:var(--fs-body);margin:0 0 var(--sp-2);display:flex;gap:6px;align-items:center}
.links-list{display:flex;flex-direction:column}
.link-row{padding:8px 0;border-top:1px dashed var(--glass-border)}
.link-row:first-child{border-top:0;padding-top:2px}
.link-head{display:flex;flex-wrap:wrap;gap:4px 10px;margin:0;align-items:baseline}
.link-id{overflow-wrap:anywhere}
.link-meta{margin:2px 0 0;font-size:var(--fs-small)}
.warn-list{display:flex;flex-direction:column;gap:6px}
.fields{display:flex;flex-direction:column;margin:0}
.field{display:grid;gap:2px;padding:var(--sp-3) 0;border-top:1px solid var(--glass-border)}
.field dt{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-caption);color:var(--muted);font-weight:600}
.field dt .icon{width:14px;height:14px}
.field dd{margin:0;overflow-wrap:anywhere}
.raw-name{white-space:pre-line}
.plain{list-style:none;padding:0;margin:0}
.plain li{padding:1px 0}
.warn-link{color:var(--accent-strong);text-decoration:none;overflow-wrap:anywhere}
.warn-link:hover{text-decoration:underline}
.warn-link .icon{vertical-align:-2px}
.appeal-row{margin:var(--sp-4) 0 0}
</style>
