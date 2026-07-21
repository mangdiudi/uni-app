<template>
  <div class="admin-layout" v-if="!isLoginPage">
    <!-- 侧边栏 — 铁墨釉面 -->
    <aside class="sidebar" :class="{ collapsed: isCollapsed }">
      <div class="sidebar-brand">
        <div class="brand-stamp">智</div>
        <div class="brand-text-wrap" v-show="!isCollapsed">
          <span class="brand-text">智味</span>
          <span class="brand-sub">AI RECIPE ADMIN</span>
        </div>
      </div>

      <el-menu
        :default-active="currentRoute"
        :collapse="isCollapsed"
        router
        class="sidebar-menu"
        background-color="transparent"
        text-color="rgba(249,248,246,0.55)"
        active-text-color="#ffffff"
      >
        <el-menu-item index="/dashboard">
          <el-icon><Monitor /></el-icon>
          <template #title>数据概览</template>
        </el-menu-item>

        <el-menu-item index="/recipes">
          <el-icon><Food /></el-icon>
          <template #title>菜谱管理</template>
        </el-menu-item>

        <el-menu-item index="/categories">
          <el-icon><Grid /></el-icon>
          <template #title>分类管理</template>
        </el-menu-item>

        <el-menu-item index="/ingredients">
          <el-icon><Apple /></el-icon>
          <template #title>食材营养库</template>
        </el-menu-item>

        <el-menu-item index="/users">
          <el-icon><User /></el-icon>
          <template #title>用户管理</template>
        </el-menu-item>

        <div class="menu-section-label" v-show="!isCollapsed">AI 系统</div>

        <el-menu-item index="/logs">
          <el-icon><Document /></el-icon>
          <template #title>API 日志</template>
        </el-menu-item>

        <el-menu-item index="/ai-configs">
          <el-icon><Setting /></el-icon>
          <template #title>AI 模型配置</template>
        </el-menu-item>
      </el-menu>

      <div class="sidebar-footer">
        <el-button
          :icon="isCollapsed ? Expand : Fold"
          circle
          size="small"
          @click="isCollapsed = !isCollapsed"
          class="collapse-btn"
        />
      </div>
    </aside>

    <!-- 主内容区 -->
    <div class="main-area">
      <!-- 顶栏 -->
      <header class="topbar">
        <div class="topbar-left">
          <h3 class="page-title">{{ currentPageTitle }}</h3>
        </div>
        <div class="topbar-right">
          <el-tag size="small" type="warning" effect="plain">
            <el-icon><MagicStick /></el-icon>
            <span style="margin-left: 4px">{{ serverStatus }}</span>
          </el-tag>
          <el-divider direction="vertical" />
          <div class="admin-info">
            <div class="admin-avatar">{{ adminInitial }}</div>
            <div class="admin-detail">
              <span class="admin-name">{{
                adminUser.nickName || "管理员"
              }}</span>
              <span class="admin-role">{{ roleLabel }}</span>
            </div>
          </div>
          <el-button text @click="handleLogout" class="logout-btn">
            <el-icon><SwitchButton /></el-icon>
          </el-button>
        </div>
      </header>

      <!-- 内容 -->
      <main class="content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>

  <!-- 登录页不套布局 -->
  <router-view v-else />
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Expand, Fold, SwitchButton } from "@element-plus/icons-vue";
import { healthCheck } from "./api/request";

const route = useRoute();
const router = useRouter();
const isCollapsed = ref(false);
const serverStatus = ref("检测中");

const isLoginPage = computed(() => route.path === "/login");
const currentRoute = computed(() => route.path);

const titleMap = {
  "/dashboard": "数据概览",
  "/recipes": "菜谱管理",
  "/categories": "分类管理",
  "/ingredients": "食材营养库",
  "/users": "用户管理",
  "/logs": "API 日志",
  "/ai-configs": "AI 模型配置",
};

const currentPageTitle = computed(() => titleMap[route.path] || "智味后台");

// 从 localStorage 读取管理员信息
const adminUser = ref({});
const adminInitial = computed(
  () => adminUser.value.nickName?.charAt(0) || "管"
);
const roleLabel = computed(() => {
  const map = { super_admin: "超级管理员", admin: "管理员" };
  return map[adminUser.value.role] || "管理员";
});

