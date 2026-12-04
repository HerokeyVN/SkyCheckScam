<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { submitToGoogleForms, FORM_ENTRIES } from '../infrastructure/forms'
const { t } = useI18n()
const category = ref<'scam'|'unauthorized_linking'|'account_compromise'>('scam')
const contact = ref(''); const scamType = ref(''); const desc = ref(''); const eventDate = ref('')
const warnLinks = ref(''); const evidence = ref(''); const reporter = ref('')
const provider = ref(''); const accessRoute = ref(''); const ownerAccess = ref('unknown'); const linkPersists = ref('unknown'); const resolution = ref('')
const submitted = ref(false); const errors = ref<string[]>([]); const sending = ref(false)
function submit() {
  errors.value = []
  if (!contact.value.trim()) errors.value.push('contact')
  if (!desc.value.trim()) errors.value.push('desc')
  if (category.value === 'scam' && !scamType.value) errors.value.push('type')
  if (errors.value.length || sending.value) return
  sending.value = true
  let description = desc.value
  if (category.value === 'unauthorized_linking') description += `\n[linking] provider=${provider.value}; accessRoute=${accessRoute.value}; ownerAccess=${ownerAccess.value}; linkPersists=${linkPersists.value}; resolution=${resolution.value}`
  if (category.value === 'account_compromise') description += `\n[compromise] accessRoute=${accessRoute.value}; ownerAccess=${ownerAccess.value}; resolution=${resolution.value}`
  if (eventDate.value) description += `\n[eventDate] ${eventDate.value}`
  const typeLabel = category.value === 'scam' ? scamType.value : category.value
  submitToGoogleForms({
    [FORM_ENTRIES.contactInfo]: contact.value,
    [FORM_ENTRIES.scamType]: typeLabel,
    [FORM_ENTRIES.description]: description,
    [FORM_ENTRIES.warningLinks]: warnLinks.value,
    [FORM_ENTRIES.evidenceUrl]: evidence.value,
    [FORM_ENTRIES.reporterContact]: reporter.value
  })
  submitted.value = true
  setTimeout(() => { sending.value = false }, 1500)
}
</script>
<template>
  <h1 class="page-title">{{ t('report.title') }}</h1>
  <form class="surface card form" @submit.prevent="submit" novalidate>
    <label>{{ t('report.chooseCategory') }}
      <select class="input" v-model="category">
        <option value="scam">{{ t('category.scam') }}</option>
        <option value="unauthorized_linking">{{ t('category.unauthorized_linking') }}</option>
        <option value="account_compromise">{{ t('category.account_compromise') }}</option>
      </select>
    </label>
    <p v-if="category !== 'scam'" class="warn">{{ t('report.warningLinking') }}</p>
    <label>{{ t('report.contact') }} * <input class="input" v-model="contact" required /></label>
    <label v-if="category === 'scam'">{{ t('report.type') }} *
      <select class="input" v-model="scamType" required>
        <option value="">-</option><option>Account Theft</option><option>Payment Without Delivery</option><option>Fake Middleman</option><option>Fake Screenshots/Evidence</option><option>Other</option>
      </select>
    </label>
    <template v-if="category === 'unauthorized_linking'">
      <label>{{ t('report.provider') }} <input class="input" v-model="provider" placeholder="Google / Nintendo / Apple / Facebook / PlayStation / Xbox" /></label>
      <label>{{ t('report.accessRoute') }} <input class="input" v-model="accessRoute" /></label>
      <label>{{ t('report.ownerAccess') }} <select class="input" v-model="ownerAccess"><option value="yes">{{ t('report.yes') }}</option><option value="no">{{ t('report.no') }}</option><option value="unknown">{{ t('report.unknown') }}</option></select></label>
      <label>{{ t('report.linkPersists') }} <select class="input" v-model="linkPersists"><option value="yes">{{ t('report.yes') }}</option><option value="no">{{ t('report.no') }}</option><option value="unknown">{{ t('report.unknown') }}</option></select></label>
      <label>{{ t('report.resolution') }} <textarea class="input" v-model="resolution"></textarea></label>
    </template>
    <template v-if="category === 'account_compromise'">
      <label>{{ t('report.accessRoute') }} <input class="input" v-model="accessRoute" /></label>
      <label>{{ t('report.ownerAccess') }} <select class="input" v-model="ownerAccess"><option value="yes">{{ t('report.yes') }}</option><option value="no">{{ t('report.no') }}</option><option value="unknown">{{ t('report.unknown') }}</option></select></label>
      <label>{{ t('report.resolution') }} <textarea class="input" v-model="resolution"></textarea></label>
    </template>
    <label>{{ t('report.desc') }} * <textarea class="input" v-model="desc" required></textarea></label>
    <label>{{ t('report.eventDate') }} <input class="input" type="date" v-model="eventDate" /></label>
    <label>{{ t('report.warnLinks') }} <textarea class="input" v-model="warnLinks"></textarea></label>
    <label>{{ t('report.evidence') }} <input class="input" v-model="evidence" /></label>
    <label>{{ t('report.reporter') }} <input class="input" v-model="reporter" /></label>
    <p v-if="errors.length" class="err" role="alert">Please fill in all required fields: {{ errors.join(', ') }}</p>
    <p v-if="submitted" class="ok" role="status">{{ t('report.submitted') }}</p>
    <button class="btn primary" type="submit" :disabled="sending">{{ t('report.submit') }}</button>
  </form>
</template>
<style scoped>
.form{display:grid;gap:1rem;max-width:var(--read-max)} label{display:grid;gap:.35rem}
.warn{border:1px solid var(--warn);padding:.7rem;border-radius:12px}.err{color:var(--danger)}.ok{color:var(--ok)}
</style>
