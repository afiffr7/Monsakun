<script setup>
import { RouterView } from 'vue-router'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'

const route = useRoute()
const showNavbar = computed(() => !['login', 'register'].includes(route.name))
</script>

<template>
  <div class="app-shell">
    <AppNavbar v-if="showNavbar" />
    <main class="page-main" :class="{ 'auth-main': !showNavbar }">
      <RouterView />
    </main>
  </div>
</template>
