<script setup lang="ts">
import { useI18n } from "vue-i18n"
const { t } = useI18n()
</script>
<template>
  <h1 class="page-title">{{ t('guide.title') }}</h1>
  <article class="surface card guide">
    <h2>Trading safety</h2>
    <ul>
      <li>Check the other party in the <RouterLink to="/database">full database</RouterLink> and with a Facebook link check before paying.</li>
      <li>Use a trusted middleman from the published trusted list, and verify the middleman account is the real one - impersonation is common.</li>
      <li>Never pay first to an unknown account, and treat rushed deadlines as a risk sign.</li>
      <li>Keep screenshots and receipts, but redact passwords, OTPs and full emails before sharing evidence.</li>
    </ul>
    <h2>Account sharing and linking safety</h2>
    <ul>
      <li>Lending your account lets the other person add a login provider they control. That linked provider can keep opening your account even after you change a password elsewhere.</li>
      <li>Review linked providers in the game settings regularly. If an unwanted link exists, contact official Sky support by thatgamecompany - do not pay third parties who promise to unlink it.</li>
      <li>Never share OTPs, recovery codes, session tokens or full account emails.</li>
    </ul>
    <h2>Evidence and privacy</h2>
    <ul>
      <li>Evidence should show dates, names and the transaction, with private victim details removed.</li>
      <li>A published report is an allegation, not a verdict. If a report about you is wrong, use the <RouterLink to="/appeal">appeal page</RouterLink>.</li>
    </ul>
    <h2>Official support</h2>
    <p>Sky: Children of the Light support is provided by thatgamecompany through the in-game help and the official support site at <a href="https://thatgamecompany.helpshift.com/" target="_blank" rel="noopener noreferrer">thatgamecompany.helpshift.com</a>. Provider unlink rules differ by provider (Google, Nintendo, Apple, Facebook, PlayStation, Xbox) and can change, so follow the current official instructions rather than community workarounds.</p>
  </article>
</template>
<style scoped>.guide{max-width:var(--read-max);line-height:1.65} li{margin:.35rem 0}</style>
