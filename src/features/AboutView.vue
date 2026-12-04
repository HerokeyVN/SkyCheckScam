<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Icon from '../components/Icon.vue'
// About: the detailed credits that used to sit in the global footer live here
// (spec: footer stays compact, acknowledgments remain accessible, not deleted).
const { t } = useI18n()
</script>
<template>
  <h1 class="page-title">{{ t('about.title') }}</h1>
  <section class="glass card block">
    <p><strong>SkyCheckScam</strong> - {{ t('common.footerDesc') }}</p>
    <p class="muted">{{ t('common.sponsor') }} {{ t('common.notAffiliated') }}</p>
    <p class="muted">{{ t('about.dataNote') }}</p>
    <p class="links">
      <a class="btn" href="https://www.facebook.com/groups/510031354073585" target="_blank" rel="noopener noreferrer"><Icon name="facebook" :size="17" /> {{ t('about.group') }}</a>
      <a class="btn" href="https://discord.com/users/553774862057865226" target="_blank" rel="noopener noreferrer"><Icon name="user" :size="17" /> {{ t('about.contact') }}</a>
      <RouterLink class="btn" to="/appeal"><Icon name="appeal" :size="17" /> {{ t('nav.appeal') }}</RouterLink>
    </p>
  </section>
</template>
<style scoped>
.block{max-width:65ch}
.links{display:flex;gap:.6rem;flex-wrap:wrap;margin-top:1rem}
</style>
