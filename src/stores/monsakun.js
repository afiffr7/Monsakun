import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { CHALLENGE_CATEGORIES, CHALLENGE_LEVELS } from '@/data/challenges'

const STORAGE_KEY = 'monsakun-progress-v1'
const DEFAULT_COMPLETED = ['penjumlahan-1', 'penjumlahan-2', 'penjumlahan-3']

function loadSavedProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [...DEFAULT_COMPLETED]
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed
    return [...DEFAULT_COMPLETED]
  } catch {
    return [...DEFAULT_COMPLETED]
  }
}

export const useMonsakunStore = defineStore('monsakun', () => {
  const profile = ref({
    name: 'Alya Putri',
    shortName: 'Alya',
    motto: 'Pelajar kecil, pemimpi besar.',
    grade: '3 SD',
    school: 'SD Nusantara',
  })

  const completedLevelIds = ref(loadSavedProgress())

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedLevelIds.value))
    } catch {
      // ignore storage errors in restricted environments
    }
  }

  const totalLevelsCount = computed(() =>
    CHALLENGE_CATEGORIES.reduce((sum, cat) => sum + cat.totalLevels, 0)
  )

  const completedCount = computed(() => completedLevelIds.value.length)

  const learningPoints = computed(() => completedLevelIds.value.length * 10)

  const activeChallengesCount = computed(() => {
    const activeCats = new Set()
    for (const id of completedLevelIds.value) {
      const cat = id.split('-')[0]
      if (cat) activeCats.add(cat)
    }
    return activeCats.size
  })

  function isLevelCompleted(levelId) {
    return completedLevelIds.value.includes(levelId)
  }

  function markLevelCompleted(levelId) {
    if (!completedLevelIds.value.includes(levelId)) {
      completedLevelIds.value.push(levelId)
      persist()
    }
  }

  function getCategoryCompletedCount(categoryId) {
    const levels = CHALLENGE_LEVELS[categoryId] || []
    return levels.filter((lvl) => completedLevelIds.value.includes(lvl.id)).length
  }

  function resetProgress() {
    completedLevelIds.value = []
    persist()
  }

  function evaluateStory(levelObj, slotCardIds) {
    if (!levelObj) {
      return { isCorrect: false, title: 'Data tidak ditemukan', message: 'Level tidak valid.' }
    }

    if (slotCardIds.some((id) => !id)) {
      return {
        isCorrect: false,
        title: 'Cerita belum lengkap',
        message: 'Lengkapi semua kotak cerita terlebih dahulu sebelum memeriksa.',
      }
    }

    const matchesPrimary = levelObj.solution.every((id, idx) => slotCardIds[idx] === id)
    const matchesAlternative =
      Array.isArray(levelObj.alternativeSolutions) &&
      levelObj.alternativeSolutions.some((alt) =>
        alt.every((id, idx) => slotCardIds[idx] === id)
      )

    if (matchesPrimary || matchesAlternative) {
      markLevelCompleted(levelObj.id)
      return {
        isCorrect: true,
        title: 'Cerita Tepat!',
        message: levelObj.explanation,
      }
    }

    // Diagnose specific Monsakun mistake
    const cardMap = new Map(levelObj.cards.map((c) => [c.id, c]))
    const chosenCards = slotCardIds.map((id) => cardMap.get(id)).filter(Boolean)

    // 1. Check if any distractor card was picked
    const distractor = chosenCards.find((c) => c.role.startsWith('distractor'))
    if (distractor) {
      return {
        isCorrect: false,
        title: 'Kalimat pengecoh terpilih',
        message:
          distractor.feedbackHint ||
          'Salah satu kalimat belum sesuai dengan operasi matematika pada soal ini.',
      }
    }

    // 2. Check sentence ordering (Question must be at the end, Init at the start)
    const lastCard = chosenCards[chosenCards.length - 1]
    if (lastCard && lastCard.role !== 'question') {
      return {
        isCorrect: false,
        title: 'Urutan cerita belum tepat',
        message:
          'Kalimat pertanyaan seharusnya diletakkan di kotak paling akhir setelah kalimat cerita.',
      }
    }

    const firstCard = chosenCards[0]
    if (firstCard && firstCard.role !== 'init') {
      return {
        isCorrect: false,
        title: 'Urutan awal belum tepat',
        message:
          'Mulailah dengan kalimat kondisi awal sebelum kalimat perubahan atau pertanyaan.',
      }
    }

    return {
      isCorrect: false,
      title: 'Urutan langkah belum sesuai',
      message:
        'Periksa kembali urutan perubahan cerita agar sesuai dengan urutan operasi matematika target.',
    }
  }

  return {
    profile,
    completedLevelIds,
    totalLevelsCount,
    completedCount,
    learningPoints,
    activeChallengesCount,
    isLevelCompleted,
    markLevelCompleted,
    getCategoryCompletedCount,
    resetProgress,
    evaluateStory,
  }
})
