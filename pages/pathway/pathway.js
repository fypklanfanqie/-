// pages/pathway/pathway.js - 多元升学途径页面逻辑

// 引入升学途径数据
const pathways = require('../../data/pathways')

Page({
  /**
   * 页面数据
   */
  data: {
    // 升学途径分类列表
    categories: [],
    // 已展开的分类索引集合（用于控制展开/收起动画）
    expandedSet: {},
    // 已查看过详情的途径集合（用于赞赏弹窗触发）
    viewedDetailSet: {},
    // 赞赏弹窗是否显示
    showRewardModal: false
  },

  /**
   * 页面加载
   */
  onLoad() {
    console.log('[Pathway] 多元升学途径页面加载')
    // 初始化分类数据，给每个分类和途径添加辅助字段
    this.initCategories()
  },

  /**
   * 初始化分类数据
   * 为每个分类添加图标和颜色标识
   */
  initCategories() {
    // 每个分类的视觉配置
    const categoryConfig = {
      '特殊招生': { icon: '🎖', color: '#4A90E2', bgColor: 'rgba(74, 144, 226, 0.1)' },
      '专项计划': { icon: '🌟', color: '#52C41A', bgColor: 'rgba(82, 196, 26, 0.1)' },
      '艺术体育类': { icon: '🎨', color: '#9B59B6', bgColor: 'rgba(155, 89, 182, 0.1)' },
      '军事公安类': { icon: '🛡', color: '#2C3E50', bgColor: 'rgba(44, 62, 80, 0.1)' },
      '民族类': { icon: '🏅', color: '#E67E22', bgColor: 'rgba(230, 126, 34, 0.1)' },
      '定向招生': { icon: '🎯', color: '#1ABC9C', bgColor: 'rgba(26, 188, 156, 0.1)' },
      '中外合作办学': { icon: '🌐', color: '#3498DB', bgColor: 'rgba(52, 152, 219, 0.1)' },
      '其他途径': { icon: '💡', color: '#FF8C42', bgColor: 'rgba(255, 140, 66, 0.1)' }
    }

    const categories = pathways.map((cat, index) => {
      const config = categoryConfig[cat.category] || { icon: '📚', color: '#4A90E2', bgColor: 'rgba(74, 144, 226, 0.1)' }
      return {
        ...cat,
        index: index,
        icon: config.icon,
        color: config.color,
        bgColor: config.bgColor,
        itemCount: cat.items.length
      }
    })

    this.setData({ categories })
  },

  /**
   * 切换分类的展开/收起状态
   */
  toggleCategory(e) {
    const index = e.currentTarget.dataset.index
    const expandedSet = this.data.expandedSet

    // 切换展开状态
    if (expandedSet[index]) {
      delete expandedSet[index]
    } else {
      expandedSet[index] = true
    }

    this.setData({ expandedSet })
  },

  /**
   * 点击查看途径详情
   * 首次查看某途径详情时触发赞赏弹窗
   */
  onViewDetail(e) {
    const { categoryIndex, itemIndex } = e.currentTarget.dataset
    const item = this.data.categories[categoryIndex].items[itemIndex]
    const detailKey = `${categoryIndex}_${itemIndex}`

    // 检查是否首次查看该途径
    const viewedSet = this.data.viewedDetailSet
    if (!viewedSet[detailKey]) {
      // 标记为已查看
      viewedSet[detailKey] = true
      this.setData({ viewedDetailSet: viewedSet })

      // 触发赞赏弹窗（通过全局方法，已有每日2次限制）
      getApp().showRewardModal()
    }

    console.log('[Pathway] 查看途径详情:', item.name)
  },

  /**
   * 点击查看官方链接
   */
  onGoOfficialLink(e) {
    const url = e.currentTarget.dataset.url
    if (!url) return

    // 复制链接到剪贴板
    wx.setClipboardData({
      data: url,
      success: () => {
        wx.showToast({
          title: '已复制链接，请在浏览器中打开',
          icon: 'none',
          duration: 2500
        })
      }
    })
  },

  /**
   * 赞赏弹窗关闭回调
   */
  onRewardClose() {
    this.setData({ showRewardModal: false })
  },

  /**
   * 用户点击分享
   */
  onShareAppMessage() {
    return {
      title: '高考多元升学途径全攻略',
      path: '/pages/pathway/pathway'
    }
  }
})
