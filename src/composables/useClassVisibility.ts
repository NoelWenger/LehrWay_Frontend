import { computed, ref, watch, type Ref } from 'vue'

import { request, json } from '@/services/lehrway-api'
import { currentUser } from '@/services/auth'
import type { SchoolClass } from '@/types/lehrway'

interface FavoriteResponse {
  userId: number
  year: number
  favoriteIds: number[]
}

export function useClassVisibility(
  classes: Readonly<Ref<SchoolClass[]>>,
  preferenceKey: Readonly<Ref<string>>,
  schoolYear: Readonly<Ref<string>>,
  searching: Readonly<Ref<boolean>>,
) {
  const limit = ref(5)
  const expanded = ref(false)

  const favoriteIds = ref<number[]>([])
  const favoritesLoading = ref(false)
  const favoritesSaving = ref(false)
  const favoritesReady = ref(false)
  const favoritesError = ref('')

  let requestVersion = 0

  const collator = new Intl.Collator('de-CH', {
    numeric: true,
    sensitivity: 'base',
  })

  function validLimit(value: number) {
    return Number.isSafeInteger(value) && value >= 1
  }

  watch(
    preferenceKey,
    key => {
      try {
        const stored = Number(localStorage.getItem(key))

        limit.value = validLimit(stored) ? stored : 5
      } catch {
        limit.value = 5
      }

      expanded.value = false
    },
    { immediate: true, flush: 'sync' },
  )

  watch(
    limit,
    value => {
      expanded.value = false

      try {
        localStorage.setItem(
          preferenceKey.value,
          String(value),
        )
      } catch {
        // Die Ansicht funktioniert auch ohne Browserspeicher.
      }
    },
    { flush: 'sync' },
  )

  watch(
    [schoolYear, () => currentUser.value?.id],
    () => {
      requestVersion++

      favoriteIds.value = []
      favoritesReady.value = false
      favoritesLoading.value = false
      favoritesSaving.value = false
      favoritesError.value = ''
      expanded.value = false
    },
    { flush: 'sync' },
  )

  watch(searching, () => {
    expanded.value = false
  })

  watch(
    () => currentUser.value?.id,
    userId => {
      if (userId) void loadFavorites()
    },
  )

  const favoriteSet = computed(
    () => new Set(favoriteIds.value),
  )

  const sortedClasses = computed(() =>
    [...classes.value].sort(
      (a, b) =>
        Number(favoriteSet.value.has(b.id)) -
        Number(favoriteSet.value.has(a.id)) ||
        collator.compare(a.name, b.name) ||
        a.id - b.id,
    ),
  )

  const visibleClasses = computed(() =>
    expanded.value || searching.value
      ? sortedClasses.value
      : sortedClasses.value.slice(0, limit.value),
  )

  const hiddenClassCount = computed(() =>
    Math.max(
      0,
      sortedClasses.value.length - limit.value,
    ),
  )

  function setLimit(value: number) {
    if (!validLimit(value)) return

    if (value < favoriteIds.value.length) {
      favoritesError.value =
        'Entferne zuerst Favoriten, bevor du die Anzahl weiter verkleinerst.'
      return
    }

    favoritesError.value = ''
    limit.value = value
  }

  function toggleExpanded() {
    expanded.value = !expanded.value
  }

  function applyFavorites(
    result: FavoriteResponse,
    userId: number,
    year: number,
  ) {
    if (
      result.userId !== userId ||
      result.year !== year ||
      !Array.isArray(result.favoriteIds) ||
      result.favoriteIds.some(
        id => !Number.isSafeInteger(id) || id <= 0,
      )
    ) {
      throw new Error(
        'Die API hat ungültige Favoritendaten zurückgegeben.',
      )
    }

    favoriteIds.value = [...new Set(result.favoriteIds)]

    // Auf einem anderen Gerät kann eine kleinere Anzeige
    // gespeichert sein. Bestehende Favoriten bleiben erhalten.
    limit.value = Math.max(
      limit.value,
      favoriteIds.value.length,
    )

    favoritesReady.value = true
  }

  async function loadFavorites() {
    const userId = currentUser.value?.id

    if (!userId) return false

    const year = Number(schoolYear.value.split('/')[0])
    const version = ++requestVersion

    favoritesLoading.value = true
    favoritesReady.value = false
    favoritesError.value = ''

    try {
      const result = await request<FavoriteResponse>(
        `/klassen-favoriten?year=${year}&expectedUserId=${userId}`,
      )

      if (version !== requestVersion) return false

      applyFavorites(result, userId, year)

      return true
    } catch (error) {
      if (version === requestVersion) {
        favoritesError.value = error instanceof Error
          ? error.message
          : 'Favoriten konnten nicht geladen werden.'
      }

      return false
    } finally {
      if (version === requestVersion) {
        favoritesLoading.value = false
      }
    }
  }

  async function toggleFavorite(classId: number) {
    const userId = currentUser.value?.id

    if (
      !userId ||
      !favoritesReady.value ||
      favoritesLoading.value ||
      favoritesSaving.value
    ) {
      return
    }

    if (
      !classes.value.some(
        klasse => klasse.id === classId,
      )
    ) {
      return
    }

    const favorite = !favoriteSet.value.has(classId)

    if (
      favorite &&
      favoriteIds.value.length >= limit.value
    ) {
      favoritesError.value =
        'Alle Favoritenplätze sind belegt. ' +
        'Entferne einen Stern oder erhöhe die Anzahl angezeigter Klassen.'
      return
    }

    const year = Number(schoolYear.value.split('/')[0])
    const version = ++requestVersion

    favoritesSaving.value = true
    favoritesError.value = ''

    try {
      const result = await request<FavoriteResponse>(
        `/klassen-favoriten/${classId}`,
        json('PUT', {
          year,
          favorite,
          limit: limit.value,
          expectedUserId: userId,
        }),
      )

      if (version !== requestVersion) return

      applyFavorites(result, userId, year)
    } catch (error) {
      if (version === requestVersion) {
        favoritesError.value = error instanceof Error
          ? error.message
          : 'Der Favorit konnte nicht gespeichert werden.'
      }
    } finally {
      if (version === requestVersion) {
        favoritesSaving.value = false
      }
    }
  }

  return {
    limit,
    expanded,
    visibleClasses,
    hiddenClassCount,
    favoriteIds,
    favoritesLoading,
    favoritesSaving,
    favoritesReady,
    favoritesError,
    setLimit,
    toggleExpanded,
    loadFavorites,
    toggleFavorite,
  }
}
