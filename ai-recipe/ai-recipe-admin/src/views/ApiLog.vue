<template>
  <div class="api-log">
    <div class="page-header">
      <h2>API 调用日志</h2>
      <p>查看 AI 模型调用记录、缓存命中情况与 Token 消耗</p>
    </div>

    <!-- 工具条 -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <el-select
          v-model="callTypeFilter"
          placeholder="全部类型"
          clearable
          style="width: 160px"
          @change="handleSearch"
        >
          <el-option label="菜谱生成" value="recipe_generate" />
          <el-option label="选菜生成" value="recipe_generate_selected" />
          <el-option label="图片识别" value="image_recognize" />
          <el-option label="意图解析" value="intent_parse" />
          <el-option label="候选列菜" value="suggest_dishes" />
          <el-option label="周计划规划" value="weekly_plan" />
        </el-select>
        <el-select
          v-model="cacheHitFilter"
          placeholder="全部缓存"
          clearable
          style="width: 160px"
          @change="handleSearch"
        >
          <el-option label="仅缓存命中" value="true" />
          <el-option label="仅 AI 调用" value="false" />
        </el-select>
        <div class="toolbar-right">
          <el-button @click="fetchLogs">
            <el-icon><Refresh /></el-icon>刷新
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 日志表格 -->
    <el-card shadow="never" class="table-card">
      <el-table :data="logs" stripe v-loading="loading" style="width: 100%">
        <el-table-column type="expand" width="48">
          <template #default="{ row }">
            <div class="log-detail">
              <div class="log-detail__row"><span class="log-detail__label">配置名称</span><span>{{ row.configName || '--' }}</span></div>
              <div class="log-detail__row"><span class="log-detail__label">请求摘要</span><span>{{ row.request || '--' }}</span></div>
              <div class="log-detail__row"><span class="log-detail__label">返回摘要</span><span class="log-detail__resp">{{ row.response || '--' }}</span></div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="180">
          <template #default="{ row }">
            <span class="text-muted tabular-nums">{{
              formatDateTime(row.createdAt)
            }}</span>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="120">
          <template #default="{ row }">
            <el-tag
              :class="
                ['image_recognize', 'intent_parse', 'suggest_dishes', 'weekly_plan'].includes(
                  row.callType
                )
                  ? 'status-tag ai'
                  : 'status-tag preset'
              "
              size="small"
              effect="light"
            >
              {{ typeMap[row.callType] || row.callType }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="模型" min-width="180">
          <template #default="{ row }">
            <span class="text-muted font-mono">{{
              row.modelName || "--"
            }}</span>
          </template>
        </el-table-column>
        <el-table-column label="配置" min-width="140">
          <template #default="{ row }">
            <span class="text-muted">{{ row.configName || "--" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="缓存命中" width="110">
          <template #default="{ row }">
            <el-tag
              :type="row.cacheHit ? 'success' : 'danger'"
              size="small"
              effect="plain"
            >
              {{ row.cacheHit ? "命中" : "未命中" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Input Token" width="130">
          <template #default="{ row }">
            <span class="tabular-nums">{{ row.inputTokens || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="Output Token" width="130">
          <template #default="{ row }">
            <span class="tabular-nums">{{ row.outputTokens || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="用户 ID" min-width="140">
          <template #default="{ row }">
            <span class="text-muted tabular-nums">{{
              row.userId || "--"
            }}</span>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无日志数据" :image-size="80" />
        </template>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <span class="pagination__info">共 {{ total }} 条日志</span>
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="fetchLogs"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { getAdminLogs } from "../api/request";

const callTypeFilter = ref("");
const cacheHitFilter = ref("");
const logs = ref([]);
const page = ref(1);
const pageSize = 20;
const total = ref(0);
const loading = ref(false);

const typeMap = {
  recipe_generate: "菜谱生成",
  recipe_generate_selected: "选菜生成",
  image_recognize: "图片识别",
  intent_parse: "意图解析",
  suggest_dishes: "候选列菜",
  weekly_plan: "周计划规划",
};

const fetchLogs = async () => {
  loading.value = true;
  try {
    const params = { page: page.value, pageSize };
    if (callTypeFilter.value) params.callType = callTypeFilter.value;
    if (cacheHitFilter.value !== "") params.cacheHit = cacheHitFilter.value;
    const res = await getAdminLogs(params);
    logs.value = res.data.list || [];
    total.value = res.data.total || 0;
  } catch (e) {
    ElMessage.error("获取日志失败：" + e.message);
    logs.value = [];
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  page.value = 1;
  fetchLogs();
};

const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString("zh-CN") : "--";

onMounted(() => fetchLogs());
</script>

<style lang="scss" scoped>
.toolbar-card {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.toolbar-right {
  margin-left: auto;
}

.table-card {
  margin-bottom: 16px;
}

.log-detail {
  padding: 8px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  &__row {
    display: flex;
    gap: 12px;
    font-size: 13px;
    line-height: 1.6;
  }

  &__label {
    flex-shrink: 0;
    width: 64px;
    color: #8a8980;
  }

  &__resp {
    word-break: break-all;
    color: #5a594f;
  }
}

.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f1efea;

  &__info {
    font-size: 13px;
    color: #8a8980;
  }
}
</style>
