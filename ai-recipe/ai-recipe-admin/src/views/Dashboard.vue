<template>
  <div class="dashboard">
    <!-- 业务统计卡片 -->
    <div class="stat-cards">
      <div class="stat-card">
        <div class="stat-label">用户总数</div>
        <div class="stat-value tabular-nums">{{ stats.totalUsers }}</div>
        <div class="stat-change">注册用户</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">菜谱总数</div>
        <div class="stat-value tabular-nums">{{ stats.totalRecipes }}</div>
        <div class="stat-change">今日新增 {{ stats.todayNewRecipes }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">总收藏数</div>
        <div class="stat-value tabular-nums">{{ stats.totalFavorites }}</div>
        <div class="stat-change">累计</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">今日 AI 调用</div>
        <div class="stat-value tabular-nums text-primary">
          {{ stats.todayCalls }}
        </div>
        <div class="stat-change">
          {{ stats.serverOnline ? "服务在线" : "服务离线" }}
        </div>
      </div>
    </div>

    <!-- AI 调用统计 -->
    <div class="stat-cards">
      <div class="stat-card stat-card--ai">
        <div class="stat-label">AI 总调用</div>
        <div class="stat-value tabular-nums">{{ aiStats.totalCalls }}</div>
        <div class="stat-change">累计</div>
      </div>
      <div class="stat-card stat-card--ai">
        <div class="stat-label">缓存命中</div>
        <div class="stat-value tabular-nums">{{ aiStats.cacheHits }}</div>
        <div class="stat-change">命中率 {{ aiStats.cacheRate }}%</div>
      </div>
      <div class="stat-card stat-card--ai">
        <div class="stat-label">Token 消耗</div>
        <div class="stat-value tabular-nums">{{ aiStats.totalTokens }}</div>
        <div class="stat-change">input + output</div>
      </div>
      <div class="stat-card stat-card--ai">
        <div class="stat-label">生成 / 识别</div>
        <div class="stat-value tabular-nums">
          {{ aiGenTotal }} /
          {{ aiStats.byType.image_recognize || 0 }}
        </div>
        <div class="stat-change">次数</div>
      </div>
    </div>

    <!-- 用户行为埋点（v4 新增） -->
    <div class="stat-cards">
      <div class="stat-card stat-card--behavior">
        <div class="stat-label">行为总事件</div>
        <div class="stat-value tabular-nums">{{ behaviorStats.totalEvents }}</div>
        <div class="stat-change">今日 {{ behaviorStats.todayEvents }}</div>
      </div>
      <div class="stat-card stat-card--behavior">
        <div class="stat-label">活跃用户</div>
        <div class="stat-value tabular-nums">{{ behaviorStats.activeUsers }}</div>
        <div class="stat-change">有行为记录</div>
      </div>
      <div class="stat-card stat-card--behavior">
        <div class="stat-label">生成 / 收藏</div>
        <div class="stat-value tabular-nums">
          {{ behaviorGenTotal }} /
          {{ behaviorStats.byType.favorite || 0 }}
        </div>
        <div class="stat-change">次数</div>
      </div>
      <div class="stat-card stat-card--behavior">
        <div class="stat-label">浏览 / 跳过</div>
        <div class="stat-value tabular-nums">
          {{ behaviorStats.byType.view || 0 }} /
          {{ behaviorStats.byType.draw_skip || 0 }}
        </div>
        <div class="stat-change">次数</div>
      </div>
    </div>

    <!-- 趋势图 -->
    <div class="chart-row">
      <el-card shadow="never" class="chart-card chart-card--trend">
        <template #header>
          <span class="card-title">近 7 天 AI 调用趋势</span>
        </template>
        <div ref="trendChart" class="chart-container"></div>
      </el-card>
      <el-card shadow="never" class="chart-card chart-card--pie">
        <template #header>
          <span class="card-title">调用类型分布</span>
        </template>
        <div ref="pieChart" class="chart-container"></div>
      </el-card>
    </div>

    <!-- 热门菜谱 -->
    <el-card shadow="never" class="recent-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">热门菜谱 TOP 10</span>
          <span class="card-sub">按行为热度排序（生成/收藏/浏览加权）</span>
        </div>
      </template>
      <el-table :data="recipes" stripe style="width: 100%">
        <el-table-column type="index" label="排名" width="80" />
        <el-table-column label="菜名" min-width="140">
          <template #default="{ row }">{{ getFirstName(row) }}</template>
        </el-table-column>
        <el-table-column label="食材" min-width="220">
          <template #default="{ row }">
            <span class="text-muted">{{ row.ingredients?.join("、") }}</span>
          </template>
        </el-table-column>
        <el-table-column label="热度" width="100">
          <template #default="{ row }">
            <span class="heat-score">{{ row.heatScore ?? 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="viewCount" label="浏览量" width="100" />
        <el-table-column prop="likeCount" label="收藏数" width="100" />
        <el-table-column label="来源" width="100">
          <template #default="{ row }">
            <el-tag
              :class="row.source === 1 ? 'status-tag preset' : 'status-tag ai'"
              size="small"
              effect="light"
            >
              {{ row.source === 1 ? "预置" : "AI生成" }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from "vue";
import {
  getAdminHotRecipes,
  getAdminDashboard,
  getAdminLogStats,
  getBehaviorStats,
} from "../api/request";
import * as echarts from "echarts";

const recipes = ref([]);
const stats = ref({
  totalUsers: 0,
  totalRecipes: 0,
  totalFavorites: 0,
  todayCalls: 0,
  todayNewRecipes: 0,
  serverOnline: false,
});
const aiStats = ref({
  totalCalls: 0,
  cacheHits: 0,
  cacheRate: 0,
  totalTokens: 0,
  byType: {},
  byDate: [],
});
const behaviorStats = ref({
  totalEvents: 0,
  todayEvents: 0,
  activeUsers: 0,
  byType: {},
});

// 生成次数 = 标准生成 + 两段式选菜生成（两种流程都是真实生成行为）
const aiGenTotal = computed(
  () =>
    (aiStats.value.byType.recipe_generate || 0) +
    (aiStats.value.byType.recipe_generate_selected || 0)
);
// 行为侧生成次数 = generate（拍照流程） + dish_pick（选菜流程）
const behaviorGenTotal = computed(
  () =>
    (behaviorStats.value.byType.generate || 0) +
    (behaviorStats.value.byType.dish_pick || 0)
);

const trendChart = ref(null);
const pieChart = ref(null);
let trendInstance = null;
let pieInstance = null;

const getFirstName = (recipe) => recipe?.content?.dishes?.[0]?.name || "未知";

const fetchData = async () => {
  try {
    const res = await getAdminDashboard();
    if (res.success) {
      stats.value = {
        ...res.data,
        serverOnline: true,
      };
    }
  } catch (e) {
    console.error("获取统计数据失败:", e);
    stats.value.serverOnline = false;
  }

  try {
    // v4：改用行为热度榜（埋点加权分）替代旧 viewCount 榜
    const res = await getAdminHotRecipes(10);
    recipes.value = res.data || [];
  } catch (e) {
    console.error("获取菜谱数据失败:", e);
  }

  try {
    const res = await getAdminLogStats();
    if (res.success) aiStats.value = res.data;
  } catch (e) {
    console.error("获取AI统计失败:", e);
  }

  try {
    const res = await getBehaviorStats();
    if (res.success) behaviorStats.value = res.data;
  } catch (e) {
    console.error("获取行为统计失败:", e);
  }
};

const initCharts = () => {
  // 趋势图
  if (trendChart.value) {
    const dates = aiStats.value.byDate || [];
    if (dates.length === 0) {
      trendChart.value.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#8A8980;font-size:13px;">暂无调用数据</div>';
    } else {
      trendInstance = echarts.init(trendChart.value);
      trendInstance.setOption({
        tooltip: { trigger: "axis" },
        legend: { data: ["生成", "识别", "缓存命中"], bottom: 0 },
        grid: { left: 40, right: 20, top: 20, bottom: 40 },
        xAxis: { type: "category", data: dates.map((d) => d.date.slice(5)) },
        yAxis: { type: "value", minInterval: 1 },
        series: [
          {
            name: "生成",
            type: "bar",
            stack: "total",
            data: dates.map((d) => d.generate),
            itemStyle: { color: "#B8732E" },
          },
          {
            name: "识别",
            type: "bar",
            stack: "total",
            data: dates.map((d) => d.recognize),
            itemStyle: { color: "#D4AF37" },
          },
          {
            name: "缓存命中",
            type: "line",
            data: dates.map((d) => d.cache),
            itemStyle: { color: "#8A9A5B" },
          },
        ],
      });
    }
  }

  // 饼图
  if (pieChart.value) {
    const byType = aiStats.value.byType || {};
    const typeMap = {
      recipe_generate: "菜谱生成",
      recipe_generate_selected: "选菜生成",
      image_recognize: "图片识别",
      intent_parse: "意图解析",
      suggest_dishes: "候选列菜",
      weekly_plan: "周计划规划",
    };
    const data = Object.keys(byType).map((k) => ({
      name: typeMap[k] || k,
      value: byType[k],
    }));
    if (data.length === 0) {
      pieChart.value.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#8A8980;font-size:13px;">暂无调用数据</div>';
    } else {
      pieInstance = echarts.init(pieChart.value);
      pieInstance.setOption({
        tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)" },
        legend: { bottom: 0 },
        series: [
          {
            type: "pie",
            radius: ["40%", "70%"],
            center: ["50%", "45%"],
            data,
            itemStyle: { borderRadius: 6, borderColor: "#fff", borderWidth: 2 },
            color: ["#B8732E", "#D4AF37", "#8A9A5B", "#C89B3F"],
          },
        ],
      });
    }
  }
};

const handleResize = () => {
  trendInstance?.resize();
  pieInstance?.resize();
};

onMounted(async () => {
  await fetchData();
  await nextTick();
  initCharts();
  window.addEventListener("resize", handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", handleResize);
  trendInstance?.dispose();
  pieInstance?.dispose();
});
</script>

<style lang="scss" scoped>
.stat-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.card-title {
  font-family: "Noto Serif SC", serif;
  font-size: 15px;
  font-weight: 700;
  color: #2d2d2d;
  letter-spacing: 0.5px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-sub {
  font-size: 12px;
  color: #9a938a;
}

.heat-score {
  font-family: "SF Mono", Consolas, monospace;
  font-weight: 700;
  color: #b8732e;
}

.chart-row {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 16px;
  margin-bottom: 20px;
}

.chart-container {
  width: 100%;
  height: 320px;
  padding: 8px;
}

.recent-card {
  margin-top: 4px;
}
</style>