const handleLogout = () => {
  localStorage.removeItem("admin_token");
  localStorage.removeItem("admin_user");
  router.push("/login");
};

onMounted(async () => {
  // 读取管理员信息
  try {
    const str = localStorage.getItem("admin_user");
    if (str) adminUser.value = JSON.parse(str);
  } catch (e) {}

  // 服务状态检测
  try {
    const res = await healthCheck();
    serverStatus.value = res.success ? "服务在线" : "服务异常";
  } catch (e) {
    serverStatus.value = "服务离线";
  }
});
</script>

<style lang="scss" scoped>
.admin-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

// --- 铁墨侧栏 ---
.sidebar {
  width: 224px;
  background: linear-gradient(180deg, #2d2d2d 0%, #3d3520 100%);
  display: flex;
  flex-direction: column;
  transition: width 0.25s ease;
  flex-shrink: 0;
  position: relative;

  &::after {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    right: 0;
    width: 1px;
    background: linear-gradient(
      180deg,
      transparent,
      rgba(212, 175, 55, 0.18),
      transparent
    );
  }

  &.collapsed {
    width: 64px;
  }
}

.sidebar-brand {
  height: 64px;
  display: flex;
  align-items: center;
  padding: 0 18px;
  gap: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
}

.brand-stamp {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: #d4af37;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: "Noto Serif SC", serif;
  font-size: 18px;
  font-weight: 900;
  color: #2d2d2d;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(212, 175, 55, 0.3);
}

.brand-text-wrap {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.brand-text {
  font-family: "Noto Serif SC", serif;
  font-size: 16px;
  font-weight: 700;
  color: #f9f8f6;
  white-space: nowrap;
  letter-spacing: 1px;
}

.brand-sub {
  font-size: 9px;
  color: rgba(249, 248, 246, 0.3);
  letter-spacing: 1.5px;
  text-transform: uppercase;
  margin-top: 2px;
}

.sidebar-menu {
  flex: 1;
  overflow-y: auto;
  padding: 8px;

  :deep(.el-menu-item) {
    border-radius: 8px;
    margin-bottom: 2px;
    height: 42px;
    line-height: 42px;
    font-size: 14px;

    &:hover {
      background: rgba(255, 255, 255, 0.04) !important;
      color: rgba(249, 248, 246, 0.8) !important;
    }

    &.is-active {
      background: #d4af37 !important;
      color: #2d2d2d !important;
      font-weight: 600;
      box-shadow: 0 2px 8px rgba(212, 175, 55, 0.25);
    }
  }
}

.menu-section-label {
  padding: 16px 16px 6px;
  font-size: 11px;
  color: rgba(249, 248, 246, 0.25);
  letter-spacing: 1px;
  text-transform: uppercase;
}

.sidebar-footer {
  padding: 12px;
  display: flex;
  justify-content: center;
  border-top: 1px solid rgba(255, 255, 255, 0.04);
}

.collapse-btn {
  background: rgba(255, 255, 255, 0.06) !important;
  border: none !important;
  color: rgba(249, 248, 246, 0.5) !important;

  &:hover {
    background: rgba(255, 255, 255, 0.1) !important;
    color: rgba(249, 248, 246, 0.8) !important;
  }
}

// --- 主内容区 ---
.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #f4f2ec;
}

.topbar {
  height: 60px;
  background: #ffffff;
  border-bottom: 1px solid #e0dcd1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  flex-shrink: 0;
}

.topbar-left {
  display: flex;
  align-items: center;
}

.page-title {
  font-family: "Noto Serif SC", serif;
  font-size: 18px;
  font-weight: 700;
  color: #2d2d2d;
  letter-spacing: 0.5px;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.admin-avatar {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #d4af37;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  color: #2d2d2d;
}

.admin-detail {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.admin-name {
  font-size: 13px;
  font-weight: 600;
  color: #2d2d2d;
}

.admin-role {
  font-size: 11px;
  color: #8a8980;
}

.logout-btn {
  color: #8a8980;
  &:hover {
    color: #c44a3d;
  }
}

// --- 内容区 ---
.content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}

// 过渡动画
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
