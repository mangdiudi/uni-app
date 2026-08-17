import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import App from './App.vue'
import './styles/global.scss'

const routes = [
  { path: '/', redirect: '/dashboard' },
  { path: '/login', name: 'Login', component: () => import('./views/Login.vue'), meta: { public: true } },
  { path: '/dashboard', name: 'Dashboard', component: () => import('./views/Dashboard.vue') },
  { path: '/recipes', name: 'Recipes', component: () => import('./views/RecipeList.vue') },
  { path: '/categories', name: 'Categories', component: () => import('./views/CategoryList.vue') },
  { path: '/ingredients', name: 'Ingredients', component: () => import('./views/IngredientList.vue') },
  { path: '/users', name: 'Users', component: () => import('./views/UserList.vue') },
  { path: '/logs', name: 'Logs', component: () => import('./views/ApiLog.vue') },
  { path: '/ai-configs', name: 'AiConfigs', component: () => import('./views/AiConfig.vue') }
]

const router = createRouter({
  history: createWebHistory('/ai-admin/'),
  routes
})

// 路由守卫：未登录跳转到登录页
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('admin_token')
  if (!to.meta.public && !token) {
    next({ path: '/login' })
  } else if (to.path === '/login' && token) {
    next({ path: '/dashboard' })
  } else {
    next()
  }
})

const app = createApp(App)

// 注册所有 Element Plus 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(router)
app.use(ElementPlus, { locale: zhCn })
app.mount('#app')
