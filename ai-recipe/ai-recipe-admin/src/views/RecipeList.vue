<template>
  <div class="recipe-list">
    <div class="page-header">
      <h2>菜谱管理</h2>
      <p>查看、搜索、编辑、删除系统中的菜谱</p>
    </div>

    <!-- 工具条 -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <el-input
          v-model="keyword"
          placeholder="搜索菜名或食材..."
          clearable
          style="width: 280px"
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select
          v-model="categoryIdFilter"
          placeholder="全部分类"
          clearable
          style="width: 150px"
          @change="handleSearch"
        >
          <el-option
            v-for="c in categories"
            :key="c._id"
            :label="`${c.icon} ${c.name}`"
            :value="c._id"
          />
        </el-select>
        <el-select
          v-model="sourceFilter"
          placeholder="全部来源"
          clearable
          style="width: 130px"
          @change="handleSearch"
        >
          <el-option label="AI 生成" value="0" />
          <el-option label="预置" value="1" />
        </el-select>
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>搜索
        </el-button>
        <div class="toolbar-right">
          <el-button type="success" @click="openCreateDialog">
            <el-icon><Plus /></el-icon>新增菜谱
          </el-button>
          <el-button @click="fetchRecipes">
            <el-icon><Refresh /></el-icon>刷新
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 菜谱表格（每道菜独立一行，同 Recipe 的共享列自动合并） -->
    <el-card shadow="never" class="table-card">
      <el-table
        :data="flatRows"
        stripe
        v-loading="loading"
        style="width: 100%"
        :span-method="objectSpanMethod"
      >
        <!-- 菜品（每行一道） -->
        <el-table-column label="菜品" min-width="260">
          <template #default="{ row }">
            <div class="dish-row">
              <div class="dish-row__line">
                <span class="dish-name">{{ row.dish?.name || '未知' }}</span>
                <el-tag v-if="row.dish?.source === 'pool'" size="small" type="success" effect="light" class="dish-tag">池</el-tag>
                <el-tag v-else-if="row.dish?.source === 'ai'" size="small" type="primary" effect="light" class="dish-tag">AI</el-tag>
                <el-tag v-if="row.dish?.dishType" size="small" effect="plain" class="dish-tag">{{ row.dish.dishType }}</el-tag>
                <el-tag v-if="row.dish?.flavor" size="small" effect="plain" type="warning" class="dish-tag">{{ row.dish.flavor }}</el-tag>
              </div>
              <div class="dish-row__meta">
                {{ row.dish?.cookTime || '?' }} 分钟 · {{ row.dish?.difficulty || '简单' }} · {{ row.dish?.nutrition?.calories || 0 }} kcal
                <span class="dish-row__ops">
                  <el-button v-if="(row.recipe.content?.dishes?.length || 0) > 1" type="primary" text size="small" @click="handleSplitDish(row.recipe, row.dishIndex)">拆出</el-button>
                  <el-button type="danger" text size="small" @click="handleDeleteDish(row.recipe, row.dishIndex)">删菜</el-button>
                </span>
              </div>
            </div>
          </template>
        </el-table-column>
        <!-- 分类（同 Recipe 合并） -->
        <el-table-column label="分类" width="120">
          <template #default="{ row }">
            <el-tag
              v-if="getCategoryName(row.recipe.categoryId)"
              size="small"
              effect="plain"
              type="info"
            >
              {{ getCategoryLabel(row.recipe.categoryId) }}
            </el-tag>
            <span v-else class="text-muted">未分类</span>
          </template>
        </el-table-column>
        <!-- 生成食材（同 Recipe 合并） -->
        <el-table-column label="生成食材" min-width="200">
          <template #default="{ row }">
            <span class="text-muted">{{ row.recipe.ingredients?.join('、') || '' }}</span>
          </template>
        </el-table-column>
        <!-- 模式（同 Recipe 合并，仅首行显示菜数） -->
        <el-table-column label="模式" width="110">
          <template #default="{ row }">
            <div class="mode-cell">
              <span v-if="row.dishIndex === 0" class="mode-cell__count">{{ row.recipe.content?.dishes?.length || 0 }} 道菜</span>
              <el-tag size="small" effect="plain" type="info">{{ getModeLabel(row.recipe) }}</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="浏览" width="70">
          <template #default="{ row }">{{ row.recipe.viewCount || 0 }}</template>
        </el-table-column>
        <el-table-column label="收藏" width="70">
          <template #default="{ row }">{{ row.recipe.likeCount || 0 }}</template>
        </el-table-column>
        <!-- 来源（同 Recipe 合并） -->
        <el-table-column label="来源" width="90">
          <template #default="{ row }">
            <el-tag
              :class="row.recipe.source === 1 ? 'status-tag preset' : 'status-tag ai'"
              size="small"
              effect="light"
            >
              {{ row.recipe.source === 1 ? "预置" : "AI生成" }}
            </el-tag>
          </template>
        </el-table-column>
        <!-- 封面图（同 Recipe 合并） -->
        <el-table-column label="封面图" width="80">
          <template #default="{ row }">
            <el-image
              v-if="row.recipe.coverImage"
              :src="row.recipe.coverImage"
              :preview-src="[row.recipe.coverImage]"
              fit="cover"
              class="cover-thumb"
            />
            <span v-else class="text-muted">未设置</span>
          </template>
        </el-table-column>
        <!-- 精选（同 Recipe 合并） -->
        <el-table-column label="精选" width="70">
          <template #default="{ row }">
            <el-switch
              :model-value="!!row.recipe.isFeatured"
              @change="handleToggleFeatured(row.recipe)"
            />
          </template>
        </el-table-column>
        <!-- 创建时间（同 Recipe 合并） -->
        <el-table-column label="创建时间" width="110">
          <template #default="{ row }">
            <span class="text-muted">{{ formatDate(row.recipe.createdAt) }}</span>
          </template>
        </el-table-column>
        <!-- 操作：首行放菜谱级操作，每行放菜品级操作 -->
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <div class="op-cell">
              <div v-if="row.dishIndex === 0" class="op-cell__recipe">
                <el-button type="primary" text size="small" @click="openEditDialog(row.recipe)">
                  <el-icon><Edit /></el-icon>分类
                </el-button>
                <el-button type="success" text size="small" @click="openCoverDialog(row.recipe)">
                  <el-icon><Picture /></el-icon>封面
                </el-button>
                <el-button type="danger" text size="small" @click="handleDelete(row.recipe)">
                  <el-icon><Delete /></el-icon>删除
                </el-button>
              </div>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无菜谱数据" :image-size="80" />
        </template>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <span class="pagination__info">共 {{ total }} 份菜谱 · {{ flatRows.length }} 道菜</span>
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="fetchRecipes"
        />
      </div>
    </el-card>

    <!-- 新增菜谱对话框 -->
    <el-dialog
      v-model="createVisible"
      title="新增菜谱"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form :model="createForm" label-width="100px">
        <el-form-item label="菜谱名称" required>
          <el-input v-model="createForm.name" placeholder="请输入菜谱名称" />
        </el-form-item>
        <el-form-item label="食材" required>
          <el-input
            v-model="createForm.ingredientsStr"
            type="textarea"
            :rows="2"
            placeholder="多个食材用逗号分隔，如：番茄,鸡蛋,盐"
          />
        </el-form-item>
        <el-form-item label="所属分类">
          <el-select
            v-model="createForm.categoryId"
            placeholder="请选择分类"
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="c in categories"
              :key="c._id"
              :label="`${c.icon} ${c.name}`"
              :value="c._id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="是否精选">
          <el-switch v-model="createForm.isFeatured" />
          <div class="form-hint">精选菜谱将优先展示在小程序首页</div>
        </el-form-item>
        <el-form-item label="菜谱内容" required>
          <el-input
            v-model="createForm.contentStr"
            type="textarea"
            :rows="8"
            placeholder="请输入 JSON 格式的菜谱内容，包含 dishes 数组"
          />
          <div class="form-hint">
            示例格式：{"dishes":[{"name":"番茄炒蛋","cookTime":15,"difficulty":"简单","nutrition":{"calories":150},"ingredients":["番茄","鸡蛋"],"steps":[{"step":1,"desc":"番茄切块"}]}]}
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="handleCreate"
          >创建</el-button
        >
      </template>
    </el-dialog>

    <!-- 编辑分类弹窗 -->
    <el-dialog
      v-model="editVisible"
      :title="`编辑分类 - ${editing?.firstName || ''}`"
      width="420px"
      :close-on-click-modal="false"
    >
      <el-form v-if="editing" label-width="80px" label-position="right">
        <el-form-item label="菜名">
          <span class="edit-dish-name">{{ editing.firstName }}</span>
        </el-form-item>
        <el-form-item label="所属分类">
          <el-select
            v-model="editing.categoryId"
            placeholder="请选择分类"
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="c in categories"
              :key="c._id"
              :label="`${c.icon} ${c.name}`"
              :value="c._id"
            />
          </el-select>
          <div class="form-hint">
            将此菜谱归入对应分类，小程序首页将按分类展示
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveEdit"
          >保存</el-button
        >
      </template>
    </el-dialog>

    <!-- 上传封面对话框 -->
    <el-dialog
      v-model="coverVisible"
      :title="`上传封面图 - ${coverEditing?.firstName || ''}`"
      width="460px"
      :close-on-click-modal="false"
    >
      <div class="cover-upload">
        <div class="cover-upload__preview" v-if="coverEditing?.coverImage">
          <el-image
            :src="coverEditing.coverImage"
            fit="cover"
            class="cover-preview-img"
          />
          <div class="cover-upload__hint">当前封面预览</div>
        </div>
        <div class="cover-upload__empty" v-else>
          <el-icon class="cover-upload__empty-icon"><Picture /></el-icon>
          <div class="cover-upload__hint">暂未设置封面图</div>
        </div>
        <el-upload
          class="cover-upload__input"
          :show-file-list="false"
          :before-upload="beforeCoverUpload"
          :http-request="handleCoverUpload"
          accept=".jpg,.jpeg,.png,.webp"
        >
          <el-button type="primary" :loading="coverUploading">
            <el-icon><Upload /></el-icon>选择图片上传
          </el-button>
          <div class="cover-upload__tip">
            支持 jpg/png/webp 格式，大小不超过 500KB
          </div>
        </el-upload>
        <div class="cover-upload__actions" v-if="coverEditing?.coverImage">
          <el-button text type="danger" @click="handleRemoveCover"
            >移除封面</el-button
          >
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { ElMessageBox, ElMessage } from "element-plus";
import {
  getAdminRecipes,
  createAdminRecipe,
  deleteAdminRecipe,
  updateAdminRecipe,
  toggleRecipeFeatured,
  splitRecipeDish,
  deleteRecipeDish,
  uploadImage,
  getAdminCategories,
} from "../api/request";

