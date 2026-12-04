<script setup lang="ts">
import { computed } from 'vue'
import {
  PhHouse, PhShieldCheck, PhDatabase, PhFilePlus, PhBookOpen, PhScales,
  PhMagnifyingGlass, PhSlidersHorizontal, PhUser, PhPhone, PhBank, PhLink,
  PhEnvelope, PhCaretRight, PhCaretLeft, PhSun, PhMoon, PhGlobe, PhList, PhX, PhArrowSquareOut,
  PhRows, PhSquaresFour, PhImage, PhCopy, PhTrash, PhFacebookLogo, PhChatCircleText, PhCheckCircle
} from '@phosphor-icons/vue'

// Single icon system for the whole app: Phosphor Icons, imported individually
// so unused icons never reach the bundle. Call sites use stable semantic names;
// weights follow the design system - regular by default, duotone for primary
// actions and feature shortcuts, fill for the active navigation item.
const registry: Record<string, unknown> = {
  home: PhHouse,
  shield: PhShieldCheck,
  database: PhDatabase,
  report: PhFilePlus,
  guide: PhBookOpen,
  appeal: PhScales,
  search: PhMagnifyingGlass,
  filter: PhSlidersHorizontal,
  user: PhUser,
  phone: PhPhone,
  bank: PhBank,
  link: PhLink,
  mail: PhEnvelope,
  chevron: PhCaretRight, 'caret-left': PhCaretLeft,
  sun: PhSun,
  moon: PhMoon,
  globe: PhGlobe,
  menu: PhList,
  x: PhX,
  external: PhArrowSquareOut,
  rows: PhRows,
  grid: PhSquaresFour,
  image: PhImage, copy: PhCopy,
  trash: PhTrash,
  facebook: PhFacebookLogo, 'check-circle': PhCheckCircle,
  chat: PhChatCircleText
}
const props = withDefaults(defineProps<{
  name: string
  size?: number
  weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'
}>(), { size: 20, weight: 'regular' })
const component = computed(() => registry[props.name] ?? PhHouse)
</script>
<template>
  <component :is="component" :size="size" :weight="weight" class="icon" aria-hidden="true" />
</template>
