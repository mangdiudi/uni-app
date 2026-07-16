<template>
  <div class="login-page">
    <div class="login-bg"></div>
    <div class="login-box">
      <div class="login-brand">
        <div class="brand-stamp">智</div>
        <div class="brand-text-wrap">
          <span class="brand-text">智味</span>
          <span class="brand-sub">AI RECIPE ADMIN</span>
        </div>
      </div>

      <h2 class="login-title">账号登录</h2>
      <p class="login-sub">请输入管理员账号和密码</p>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="用户名"
            size="large"
            :prefix-icon="User"
          />
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="密码"
            size="large"
            show-password
            :prefix-icon="Lock"
          />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            style="width: 100%"
            @click="handleLogin"
          >
            登 录
          </el-button>
        </el-form-item>
      </el-form>

      <div class="login-tip">
        <el-icon><InfoFilled /></el-icon>
        默认账号: <code>admin</code> / 密码: <code>admin123</code>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { User, Lock, InfoFilled } from "@element-plus/icons-vue";
import { adminLogin } from "../api/request";

const router = useRouter();
const formRef = ref(null);
const loading = ref(false);

const form = reactive({
  username: "",
  password: "",
});

const rules = {
  username: [{ required: true, message: "请输入用户名", trigger: "blur" }],
  password: [{ required: true, message: "请输入密码", trigger: "blur" }],
};

const handleLogin = async () => {
  if (!formRef.value) return;
  await formRef.value.validate(async (valid) => {
    if (!valid) return;
    loading.value = true;
    try {
      const res = await adminLogin(form);
      if (res.success && res.data?.token) {
        localStorage.setItem("admin_token", res.data.token);
        localStorage.setItem("admin_user", JSON.stringify(res.data.userInfo));
        ElMessage.success("登录成功");
        router.push("/dashboard");
      } else {
        ElMessage.error(res.errMsg || "登录失败");
      }
    } catch (e) {
      ElMessage.error(e.message || "登录失败");
    } finally {
      loading.value = false;
    }
  });
};
</script>

<style lang="scss" scoped>
.login-page {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #2d2d2d 0%, #3d3520 100%);
}

.login-bg {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(
      circle at 20% 20%,
      rgba(212, 175, 55, 0.15) 0%,
      transparent 50%
    ),
    radial-gradient(
      circle at 80% 80%,
      rgba(184, 115, 46, 0.1) 0%,
      transparent 50%
    );
  pointer-events: none;
}

.login-box {
  width: 400px;
  background: #fff;
  border-radius: 14px;
  padding: 36px 32px 28px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.2);
  position: relative;
  z-index: 1;
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}

.brand-stamp {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: #d4af37;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: "Noto Serif SC", serif;
  font-size: 20px;
  font-weight: 900;
  color: #2d2d2d;
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.3);
}

.brand-text-wrap {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.brand-text {
  font-family: "Noto Serif SC", serif;
  font-size: 18px;
  font-weight: 700;
  color: #2d2d2d;
  letter-spacing: 1px;
}

.brand-sub {
  font-size: 10px;
  color: #8a8980;
  letter-spacing: 1.5px;
  margin-top: 2px;
}

.login-title {
  font-family: "Noto Serif SC", serif;
  font-size: 22px;
  font-weight: 700;
  color: #2d2d2d;
  margin-bottom: 4px;
}

.login-sub {
  font-size: 13px;
  color: #8a8980;
  margin-bottom: 24px;
}

.login-tip {
  margin-top: 8px;
  padding: 10px 12px;
  background: rgba(212, 175, 55, 0.08);
  border-radius: 6px;
  font-size: 12px;
  color: #6b645c;
  display: flex;
  align-items: center;
  gap: 6px;

  code {
    background: rgba(45, 45, 45, 0.08);
    padding: 1px 6px;
    border-radius: 4px;
    font-family: "SF Mono", Consolas, monospace;
    color: #b8732e;
    font-weight: 600;
  }
}
</style>