const keyword = ref("");
const sourceFilter = ref("");
const categoryIdFilter = ref("");
const categories = ref([]);
const recipes = ref([]);
const flatRows = ref([]); // 扁平化：每道菜一行 { recipe, dish, dishIndex }
const page = ref(1);
const pageSize = 20;
const total = ref(0);
const loading = ref(false);

// 新增菜谱相关
const createVisible = ref(false);
const creating = ref(false);
const createForm = ref({
  name: "",
  ingredientsStr: "",
  categoryId: "",
  isFeatured: false,
  contentStr: "",
});

const editVisible = ref(false);
const editing = ref(null);
const saving = ref(false);

// 封面上传相关
const coverVisible = ref(false);
const coverEditing = ref(null);
const coverUploading = ref(false);

const fetchCategories = async () => {
  try {
    const res = await getAdminCategories();
    categories.value = res.data || [];
  } catch (e) {
    console.warn("获取分类失败:", e);
  }
};

const fetchRecipes = async () => {
  loading.value = true;
  try {
    const params = { page: page.value, pageSize };
    if (keyword.value.trim()) params.keyword = keyword.value.trim();
    if (sourceFilter.value !== "") params.source = sourceFilter.value;
    if (categoryIdFilter.value) params.categoryId = categoryIdFilter.value;
    const res = await getAdminRecipes(params);
    recipes.value = res.data.list || [];
    total.value = res.data.total || 0;
    // 扁平化：每个 Recipe 的每道菜展开为一行
    flatRows.value = [];
    for (const r of recipes.value) {
      const dishes = r.content?.dishes || [];
      dishes.forEach((dish, dishIndex) => {
        flatRows.value.push({ recipe: r, dish, dishIndex });
      });
    }
  } catch (e) {
    ElMessage.error("获取菜谱失败：" + e.message);
    recipes.value = [];
    flatRows.value = [];
  } finally {
    loading.value = false;
  }
};

