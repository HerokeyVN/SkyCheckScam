<script setup lang="ts">
import { useI18n } from "vue-i18n"
const { t } = useI18n()
</script>
<template>
  <h1 class="page-title">{{ t('appeal.title') }}</h1>
  <article class="surface card guide">
    <p>{{ t('appeal.body') }}</p>
    <p><a class="btn primary" href="https://discord.com/users/553774862057865226" target="_blank" rel="noopener noreferrer">{{ t('appeal.contact') }}</a></p>
    <p class="muted">{{ t('appeal.blocked') }}</p>
    <p class="muted">Community group: <a href="https://www.facebook.com/groups/510031354073585" target="_blank" rel="noopener noreferrer">Sky Facebook Group</a></p>
  </article>
</template>
<style scoped>.guide{max-width:var(--read-max);line-height:1.65}</style>
