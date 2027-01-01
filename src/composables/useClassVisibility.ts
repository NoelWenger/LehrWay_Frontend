import {
  computed,
  ref,
  watch,
  type Ref,
} from 'vue'

import type { SchoolClass } from '@/types/lehrway'

export function useClassVisibility(
  classes: Readonly<Ref<SchoolClass[]>>,
  preferenceKey: Readonly<Ref<string>>,
  schoolYear: Readonly<Ref<string>>,
  searching: Readonly<Ref<boolean>>,
) {
  const limit = ref(5)
  const expanded = ref(false)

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

        limit.value = validLimit(stored)
          ? stored
          : 5
      } catch {
        limit.value = 5
      }

      expanded.value = false
    },
    { immediate: true },
  )

  watch(limit, value => {
    expanded.value = false

    try {
      localStorage.setItem(
        preferenceKey.value,
        String(value),
      )
    } catch {
      // Die Ansicht funktioniert auch ohne Browserspeicher.
    }
  })

  watch(
    [schoolYear, searching],
    () => {
      expanded.value = false
    },
  )

  const sortedClasses = computed(() =>
    [...classes.value].sort(
      (a, b) =>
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
    if (validLimit(value)) {
      limit.value = value
    }
  }

  function toggleExpanded() {
    expanded.value = !expanded.value
  }

  return {
    limit,
    expanded,
    visibleClasses,
    hiddenClassCount,
    setLimit,
    toggleExpanded,
  }
}
