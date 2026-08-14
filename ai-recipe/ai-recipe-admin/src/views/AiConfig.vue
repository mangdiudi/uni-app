<template>
  <div class="ai-config">
    <div class="page-header">
      <h2>AI 模型配置</h2>
      <p>管理文本/多模态 AI 模型，DB 无配置时自动回退到后端 .env 环境变量</p>
    </div>

    <!-- 说明 -->
    <el-alert type="info" :closable="false" show-icon class="notice-alert">
      <template #title>
        <div class="notice-content">
          项目中有两类 AI 调用，建议分别配置不同模型：
          <ul class="notice-list">
            <li>
              <el-tag class="status-tag preset" size="small" effect="light"
                >文本模型</el-tag
              >
              用于菜谱生成（需擅长中文 JSON 输出）
            </li>
            <li>
              <el-tag class="status-tag ai" size="small" effect="light"
                >多模态模型</el-tag
              >
              用于食材图片识别（需支持图像输入）
            </li>
          </ul>
          DB 无配置时，将自动回退到后端
          <code class="env-code">.env</code> 中的
          <code class="env-code">AI_BASE_URL / AI_API_KEY / AI_MODEL</code>。
        </div>
      </template>
    </el-alert>

    <!-- 列表标题 -->
    <div class="section-header">
      <h3 class="section-title">配置列表</h3>
      <el-button type="primary" @click="openCreateDialog">
        <el-icon><Plus /></el-icon>新增配置
      </el-button>
    </div>

    <!-- 配置卡片网格 -->
    <div v-loading="loading" class="config-grid">
      <el-card
        v-for="cfg in configs"
        :key="cfg._id"
        shadow="never"
        class="config-card"
        :class="{ 'config-card--disabled': !cfg.enabled }"
      >
        <!-- 头部 -->
        <template #header>
          <div class="config-header">
            <div class="config-title">
              <span class="config-name">{{ cfg.name }}</span>
              <el-tag
                :class="
                  cfg.type === 'multimodal'
                    ? 'status-tag ai'
                    : 'status-tag preset'
                "
                size="small"
                effect="light"
              >
                {{ cfg.type === "multimodal" ? "多模态" : cfg.type === "light" ? "轻量" : "文本" }}
              </el-tag>
              <el-tag
                v-if="cfg.isDefault"
                type="success"
                size="small"
                effect="dark"
              >
                默认
              </el-tag>
              <el-tag
                v-if="!cfg.enabled"
                type="info"
                size="small"
                effect="plain"
              >
                已停用
              </el-tag>
            </div>
            <div class="config-actions">
              <el-button
                type="success"
                text
                size="small"
                :loading="testingId === cfg._id"
                @click="handleTest(cfg)"
              >
                <el-icon><Connection /></el-icon>测试
              </el-button>
              <el-button
                type="primary"
                text
                size="small"
                @click="openEditDialog(cfg)"
              >
                <el-icon><Edit /></el-icon>编辑
              </el-button>
              <el-button
                type="danger"
                text
                size="small"
                @click="handleDelete(cfg)"
              >
                <el-icon><Delete /></el-icon>删除
              </el-button>
            </div>
          </div>
        </template>

        <!-- 内容 -->
        <div class="config-body">
          <div class="config-row">
            <span class="config-label">模型</span>
            <span class="config-value font-mono">{{ cfg.model }}</span>
          </div>
          <div class="config-row">
            <span class="config-label">Base URL</span>
            <span class="config-value font-mono">{{ cfg.baseUrl }}</span>
          </div>
          <div class="config-row">
            <span class="config-label">API Key</span>
            <span class="config-value font-mono">{{
              maskKey(cfg.apiKey)
            }}</span>
          </div>
          <div class="config-row">
            <span class="config-label">参数</span>
            <span class="config-value">
              temp={{ cfg.temperature }} · maxTokens={{ cfg.maxTokens }}
            </span>
          </div>
          <div v-if="cfg.description" class="config-row">
            <span class="config-label">说明</span>
            <span class="config-value">{{ cfg.description }}</span>
          </div>
        </div>

        <!-- 测试结果 -->
        <div
          v-if="testResults[cfg._id]"
          class="config-test"
          :class="
            testResults[cfg._id].ok ? 'config-test--ok' : 'config-test--fail'
          "
        >
          <el-icon>
            <CircleCheck v-if="testResults[cfg._id].ok" />
            <CircleClose v-else />
          </el-icon>
          <div class="test-detail">
            <span class="test-status">
              {{ testResults[cfg._id].ok ? "连通成功" : "连通失败" }}
            </span>
            <span v-if="testResults[cfg._id].ok" class="test-meta">
              回复: {{ testResults[cfg._id].reply }} ·
              {{ testResults[cfg._id].latency }}ms
            </span>
            <span v-else class="test-meta">
              错误: {{ testResults[cfg._id].error }}
            </span>
          </div>
        </div>
      </el-card>

      <!-- 空状态 -->
      <el-empty
        v-if="!loading && configs.length === 0"
        description="暂无 AI 配置，将使用 .env 环境变量"
        :image-size="100"
        class="empty-state"
      />
    </div>

    <!-- 编辑/新增弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editing?._id ? '编辑配置' : '新增配置'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        v-if="editing"
        :model="editing"
        label-width="100px"
        label-position="right"
      >
        <el-form-item label="配置名称" required>
          <el-input v-model="editing.name" placeholder="如：菜谱生成模型" />
        </el-form-item>
        <el-form-item label="类型" required>
          <el-select v-model="editing.type" style="width: 100%">
            <el-option label="文本模型（菜谱生成）" value="text" />
            <el-option label="多模态模型（图片识别）" value="multimodal" />
            <el-option label="轻量模型（意图/列菜名）" value="light" />
          </el-select>
        </el-form-item>
        <el-form-item label="模型名称" required>
          <el-input v-model="editing.model" placeholder="如：qwen3.6-35b" />
        </el-form-item>
        <el-form-item label="Base URL" required>
          <el-input
            v-model="editing.baseUrl"
            placeholder="如：https://api.example.com/v1"
          />
          <div class="form-hint">OpenAI 兼容接口的根地址，结尾通常带 /v1</div>
        </el-form-item>
        <el-form-item label="API Key">
          <el-input
            v-model="editing.apiKey"
            type="password"
            show-password
            placeholder="sk-xxx"
          />
        </el-form-item>
        <el-form-item label="参数">
          <div class="dual-input">
            <div class="dual-item">
              <div class="dual-label">Temperature</div>
              <el-input-number
                v-model="editing.temperature"
                :min="0"
                :max="2"
                :step="0.1"
                :controls="false"
                style="width: 100%"
              />
            </div>
            <div class="dual-item">
              <div class="dual-label">Max Tokens</div>
              <el-input-number
                v-model="editing.maxTokens"
                :min="1"
                :max="32000"
                :step="100"
                :controls="false"
                style="width: 100%"
              />
            </div>
          </div>
        </el-form-item>
        <el-form-item label="说明">
          <el-input
            v-model="editing.description"
            placeholder="可选，描述用途"
          />
        </el-form-item>
        <el-form-item label="状态">
          <div class="switch-group">
            <el-switch
              v-model="editing.enabled"
              active-text="启用"
              inline-prompt
            />
            <el-switch
              v-model="editing.isDefault"
              active-text="设为该类型默认"
              inline-prompt
            />
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveConfig"
          >保存</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  getAiConfigs,
  createAiConfig,
  updateAiConfig,
  deleteAiConfig,
  testAiConfig,
} from "../api/request";

