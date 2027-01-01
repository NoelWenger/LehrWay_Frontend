<script setup lang="ts">
import './assets/main.css'

import ConfirmDialog from '@/components/ConfirmDialog.vue'
import AppErrorNotice from '@/components/AppErrorNotice.vue'
</script>

<template>
  <router-view />
  <ConfirmDialog />
  <AppErrorNotice />
</template>
