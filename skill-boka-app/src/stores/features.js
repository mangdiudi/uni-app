import { defineStore } from 'pinia'
import { getFeatureFlags } from '../utils/request'

export const useFeatureStore = defineStore('features', {
  state: () => ({
    merchantEnabled: true,
    loaded: false
  }),
  actions: {
    async loadFlags() {
      try {
        const res = await getFeatureFlags()
        if (res.success) {
          this.merchantEnabled = res.data.merchantEnabled !== false
          this.loaded = true
        }
      } catch (e) {
        console.error('获取功能开关失败:', e)
        this.loaded = true // 失败时默认开放
      }
    }
  }
})
