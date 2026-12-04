import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../features/HomeView.vue'
import DatabaseView from '../features/DatabaseView.vue'
import DetailView from '../features/DetailView.vue'
import ReportView from '../features/ReportView.vue'
import CheckView from '../features/CheckView.vue'
import GuideView from '../features/GuideView.vue'
import AppealView from '../features/AppealView.vue'
import TrustedView from '../features/TrustedView.vue'
import AboutView from '../features/AboutView.vue'
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/database', name: 'database', component: DatabaseView },
    { path: '/report/:id', name: 'report-detail', component: DetailView },
    { path: '/profile/:id', name: 'profile-detail', component: DetailView },
    { path: '/report', name: 'report', component: ReportView },
    { path: '/check', name: 'check', component: CheckView },
    { path: '/guide', name: 'guide', component: GuideView },
    { path: '/appeal', name: 'appeal', component: AppealView },
    { path: '/trusted', name: 'trusted', component: TrustedView },
    { path: '/about', name: 'about', component: AboutView },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ],
  scrollBehavior: () => ({ top: 0 })
})
