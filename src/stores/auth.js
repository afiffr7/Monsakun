import { ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '../../utils/supabase'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const profile = ref(null)
  const ready = ref(false)
  const initializationError = ref('')
  const profileError = ref('')
  let initialization

  async function loadProfile(userId) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('username, level')
        .eq('id', userId)
        .maybeSingle()

      if (user.value?.id !== userId) return

      if (error) {
        profileError.value = error.message
        return
      }

      if (!data) {
        profileError.value = 'Profil belum ditemukan. Periksa konfigurasi tabel users di Supabase.'
        return
      }

      profile.value = data
      profileError.value = ''
    } catch (error) {
      if (user.value?.id === userId) {
        profileError.value =
          error instanceof Error ? error.message : 'Tidak dapat memuat profil dari Supabase.'
      }
    }
  }

  function applySession(session) {
    user.value = session?.user ?? null
    profile.value = null
    profileError.value = ''

    if (user.value) {
      const userId = user.value.id
      setTimeout(() => {
        void loadProfile(userId)
      }, 0)
    }
  }

  function initialize() {
    if (!initialization) {
      initialization = (async () => {
        try {
          const { data, error } = await supabase.auth.getSession()

          if (error) {
            initializationError.value = error.message
          } else {
            applySession(data.session)
          }
        } catch (error) {
          initializationError.value =
            error instanceof Error ? error.message : 'Tidak dapat memeriksa sesi Supabase.'
        } finally {
          supabase.auth.onAuthStateChange((_event, session) => {
            applySession(session)
          })
          ready.value = true
        }
      })()
    }

    return initialization
  }

  function signOut() {
    return supabase.auth.signOut().then((result) => {
      if (!result.error) applySession(null)
      return result
    })
  }

  async function refreshSession() {
    const { data, error } = await supabase.auth.getSession()
    if (!error) applySession(data.session)
    return { error }
  }

  async function refreshProfile() {
    if (user.value?.id) {
      await loadProfile(user.value.id)
    }
  }

  return {
    user,
    profile,
    ready,
    initializationError,
    profileError,
    initialize,
    signOut,
    refreshSession,
    refreshProfile,
  }
})