const configs = ref([]);
const loading = ref(false);
const dialogVisible = ref(false);
const editing = ref(null);
const saving = ref(false);
const testingId = ref(null);
const testResults = reactive({});

const fetchConfigs = async () => {
  loading.value = true;
  try {
    const res = await getAiConfigs();
    configs.value = res.data || [];
  } catch (e) {
    ElMessage.error("获取配置失败：" + e.message);
  } finally {
    loading.value = false;
  }
};

const openCreateDialog = () => {
  editing.value = {
    name: "",
    description: "",
    type: "text",
    model: "",
    baseUrl: "",
    apiKey: "",
    temperature: 0.7,
    maxTokens: 2000,
    enabled: true,
    isDefault: false,
  };
  dialogVisible.value = true;
};

const openEditDialog = (cfg) => {
  editing.value = { ...cfg };
  dialogVisible.value = true;
};

const saveConfig = async () => {
  if (!editing.value) return;
  const { name, model, baseUrl } = editing.value;
  if (!name || !model || !baseUrl) {
    ElMessage.warning("请填写必填字段：名称、模型、Base URL");
    return;
  }
  saving.value = true;
  try {
    if (editing.value._id) {
      await updateAiConfig(editing.value._id, editing.value);
      ElMessage.success("更新成功");
    } else {
      await createAiConfig(editing.value);
      ElMessage.success("创建成功");
    }
    dialogVisible.value = false;
    fetchConfigs();
  } catch (e) {
    ElMessage.error("保存失败：" + e.message);
  } finally {
    saving.value = false;
  }
};

