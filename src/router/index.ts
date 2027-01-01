import {
  createRouter,
  createWebHistory,
} from 'vue-router'

import loginpage from '@/pages/loginpage.vue'
import registerpage from '@/pages/registerpage.vue'
import homepage from '@/pages/homepage.vue'
import lehrgangpage from '@/pages/lehrgangpage.vue'
import logpage from '@/pages/logpage.vue'
import benutzerpage from '@/pages/benutzerpage.vue'
import profilpage from '@/pages/profilpage.vue'
import emailbestaetigungpage from '@/pages/emailbestaetigungpage.vue'

import { loadCurrentUser } from '@/services/auth'

const router = createRouter({
  history: createWebHistory(
    import.meta.env.BASE_URL,
  ),

  routes: [
    {
      path: '/email-bestaetigen',
      name: 'email-bestaetigen',
      component: emailbestaetigungpage,
    },
    {
      path: '/profil',
      name: 'profil',
      component: profilpage,
    },
    {
      path: '/',
      name: 'login',
      component: loginpage,
    },
    {
      path: '/register',
      name: 'register',
      component: registerpage,
    },
    {
      path: '/home',
      name: 'home',
      component: homepage,
    },
    {
      path: '/lehrgang',
      name: 'lehrgang',
      component: lehrgangpage,
    },
    {
      path: '/logs',
      name: 'logs',
      component: logpage,
    },
    {
      path: '/benutzer',
      name: 'benutzer',
      component: benutzerpage,
      meta: {
        admin: true,
      },
    },
  ],
})

router.beforeEach(async to => {
  if (
    to.path === '/' ||
    to.path === '/register' ||
    to.path === '/email-bestaetigen'
  ) {
    return
  }

  const user = await loadCurrentUser()

  if (!user) {
    return {
      path: '/',
      query: {
        reason: 'session',
      },
    }
  }

  if (
    to.meta.admin &&
    user.rolle !== 'admin'
  ) {
    return {
      path: '/home',
    }
  }
})

export default router
