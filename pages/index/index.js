// pages/index/index.js - 智能推荐首页逻辑

// ========== 数据引用 ==========
const universities = require('../../data/universities')
const majors = require('../../data/majors')
const UNIVERSITY_WEBSITES = require('../../data/university_websites')
const { RecommendationEngine, DEFAULT_GRADIENT_CONFIG, AVAILABLE_YEARS } = require('../../utils/algorithm')

// ========== 院校招生办网站映射 ==========
function getUniversityWebsite(uni) {
  // 优先使用 universities.js 中的 website 字段
  if (uni.website && uni.website.trim()) return uni.website.trim()
  // 使用完整的302所高校招生办官网映射
  if (UNIVERSITY_WEBSITES[uni.name]) return UNIVERSITY_WEBSITES[uni.name]
  return uni.website || ''
}

// ========== 常量定义 ==========

// 31省列表
const PROVINCE_LIST = [
  '北京', '天津', '上海', '重庆',
  '河北', '山西', '辽宁', '吉林', '黑龙江',
  '江苏', '浙江', '安徽', '福建', '江西', '山东',
  '河南', '湖北', '湖南', '广东', '海南',
  '四川', '贵州', '云南', '西藏',
  '陕西', '甘肃', '青海', '宁夏', '新疆',
  '广西', '内蒙古'
]

// 全国高考模式映射表：省份 -> { mode, subjects, description, maxSelect, hasMutualExclusion, mutualPair, defaultSelected }
const GAOKAO_MODE_MAP = {
  // ===== 3+1+2模式 =====
  '江苏': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '广东': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '湖北': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '湖南': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '河北': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '辽宁': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '重庆': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '福建': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '安徽': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '江西': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '广西': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '贵州': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '甘肃': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '黑龙江': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '吉林': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '山西': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '河南': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '云南': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '四川': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '陕西': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '青海': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '宁夏': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '新疆': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  '内蒙古': { mode: '312', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: true, mutualPair: ['物理', '历史'], defaultSelected: ['物理'] },
  // ===== 3+3模式（六选三，无互斥） =====
  '北京': { mode: '33', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: false, mutualPair: [], defaultSelected: [] },
  '上海': { mode: '33', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: false, mutualPair: [], defaultSelected: [] },
  '天津': { mode: '33', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: false, mutualPair: [], defaultSelected: [] },
  '山东': { mode: '33', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: false, mutualPair: [], defaultSelected: [] },
  '海南': { mode: '33', subjects: ['物理', '历史', '化学', '生物', '政治', '地理'], maxSelect: 3, hasMutualExclusion: false, mutualPair: [], defaultSelected: [] },
  // ===== 浙江7选3模式 =====
  '浙江': { mode: '7x3', subjects: ['物理', '历史', '化学', '生物', '政治', '地理', '技术'], maxSelect: 3, hasMutualExclusion: false, mutualPair: [], defaultSelected: [] },
  // ===== 传统文理分科 =====
  '西藏': { mode: 'wenli', subjects: ['文科', '理科'], maxSelect: 1, hasMutualExclusion: true, mutualPair: ['文科', '理科'], defaultSelected: ['理科'] }
}

// 30种常见职业
const CAREER_OPTIONS = [
  '软件工程师', '医生', '教师', '律师', '公务员',
  '会计师', '金融分析师', '产品经理', '市场营销', '人力资源管理',
  '建筑师', '机械工程师', '电气工程师', '数据分析师', '人工智能工程师',
  '新媒体运营', '设计师', '记者', '翻译', '心理咨询师',
  '护士', '药剂师', '食品安全检测员', '环境工程师', '生物研究员',
  '跨境电商运营', '供应链经理', '审计师', '体育教练', '艺术策展人'
]

// MBTI 16种类型及简短描述
const MBTI_TYPES = [
  { name: 'ISTJ', desc: '检查员 — 严谨负责，重视传统与规则' },
  { name: 'ISFJ', desc: '保护者 — 温暖体贴，忠诚可靠' },
  { name: 'INFJ', desc: '提倡者 — 理想主义，洞察力强' },
  { name: 'INTJ', desc: '建筑师 — 战略思维，独立果断' },
  { name: 'ISTP', desc: '鉴赏家 — 动手能力强，灵活务实' },
  { name: 'ISFP', desc: '探险家 — 温和敏感，热爱自由' },
  { name: 'INFP', desc: '调停者 — 理想主义，富有创造力' },
  { name: 'INTP', desc: '逻辑学家 — 善于分析，追求真理' },
  { name: 'ESTP', desc: '企业家 — 行动力强，善于应变' },
  { name: 'ESFP', desc: '表演者 — 热情开朗，享受当下' },
  { name: 'ENFP', desc: '竞选者 — 热情洋溢，创意无限' },
  { name: 'ENTP', desc: '辩论家 — 聪慧好奇，善于创新' },
  { name: 'ESTJ', desc: '总经理 — 高效务实，组织力强' },
  { name: 'ESFJ', desc: '执政官 — 友善热心，重视和谐' },
  { name: 'ENFJ', desc: '主人公 — 魅力领导，善于激励' },
  { name: 'ENTJ', desc: '指挥官 — 果断决策，天生的领导者' }
]

