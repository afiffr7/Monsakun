<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { supabase } from '../../utils/supabase'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const isRegister = computed(() => route.name === 'register')
const username = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

function authEmailForUsername(value) {
  return `${value}@monsakun.invalid`
}

const redirectTarget = computed(() => {
  const target = route.query.redirect
  return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')
    ? target
    : '/'
})

async function submit() {
  errorMessage.value = ''
  const normalizedUsername = username.value.trim().toLowerCase()

  if (!/^[a-z0-9_-]{3,50}$/.test(normalizedUsername)) {
    errorMessage.value = 'Username harus 3–50 karakter: huruf, angka, garis bawah, atau tanda hubung.'
    return
  }

  loading.value = true

  try {
    if (isRegister.value) {
      const { data, error } = await supabase.auth.signUp({
        email: authEmailForUsername(normalizedUsername),
        password: password.value,
        options: {
          data: { username: normalizedUsername },
        },
      })

      if (error) {
        errorMessage.value = error.message
        return
      }

      if (data.session) {
        const { error: sessionError } = await auth.refreshSession()
        if (sessionError) {
          errorMessage.value = sessionError.message
          return
        }
        await router.replace(redirectTarget.value)
      } else {
        errorMessage.value =
          'Supabase masih meminta verifikasi email. Agar login username bisa dipakai, minta pengelola menonaktifkan konfirmasi email, hapus akun yang belum terkonfirmasi, lalu daftar kembali.'
      }
      return
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: authEmailForUsername(normalizedUsername),
      password: password.value,
    })

    if (error) {
      errorMessage.value = error.message
      return
    }

    const { error: sessionError } = await auth.refreshSession()
    if (sessionError) {
      errorMessage.value = sessionError.message
      return
    }

    await router.replace(redirectTarget.value)
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : 'Terjadi kesalahan saat menghubungi Supabase.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="auth-page">
    <RouterLink to="/" class="auth-brand" aria-label="Monsakun, kembali ke beranda">
      <span class="brand-badge">m</span>
      <span class="brand-name">monsakun</span>
    </RouterLink>

    <div class="auth-card">
      <div class="auth-heading">
        <span class="auth-eyebrow">{{ isRegister ? 'MULAI BELAJAR' : 'SENANG BERTEMU LAGI' }}</span>
        <h1>{{ isRegister ? 'Buat akun' : 'Masuk ke Monsakun' }}</h1>
        <p>
          {{
            isRegister
              ? 'Simpan perjalanan belajarmu dan lanjutkan kapan saja.'
              : 'Masuk untuk melihat profil dan progres belajarmu.'
          }}
        </p>
      </div>

      <form class="auth-form" @submit.prevent="submit">
        <label v-if="isRegister" class="auth-field">
          <span>Username</span>
          <input
            v-model="username"
            type="text"
            name="username"
            autocomplete="username"
            minlength="3"
            maxlength="50"
            pattern="[A-Za-z0-9_-]{3,50}"
            placeholder="Contoh: alya4"
            required
          >
        </label>

        <label v-else class="auth-field">
          <span>Username</span>
          <input
            v-model="username"
            type="text"
            name="username"
            autocomplete="username"
            minlength="3"
            maxlength="50"
            pattern="[A-Za-z0-9_-]{3,50}"
            placeholder="Masukkan username"
            required
          >
        </label>

        <label class="auth-field">
          <span>Kata sandi</span>
          <input
            v-model="password"
            type="password"
            name="password"
            :autocomplete="isRegister ? 'new-password' : 'current-password'"
            minlength="6"
            placeholder="Minimal 6 karakter"
            required
          >
        </label>

        <p v-if="auth.initializationError" class="auth-message auth-message-error" role="alert">
          Tidak dapat memeriksa sesi: {{ auth.initializationError }}
        </p>
        <p v-if="errorMessage" class="auth-message auth-message-error" role="alert">
          {{ errorMessage }}
        </p>
        <button class="auth-submit" type="submit" :disabled="loading">
          {{ loading ? 'Memproses...' : isRegister ? 'Buat akun' : 'Masuk' }}
        </button>
      </form>

      <p class="auth-switch">
        {{ isRegister ? 'Sudah punya akun?' : 'Belum punya akun?' }}
        <RouterLink :to="isRegister ? { name: 'login' } : { name: 'register' }">
          {{ isRegister ? 'Masuk' : 'Daftar' }}
        </RouterLink>
      </p>
    </div>
  </section>
</template>

<style src="@/styles/auth.css"></style>