// 同 Recipe 的共享列合并（分类/食材/模式/浏览/收藏/来源/封面/精选/创建时间/操作）
const MERGE_COLS = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const objectSpanMethod = ({ row, rowIndex, columnIndex }) => {
  if (!MERGE_COLS.has(columnIndex)) return;
  const recipeId = row.recipe._id;
  let start = rowIndex;
  while (start > 0 && flatRows.value[start - 1].recipe._id === recipeId) start--;
  let end = rowIndex;
  while (end < flatRows.value.length - 1 && flatRows.value[end + 1].recipe._id === recipeId) end++;
  const rowspan = end - start + 1;
  if (rowIndex === start) return { rowspan, colspan: 1 };
  return { rowspan: 0, colspan: 0 };
};

const handleSearch = () => {
  page.value = 1;
  fetchRecipes();
};

// 打开新增菜谱对话框
const openCreateDialog = () => {
  createForm.value = {
    name: "",
    ingredientsStr: "",
    categoryId: "",
    isFeatured: false,
    contentStr: "",
  };
  createVisible.value = true;
};

// 创建菜谱
const handleCreate = async () => {
  const { name, ingredientsStr, categoryId, isFeatured, contentStr } =
    createForm.value;

  if (!name.trim()) {
    ElMessage.error("请输入菜谱名称");
    return;
  }
  if (!ingredientsStr.trim()) {
    ElMessage.error("请输入食材");
    return;
  }
  if (!contentStr.trim()) {
    ElMessage.error("请输入菜谱内容");
    return;
  }

  // 解析 JSON 内容
  let content;
  try {
    content = JSON.parse(contentStr);
    if (!content.dishes || !Array.isArray(content.dishes)) {
      ElMessage.error("菜谱内容必须包含 dishes 数组");
      return;
    }
  } catch (e) {
    ElMessage.error("菜谱内容 JSON 格式错误：" + e.message);
    return;
  }

  // 解析食材数组
  const ingredients = ingredientsStr
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);

  creating.value = true;
  try {
    await createAdminRecipe({
      name: name.trim(),
      ingredients,
      content,
      categoryId: categoryId || "",
      isFeatured: !!isFeatured,
    });
    ElMessage.success("菜谱创建成功");
    createVisible.value = false;
    fetchRecipes();
  } catch (e) {
    ElMessage.error("创建失败：" + e.message);
  } finally {
    creating.value = false;
  }
};

