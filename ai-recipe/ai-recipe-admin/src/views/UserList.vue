<template>
  <div class="user-list">
    <div class="page-header">
      <h2>用户管理</h2>
      <p>查看用户信息、调整会员等级与免费生成次数</p>
    </div>

    <!-- 工具条 -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <el-input
          v-model="keyword"
          placeholder="搜索昵称或手机号..."
          clearable
          style="width: 320px"
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>搜索
        </el-button>
        <div class="toolbar-right">
          <el-button @click="fetchUsers">
            <el-icon><Refresh /></el-icon>刷新
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 用户表格 -->
    <el-card shadow="never" class="table-card">
      <el-table :data="users" stripe v-loading="loading" style="width: 100%">
        <el-table-column label="头像" width="72">
          <template #default="{ row }">
            <el-avatar :size="36" :src="row.avatarUrl">
              {{ (row.nickName || "?").slice(0, 1) }}
            </el-avatar>
          </template>
        </el-table-column>
        <el-table-column label="昵称" min-width="140">
          <template #default="{ row }">
            <span class="user-name">{{ row.nickName || "未设置" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="手机号" width="140">
          <template #default="{ row }">
            <span class="text-muted tabular-nums">{{ row.phone || "--" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="会员等级" width="110">
          <template #default="{ row }">
            <el-tag
              :class="row.vipLevel > 0 ? 'status-tag vip' : 'status-tag normal'"
              size="small"
              effect="light"
            >
              {{ row.vipLevel > 0 ? `V${row.vipLevel}` : "普通" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="免费次数" width="120">
          <template #default="{ row }">
            <span
              class="free-count tabular-nums"
              :class="{ 'free-count--low': row.freeCount <= 0 }"
            >
              {{ row.freeCount }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="角色" width="100">
          <template #default="{ row }">
            <el-tag
              :class="
                row.role === 'admin' ? 'status-tag admin' : 'status-tag normal'
              "
              size="small"
              effect="light"
            >
              {{ row.role === "admin" ? "管理员" : "用户" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="注册时间" width="130">
          <template #default="{ row }">
            <span class="text-muted">{{ formatDate(row.createdAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              text
              size="small"
              @click="openEditDialog(row)"
            >
              <el-icon><Edit /></el-icon>编辑
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无用户数据" :image-size="80" />
        </template>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <span class="pagination__info">共 {{ total }} 位用户</span>
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="fetchUsers"
        />
      </div>
    </el-card>

    <!-- 编辑弹窗 -->
    <el-dialog
      v-model="editVisible"
      :title="`编辑用户 - ${editing?.nickName || '未设置'}`"
      width="460px"
      :close-on-click-modal="false"
    >
      <el-form v-if="editing" label-width="90px" label-position="right">
        <el-form-item label="会员等级">
          <el-input-number
            v-model="editing.vipLevel"
            :min="0"
            :max="3"
            :step="1"
          />
          <div class="form-hint">0=普通 1=月卡 2=季卡 3=年卡</div>
        </el-form-item>
        <el-form-item label="免费次数">
          <el-input-number
            v-model="editing.freeCount"
            :min="0"
            :max="999"
            :step="1"
          />
          <div class="form-hint">每日 AI 生成菜谱的剩余次数</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveEdit"
          >保存</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { getAdminUsers, updateAdminUser } from "../api/request";

const keyword = ref("");
const users = ref([]);
const page = ref(1);
const pageSize = 20;
const total = ref(0);
const loading = ref(false);

const editVisible = ref(false);
const editing = ref(null);
const saving = ref(false);

const fetchUsers = async () => {
  loading.value = true;
  try {
    const params = { page: page.value, pageSize };
    if (keyword.value.trim()) params.keyword = keyword.value.trim();
    const res = await getAdminUsers(params);
    users.value = res.data.list || [];
    total.value = res.data.total || 0;
  } catch (e) {
    ElMessage.error("获取用户失败：" + e.message);
    users.value = [];
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  page.value = 1;
  fetchUsers();
};

const openEditDialog = (user) => {
  // 拷贝避免直接修改列表
  editing.value = { ...user };
  editVisible.value = true;
};

const saveEdit = async () => {
  if (!editing.value) return;
  saving.value = true;
  try {
    await updateAdminUser(editing.value._id, {
      vipLevel: editing.value.vipLevel,
      freeCount: editing.value.freeCount,
    });
    ElMessage.success("保存成功");
    editVisible.value = false;
    fetchUsers();
  } catch (e) {
    ElMessage.error("保存失败：" + e.message);
  } finally {
    saving.value = false;
  }
};

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("zh-CN") : "--";

onMounted(() => fetchUsers());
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

.user-name {
  font-weight: 600;
  color: #2d2d2d;
}

.free-count {
  display: inline-block;
  min-width: 36px;
  padding: 2px 10px;
  border-radius: 6px;
  background: rgba(45, 90, 61, 0.08);
  color: #2d5a3d;
  font-weight: 600;
  text-align: center;

  &--low {
    background: rgba(196, 74, 61, 0.1);
    color: #c44a3d;
  }
}

.form-hint {
  font-size: 12px;
  color: #9a938a;
  margin-top: 4px;
  line-height: 1.4;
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
