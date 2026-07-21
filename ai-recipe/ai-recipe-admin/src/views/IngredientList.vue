<template>
  <div class="ingredient-list">
    <div class="page-header">
      <h2>食材营养库</h2>
      <p>维护中式烹饪常用食材的标准营养数据（每 100g 可食部分），用于菜谱详情页营养计算</p>
    </div>

    <!-- 工具条 -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <div class="toolbar-left">
          <el-input
            v-model="keyword"
            placeholder="搜索食材名/别名"
            clearable
            style="width: 220px"
            @keyup.enter="fetchList"
            @clear="fetchList"
          >
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
          <el-select
            v-model="categoryFilter"
            placeholder="全部分类"
            clearable
            style="width: 140px"
            @change="fetchList"
          >
            <el-option
              v-for="opt in categoryOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
          <span class="toolbar-tip">
            <el-icon><InfoFilled /></el-icon>
            共 {{ total }} 种食材
          </span>
        </div>
        <div class="toolbar-right">
          <el-button @click="fetchList">
            <el-icon><Refresh /></el-icon>刷新
          </el-button>
          <el-button type="primary" @click="openCreateDialog">
            <el-icon><Plus /></el-icon>新增食材
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 食材表格 -->
    <el-card shadow="never" class="table-card">
      <el-table
        :data="list"
        stripe
        v-loading="loading"
        style="width: 100%"
      >
        <el-table-column label="食材名" min-width="120">
          <template #default="{ row }">
            <span class="ing-name">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="别名" min-width="160">
          <template #default="{ row }">
            <el-tag
              v-for="a in (row.aliases || []).slice(0, 3)"
              :key="a"
              size="small"
              type="info"
              effect="plain"
              style="margin-right: 4px"
            >{{ a }}</el-tag>
            <span v-if="(row.aliases || []).length > 3" class="text-muted">
              +{{ row.aliases.length - 3 }}
            </span>
            <span v-if="!row.aliases || row.aliases.length === 0" class="text-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="分类" width="100">
          <template #default="{ row }">
            <el-tag :type="categoryTagType(row.category)" size="small" effect="light">
              {{ categoryLabel(row.category) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="热量" width="90" align="right">
          <template #default="{ row }">
            <span class="num tabular-nums">{{ row.nutrition?.calories || 0 }}</span>
            <span class="unit">kcal</span>
          </template>
        </el-table-column>
        <el-table-column label="蛋白质" width="90" align="right">
          <template #default="{ row }">
            <span class="num tabular-nums">{{ row.nutrition?.protein || 0 }}</span>
            <span class="unit">g</span>
          </template>
        </el-table-column>
        <el-table-column label="脂肪" width="80" align="right">
          <template #default="{ row }">
            <span class="num tabular-nums">{{ row.nutrition?.fat || 0 }}</span>
            <span class="unit">g</span>
          </template>
        </el-table-column>
        <el-table-column label="碳水" width="80" align="right">
          <template #default="{ row }">
            <span class="num tabular-nums">{{ row.nutrition?.carbs || 0 }}</span>
            <span class="unit">g</span>
          </template>
        </el-table-column>
        <el-table-column label="可食部" width="80" align="right">
          <template #default="{ row }">
            <span class="tabular-nums">{{ row.ediblePart }}%</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="openEditDialog(row)">
              <el-icon><Edit /></el-icon>编辑
            </el-button>
            <el-button type="danger" text size="small" @click="handleDelete(row)">
              <el-icon><Delete /></el-icon>删除
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无食材数据" :image-size="80" />
        </template>
      </el-table>

      <el-pagination
        v-if="total > 0"
        class="pagination"
        background
        layout="total, prev, pager, next, jumper"
        :total="total"
        :page-size="pageSize"
        :current-page="page"
        @current-change="handlePageChange"
      />
    </el-card>

    <!-- 编辑/新增弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editing?._id ? '编辑食材' : '新增食材'"
      width="640px"
      :close-on-click-modal="false"
    >
      <el-form
        v-if="editing"
        :model="editing"
        label-width="100px"
        label-position="right"
      >
        <el-form-item label="食材名称" required>
          <el-input
            v-model="editing.name"
            placeholder="如：番茄"
            maxlength="20"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="别名">
          <el-select
            v-model="editing.aliases"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="输入别名后回车，如：西红柿"
            style="width: 100%"
          >
            <el-option v-for="a in editing.aliases" :key="a" :label="a" :value="a" />
          </el-select>
          <div class="form-hint">用于菜谱食材名匹配（如「西红柿」→ 番茄）</div>
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="editing.category" style="width: 100%">
            <el-option
              v-for="opt in categoryOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="可食部占比">
          <el-input-number
            v-model="editing.ediblePart"
            :min="1"
            :max="100"
            :step="1"
          />
          <span class="form-hint-inline">%（如番茄 97%）</span>
        </el-form-item>
        <el-form-item label="默认用量">
          <el-input-number
            v-model="editing.defaultWeight"
            :min="1"
            :max="2000"
            :step="10"
          />
          <span class="form-hint-inline">g（用于「适量」「少许」估算）</span>
        </el-form-item>
        <el-form-item label="单个重量">
          <el-input-number
            v-model="editing.unitWeight"
            :min="0"
            :max="2000"
            :step="10"
          />
          <span class="form-hint-inline">g（用于「1个」「1只」估算，0 表示无）</span>
        </el-form-item>

        <el-divider content-position="left">营养数据（每 100g 可食部分）</el-divider>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="热量">
              <el-input-number v-model="editing.nutrition.calories" :min="0" :precision="0" />
              <span class="form-hint-inline">kcal</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="蛋白质">
              <el-input-number v-model="editing.nutrition.protein" :min="0" :precision="1" />
              <span class="form-hint-inline">g</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="脂肪">
              <el-input-number v-model="editing.nutrition.fat" :min="0" :precision="1" />
              <span class="form-hint-inline">g</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="碳水">
              <el-input-number v-model="editing.nutrition.carbs" :min="0" :precision="1" />
              <span class="form-hint-inline">g</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="膳食纤维">
              <el-input-number v-model="editing.nutrition.fiber" :min="0" :precision="1" />
              <span class="form-hint-inline">g</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="钠">
              <el-input-number v-model="editing.nutrition.sodium" :min="0" :precision="1" />
              <span class="form-hint-inline">mg</span>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveIngredient">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  getAdminIngredients,
  createAdminIngredient,
  updateAdminIngredient,
  deleteAdminIngredient,
} from "../api/request";

const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const loading = ref(false);
const keyword = ref("");
const categoryFilter = ref("");

const dialogVisible = ref(false);
const editing = ref(null);
const saving = ref(false);

const categoryOptions = [
  { value: "vegetable", label: "蔬菜" },
  { value: "meat", label: "肉类" },
  { value: "seafood", label: "水产" },
  { value: "egg", label: "蛋类" },
  { value: "bean", label: "豆制品" },
  { value: "dairy", label: "奶制品" },
  { value: "grain", label: "谷物" },
  { value: "seasoning", label: "调味料" },
  { value: "other", label: "其他" },
];

const categoryLabel = (v) =>
  categoryOptions.find((o) => o.value === v)?.label || "其他";

const categoryTagType = (v) => {
  const map = {
    vegetable: "success",
    meat: "danger",
    seafood: "warning",
    egg: "warning",
    bean: "info",
    dairy: "info",
    grain: "",
    seasoning: "info",
    other: "",
  };
  return map[v] || "";
};

const fetchList = async () => {
  loading.value = true;
  try {
    const res = await getAdminIngredients({
      page: page.value,
      pageSize: pageSize.value,
      keyword: keyword.value,
      category: categoryFilter.value,
    });
    list.value = res.data?.list || [];
    total.value = res.data?.total || 0;
  } catch (e) {
    ElMessage.error("获取食材列表失败：" + e.message);
  } finally {
    loading.value = false;
  }
};

const handlePageChange = (p) => {
  page.value = p;
  fetchList();
};

const openCreateDialog = () => {
  editing.value = {
    name: "",
    aliases: [],
    category: "vegetable",
    ediblePart: 100,
    defaultWeight: 100,
    unitWeight: 0,
    nutrition: {
      calories: 0,
      protein: 0,
      fat: 0,
      carbs: 0,
      fiber: 0,
      sodium: 0,
    },
  };
  dialogVisible.value = true;
};

const openEditDialog = (row) => {
  editing.value = {
    ...row,
    aliases: [...(row.aliases || [])],
    nutrition: { ...(row.nutrition || {}) },
    unitWeight: row.unitWeight || 0,
  };
  dialogVisible.value = true;
};

const saveIngredient = async () => {
  if (!editing.value) return;
  if (!editing.value.name?.trim()) {
    ElMessage.warning("请填写食材名称");
    return;
  }
  saving.value = true;
  try {
    const payload = {
      ...editing.value,
      unitWeight:
        editing.value.unitWeight && Number(editing.value.unitWeight) > 0
          ? Number(editing.value.unitWeight)
          : null,
    };
    if (editing.value._id) {
      await updateAdminIngredient(editing.value._id, payload);
      ElMessage.success("更新成功");
    } else {
      await createAdminIngredient(payload);
      ElMessage.success("创建成功");
    }
    dialogVisible.value = false;
    fetchList();
  } catch (e) {
    ElMessage.error("保存失败：" + e.message);
  } finally {
    saving.value = false;
  }
};

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确认删除食材「${row.name}」吗？删除后将无法用于营养计算。`,
      "删除确认",
      {
        type: "warning",
        confirmButtonText: "确认删除",
        cancelButtonText: "取消",
      }
    );
    await deleteAdminIngredient(row._id);
    ElMessage.success("删除成功");
    fetchList();
  } catch (e) {
    if (e !== "cancel") ElMessage.error("删除失败：" + e.message);
  }
};

onMounted(() => fetchList());
</script>

<style lang="scss" scoped>
.page-header {
  margin-bottom: 16px;

  h2 {
    font-family: "Noto Serif SC", serif;
    font-size: 22px;
    font-weight: 700;
    color: #2d2d2d;
    margin: 0 0 6px;
  }

  p {
    font-size: 13px;
    color: #6b645c;
    margin: 0;
  }
}

.toolbar-card {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar-right {
  display: flex;
  gap: 8px;
}

.toolbar-tip {
  font-size: 13px;
  color: #6b645c;
  display: flex;
  align-items: center;
  gap: 6px;
}

.table-card {
  margin-bottom: 16px;
}

.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

.ing-name {
  font-weight: 600;
  color: #2d2d2d;
}

.num {
  font-weight: 600;
  color: #b8732e;
}

.unit {
  font-size: 11px;
  color: #9a938a;
  margin-left: 2px;
}

.text-muted {
  font-size: 12px;
  color: #c0c4cc;
}

.form-hint {
  font-size: 12px;
  color: #9a938a;
  margin-top: 4px;
  line-height: 1.4;
}

.form-hint-inline {
  font-size: 12px;
  color: #9a938a;
  margin-left: 8px;
}
</style>
