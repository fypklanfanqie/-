// pages/query/query.js - 高考志愿查询页面
// 调用云函数查询录取数据

Page({
  data: {
    // 查询条件
    province: '',
    year: '',
    university: '',
    major: '',
    subjectRequirement: '',
    batch: '',
    minScore: '',
    maxScore: '',
    minRank: '',
    maxRank: '',
    
    // 查询类型：'overall' 院校整体录取，'major' 专业分数线
    queryType: 'major',
    
    // 选项数据
    provinceList: [],
    yearList: [2023, 2024, 2025],
    batchList: ['本科批', '专科批', '提前批', '本科一批', '本科二批'],
    provinceIndex: -1,
    yearIndex: -1,
    batchIndex: -1,
    
    // 查询结果
    results: [],
    total: 0,
    page: 1,
    pageSize: 50,
    totalPages: 0,
    
    // 状态
    loading: false,
    hasSearched: false,
    showAdvanced: false,
    
    // 筛选条件
    sortBy: 'minScore',
    sortOrder: 'asc',
    
    // 统计信息
    stats: null
  },

  onLoad() {
    this.loadProvinces()
    this.loadStats()
  },

  /**
   * 加载省份列表（带超时配置）
   */
  async loadProvinces() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'admission',
        data: {
          action: 'getProvinces'
        },
        config: {
          timeout: 30000
        }
      })
      
      if (res.result && res.result.code === 0) {
        this.setData({
          provinceList: res.result.data
        })
      }
    } catch (err) {
      console.error('[query] 加载省份列表失败:', err)
    }
  },

  /**
   * 加载统计信息（带超时配置）
   */
  async loadStats() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'admission',
        data: {
          action: 'getStats'
        },
        config: {
          timeout: 30000
        }
      })
      
      if (res.result && res.result.code === 0) {
        this.setData({
          stats: res.result.data
        })
      }
    } catch (err) {
      console.error('[query] 加载统计信息失败:', err)
    }
  },

  /**
   * 省份选择
   */
  onProvinceChange(e) {
    const idx = e.detail.value
    const province = this.data.provinceList[idx]
    this.setData({
      province: province,
      provinceIndex: idx
    })
  },

  /**
   * 年份选择
   */
  onYearChange(e) {
    const idx = e.detail.value
    const year = this.data.yearList[idx]
    this.setData({
      year: year,
      yearIndex: idx
    })
  },

  /**
   * 院校输入
   */
  onUniversityInput(e) {
    this.setData({
      university: e.detail.value
    })
  },

  /**
   * 专业输入
   */
  onMajorInput(e) {
    this.setData({
      major: e.detail.value
    })
  },

  /**
   * 选科要求输入
   */
  onSubjectInput(e) {
    this.setData({
      subjectRequirement: e.detail.value
    })
  },

  /**
   * 批次选择
   */
  onBatchChange(e) {
    const idx = e.detail.value
    const batch = this.data.batchList[idx]
    this.setData({
      batch: batch,
      batchIndex: idx
    })
  },

  /**
   * 最低分数输入
   */
  onMinScoreInput(e) {
    this.setData({
      minScore: e.detail.value
    })
  },

  /**
   * 最高分数输入
   */
  onMaxScoreInput(e) {
    this.setData({
      maxScore: e.detail.value
    })
  },

  /**
   * 最低位次输入
   */
  onMinRankInput(e) {
    this.setData({
      minRank: e.detail.value
    })
  },

  /**
   * 最高位次输入
   */
  onMaxRankInput(e) {
    this.setData({
      maxRank: e.detail.value
    })
  },

  /**
   * 切换高级筛选
   */
  toggleAdvanced() {
    this.setData({
      showAdvanced: !this.data.showAdvanced
    })
  },

  /**
   * 切换查询类型
   */
  onQueryTypeChange(e) {
    const queryType = e.currentTarget.dataset.type
    this.setData({
      queryType: queryType,
      results: [],
      total: 0,
      page: 1,
      totalPages: 0,
      hasSearched: false
    })
  },

  /**
   * 切换排序方式
   */
  onSortChange(e) {
    const { field, order } = e.currentTarget.dataset
    this.setData({
      sortBy: field,
      sortOrder: order
    })
    // 如果已有查询结果，重新查询
    if (this.data.hasSearched) {
      this.onSearch()
    }
  },

  /**
   * 执行查询
   */
  async onSearch() {
    const { province, year, university, major, subjectRequirement, batch, minScore, maxScore, minRank, maxRank, sortBy, sortOrder, page, pageSize, queryType } = this.data

    // 至少需要省份参数
    if (!province) {
      wx.showToast({
        title: '请先选择省份',
        icon: 'none'
      })
      return
    }

    this.setData({
      loading: true,
      hasSearched: true
    })

    try {
      // 根据查询类型选择云函数
      const functionName = queryType === 'major' ? 'major_scores' : 'admission'
      const action = queryType === 'major' ? 'query' : 'query'

      const res = await wx.cloud.callFunction({
        name: functionName,
        data: {
          action: action,
          province: province,
          year: year || undefined,
          university: university || undefined,
          major: major || undefined,
          subjectRequirement: subjectRequirement || undefined,
          batch: batch || undefined,
          minScore: minScore ? Number(minScore) : undefined,
          maxScore: maxScore ? Number(maxScore) : undefined,
          minRank: minRank ? Number(minRank) : undefined,
          maxRank: maxRank ? Number(maxRank) : undefined,
          sortBy: sortBy,
          sortOrder: sortOrder,
          page: page,
          pageSize: pageSize
        },
        config: {
          timeout: 30000
        }
      })

      if (res.result && res.result.code === 0) {
        const data = res.result.data
        this.setData({
          results: data.list,
          total: data.total,
          totalPages: data.totalPages,
          loading: false
        })
      } else {
        wx.showToast({
          title: (res.result ? res.result.message : '查询失败') || '查询失败',
          icon: 'none'
        })
        this.setData({
          loading: false
        })
      }
    } catch (err) {
      console.error('[query] 查询失败:', err)
      wx.showToast({
        title: '查询失败，请重试',
        icon: 'none'
      })
      this.setData({
        loading: false
      })
    }
  },

  /**
   * 重置查询条件
   */
  onReset() {
    this.setData({
      province: '',
      year: '',
      university: '',
      major: '',
      subjectRequirement: '',
      batch: '',
      minScore: '',
      maxScore: '',
      minRank: '',
      maxRank: '',
      provinceIndex: -1,
      yearIndex: -1,
      batchIndex: -1,
      results: [],
      total: 0,
      page: 1,
      totalPages: 0,
      hasSearched: false,
      sortBy: 'minScore',
      sortOrder: 'asc'
    })
  },

  /**
   * 上一页
   */
  onPrevPage() {
    if (this.data.page > 1) {
      this.setData({
        page: this.data.page - 1
      })
      this.onSearch()
    }
  },

  /**
   * 下一页
   */
  onNextPage() {
    if (this.data.page < this.data.totalPages) {
      this.setData({
        page: this.data.page + 1
      })
      this.onSearch()
    }
  },

  /**
   * 复制数据来源
   */
  onCopyDataSource(e) {
    const source = e.currentTarget.dataset.source
    if (source) {
      wx.setClipboardData({
        data: source,
        success: () => {
          wx.showToast({
            title: '已复制数据来源',
            icon: 'success'
          })
        }
      })
    }
  }
})