<script setup lang="ts">
import { useI18n } from "vue-i18n"
const { t } = useI18n()
</script>
<template>
  <h1 class="page-title">{{ t('guide.title') }}</h1>
  <article class="surface card guide">
    <h2>{{ t('guide2.s1Title') }}</h2>
    <ul>
      <li>{{ t('guide2.s1aPre') }}<RouterLink to="/database">{{ t('guide2.s1aLink') }}</RouterLink>{{ t('guide2.s1aPost') }}</li>
      <li>{{ t('guide2.s1b') }}</li>
      <li>{{ t('guide2.s1c') }}</li>
      <li>{{ t('guide2.s1d') }}</li>
    </ul>
    <h2>{{ t('guide2.s2Title') }}</h2>
    <ul>
      <li>{{ t('guide2.s2a') }}</li>
      <li>{{ t('guide2.s2b') }}</li>
      <li>{{ t('guide2.s2c') }}</li>
    </ul>
    <h2>{{ t('guide2.s3Title') }}</h2>
    <ul>
      <li>{{ t('guide2.s3a') }}</li>
      <li>{{ t('guide2.s3bPre') }}<RouterLink to="/appeal">{{ t('guide2.s3bLink') }}</RouterLink>{{ t('guide2.s3bPost') }}</li>
    </ul>
    <h2>{{ t('guide2.s4Title') }}</h2>
    <p>{{ t('guide2.s4Pre') }}<a href="https://thatgamecompany.helpshift.com/" target="_blank" rel="noopener noreferrer">{{ t('guide2.s4Link') }}</a>{{ t('guide2.s4Post') }}</p>
  </article>
</template>
<style scoped>.guide{max-width:var(--read-max);line-height:1.65} li{margin:.35rem 0}</style>
