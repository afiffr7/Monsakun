<script setup>
import { RouterView } from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'
import { ref, onMounted } from 'vue'
import { supabase } from '../utils/supabase'

const todos = ref([])

async function getTodos() {
  const { data } = await supabase.from('todos').select()
  todos.value = data
}

onMounted(() => {
  getTodos()
})
</script>

<template>
  <div class="app-shell">
    <AppNavbar />
    <main class="page-main">
      <RouterView />
    </main>
  </div>
</template>
