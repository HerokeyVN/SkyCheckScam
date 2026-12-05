<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  SKY_PROVIDERS, INCIDENT_TYPES, isSelected, toggleProvider, showsController, detectProvidersInText,
  type LinkingDetails, type SkyProviderId,
} from '../domain/linking'
import { runOcr } from '../infrastructure/ocr'
import Icon from './Icon.vue'

// Category-specific section of report step 3 for Unauthorized Linking.
// The draft's structured linking object is edited in place; deselecting a
// provider preserves its data (domain toggleProvider), so nothing the
// user typed is lost by exploring the selector.
const props = defineProps<{ model: LinkingDetails }>()
const { t, locale } = useI18n()
const lang = computed<'vi' | 'en'>(() => (locale.value === 'vi' ? 'vi' : 'en'))
const selectedCount = computed(() => props.model.entries.length)

const ocrBusy = ref(false)
const ocrPct = ref(0)
const ocrDone = ref(false)
const suggestions = ref<SkyProviderId[]>([])
function onOcrFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  ocrBusy.value = true; ocrPct.value = 0; ocrDone.value = false
  runOcr(file, (_ph, p) => { ocrPct.value = p }).promise
    .then(res => { suggestions.value = detectProvidersInText(res.text) })
    .catch(() => { suggestions.value = [] })
    .finally(() => { ocrBusy.value = false; ocrDone.value = true })
}
const pendingSuggestions = computed(() => suggestions.value.filter(id => !isSelected(props.model, id)))
</script>
<template>
  <div class="linking">
    <h3>{{ t('link2.title') }}</h3>
    <p class="muted small">{{ t('link2.intro') }}</p>

    <div class="tiles" role="group" :aria-label="t('link2.title')">
      <button v-for="p in SKY_PROVIDERS" :key="p.id" type="button" class="tile" :class="{ active: isSelected(model, p.id) }" :aria-pressed="isSelected(model, p.id)" @click="toggleProvider(model, p.id)">
        <span class="box" aria-hidden="true"><Icon v-if="isSelected(model, p.id)" name="check-circle" :size="15" /></span>
        <span class="pname">{{ p.name }}<span v-if="p.short" class="muted"> ({{ p.short }})</span></span>
      </button>
    </div>
    <p class="muted small" aria-live="polite">{{ t('link2.selectedCount', { n: selectedCount }) }}</p>
    <label class="unknown-line"><input type="checkbox" v-model="model.unknownProvider" /> {{ t('link2.unknownProvider') }}</label>

    <fieldset class="incident">
      <legend>{{ t('link2.incidentQ') }}</legend>
      <label v-for="inc in INCIDENT_TYPES" :key="inc" class="check-line">
        <input type="checkbox" :value="inc" v-model="model.incidentTypes" /> {{ t('link2.inc_' + inc) }}
      </label>
      <p v-if="model.incidentTypes.includes('cannot_remove')" class="muted small">{{ t('link2.supportNote') }}</p>
    </fieldset>

    <div v-for="e in model.entries" :key="e.provider" class="entry">
      <h4>{{ SKY_PROVIDERS.find(p => p.id === e.provider)?.name }}<span v-if="SKY_PROVIDERS.find(p => p.id === e.provider)?.short" class="muted"> ({{ SKY_PROVIDERS.find(p => p.id === e.provider)?.short }})</span></h4>
      <label>{{ t('link2.statusQ') }}
        <select class="input" v-model="e.status">
          <option value="linked">{{ t('link2.stLinked') }}</option>
          <option value="not_linked">{{ t('link2.stNotLinked') }}</option>
          <option value="previously_linked">{{ t('link2.stPreviously') }}</option>
          <option value="unknown">{{ t('link2.stUnknown') }}</option>
        </select>
      </label>
      <label v-if="showsController(e)">{{ t('link2.controlledQ') }}
        <select class="input" v-model="e.controlledBy">
          <option value="owner">{{ t('link2.cbOwner') }}</option>
          <option value="other">{{ t('link2.cbOther') }}</option>
          <option value="shared">{{ t('link2.cbShared') }}</option>
          <option value="unknown">{{ t('link2.cbUnknown') }}</option>
        </select>
      </label>
      <label>{{ t('link2.authQ') }}
        <select class="input" v-model="e.authorization">
          <option value="authorized">{{ t('link2.azAuthorized') }}</option>
          <option value="unauthorized">{{ t('link2.azUnauthorized') }}</option>
          <option value="unknown">{{ t('link2.azUnknown') }}</option>
          <option value="not_applicable">{{ t('link2.azNa') }}</option>
        </select>
      </label>
      <label>{{ SKY_PROVIDERS.find(p => p.id === e.provider)?.identifierLabel[lang] }}
        <input class="input" v-model="e.identifier" :placeholder="SKY_PROVIDERS.find(p => p.id === e.provider)?.identifierHint[lang]" autocomplete="off" />
      </label>
      <label>{{ t('link2.notesQ') }} <input class="input" v-model="e.notes" /></label>
    </div>

    <div class="ocr-box">
      <h4>{{ t('link2.ocrTitle') }}</h4>
      <p class="muted small">{{ t('link2.ocrHint') }}</p>
      <input type="file" accept="image/png,image/jpeg,image/webp" @change="onOcrFile" />
      <p v-if="ocrBusy" class="muted small">OCR {{ ocrPct }}%</p>
      <template v-if="ocrDone && !ocrBusy">
        <p v-if="!suggestions.length" class="muted small">{{ t('link2.ocrNone') }}</p>
        <p v-else-if="pendingSuggestions.length" class="muted small">{{ t('link2.ocrFound') }}</p>
        <div class="chips">
          <button v-for="id in pendingSuggestions" :key="id" type="button" class="btn mini" @click="toggleProvider(model, id)">
            {{ SKY_PROVIDERS.find(p => p.id === id)?.name }} · {{ t('link2.ocrAdd') }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
<style scoped>
.linking{display:grid;gap:.8rem}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem}
.tile{display:flex;align-items:center;gap:.5rem;text-align:left;padding:.6rem .7rem;border:1px solid var(--border);border-radius:var(--r-md);background:var(--surface-muted);color:var(--ink);cursor:pointer;min-height:44px}
.tile.active{border-color:var(--accent);background:var(--accent-soft)}
.tile .box{width:18px;height:18px;flex:none;display:grid;place-items:center;border:1px solid var(--border);border-radius:5px;color:var(--accent)}
.tile.active .box{border-color:var(--accent)}
.unknown-line,.check-line{display:flex;align-items:flex-start;gap:.55rem;cursor:pointer;line-height:1.45}
.unknown-line input,.check-line input{width:19px;height:19px;flex:none;margin:0;margin-top:.1rem;accent-color:var(--accent)}
.incident{border:1px solid var(--border);border-radius:var(--r-md);display:grid;gap:.5rem;padding:.8rem;margin:0}
.incident legend{padding:0 .3rem}
.entry{border-top:1px solid var(--border);padding-top:.8rem;display:grid;gap:.7rem}
.entry h4{margin:0}
.entry label{display:grid;gap:.35rem}
.ocr-box{border-top:1px solid var(--border);padding-top:.8rem;display:grid;gap:.5rem}
.ocr-box h4{margin:0}
.chips{display:flex;flex-wrap:wrap;gap:.45rem}
.mini{min-height:34px;padding:.15rem .65rem;font-size:.85rem}
@media (max-width:640px){.tiles{grid-template-columns:1fr 1fr}}
@media (max-width:359px){.tiles{grid-template-columns:1fr}}
</style>
