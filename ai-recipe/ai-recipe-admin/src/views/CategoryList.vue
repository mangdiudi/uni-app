<template>
  <div class="category-list">
    <div class="page-header">
      <h2>分类管理</h2>
      <p>管理小程序首页的菜谱分类，排序值越小越靠前</p>
    </div>

    <!-- 工具条 -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <span class="toolbar-tip">
          <el-icon><InfoFilled /></el-icon>
          共 {{ categories.length }} 个分类，启用 {{ enabledCount }} 个
        </span>
        <div class="toolbar-right">
          <el-button @click="fetchCategories">
            <el-icon><Refresh /></el-icon>刷新
          </el-button>
          <el-button type="primary" @click="openCreateDialog">
            <el-icon><Plus /></el-icon>新增分类
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 分类表格 -->
    <el-card shadow="never" class="table-card">
      <el-table
        :data="categories"
        stripe
        v-loading="loading"
        style="width: 100%"
      >
        <el-table-column label="排序" width="80">
          <template #default="{ row }">
            <span class="sort-num tabular-nums">{{ row.sort }}</span>
          </template>
        </el-table-column>
        <el-table-column label="图标" width="80">
          <template #default="{ row }">
            <span class="cat-icon">{{ row.icon || "📋" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="展示图" width="90">
          <template #default="{ row }">
            <el-image
              v-if="row.image"
              :src="row.image"
              :preview-src="[row.image]"
              fit="cover"
              class="cat-thumb"
            />
            <span v-else class="text-muted">未设置</span>
          </template>
        </el-table-column>
        <el-table-column label="分类名称" min-width="160">
          <template #default="{ row }">
            <span class="cat-name">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="关联菜谱数" width="120">
          <template #default="{ row }">
            <el-tag type="info" effect="plain" size="small">
              {{ recipeCountMap[row._id] || 0 }} 个
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag
              :type="row.enabled ? 'success' : 'info'"
              size="small"
              effect="light"
            >
              {{ row.enabled ? "启用" : "停用" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="140">
          <template #default="{ row }">
            <span class="text-muted">{{ formatDate(row.createdAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              text
              size="small"
              @click="openEditDialog(row)"
            >
              <el-icon><Edit /></el-icon>编辑
            </el-button>
            <el-button
              type="success"
              text
              size="small"
              @click="openImageDialog(row)"
            >
              <el-icon><Picture /></el-icon>图片
            </el-button>
            <el-button
              :type="row.enabled ? 'warning' : 'success'"
              text
              size="small"
              @click="toggleEnabled(row)"
            >
              <el-icon><RefreshRight /></el-icon>
              {{ row.enabled ? "停用" : "启用" }}
            </el-button>
            <el-button
              type="danger"
              text
              size="small"
              @click="handleDelete(row)"
            >
              <el-icon><Delete /></el-icon>删除
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无分类数据" :image-size="80" />
        </template>
      </el-table>
    </el-card>

    <!-- 编辑/新增弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editing?._id ? '编辑分类' : '新增分类'"
      width="480px"
      :close-on-click-modal="false"
    >
      <el-form
        v-if="editing"
        :model="editing"
        label-width="80px"
        label-position="right"
      >
        <el-form-item label="分类名称" required>
          <el-input
            v-model="editing.name"
            placeholder="如：家常菜"
            maxlength="10"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="图标">
          <el-input
            v-model="editing.icon"
            placeholder="emoji 或图标 URL"
            maxlength="20"
          />
          <div class="form-hint">支持 emoji（如 🍲）或图片 URL</div>
        </el-form-item>
        <el-form-item label="排序值">
          <el-input-number
            v-model="editing.sort"
            :min="0"
            :max="999"
            :step="1"
          />
          <div class="form-hint">数值越小越靠前</div>
        </el-form-item>
        <el-form-item label="启用">
          <el-switch
            v-model="editing.enabled"
            active-text="启用"
            inactive-text="停用"
            inline-prompt
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveCategory"
          >保存</el-button
        >
      </template>
    </el-dialog>

    <!-- 上传展示图弹窗 -->
    <el-dialog
      v-model="imageDialogVisible"
      :title="`上传展示图 - ${imageEditing?.name || ''}`"
      width="460px"
      :close-on-click-modal="false"
    >
      <div class="image-upload">
        <div class="image-upload__preview" v-if="imageEditing?.image">
          <el-image
            :src="imageEditing.image"
            fit="cover"
            class="image-preview-img"
          />
          <div class="image-upload__hint">当前展示图预览</div>
        </div>
        <div class="image-upload__empty" v-else>
          <el-icon class="image-upload__empty-icon"><Picture /></el-icon>
          <div class="image-upload__hint">
            暂未设置展示图，将使用 emoji 图标
          </div>
        </div>
        <el-upload
          class="image-upload__input"
          :show-file-list="false"
          :before-upload="beforeImageUpload"
          :http-request="handleImageUpload"
          accept=".jpg,.jpeg,.png,.webp"
        >
          <el-button type="primary" :loading="imageUploading">
            <el-icon><Upload /></el-icon>选择图片上传
          </el-button>
          <div class="image-upload__tip">
            支持 jpg/png/webp 格式，大小不超过 500KB
          </div>
        </el-upload>
        <div class="image-upload__actions" v-if="imageEditing?.image">
          <el-button text type="danger" @click="handleRemoveImage"
            >移除图片</el-button
          >
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getAdminRecipes,
  uploadImage,
} from "../api/request";

const categories = ref([]);
const loading = ref(false);
const dialogVisible = ref(false);
const editing = ref(null);
const saving = ref(false);
const recipeCountMap = ref({});

// 图片上传相关
const imageDialogVisible = ref(false);
const imageEditing = ref(null);
const imageUploading = ref(false);

const enabledCount = computed(
  () => categories.value.filter((c) => c.enabled).length
);

const fetchCategories = async () => {
  loading.value = true;
  try {
    const res = await getAdminCategories();
    categories.value = res.data || [];
    // 加载关联菜谱数
    await fetchRecipeCounts();
  } catch (e) {
    ElMessage.error("获取分类失败：" + e.message);
  } finally {
    loading.value = false;
  }
};

const fetchRecipeCounts = async () => {
  try {
    // 拉所有菜谱然后按 categoryId 计数
    const res = await getAdminRecipes({ page: 1, pageSize: 9999 });
    const map = {};
    (res.data?.list || []).forEach((r) => {
      if (r.categoryId) {
        map[r.categoryId] = (map[r.categoryId] || 0) + 1;
      }
    });
    recipeCountMap.value = map;
  } catch (e) {
    console.warn("获取菜谱计数失败:", e);
  }
};

const openCreateDialog = () => {
  editing.value = {
    name: "",
    icon: "",
    sort: categories.value.length + 1,
    enabled: true,
  };
  dialogVisible.value = true;
};

const openEditDialog = (cat) => {
  editing.value = { ...cat };
  dialogVisible.value = true;
};

const saveCategory = async () => {
  if (!editing.value) return;
  if (!editing.value.name?.trim()) {
    ElMessage.warning("请填写分类名称");
    return;
  }
  saving.value = true;
  try {
    if (editing.value._id) {
      await updateCategory(editing.value._id, editing.value);
      ElMessage.success("更新成功");
    } else {
      await createCategory(editing.value);
      ElMessage.success("创建成功");
    }
    dialogVisible.value = false;
    fetchCategories();
  } catch (e) {
    ElMessage.error("保存失败：" + e.message);
  } finally {
    saving.value = false;
  }
};

// 打开图片上传对话框
const openImageDialog = (cat) => {
  imageEditing.value = {
    _id: cat._id,
    name: cat.name,
    image: cat.image || "",
  };
  imageDialogVisible.value = true;
};

// 上传前校验
const beforeImageUpload = (file) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error("仅支持 jpg/png/webp 格式");
    return false;
  }
  const limit = 500 * 1024;
  if (file.size > limit) {
    ElMessage.error(
      `图片大小不能超过 500KB（当前 ${Math.round(file.size / 1024)}KB）`
    );
    return false;
  }
  return true;
};

// 自定义上传
const handleImageUpload = async (option) => {
  imageUploading.value = true;
  try {
    const upRes = await uploadImage(option.file);
    const url = upRes.data.url;
    const fullUrl = import.meta.env.DEV
      ? import.meta.env.VITE_API_BASE_URL + url
      : `${window.location.origin}/ai-admin${url}`;
    await updateCategory(imageEditing.value._id, { image: fullUrl });
    imageEditing.value.image = fullUrl;
    ElMessage.success("展示图上传成功");
    fetchCategories();
  } catch (e) {
    ElMessage.error("上传失败：" + e.message);
  } finally {
    imageUploading.value = false;
  }
};

// 移除展示图
const handleRemoveImage = async () => {
  try {
    await updateCategory(imageEditing.value._id, { image: "" });
    imageEditing.value.image = "";
    ElMessage.success("展示图已移除");
    fetchCategories();
  } catch (e) {
    ElMessage.error("移除失败：" + e.message);
  }
};

const toggleEnabled = async (cat) => {
  try {
    await updateCategory(cat._id, { enabled: !cat.enabled });
    ElMessage.success(cat.enabled ? "已停用" : "已启用");
    fetchCategories();
  } catch (e) {
    ElMessage.error("操作失败：" + e.message);
  }
};

const handleDelete = async (cat) => {
  try {
    await ElMessageBox.confirm(
      `确认删除分类「${cat.name}」吗？若有关联菜谱将无法删除。`,
      "删除确认",
      {
        type: "warning",
        confirmButtonText: "确认删除",
        cancelButtonText: "取消",
      }
    );
    await deleteCategory(cat._id);
    ElMessage.success("删除成功");
    fetchCategories();
  } catch (e) {
    if (e !== "cancel") ElMessage.error("删除失败：" + e.message);
  }
};

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("zh-CN") : "--";

onMounted(() => fetchCategories());
</script>

<style lang="scss" scoped>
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

.toolbar-tip {
  font-size: 13px;
  color: #6b645c;
  display: flex;
  align-items: center;
  gap: 6px;
}

.toolbar-right {
  display: flex;
  gap: 8px;
}

.table-card {
  margin-bottom: 16px;
}

.sort-num {
  font-weight: 600;
  color: #b8732e;
}

.cat-icon {
  font-size: 22px;
  display: inline-block;
}

.cat-name {
  font-weight: 600;
  color: #2d2d2d;
}

.form-hint {
  font-size: 12px;
  color: #9a938a;
  margin-top: 4px;
  line-height: 1.4;
}

/* 分类展示图缩略图 */
.cat-thumb {
  width: 60px;
  height: 60px;
  border-radius: 6px;
  display: block;
}

/* 图片上传对话框 */
.image-upload {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 8px 0;

  &__preview {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 30px 0;
    color: #c0c4cc;
  }

  &__empty-icon {
    font-size: 48px;
  }

  &__hint {
    font-size: 12px;
    color: #9a938a;
  }

  &__input {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  &__tip {
    font-size: 12px;
    color: #9a938a;
    line-height: 1.5;
    text-align: center;
  }

  &__actions {
    margin-top: 4px;
  }
}

.image-preview-img {
  width: 200px;
  height: 150px;
  border-radius: 8px;
  border: 1px solid #f1efea;
}
</style>
