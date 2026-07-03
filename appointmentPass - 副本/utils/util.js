/**
 * 工具函数
 */

// 格式化日期
const formatDate = (date, fmt = "YYYY-MM-DD HH:mm") => {
  if (!date) return "";
  const d = new Date(date);
  const map = {
    YYYY: d.getFullYear(),
    MM: String(d.getMonth() + 1).padStart(2, "0"),
    DD: String(d.getDate()).padStart(2, "0"),
    HH: String(d.getHours()).padStart(2, "0"),
    mm: String(d.getMinutes()).padStart(2, "0"),
    ss: String(d.getSeconds()).padStart(2, "0"),
  };
  return fmt.replace(/YYYY|MM|DD|HH|mm|ss/g, (match) => map[match]);
};

// 格式化相对时间
const formatRelativeTime = (date) => {
  const now = new Date();
  const target = new Date(date);
  const diff = now - target;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  return formatDate(date, "MM-DD HH:mm");
};

// 显示提示
const showToast = (title, icon = "none") => {
  wx.showToast({
    title,
    icon,
    duration: 2000,
  });
};

// 显示加载
const showLoading = (title = "加载中...") => {
  wx.showLoading({
    title,
    mask: true,
  });
};

// 隐藏加载
const hideLoading = () => {
  wx.hideLoading();
};

// 模拟网络请求
const mockRequest = (data, delay = 500) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(data);
    }, delay);
  });
};

// 生成唯一ID
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// 构建查询字符串（替代 URLSearchParams，兼容小程序环境）
const buildQuery = (params) => {
  return Object.keys(params)
    .filter(
      (key) =>
        params[key] !== undefined && params[key] !== null && params[key] !== ""
    )
    .map(
      (key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`
    )
    .join("&");
};

module.exports = {
  buildQuery,
  formatDate,
  formatRelativeTime,
  showToast,
  showLoading,
  hideLoading,
  mockRequest,
  generateId,
};