const openEditDialog = (recipe) => {
  editing.value = {
    _id: recipe._id,
    firstName: getFirstName(recipe),
    categoryId: recipe.categoryId || "",
  };
  editVisible.value = true;
};

const saveEdit = async () => {
  if (!editing.value) return;
  saving.value = true;
  try {
    await updateAdminRecipe(editing.value._id, {
      categoryId: editing.value.categoryId,
    });
    ElMessage.success("分类已更新");
    editVisible.value = false;
    fetchRecipes();
  } catch (e) {
    ElMessage.error("保存失败：" + e.message);
  } finally {
    saving.value = false;
  }
};

// 切换精选状态
const handleToggleFeatured = async (recipe) => {
  try {
    await toggleRecipeFeatured(recipe._id);
    ElMessage.success(recipe.isFeatured ? "已取消精选" : "已设为精选");
    fetchRecipes();
  } catch (e) {
    ElMessage.error("操作失败：" + e.message);
  }
};

// 拆出单道菜为独立菜谱（v4）
const handleSplitDish = async (recipe, dishIndex) => {
  const dishName = recipe?.content?.dishes?.[dishIndex]?.name || "该菜";
  try {
    await ElMessageBox.confirm(
      `将「${dishName}」拆分为独立菜谱？\n拆出后可单独设置分类、封面、精选，原菜谱中会移除该菜。`,
      "拆分确认",
      {
        type: "info",
        confirmButtonText: "确认拆分",
        cancelButtonText: "取消",
      }
    );
    await splitRecipeDish(recipe._id, dishIndex);
    ElMessage.success("拆分成功，已生成独立菜谱");
    fetchRecipes();
  } catch (e) {
    if (e !== "cancel") ElMessage.error("拆分失败：" + e.message);
  }
};

// 删除单道菜（v4）
const handleDeleteDish = async (recipe, dishIndex) => {
  const dishName = recipe?.content?.dishes?.[dishIndex]?.name || "该菜";
  const isLast = (recipe?.content?.dishes?.length || 0) === 1;
  try {
    await ElMessageBox.confirm(
      isLast
        ? `「${dishName}」是该菜谱最后一道菜，删除后整份菜谱将被移除，确认删除？`
        : `确认删除菜谱中的「${dishName}」？\n该操作不可恢复，对应收藏会同步清理。`,
      "删菜确认",
      {
        type: "warning",
        confirmButtonText: "确认删除",
        cancelButtonText: "取消",
      }
    );
    await deleteRecipeDish(recipe._id, dishIndex);
    ElMessage.success(isLast ? "菜谱已删除" : "菜品已删除");
    fetchRecipes();
  } catch (e) {
    if (e !== "cancel") ElMessage.error("删除失败：" + e.message);
  }
};
// 打开封面上传对话框
const openCoverDialog = (recipe) => {
  coverEditing.value = {
    _id: recipe._id,
    firstName: getFirstName(recipe),
    coverImage: recipe.coverImage || "",
  };
  coverVisible.value = true;
};

