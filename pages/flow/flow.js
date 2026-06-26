// pages/flow/flow.js - 志愿填报全流程页面逻辑

// 引入省份高考数据
const provinces = require('../../data/provinces')

// 额外地区：中国香港、中国澳门、中国台湾（标注"中国"）
// 注意：以下链接为各地区官方教育招生机构网站，部分链接可能需要网络环境支持
const extraRegions = [
  { name: '中国香港', code: '810000', total_score: 750, batches: [], timeline: [], official_url: 'https://www.jupas.edu.hk', isSpecial: true },
  { name: '中国澳门', code: '820000', total_score: 750, batches: [], timeline: [], official_url: 'https://www.dses.gov.mo', isSpecial: true },
  { name: '中国台湾', code: '710000', total_score: 750, batches: [], timeline: [], official_url: 'https://www.uac.edu.tw', isSpecial: true }
]

// 合并完整省份数据，并标记原始索引
const allProvinces = [...provinces, ...extraRegions].map((p, i) => ({ ...p, realIndex: i }))

Page({
  /**
   * 页面数据
   */
  data: {
    // 完整省份数据列表
    allProvinces: allProvinces,
    // 当前选中的省份索引，-1 表示未选择
    selectedProvinceIndex: -1,
    // 当前选中的省份对象
    currentProvince: null,
    // 省份选择器是否展开
    pickerVisible: false,
    // 省份搜索关键词
    searchKeyword: '',
    // 过滤后的省份列表
    filteredProvinces: allProvinces,
    // 已查看过官方图解的省份集合（用于赞赏弹窗触发）
    viewedOfficialSet: {},
    // 赞赏弹窗是否显示
    showRewardModal: false,
    // 当前省份的批次注意事项（动态生成）
    batchNotes: []
  },

  /**
   * 页面加载
   */
  onLoad() {
    console.log('[Flow] 志愿填报全流程页面加载')
    // 尝试恢复上次选择的省份
    this.restoreSelectedProvince()
  },

  /**
   * 页面显示
   */
  onShow() {
    // 更新页面数据（如从其他页面返回时可能需要刷新）
  },

  /**
   * 从缓存恢复上次选择的省份
   */
  restoreSelectedProvince() {
    try {
      const cachedIndex = wx.getStorageSync('flow_selected_province_index')
      if (cachedIndex !== '' && cachedIndex !== null && typeof cachedIndex === 'number' && cachedIndex >= 0 && cachedIndex < allProvinces.length) {
        this.setData({
          selectedProvinceIndex: cachedIndex,
          currentProvince: allProvinces[cachedIndex]
        })
        // 生成批次注意事项
        this.generateBatchNotes(allProvinces[cachedIndex])
      }
    } catch (e) {
      console.warn('[Flow] 恢复省份选择失败:', e)
    }
  },

  /**
   * 切换省份选择器显示/隐藏
   */
  togglePicker() {
    this.setData({
      pickerVisible: !this.data.pickerVisible,
      searchKeyword: '',
      filteredProvinces: allProvinces
    })
  },

  /**
   * 关闭省份选择器
   */
  closePicker() {
    this.setData({
      pickerVisible: false,
      searchKeyword: '',
      filteredProvinces: allProvinces
    })
  },

  /**
   * 省份搜索输入
   */
  onSearchInput(e) {
    const keyword = e.detail.value.trim()
    const filtered = keyword
      ? allProvinces.filter(p => p.name.includes(keyword))
      : allProvinces

    this.setData({
      searchKeyword: keyword,
      filteredProvinces: filtered
    })
  },

  /**
   * 选择省份
   */
  onSelectProvince(e) {
    const realIndex = e.currentTarget.dataset.index
    const province = allProvinces[realIndex]

    this.setData({
      selectedProvinceIndex: realIndex,
      currentProvince: province,
      pickerVisible: false,
      searchKeyword: '',
      filteredProvinces: allProvinces
    })

    // 生成批次注意事项
    this.generateBatchNotes(province)

    // 缓存选择
    try {
      wx.setStorageSync('flow_selected_province_index', realIndex)
    } catch (e) {
      console.warn('[Flow] 缓存省份选择失败:', e)
    }

    console.log('[Flow] 选择省份:', province.name)
  },

  /**
   * 根据省份和批次动态生成注意事项
   * 每个批次生成2-3条实用提醒
   */
  generateBatchNotes(province) {
    if (!province || !province.batches || province.batches.length === 0) {
      this.setData({ batchNotes: [] })
      return
    }

    const notes = province.batches.map((batch, index) => {
      const noteList = []

      // 通用提醒 - 根据批次特征生成
      if (batch.name.includes('提前')) {
        noteList.push('提前批未被录取不影响后续批次，建议有意愿就填报')
        noteList.push('注意部分提前批院校有面试、体检等特殊要求')
        noteList.push('提前批录取后不可放弃，请谨慎选择')
      } else if (batch.name.includes('普通') || batch.name.includes('本科批') || batch.name.includes('一批') || batch.name.includes('一段') || batch.name.includes('常规批')) {
        noteList.push('这是志愿填报的核心批次，务必合理安排"冲稳保"梯度')
        noteList.push('建议优先选择服从专业调剂，降低退档风险')
        if (batch.count && batch.count.includes('专业组')) {
          noteList.push('注意专业组内专业的搭配，避免全部填报热门专业')
        } else {
          noteList.push('每所院校内建议填报6个专业并服从调剂')
        }
      } else if (batch.name.includes('二批') || batch.name.includes('二段')) {
        noteList.push('二批/二段院校同样有很多优质选择，不要放弃填报')
        noteList.push('关注二批中办学特色鲜明的院校和专业')
      } else if (batch.name.includes('专科')) {
        noteList.push('专科批注重专业选择，优先选择就业前景好的专业')
        noteList.push('关注有专升本通道的院校')
        noteList.push('部分优质专科院校录取分数线较高，注意合理定位')
      } else if (batch.name.includes('B段') || batch.name.includes('B阶段')) {
        noteList.push('B段/B阶段一般是A段未录满的补充批次')
        noteList.push('关注A段征集志愿和B段的双重机会')
      }

      // 确保至少有2条提醒
      if (noteList.length < 2) {
        noteList.push('仔细阅读该批次的招生章程和录取规则')
        noteList.push('填报前务必确认自己的分数和位次是否在合理区间')
      }

      return noteList
    })

    this.setData({ batchNotes: notes })
  },

  /**
   * 点击查看官方图解
   * 首次查看某省份的官方图解时触发赞赏弹窗
   */
  onViewOfficialImage(e) {
    const provinceCode = e.currentTarget.dataset.code
    const province = this.data.currentProvince

    if (!province || !province.official_url) return

    // 检查是否首次查看该省份的官方图解
    const viewedSet = this.data.viewedOfficialSet
    if (!viewedSet[provinceCode]) {
      // 标记为已查看
      viewedSet[provinceCode] = true
      this.setData({ viewedOfficialSet: viewedSet })

      // 触发赞赏弹窗（通过全局方法，已有每日2次限制）
      getApp().showRewardModal()
    }

    // 打开官方网站（复制链接或跳转）
    wx.setClipboardData({
      data: province.official_url,
      success: () => {
        wx.showToast({
          title: '已复制官方网址，请在浏览器中打开',
          icon: 'none',
          duration: 2500
        })
      }
    })
  },

  /**
   * 查看批次详情（展开注意事项等）
   */
  onBatchTap(e) {
    const index = e.currentTarget.dataset.index
    const province = this.data.currentProvince
    if (!province) return

    // 可以在此添加更多交互逻辑，如展开详情等
    console.log('[Flow] 点击批次:', province.batches[index].name)
  },

  /**
   * 赞赏弹窗关闭回调
   */
  onRewardClose() {
    this.setData({ showRewardModal: false })
  },

  /**
   * 跳转到省教育考试院官网
   */
  onGoOfficial(e) {
    const url = e.currentTarget.dataset.url
    if (!url) return

    // 复制链接到剪贴板（小程序内无法直接打开外部网页）
    wx.setClipboardData({
      data: url,
      success: () => {
        wx.showToast({
          title: '已复制网址，请在浏览器中打开',
          icon: 'none',
          duration: 2500
        })
      }
    })
  },

  /**
   * 用户点击分享
   */
  onShareAppMessage() {
    const province = this.data.currentProvince
    return {
      title: province ? `${province.name}2026高考志愿填报全流程` : '2026高考志愿填报全流程',
      path: '/pages/flow/flow'
    }
  }
})
