/**
 * 模拟数据
 */

// 活动类型
const activityTypes = [
  { id: 1, name: '吃饭', icon: 'icon-food', color: '#FF7043' },
  { id: 2, name: '购物', icon: 'icon-shopping', color: '#E84393' },
  { id: 3, name: '露营', icon: 'icon-camping', color: '#00B894' },
  { id: 4, name: '电影', icon: 'icon-movie', color: '#6C5CE7' },
  { id: 5, name: '运动', icon: 'icon-sports', color: '#0984E3' },
  { id: 6, name: 'KTV', icon: 'icon-ktv', color: '#FDCB6E' },
  { id: 7, name: '咖啡', icon: 'icon-coffee', color: '#A0522D' },
  { id: 8, name: '自定义', icon: 'icon-custom', color: '#999999' }
]

// 商家类型
const merchantTypes = [
  { id: 1, name: '理发店', icon: 'icon-hair', color: '#E84393' },
  { id: 2, name: '餐饮美食', icon: 'icon-food', color: '#FF7043' },
  { id: 3, name: '足浴按摩', icon: 'icon-massage', color: '#00B894' },
  { id: 4, name: '美容美甲', icon: 'icon-beauty', color: '#FD79A8' },
  { id: 5, name: '健身运动', icon: 'icon-gym', color: '#0984E3' },
  { id: 6, name: '休闲娱乐', icon: 'icon-fun', color: '#6C5CE7' }
]

// 模拟商家数据
const merchants = [
  {
    id: 1,
    name: 'Studio Hair 潮剪工作室',
    type: '理发店',
    typeIcon: 'icon-hair',
    avatar: '/images/merchant-1.png',
    rating: 4.9,
    reviewCount: 256,
    distance: '350m',
    price: '¥68起',
    tags: ['好评如潮', '回头客多'],
    address: '朝阳区三里屯太古里北区B1层',
    phone: '010-12345678',
    businessHours: '10:00-22:00',
    services: [
      { id: 1, name: '精剪', price: 68, duration: 30 },
      { id: 2, name: '烫发', price: 288, duration: 120 },
      { id: 3, name: '染发', price: 198, duration: 90 },
      { id: 4, name: '护理', price: 128, duration: 45 }
    ],
    staff: [
      { id: 1, name: 'Tony', title: '首席设计师', rating: 4.9, avatar: '/images/staff-1.png' },
      { id: 2, name: 'Kevin', title: '资深设计师', rating: 4.8, avatar: '/images/staff-2.png' },
      { id: 3, name: 'Eric', title: '设计师', rating: 4.7, avatar: '/images/staff-3.png' }
    ],
    timeSlots: ['10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00']
  },
  {
    id: 2,
    name: '海底捞火锅',
    type: '餐饮美食',
    typeIcon: 'icon-food',
    avatar: '/images/merchant-2.png',
    rating: 4.8,
    reviewCount: 1024,
    distance: '800m',
    price: '¥120/人',
    tags: ['服务至上', '排队热门'],
    address: '朝阳区建国门外大街1号国贸商城B1层',
    phone: '010-87654321',
    businessHours: '11:00-次日07:00',
    services: [
      { id: 1, name: '堂食', price: 120, duration: 90 },
      { id: 2, name: '外带', price: 100, duration: 15 }
    ],
    staff: [],
    timeSlots: ['11:00', '11:30', '12:00', '12:30', '13:00', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00']
  },
  {
    id: 3,
    name: '华夏良子足道',
    type: '足浴按摩',
    typeIcon: 'icon-massage',
    avatar: '/images/merchant-3.png',
    rating: 4.7,
    reviewCount: 512,
    distance: '1.2km',
    price: '¥128起',
    tags: ['环境优雅', '技师专业'],
    address: '朝阳区东三环中路7号财富中心A座3层',
    phone: '010-11223344',
    businessHours: '10:00-次日02:00',
    services: [
      { id: 1, name: '足底按摩', price: 128, duration: 60 },
      { id: 2, name: '全身SPA', price: 298, duration: 90 },
      { id: 3, name: '泰式按摩', price: 258, duration: 75 },
      { id: 4, name: '精油开背', price: 198, duration: 60 }
    ],
    staff: [
      { id: 1, name: '技师01号', title: '高级技师', rating: 4.9, avatar: '/images/staff-4.png' },
      { id: 2, name: '技师08号', title: '资深技师', rating: 4.8, avatar: '/images/staff-5.png' },
      { id: 3, name: '技师15号', title: '技师', rating: 4.6, avatar: '/images/staff-6.png' }
    ],
    timeSlots: ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00']
  }
]

// 模拟好友列表
const friends = [
  { id: 1, name: '小明', avatar: '/images/avatar-1.png', isSelected: false },
  { id: 2, name: '小红', avatar: '/images/avatar-2.png', isSelected: false },
  { id: 3, name: '小刚', avatar: '/images/avatar-3.png', isSelected: false },
  { id: 4, name: '小美', avatar: '/images/avatar-4.png', isSelected: false },
  { id: 5, name: '小华', avatar: '/images/avatar-5.png', isSelected: false },
  { id: 6, name: '小李', avatar: '/images/avatar-6.png', isSelected: false }
]

// 模拟预约记录
const bookings = [
  {
    id: 'BK20260511001',
    type: 'friend',
    activityType: '吃饭',
    activityIcon: 'icon-food',
    title: '和小明约火锅',
    date: '2026-05-12',
    time: '18:30',
    location: '海底捞火锅（国贸店）',
    participants: [
      { name: '我', avatar: '/images/avatar-me.png' },
      { name: '小明', avatar: '/images/avatar-1.png' }
    ],
    status: 'confirmed',
    statusText: '已确认',
    createdAt: '2026-05-10 14:30'
  },
  {
    id: 'BK20260511002',
    type: 'merchant',
    merchantName: 'Studio Hair 潮剪工作室',
    merchantIcon: 'icon-hair',
    serviceName: '精剪',
    staffName: 'Tony',
    date: '2026-05-15',
    time: '14:30',
    status: 'pending',
    statusText: '待确认',
    createdAt: '2026-05-11 09:20'
  },
  {
    id: 'BK20260511003',
    type: 'merchant',
    merchantName: '华夏良子足道',
    merchantIcon: 'icon-massage',
    serviceName: '全身SPA',
    staffName: '技师08号',
    date: '2026-05-18',
    time: '20:00',
    status: 'completed',
    statusText: '已完成',
    createdAt: '2026-05-08 16:45'
  }
]

// 模拟消息通知
const messages = [
  {
    id: 1,
    type: 'booking',
    title: '预约确认',
    content: '您预约的"Studio Hair 潮剪工作室"已被商家确认',
    time: '10分钟前',
    isRead: false
  },
  {
    id: 2,
    type: 'friend',
    title: '好友邀请',
    content: '小明邀请你参加"周六露营活动"',
    time: '1小时前',
    isRead: false
  },
  {
    id: 3,
    type: 'system',
    title: '系统通知',
    content: '您的账户已完成实名认证',
    time: '3小时前',
    isRead: true
  },
  {
    id: 4,
    type: 'booking',
    title: '预约提醒',
    content: '您明天14:30在"Studio Hair"有一个预约',
    time: '昨天',
    isRead: true
  }
]

module.exports = {
  activityTypes,
  merchantTypes,
  merchants,
  friends,
  bookings,
  messages
}