// 上传前校验
const beforeCoverUpload = (file) => {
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
const handleCoverUpload = async (option) => {
  coverUploading.value = true;
  try {
    const upRes = await uploadImage(option.file);
    const url = upRes.data.url;
    // 后端返回 /uploads/xxx.png，生产环境拼接为 /ai-admin/uploads/xxx.png
    // 走 nginx location /ai-admin/uploads/ 代理到后端
    const fullUrl = import.meta.env.DEV
      ? import.meta.env.VITE_API_BASE_URL + url
      : `${window.location.origin}/ai-admin${url}`;
    await updateAdminRecipe(coverEditing.value._id, { coverImage: fullUrl });
    coverEditing.value.coverImage = fullUrl;
    ElMessage.success("封面图上传成功");
    fetchRecipes();
  } catch (e) {
    ElMessage.error("上传失败：" + e.message);
  } finally {
    coverUploading.value = false;
  }
};

// 移除封面
const handleRemoveCover = async () => {
  try {
    await updateAdminRecipe(coverEditing.value._id, { coverImage: "" });
    coverEditing.value.coverImage = "";
    ElMessage.success("封面已移除");
    fetchRecipes();
  } catch (e) {
    ElMessage.error("移除失败：" + e.message);
  }
};

const handleDelete = async (recipe) => {
  const name = getFirstName(recipe);
  try {
    await ElMessageBox.confirm(
      `确认删除菜谱「${name}」吗？\n此操作为软删除，可在数据库中恢复。`,
      "删除确认",
      {
        type: "warning",
        confirmButtonText: "确认删除",
        cancelButtonText: "取消",
      }
    );
    await deleteAdminRecipe(recipe._id);
    ElMessage.success("删除成功");
    fetchRecipes();
  } catch (e) {
    if (e !== "cancel") ElMessage.error("删除失败：" + e.message);
  }
};

const getFirstName = (recipe) => {
  const dishes = recipe?.content?.dishes || [];
  return dishes.length > 1
    ? `${dishes[0].name} 等${dishes.length}道`
    : (dishes[0]?.name || "未知");
};
// v4：生成模式标签（与后端 GENERATE_MODES 对齐）
const MODE_LABELS = {
  smart: "智能搭配",
  quick: "快手单菜",
  soup: "只要汤羹",
  meat: "全是硬菜",
  light: "轻食减脂",
};
const getModeLabel = (recipe) => {
  if (recipe.source === 1) return "预置";
  return MODE_LABELS[recipe.generationMeta?.mode] || "智能搭配";
};
const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("zh-CN") : "--";

const getCategoryName = (id) => {
  if (!id) return "";
  return categories.value.find((c) => String(c._id) === String(id))?.name || "";
};
const getCategoryLabel = (id) => {
  const c = categories.value.find((c) => String(c._id) === String(id));
  return c ? `${c.icon} ${c.name}` : "";
};

onMounted(async () => {
  await fetchCategories();
  fetchRecipes();
});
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

.dish-name {
  font-weight: 600;
  color: #2d2d2d;
}

.dish-row {
  padding: 2px 0;

  &__line {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    line-height: 1.6;
  }

  &__meta {
    font-size: 12px;
    color: #9a938a;
    line-height: 1.5;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
  }

  &__ops {
    margin-left: 8px;
    display: inline-flex;

    .el-button {
      padding: 0 4px;
      height: 20px;
    }
  }
}

.op-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;

  &__recipe {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
  }
}

.dish-tag {
  margin-left: 4px;
}

.mode-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;

  &__count {
    font-size: 12px;
    color: #8a8980;
  }
}

.edit-dish-name {
  font-weight: 600;
  color: #2d2d2d;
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

/* 封面缩略图 */
.cover-thumb {
  width: 60px;
  height: 60px;
  border-radius: 6px;
  display: block;
}

/* 封面上传对话框 */
.cover-upload {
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

.cover-preview-img {
  width: 200px;
  height: 150px;
  border-radius: 8px;
  border: 1px solid #f1efea;
}
</style>