const handleDelete = async (cfg) => {
  try {
    await ElMessageBox.confirm(`确认删除配置「${cfg.name}」吗？`, "删除确认", {
      type: "warning",
      confirmButtonText: "确认删除",
      cancelButtonText: "取消",
    });
    await deleteAiConfig(cfg._id);
    ElMessage.success("删除成功");
    fetchConfigs();
  } catch (e) {
    if (e !== "cancel") ElMessage.error("删除失败：" + e.message);
  }
};

const handleTest = async (cfg) => {
  testingId.value = cfg._id;
  try {
    const res = await testAiConfig(cfg._id);
    testResults[cfg._id] = res.data;
    if (res.data?.ok) ElMessage.success("连通成功");
    else ElMessage.error("连通失败：" + (res.data?.error || "未知错误"));
  } catch (e) {
    testResults[cfg._id] = { ok: false, error: e.message };
    ElMessage.error("测试失败：" + e.message);
  } finally {
    testingId.value = null;
  }
};

const maskKey = (key) => {
  if (!key) return "未配置";
  if (key.length <= 8) return "****";
  return key.slice(0, 4) + "****" + key.slice(-4);
};

onMounted(() => fetchConfigs());
</script>

<style lang="scss" scoped>
.notice-alert {
  margin-bottom: 20px;
}

.notice-content {
  font-size: 13px;
  line-height: 1.8;
}

.notice-list {
  margin: 6px 0 6px;
  padding-left: 20px;

  li {
    margin: 2px 0;
  }
}

.env-code {
  background: rgba(28, 28, 26, 0.06);
  padding: 1px 6px;
  border-radius: 4px;
  font-family: "SF Mono", Consolas, monospace;
  font-size: 12px;
  color: #b8732e;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-title {
  font-size: 18px;
  font-weight: 700;
  color: #2d2d2d;
  margin: 0;
}

.config-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(440px, 1fr));
  gap: 16px;
  min-height: 100px;
}

.config-card {
  &--disabled {
    opacity: 0.6;
  }
}

.config-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.config-title {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.config-name {
  font-size: 15px;
  font-weight: 700;
  color: #2d2d2d;
}

.config-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.config-body {
  padding: 4px 0;
}

.config-row {
  display: flex;
  margin-bottom: 10px;
  font-size: 13px;

  &:last-child {
    margin-bottom: 0;
  }
}

.config-label {
  width: 80px;
  color: #8a8980;
  flex-shrink: 0;
}

.config-value {
  color: #4a4a4a;
  word-break: break-all;
  flex: 1;
}

.config-test {
  margin-top: 12px;
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 8px;

  .el-icon {
    font-size: 18px;
    flex-shrink: 0;
  }

  &--ok {
    background: rgba(91, 140, 90, 0.1);
    color: #5b8c5a;
  }

  &--fail {
    background: rgba(196, 74, 61, 0.1);
    color: #c44a3d;
  }
}

.test-detail {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.test-status {
  font-weight: 600;
}

.test-meta {
  color: inherit;
  opacity: 0.85;
}

.empty-state {
  grid-column: 1 / -1;
  padding: 40px 0;
}

.form-hint {
  font-size: 12px;
  color: #9a938a;
  margin-top: 4px;
  line-height: 1.4;
}

.dual-input {
  display: flex;
  gap: 16px;
  width: 100%;
}

.dual-item {
  flex: 1;
}

.dual-label {
  font-size: 12px;
  color: #8a8980;
  margin-bottom: 4px;
}

.switch-group {
  display: flex;
  gap: 24px;
  align-items: center;
}
</style>
