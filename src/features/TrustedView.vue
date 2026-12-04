<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { loadDataset, type Dataset } from '../infrastructure/repository'
import { toTrustedEntry } from '../domain/trusted'
import TrustedEntry from '../components/TrustedEntry.vue'
import Reveal from '../components/Reveal.vue'
import Icon from '../components/Icon.vue'
const { t } = useI18n()
const data = ref<Dataset | null>(null)
loadDataset().then(d => { data.value = d }).catch(() => {})
const route = useRoute()
const q = ref(typeof route.query.q === 'string' ? route.query.q : '')
const entries = computed(() => (data.value?.legit || []).map(toTrustedEntry))
const filtered = computed(() => {
  const needle = q.value.trim().toLowerCase()
  if (!needle) return entries.value
  return entries.value.filter(e => e.name.toLowerCase().includes(needle) || e.id.toLowerCase() === needle || e.uids.includes(needle) || e.usernames.some(u => u.toLowerCase() === needle) || e.roles.some(r => r.toLowerCase().includes(needle)))
})
</script>
<template>
  <section class="card">
    <h2 style="margin-top:0"><Icon name="shield" :size="20" /> {{ t('trusted2.allTitle') }}</h2>
    <p class="muted">{{ entries.length }} {{ t('trusted2.count') }}. {{ t('trusted2.noGuarantee') }}</p>
    <p class="muted small">{{ t('trusted2.identityNote') }}</p>
    <form class="row" @submit.prevent>
      <input class="input" v-model="q" :placeholder="t('trusted2.searchPh')" />
    </form>
    <div class="tlist">
      <Reveal v-for="(e, i) in filtered" :key="e.id" :index="Math.min(i, 8)"><TrustedEntry :entry="e" /></Reveal>
    </div>
    <p class="muted small" style="margin-top:1rem">
      <RouterLink to="/appeal">{{ t('trusted2.reportWrong') }}</RouterLink>
    </p>
  </section>
</template>
<style scoped>
.tlist{display:grid;gap:.6rem;margin-top:.8rem}
</style>
