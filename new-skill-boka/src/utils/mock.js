/**
 * 模拟数据 - 开发阶段使用
 */

export const activityTypes = [
  { id: 1, name: '吃饭', icon: '/static/icons/icon-food.svg', color: '#FF7043' },
  { id: 2, name: '购物', icon: '/static/icons/icon-shopping.svg', color: '#E84393' },
  { id: 3, name: '露营', icon: '/static/icons/icon-camping.svg', color: '#00B894' },
  { id: 4, name: '电影', icon: '/static/icons/icon-movie.svg', color: '#6C5CE7' },
  { id: 5, name: '运动', icon: '/static/icons/icon-sport.svg', color: '#0984E3' },
  { id: 6, name: 'KTV', icon: '/static/icons/icon-music.svg', color: '#FDCB6E' },
  { id: 7, name: '咖啡', icon: '/static/icons/icon-coffee.svg', color: '#A0522D' },
  { id: 8, name: '自定义', icon: '/static/icons/icon-edit.svg', color: '#999999' }
]

export const merchantTypes = [
  { id: 1, name: '理发店', icon: '/static/icons/icon-scissors.svg', color: '#E84393' },
  { id: 2, name: '餐饮美食', icon: '/static/icons/icon-food.svg', color: '#FF7043' },
  { id: 3, name: '足浴按摩', icon: '/static/icons/icon-foot.svg', color: '#00B894' },
  { id: 4, name: '美容美甲', icon: '/static/icons/icon-beauty.svg', color: '#FD79A8' },
  { id: 5, name: '健身运动', icon: '/static/icons/icon-muscle.svg', color: '#0984E3' },
  { id: 6, name: '休闲娱乐', icon: '/static/icons/icon-game.svg', color: '#6C5CE7' }
]

/**
 * 首页热门分类 - 使用 static 图片图标
 * activityId 对应 activityTypes 的 id，点击后预选该活动类型
 * activityId 为 0 表示跳转到完整选活动流程
 */
export const homeCategories = [
  { id: 1, name: '美食聚餐', icon: '/static/icons/home-food.svg', color: '#F97362', activityId: 1 },
  { id: 2, name: '运动健身', icon: '/static/icons/home-sport.svg', color: '#4F8EF7', activityId: 5 },
  { id: 3, name: '休闲娱乐', icon: '/static/icons/home-leisure.svg', color: '#9070F0', activityId: 6 },
  { id: 4, name: '理发造型', icon: '/static/icons/home-scissors.svg', color: '#E85D9C', activityId: 8 },
  { id: 5, name: '美容美甲', icon: '/static/icons/home-beauty.svg', color: '#F06A8A', activityId: 8 },
  { id: 6, name: '足浴放松', icon: '/static/icons/home-foot.svg', color: '#2DBE8E', activityId: 8 },
  { id: 7, name: '亲子时光', icon: '/static/icons/home-family.svg', color: '#F0A830', activityId: 8 },
  { id: 8, name: '更多活动', icon: '/static/icons/home-more.svg', color: '#8B95A8', activityId: 0 }
]

export const friends = [
  { id: 1, name: '小明', avatar: '/static/avatar-1.png', isSelected: false },
  { id: 2, name: '小红', avatar: '/static/avatar-2.png', isSelected: false },
  { id: 3, name: '小刚', avatar: '/static/avatar-3.png', isSelected: false },
  { id: 4, name: '小美', avatar: '/static/avatar-4.png', isSelected: false },
  { id: 5, name: '小华', avatar: '/static/avatar-5.png', isSelected: false },
  { id: 6, name: '小李', avatar: '/static/avatar-6.png', isSelected: false }
]