// ========== 推荐算法引擎实例 ==========
const recommendEngine = new RecommendationEngine({
  gaokaoModeMap: GAOKAO_MODE_MAP,
  gradientConfig: DEFAULT_GRADIENT_CONFIG
})

// ========== 动态排名数据（从云函数获取） ==========
let dynamicRankData = null  // 缓存从云函数获取的排名数据
let rankDataLoading = false // 防止重复加载

// ========== 页面实例 ==========
Page({

  // ========== 页面数据 ==========
  data: {
    // 用户状态
    isLoggedIn: false,
    userInfo: null,

    // 表单数据
    formData: {
      province: '',       // 省份
      score: '',          // 高考总分
      rank: '',           // 位次（选填）
      selectedSubjects: [], // 选考科目
      mbti: '',           // MBTI类型
      career: '',         // 期望职业
      expectedSalary: '',  // 期望最低月薪
      // 用户偏好设置（新增）
      preferences: {
        preferredCities: [],     // 意向城市
        preferredTypes: [],      // 意向院校类型
        preferredNature: '',     // 意向办学性质
        preferredCategories: [], // 意向专业门类
        preferredLevels: []      // 意向层次
      }
    },

    // 省份选择器
    provinceList: PROVINCE_LIST,
    provinceIndex: -1,

    // 选考科目选项（根据省份动态切换）
    subjectOptions: [],
    // 当前高考模式
    gaokaoMode: '',
    gaokaoModeDesc: '',
    // 科目最大可选数
    subjectMaxSelect: 0,

    // MBTI相关
    mbtiTypeNames: MBTI_TYPES.map(t => t.name + ' - ' + t.desc),
    mbtiDescriptions: MBTI_TYPES.reduce((map, t) => { map[t.name] = t.desc; return map }, {}),
    mbtiIndex: -1,

    // 职业选择
    careerOptions: CAREER_OPTIONS,
    careerIndex: -1,

    // 高级筛选展开状态
    showAdvanced: false,

    // 加载状态
    loading: false,

    // 推荐结果 - 现在是按学校分组的
    results: [],
    filteredResults: [],
    showNoResult: false,

    // 搜索功能
    showSearchModal: false,
    searchKeyword: '',
    searchResults: [],
    searchType: 'all', // 'university', 'major', 'all'
    searchNoResult: false,

    // 搜索大学专业详情弹窗
    showUniMajorModal: false,
    uniMajorModalData: null,
    allUniMajors: [],
    showEasterEgg: false, // 彩蛋：南通大学智能制造专业

    // 每个学校卡片中展开的专业列表索引
    expandedSchools: {},

    // 结果筛选
    levelFilterOptions: ['全部层次'],
    levelFilterIndex: 0,
    cityFilterOptions: ['全部城市'],
    cityFilterIndex: 0,

    // 对比功能
    compareIds: [],
    compareItems: [],
    showCompareModal: false,
    compareYearKeys: ['2022', '2023', '2024', '2025'],

    // 选科筛选统计
    subjectFilteredCount: 0,
    showSubjectFilterInfo: false,
    showSubjectNoMatch: false,

    // 赞赏弹窗标记
    advancedRewardShown: false,

    // 梯度汇总信息（新增）
    gradientSummary: { chong: 0, wen: 0, bao: 0, total: 0 },

    // 梯度配置（新增，支持用户自定义）
    gradientConfig: {
      chong: { ...DEFAULT_GRADIENT_CONFIG.chong },
      wen: { ...DEFAULT_GRADIENT_CONFIG.wen },
      bao: { ...DEFAULT_GRADIENT_CONFIG.bao }
    },
    showGradientSettings: false,

    // 偏好设置选项（新增）
    cityOptions: ['北京', '上海', '广州', '深圳', '杭州', '南京', '武汉', '成都', '西安', '重庆', '天津', '长沙', '合肥', '济南', '郑州'],
    typeOptions: ['综合', '理工', '师范', '医药', '财经', '政法', '语言', '农林', '艺术', '体育', '民族'],
    natureOptions: ['公办', '民办'],
    categoryOptions: ['工学', '理学', '医学', '文学', '法学', '经济学', '管理学', '教育学', '艺术学', '农学', '历史学', '哲学'],
    levelOptions: ['985', '211', '双一流', '普通本科'],

    // 冲/稳/保梯度筛选 (新增)
    gradientFilter: ['chong', 'wen', 'bao'],  // 当前激活的梯度过滤
    gradientFilterOptions: [
      { key: 'chong', label: '冲刺', icon: '🚀' },
      { key: 'wen', label: '稳妥', icon: '🎯' },
      { key: 'bao', label: '保底', icon: '🛡️' }
    ]
  },

  // ========== 页面生命周期 ==========

  onLoad() {
    const app = getApp()
    this.setData({
      isLoggedIn: app.isLoggedIn,
      userInfo: app.userInfo
    })

    // 页面加载时获取动态排名数据
    this._fetchRankData()
  },

  onShow() {
    const app = getApp()
    this.setData({
      isLoggedIn: app.isLoggedIn,
      userInfo: app.userInfo
    })
  },

  // ========== 顶部搜索栏事件 ==========

  onSearchTap() {
    this.setData({
      showSearchModal: true,
      searchKeyword: '',
      searchResults: [],
      searchType: 'all',
      searchNoResult: false
    })
  },

  onSearchClose() {
    this.setData({ showSearchModal: false })
  },

  onSearchInput(e) {
    const keyword = e.detail.value.trim()
    this.setData({ searchKeyword: keyword })
    if (!keyword) {
      this.setData({ searchResults: [], searchNoResult: false })
      return
    }
    this._doSearch(keyword)
  },

  onSearchTabChange(e) {
    const type = e.currentTarget.dataset.type
    this.setData({ searchType: type })
    if (this.data.searchKeyword) {
      this._doSearch(this.data.searchKeyword)
    }
  },

  onSearchConfirm(e) {
    const keyword = e.detail.value.trim()
    if (!keyword) return
    this._doSearch(keyword)
  },

  _doSearch(keyword) {
    const kw = keyword.toLowerCase()
    const searchType = this.data.searchType
    const results = []
    const seenIds = new Set()

    // 搜索院校（使用合并后的数据）
    const mergedUnis = this._mergeRankData(universities)
    if (searchType === 'all' || searchType === 'university') {
      mergedUnis.forEach(uni => {
        if (uni.is_verified && (uni.name.toLowerCase().includes(kw) || uni.city.toLowerCase().includes(kw) || (uni.features && uni.features.toLowerCase().includes(kw)))) {
          if (!seenIds.has('u_' + uni.id)) {
            seenIds.add('u_' + uni.id)
            results.push({
              type: 'university',
              id: 'u_' + uni.id,
              universityId: uni.id,
              name: uni.name,
              city: uni.city,
              province: uni.province,
              level: uni.level,
              features: uni.features || '',
              website: getUniversityWebsite(uni),
              min_scores: uni.min_scores,
              min_ranks: uni.min_ranks,
              province_ranks: uni.province_ranks,
              is_double_first: uni.is_double_first
            })
          }
        }
      })
    }

    // 搜索专业
    if (searchType === 'all' || searchType === 'major') {
      const majorMap = {}
      majors.forEach(m => {
        if (m.name.toLowerCase().includes(kw) || m.category.toLowerCase().includes(kw)) {
          if (!majorMap[m.name]) {
            majorMap[m.name] = {
              type: 'major',
              id: 'm_' + m.id,
              majorId: m.id,
              name: m.name,
              category: m.category,
              subjectsRequired: (m.subjects_required || []).join('/'),
              subjectsRecommended: (m.subjects_recommended || []).join('/'),
              description: m.description || '',
              salaryRange: m.salary_range,
              careers: m.careers || [],
              hot: m.hot || false
            }
          }
        }
      })
      Object.values(majorMap).forEach(item => {
        if (!seenIds.has(item.id)) {
          seenIds.add(item.id)
          results.push(item)
        }
      })
    }

    // 限制结果数量
    const limitedResults = results.slice(0, 50)
    this.setData({
      searchResults: limitedResults,
      searchNoResult: limitedResults.length === 0
    })
  },

  /** 搜索弹窗中点击大学 → 展示该大学所有专业及分数排名 */
  onSearchUniTap(e) {
    const universityId = e.currentTarget.dataset.universityId
    const mergedUnis = this._mergeRankData(universities)
    const uni = mergedUnis.find(u => u.id === universityId)
    if (!uni) return

    // 获取该大学所有专业的分数信息（使用算法引擎的数据获取方法）
    const allMajors = majors.map(major => {
      const admission = recommendEngine._getMajorAdmissionData(uni, major)
      if (!admission) return null
      return {
        majorId: major.id,
        majorName: major.name,
        majorCategory: major.category,
        subjectsRequired: (major.subjects_required || []).join('/'),
        hot: major.hot || false,
        admissionScore: admission.latestScore,
        admissionRank: admission.latestRank,
        recentScores: AVAILABLE_YEARS.map(year => ({
          year,
          score: admission.scores[year] || null,
          rank: admission.ranks[year] || null
        })),
        salaryRange: major.salary_range
          ? `${(major.salary_range.low / 1000).toFixed(0)}k-${(major.salary_range.high / 1000).toFixed(0)}k/月`
          : ''
      }
    }).filter(Boolean)

    // 按专业分数降序排序，南通大学时智能制造工程置顶
    allMajors.sort((a, b) => {
      if (uni.name === '南通大学') {
        if (a.majorName === '智能制造工程') return -1
        if (b.majorName === '智能制造工程') return 1
      }
      return b.admissionScore - a.admissionScore
    })

    // 彩蛋：南通大学 + 智能制造工程专业
    const isEasterEgg = uni.name === '南通大学' && allMajors.some(m => m.majorName === '智能制造工程')

    this.setData({
      showUniMajorModal: true,
      showEasterEgg: isEasterEgg,
      uniMajorModalData: {
        universityId: uni.id,
        name: uni.name,
        city: uni.city,
        province: uni.province,
        level: uni.level,
        features: uni.features || '',
        website: getUniversityWebsite(uni),
        is_double_first: uni.is_double_first,
        majorCount: allMajors.length
      },
      allUniMajors: allMajors
    })
  },

  /** 关闭大学专业详情弹窗 */
  onUniMajorModalClose() {
    this.setData({
      showUniMajorModal: false,
      showEasterEgg: false,
      uniMajorModalData: null,
      allUniMajors: []
    })
  },

  onAvatarTap() {
    wx.switchTab({ url: '/pages/mine/mine' })
  },

  // ========== 表单事件 ==========

  /** 省份选择 - 自动适配全国高考模式 */
  onProvinceChange(e) {
    const idx = e.detail.value
    const province = PROVINCE_LIST[idx]
    const modeConfig = GAOKAO_MODE_MAP[province]
    const defaultSubjects = modeConfig ? modeConfig.defaultSelected : []
    const modeDescMap = {
      '312': '3+1+2模式（物理/历史二选一，四选二）',
      '33': '3+3模式（六选三，无互斥）',
      '7x3': '浙江7选3模式（含技术科目）',
      'wenli': '传统文理分科'
    }

    this.setData({
      provinceIndex: idx,
      'formData.province': province,
      subjectOptions: modeConfig ? modeConfig.subjects : [],
      'formData.selectedSubjects': defaultSubjects,
      gaokaoMode: modeConfig ? modeConfig.mode : '',
      gaokaoModeDesc: modeConfig ? (modeDescMap[modeConfig.mode] || '') : '',
      subjectMaxSelect: modeConfig ? modeConfig.maxSelect : 0
    })

    // 打印切换日志
    console.log('[选科切换] 省份:', province, '| 模式:', modeConfig ? modeConfig.mode : '未知', '| 可选科目:', defaultSubjects)

    // 省份切换后，重新执行选科联动筛选
    this._applySubjectFilterIfResultsExist()
  },

  /** 高考总分输入 */
  onScoreInput(e) {
    this.setData({ 'formData.score': e.detail.value })
  },

  /** 位次输入 */
  onRankInput(e) {
    this.setData({ 'formData.rank': e.detail.value })
  },

  /** 切换高级筛选展开/收起 */
  toggleAdvanced() {
    const newVal = !this.data.showAdvanced
    this.setData({ showAdvanced: newVal })
  },

  /** 选考科目点击切换 - 支持全国所有高考模式 */
  onSubjectToggle(e) {
    const subject = e.currentTarget.dataset.subject
    if (!subject) return

    const province = this.data.formData.province
    const modeConfig = GAOKAO_MODE_MAP[province]
    if (!modeConfig) {
      wx.showToast({ title: '请先选择省份', icon: 'none' })
      return
    }

    let selected = this.data.formData.selectedSubjects.slice()
    const idx = selected.indexOf(subject)
    const mode = modeConfig.mode
    const maxSelect = modeConfig.maxSelect

    // 如果已选中，则取消选中
    if (idx !== -1) {
      selected.splice(idx, 1)
    } else {
      // ==== 未选中时的规则检查 ====

      // 1. 检查最大可选数量
      if (selected.length >= maxSelect) {
        wx.showToast({ title: '最多选择' + maxSelect + '门科目', icon: 'none' })
        return
      }

      // 2. 互斥检查（3+1+2：物理/历史互斥；传统文理：文科/理科互斥）
      //   **修复**：仅当当前点击的科目属于互斥对时才检查，避免误判（如物理+化学被错误阻止）
      if (modeConfig.hasMutualExclusion && modeConfig.mutualPair && modeConfig.mutualPair.includes(subject)) {
        const otherInPair = modeConfig.mutualPair.find(s => s !== subject && selected.includes(s))
        if (otherInPair) {
          wx.showToast({ title: subject + '与' + otherInPair + '互斥，请先取消' + otherInPair, icon: 'none', duration: 2000 })
          return
        }
      }

      // 3. 通过所有检查，添加选中
      selected.push(subject)
    }

    this.setData({ 'formData.selectedSubjects': selected })

    // 打印选中日志
    console.log('[选科切换] 省份:', province, '| 模式:', mode, '| 选中科目:', selected)

    // 实时联动筛选
    this._applySubjectFilterIfResultsExist()
  },

  /** MBTI选择 */
  onMbtiChange(e) {
    const idx = e.detail.value
    const mbtiName = MBTI_TYPES[idx].name
    this.setData({
      mbtiIndex: idx,
      'formData.mbti': mbtiName
    })
  },

  /** 期望职业选择（30种常见职业） */
  onCareerChange(e) {
    const idx = e.detail.value
    this.setData({
      careerIndex: idx,
      'formData.career': CAREER_OPTIONS[idx]
    })
  },

  /** 期望月薪输入 */
  onSalaryInput(e) {
    this.setData({ 'formData.expectedSalary': e.detail.value })
  },

  // ========== 核心推荐逻辑 ==========

  /**
   * 从云函数获取动态排名数据（带重试机制）
   * 获取所有院校的省排名和省位次，替代静态数据
   */
  _fetchRankData() {
    if (rankDataLoading || dynamicRankData) return
    this._fetchRankDataWithRetry(0)
  },

  /**
   * 带重试机制的排名数据获取
   * @param {number} retryCount - 当前重试次数
   */
  _fetchRankDataWithRetry(retryCount) {
    const MAX_RETRIES = 2
    rankDataLoading = true

    console.log(`[排名数据] 开始从云函数获取院校排名数据... (尝试 ${retryCount + 1}/${MAX_RETRIES + 1})`)

    wx.cloud.callFunction({
      name: 'admission',
      data: {
        action: 'getUniversityRankData'
      },
      config: {
        timeout: 50000 // 50秒超时（略小于云函数60秒超时）
      }
    }).then(res => {
      if (res.result && res.result.code === 0) {
        dynamicRankData = res.result.data
        console.log('[排名数据] 获取成功，共', Object.keys(dynamicRankData).length, '所院校')
      } else {
        console.warn('[排名数据] 获取失败:', res.result ? res.result.message : '未知错误')
      }
      rankDataLoading = false
    }).catch(err => {
      console.error(`[排名数据] 获取失败 (尝试 ${retryCount + 1}):`, err)
      
      // 如果是超时错误且还有重试次数，则重试
      if (retryCount < MAX_RETRIES && err.message && err.message.includes('timeout')) {
        console.log(`[排名数据] 超时，${3}秒后重试...`)
        rankDataLoading = false
        setTimeout(() => {
          this._fetchRankDataWithRetry(retryCount + 1)
        }, 3000)
      } else {
        rankDataLoading = false
        // 静态数据兜底，不影响用户使用
        console.warn('[排名数据] 使用本地静态数据兜底')
      }
    })
  },

  /**
   * 合并动态排名数据到静态院校数据
   * @param {Array} staticUniversities - 静态院校数据
   * @returns {Array} 合并后的院校数据
   */
  _mergeRankData(staticUniversities) {
    if (!dynamicRankData) return staticUniversities

    return staticUniversities.map(uni => {
      const rankData = dynamicRankData[uni.name]
      if (!rankData) return uni

      // 合并 min_ranks 和 province_ranks
      return {
        ...uni,
        min_ranks: rankData.min_ranks || uni.min_ranks,
        province_ranks: rankData.province_ranks || uni.province_ranks
      }
    })
  },

  /** 点击"开始推荐"按钮 */
  onRecommend() {
    const { province, score, selectedSubjects } = this.data.formData

    // 表单验证
    if (!province) {
      wx.showToast({ title: '请选择省份', icon: 'none' })
      return
    }
    if (!score || isNaN(Number(score)) || Number(score) <= 0) {
      wx.showToast({ title: '请输入有效的高考总分', icon: 'none' })
      return
    }

    // 选科组合合法性校验（新增）
    if (selectedSubjects && selectedSubjects.length > 0) {
      const validation = this._validateSubjectCombination(province, selectedSubjects)
      if (!validation.valid) {
        wx.showModal({
          title: '选科组合不合法',
          content: validation.message,
          showCancel: false,
          confirmText: '知道了'
        })
        return
      }
    }

    // 使用高级筛选时，展示结果前弹赞赏弹窗
    if (this.data.showAdvanced && !this.data.advancedRewardShown) {
      this.setData({ advancedRewardShown: true })
      getApp().showRewardModal()
    }

    this.setData({ loading: true })

    setTimeout(() => {
      try {
        const results = this._runRecommendation()
        this._initFilters(results)
        // 先设置原始结果，再通过 _applyFilters 运行全部筛选（含选科联动）
        this.setData({
          results: results,
          loading: false,
          compareIds: [],
          showCompareModal: false,
          expandedSchools: {},
          subjectFilteredCount: 0,
          showSubjectFilterInfo: false,
          showSubjectNoMatch: false
        })
        // 统一应用筛选（层次+城市+选科联动）
        this._applyFilters()
        this.setData({ showNoResult: this.data.filteredResults.length === 0 })
      } catch (err) {
        console.error('[推荐算法] 执行失败:', err)
        this.setData({ loading: false })
        wx.showToast({ title: '推荐失败，请重试', icon: 'none' })
      }
    }, 600)
  },

  /**
   * 推荐算法核心（优化版 v2.0）
   * 
   * 使用 RecommendationEngine 算法引擎：
   * - 位次法 + 线差法融合，近3年加权等效分
   * - 基于正态分布的录取概率模型
   * - 科学梯度划分（冲≤30%, 稳30-70%, 保≥70%）
   * - 大小年检测与异常年份降权
   * - 用户偏好量化权重系统
   */
  _runRecommendation() {
    const { province, score, rank, selectedSubjects, mbti, career, expectedSalary, preferences } = this.data.formData
    const userScore = Number(score)
    const userRank = rank ? Number(rank) : null
    const userSalary = expectedSalary ? Number(expectedSalary) : 0

    // 注入数据源到算法引擎（合并动态排名数据）
    const mergedUniversities = this._mergeRankData(universities)
    recommendEngine.setData(mergedUniversities, majors)

    // 更新梯度配置（支持用户自定义）
    recommendEngine.gradientConfig = this.data.gradientConfig

    // 执行推荐算法
    const result = recommendEngine.recommend({
      province,
      score: userScore,
      rank: userRank,
      selectedSubjects,
      mbti,
      career,
      expectedSalary: userSalary,
      preferences: preferences || {}
    })

    // 更新推荐结果中院校的网站链接
    result.schools.forEach(school => {
      const uni = mergedUniversities.find(u => u.id === school.universityId)
      if (uni) {
        school.website = getUniversityWebsite(uni)
      }
    })

    // ---- 基于位次的冲/稳/保分类（v3.1 新增） ----
    // 当用户提供了位次时，使用位次法重新分类为冲3+稳3+保3=9所
    let finalSchools = result.schools
    let finalGradientSummary = result.gradientSummary
    let reclassified = false

    if (userRank !== null && result.schools.length > 0) {
      const reclassResult = recommendEngine.reclassifyByRank(result.schools, userRank)
      if (reclassResult.schools && reclassResult.schools.length > 0 && reclassResult.gradientSummary) {
        finalSchools = reclassResult.schools
        finalGradientSummary = reclassResult.gradientSummary
        reclassified = true
        console.log('[位次分类] 已使用位次法重新分类，输出：冲' + finalGradientSummary.chong + ' 稳' + finalGradientSummary.wen + ' 保' + finalGradientSummary.bao)
      }
    }

    // 更新梯度汇总
    this.setData({ gradientSummary: finalGradientSummary })

    // 当有推荐结果时触发赞赏弹窗
    if (finalSchools.length >= 6) {
      getApp().showRewardModal()
    }

    // 限制每所学校展示最多3个专业（需求规范）
    finalSchools.forEach(school => {
      if (school.majors && school.majors.length > 3) {
        school.majors = school.majors.slice(0, 3)
      }
    })

    return finalSchools
  },


  // ========== 梯度设置（新增） ==========

  /** 打开梯度设置弹窗 */
  onGradientSettingsTap() {
    this.setData({ showGradientSettings: true })
  },

  /** 关闭梯度设置弹窗 */
  onGradientSettingsClose() {
    this.setData({ showGradientSettings: false })
  },

  /** 修改冲的概率范围 */
  onChongMinChange(e) {
    const val = Number(e.detail.value)
    this.setData({ 'gradientConfig.chong.minProb': val })
  },
  onChongMaxChange(e) {
    const val = Number(e.detail.value)
    this.setData({ 'gradientConfig.chong.maxProb': val })
  },

  /** 修改稳的概率范围 */
  onWenMinChange(e) {
    const val = Number(e.detail.value)
    this.setData({ 'gradientConfig.wen.minProb': val })
  },
  onWenMaxChange(e) {
    const val = Number(e.detail.value)
    this.setData({ 'gradientConfig.wen.maxProb': val })
  },

  /** 修改保的概率范围 */
  onBaoMinChange(e) {
    const val = Number(e.detail.value)
    this.setData({ 'gradientConfig.bao.minProb': val })
  },
  onBaoMaxChange(e) {
    const val = Number(e.detail.value)
    this.setData({ 'gradientConfig.bao.maxProb': val })
  },

  /** 重置梯度设置为默认值 */
  onGradientReset() {
    this.setData({
      gradientConfig: {
        chong: { ...DEFAULT_GRADIENT_CONFIG.chong },
        wen: { ...DEFAULT_GRADIENT_CONFIG.wen },
        bao: { ...DEFAULT_GRADIENT_CONFIG.bao }
      }
    })
    wx.showToast({ title: '已恢复默认设置', icon: 'success' })
  },

  // ========== 偏好设置（新增） ==========

  /** 切换意向城市选择 */
  onCityPreferenceToggle(e) {
    const city = e.currentTarget.dataset.city
    let cities = this.data.formData.preferences.preferredCities.slice()
    const idx = cities.indexOf(city)
    if (idx > -1) {
      cities.splice(idx, 1)
    } else {
      if (cities.length >= 5) {
        wx.showToast({ title: '最多选择5个意向城市', icon: 'none' })
        return
      }
      cities.push(city)
    }
    this.setData({ 'formData.preferences.preferredCities': cities })
  },

  /** 切换意向院校类型 */
  onTypePreferenceToggle(e) {
    const type = e.currentTarget.dataset.type
    let types = this.data.formData.preferences.preferredTypes.slice()
    const idx = types.indexOf(type)
    if (idx > -1) {
      types.splice(idx, 1)
    } else {
      types.push(type)
    }
    this.setData({ 'formData.preferences.preferredTypes': types })
  },

  /** 选择办学性质偏好 */
  onNaturePreferenceChange(e) {
    const nature = e.currentTarget.dataset.nature
    const current = this.data.formData.preferences.preferredNature
    this.setData({
      'formData.preferences.preferredNature': current === nature ? '' : nature
    })
  },

  /** 切换意向专业门类 */
  onCategoryPreferenceToggle(e) {
    const category = e.currentTarget.dataset.category
    let cats = this.data.formData.preferences.preferredCategories.slice()
    const idx = cats.indexOf(category)
    if (idx > -1) {
      cats.splice(idx, 1)
    } else {
      if (cats.length >= 5) {
        wx.showToast({ title: '最多选择5个专业门类', icon: 'none' })
        return
      }
      cats.push(category)
    }
    this.setData({ 'formData.preferences.preferredCategories': cats })
  },

  /** 切换意向层次 */
  onLevelPreferenceToggle(e) {
    const level = e.currentTarget.dataset.level
    let levels = this.data.formData.preferences.preferredLevels.slice()
    const idx = levels.indexOf(level)
    if (idx > -1) {
      levels.splice(idx, 1)
    } else {
      levels.push(level)
    }
    this.setData({ 'formData.preferences.preferredLevels': levels })
  },

  // ========== 结果筛选 ==========

  /** 初始化筛选选项 */
  _initFilters(results) {
    const levels = new Set()
    const cities = new Set()
    results.forEach(r => {
      if (r.level) levels.add(r.level)
      if (r.city) cities.add(r.city)
    })
    this.setData({
      levelFilterOptions: ['全部层次', ...Array.from(levels)],
      levelFilterIndex: 0,
      cityFilterOptions: ['全部城市', ...Array.from(cities)],
      cityFilterIndex: 0
    })
  },

  /** 层次筛选 */
  onLevelFilter(e) {
    const idx = e.detail.value
    this.setData({ levelFilterIndex: idx })
    this._applyFilters()
  },

  /** 城市筛选 */
  onCityFilter(e) {
    const idx = e.detail.value
    this.setData({ cityFilterIndex: idx })
    this._applyFilters()
  },

  /** 应用筛选条件（层次+城市+梯度+选科联动） */
  _applyFilters() {
    const levelIdx = this.data.levelFilterIndex
    const cityIdx = this.data.cityFilterIndex
    const levelVal = this.data.levelFilterOptions[levelIdx]
    const cityVal = this.data.cityFilterOptions[cityIdx]
    const gradientFilter = this.data.gradientFilter

    let filtered = this.data.results

    // 层次筛选
    if (levelIdx > 0) {
      filtered = filtered.filter(r => r.level === levelVal)
    }
    // 城市筛选
    if (cityIdx > 0) {
      filtered = filtered.filter(r => r.city === cityVal)
    }
    // 梯度筛选（冲/稳/保多选过滤）
    if (gradientFilter && gradientFilter.length > 0 && gradientFilter.length < 3) {
      filtered = filtered.filter(r => gradientFilter.includes(r.matchType))
    }
    // 选科联动筛选
    filtered = this._applySubjectFilterToResults(filtered)

    this.setData({ filteredResults: filtered })
  },

  /**
   * 选科联动筛选（对结果集应用选科过滤）
   * @param {Array} results - 待筛选的结果集
   * @returns {Array} 过滤后的结果集
   */
  _applySubjectFilterToResults(results) {
    const province = this.data.formData.province
    const selectedSubjects = this.data.formData.selectedSubjects
    const modeConfig = GAOKAO_MODE_MAP[province]
    const mode = modeConfig ? modeConfig.mode : '312'

    if (!selectedSubjects || selectedSubjects.length === 0) {
      // 未选科时不筛选
      this.setData({
        subjectFilteredCount: 0,
        showSubjectFilterInfo: false,
        showSubjectNoMatch: false
      })
      return results
    }

    const beforeCount = results.length
    const afterFiltered = results.filter(school => {
      // 学校至少有一个专业满足选科要求
      return school.majors.some(major => {
        const majorRequired = (major.subjectsRequired || '').split('/').filter(Boolean)

        if (mode === '312') {
          const firstChoiceSubjects = ['物理', '历史']
          const userFirstChoice = selectedSubjects.find(s => firstChoiceSubjects.includes(s))
          const majorFirstRequired = majorRequired.find(s => firstChoiceSubjects.includes(s))

          if (majorFirstRequired && userFirstChoice && majorFirstRequired !== userFirstChoice) {
            return false
          }
          const majorSecondRequired = majorRequired.filter(s => !firstChoiceSubjects.includes(s))
          if (majorSecondRequired.length > 0) {
            return majorSecondRequired.every(req => selectedSubjects.includes(req))
          }
          return true
        } else if (mode === '33' || mode === '7x3') {
          if (majorRequired.length > 0) {
            return majorRequired.every(req => selectedSubjects.includes(req))
          }
          return true
        } else if (mode === 'wenli') {
          const userChoice = selectedSubjects[0]
          const liberalCategories = ['文学', '历史学', '哲学', '艺术学', '教育学']
          const scienceCategories = ['工学', '理学', '医学', '农学']

          if (userChoice === '文科') {
            return !scienceCategories.includes(major.majorCategory)
          } else if (userChoice === '理科') {
            return !liberalCategories.includes(major.majorCategory)
          }
          return true
        }
        return true
      })
    })

    const afterCount = afterFiltered.length
    const filteredCount = beforeCount - afterCount

    this.setData({
      subjectFilteredCount: filteredCount,
      showSubjectFilterInfo: filteredCount > 0,
      showSubjectNoMatch: afterCount === 0
    })

    return afterFiltered
  },

  /**
   * 如果已有推荐结果，重新执行选科联动筛选
   */
  _applySubjectFilterIfResultsExist() {
    if (this.data.results.length === 0) return
    this._applyFilters()
  },

  /**
   * 校验选科组合是否合法（全面适配各省高考政策）
   * 
   * 全国新高考模式：
   * - 3+1+2（23省）：物理/历史二选一 + 化学/生物/政治/地理四选二，共12种合法组合
   * - 3+3（北京/上海/天津/山东/海南）：六选三，无互斥
   * - 浙江7选3：物理/化学/生物/政治/历史/地理/技术，七选三
   * - 传统文理分科（西藏）：文科/理科单选
   *
   * @param {string} province - 省份
   * @param {Array} selectedSubjects - 已选科目
   * @returns {{ valid: boolean, message: string }}
   */
  _validateSubjectCombination(province, selectedSubjects) {
    const modeConfig = GAOKAO_MODE_MAP[province]
    if (!modeConfig) {
      return { valid: true, message: '' }
    }

    const mode = modeConfig.mode
    const maxSelect = modeConfig.maxSelect

    // 通用校验：不超过最大可选数
    if (selectedSubjects.length > maxSelect) {
      return {
        valid: false,
        message: '当前省份' + province + '最多选择' + maxSelect + '门科目，您已选择' + selectedSubjects.length + '门。请调整选科。'
      }
    }

    if (mode === '312') {
      // 3+1+2模式：必须包含物理或历史（首选科目）
      const firstChoice = selectedSubjects.filter(s => ['物理', '历史'].includes(s))
      if (firstChoice.length === 0) {
        return {
          valid: false,
          message: '3+1+2模式要求必须选择"物理"或"历史"作为首选科目。请在选科界面中选择其中一门。'
        }
      }
      if (firstChoice.length > 1) {
        return {
          valid: false,
          message: '3+1+2模式中"物理"和"历史"不能同时选择。请取消其中一门。'
        }
      }
      // 合法组合共12种：1门首选 × C(4,2)=6种再选组合
    } else if (mode === 'wenli') {
      // 传统文理分科：必须且只能选1门
      if (selectedSubjects.length !== 1) {
        return {
          valid: false,
          message: '传统文理分科模式下，请选择"文科"或"理科"其中一项。'
        }
      }
    }
    // 3+3 / 7选3 模式：无额外限制，只需满足不超过maxSelect（已在上面校验）

    return { valid: true, message: '' }
  },

  // ========== 冲/稳/保梯度筛选（新增） ==========

  /**
   * 切换梯度筛选（支持多选）
   */
  onGradientFilterToggle(e) {
    const key = e.currentTarget.dataset.key
    let filter = this.data.gradientFilter.slice()
    const idx = filter.indexOf(key)
    if (idx !== -1) {
      // 至少保留一个筛选条件
      if (filter.length <= 1) {
        wx.showToast({ title: '至少保留一项筛选', icon: 'none', duration: 1500 })
        return
      }
      filter.splice(idx, 1)
    } else {
      filter.push(key)
    }
    this.setData({ gradientFilter: filter })
    // 即时重新应用筛选
    this._applyFilters()
  },

  // ========== 学校卡片展开/收起专业列表 ==========

  /** 展开/收起某所学校的专业列表 */
  onToggleSchool(e) {
    const schoolId = e.currentTarget.dataset.schoolId
    const expanded = { ...this.data.expandedSchools }
    if (expanded[schoolId]) {
      delete expanded[schoolId]
    } else {
      expanded[schoolId] = true
    }
    this.setData({ expandedSchools: expanded })
  },

  // ========== 卡片交互事件 ==========

  /** 校徽加载失败 */
  onLogoError(e) {
    const id = e.currentTarget.dataset.id
    const idx = this.data.filteredResults.findIndex(r => r.id === id)
    if (idx !== -1) {
      this.setData({ [`filteredResults[${idx}].showLogoFallback`]: true })
    }
  },

  /** 复制官网链接 */
  onCopyWebsite(e) {
    const url = e.currentTarget.dataset.url
    if (!url) {
      wx.showToast({ title: '暂无官网链接', icon: 'none' })
      return
    }
    wx.setClipboardData({
      data: url,
      success: () => {
        wx.showToast({ title: '链接已复制', icon: 'success' })
      }
    })
  },

  // ========== 对比功能 ==========

  /** 勾选/取消对比 */
  onCompareCheck(e) {
    const id = e.currentTarget.dataset.id
    let compareIds = this.data.compareIds.slice()

    if (compareIds.includes(id)) {
      compareIds = compareIds.filter(i => i !== id)
    } else {
      if (compareIds.length >= 3) {
        wx.showToast({ title: '最多选择3个进行对比', icon: 'none' })
        return
      }
      compareIds.push(id)
    }

    this.setData({ compareIds })
  },

  /** 开始对比 */
  onCompareStart() {
    if (this.data.compareIds.length < 2) {
      wx.showToast({ title: '请至少选择2个进行对比', icon: 'none' })
      return
    }

    const compareItems = this.data.results.filter(r => this.data.compareIds.includes(r.id))

    this.setData({
      compareItems,
      showCompareModal: true
    })
  },

  /** 关闭对比弹窗 */
  onCompareModalClose() {
    this.setData({ showCompareModal: false })
  },

  /** 清空对比选择 */
  onCompareClear() {
    this.setData({ compareIds: [] })
  }
})
