// pages/mine/mine.js - "我的"页面逻辑

// 引入数据模块
const qaData = require('../../data/qa')
const fakeUniversities = require('../../data/fake_universities')

// 引入 Supabase 工具
const { query, insert } = require('../../utils/supabase')

const queryData = query
const insertData = insert

// 管理员密码（默认值，onLoad 时从全局配置更新）
let ADMIN_PASSWORD = 'admin2026'

// 从QA数据提取所有分类
const allCategories = [...new Set(qaData.map(item => item.category))]

Page({

  data: {
    // --- 子页面控制 ---
    currentSubPage: '',

    // --- 管理后台 ---
    adminMode: false,
    adminPasswordInput: '',
    showAdminPasswordModal: false,
    uploadStatus: '',
    fakeUniversityCount: fakeUniversities.length,
    fakeUniversityList: [],
    showFakeUniversityModal: false,
    rewardRecords: [],
    showRewardRecords: false,
    passwordAttempts: 0,
    passwordLocked: false,
    passwordLockTime: 0,

    // --- 高考Q&A ---
    showQA: false,
    qaSearchKeyword: '',
    qaActiveCategory: '',
    qaCategories: allCategories,
    filteredQA: qaData,
    qaExpandedIndex: -1,

    // --- 赞赏弹窗 ---
    showRewardModal: false,
    rewardQrUrl: '/images/reward-qr.png',
    showFullImage: false,

    // --- 关于作者隐藏功能 ---
    avatarTapCount: 0
  },

  // Timer 应存储为实例属性，不应放入 data 以避免触发不必要渲染
  _avatarTapTimer: null,

  onLoad() {
    console.log('[Mine] 我的页面加载')
    // 从全局配置获取管理员密码
    try {
      const app = getApp()
      if (app && app.CONFIG && app.CONFIG.ADMIN_PASSWORD) {
        ADMIN_PASSWORD = app.CONFIG.ADMIN_PASSWORD
      }
    } catch (e) {
      // 保持默认值
    }
    this.checkAdminMode()
  },

  onShow() {
    this.checkAdminMode()
  },

  // ==================== 意见反馈 ====================

  goToFeedback() {
    this.setData({ currentSubPage: 'feedback' })
  },

  goBackFromFeedback() {
    this.setData({ currentSubPage: '' })
  },

  // ==================== 高考Q&A ====================

  toggleQA() {
    this.setData({ showQA: !this.data.showQA })
  },

  onQASearch(e) {
    const keyword = e.detail.value.trim()
    this.setData({ qaSearchKeyword: keyword })
    this.filterQA()
  },

  onCategoryTap(e) {
    const category = e.currentTarget.dataset.category
    this.setData({ qaActiveCategory: category })
    this.filterQA()
  },

  filterQA() {
    const keyword = this.data.qaSearchKeyword
    const category = this.data.qaActiveCategory

    let filtered = qaData

    if (category) {
      filtered = filtered.filter(item => item.category === category)
    }

    if (keyword) {
      filtered = filtered.filter(item =>
        item.q.includes(keyword) || item.a.includes(keyword)
      )
    }

    this.setData({
      filteredQA: filtered,
      qaExpandedIndex: -1
    })
  },

  onQAItemTap(e) {
    const index = e.currentTarget.dataset.index
    this.setData({
      qaExpandedIndex: this.data.qaExpandedIndex === index ? -1 : index
    })
  },

  // ==================== 关于作者 ====================

  goToAbout() {
    this.setData({ currentSubPage: 'about' })
  },

  goBackFromAbout() {
    this.setData({ currentSubPage: '' })
  },

  onCopyWechat() {
    wx.setClipboardData({
      data: 'fypkLfq061218',
      success: () => {
        wx.showToast({
          title: '微信号已复制',
          icon: 'success'
        })
      }
    })
  },

  /**
   * 关于作者页面 - 头像点击（隐藏功能：5次点击激活管理后台）
   */
  onAuthorAvatarTap() {
    const count = this.data.avatarTapCount + 1
    this.setData({ avatarTapCount: count })

    if (this._avatarTapTimer) {
      clearTimeout(this._avatarTapTimer)
    }

    this._avatarTapTimer = setTimeout(() => {
      this.setData({ avatarTapCount: 0 })
    }, 2000)

    if (count >= 5) {
      this.setData({
        avatarTapCount: 0,
        adminPasswordInput: '',
        showAdminPasswordModal: true
      })
      clearTimeout(this._avatarTapTimer)
    }
  },

  // ==================== 管理后台 ====================

  checkAdminMode() {
    try {
      const adminMode = wx.getStorageSync('admin_mode')
      if (adminMode) {
        this.setData({ adminMode: true })
      }
    } catch (e) {
      // 忽略
    }
  },

  onAdminPasswordInput(e) {
    console.log('[Mine] 密码输入:', e.detail.value)
    this.setData({ adminPasswordInput: e.detail.value })
  },

  onAdminPasswordConfirm() {
    console.log('[Mine] 确认密码，当前输入:', this.data.adminPasswordInput)
    
    // 检查是否被锁定
    if (this.data.passwordLocked) {
      const remainingTime = Math.ceil((this.data.passwordLockTime - Date.now()) / 1000)
      if (remainingTime > 0) {
        wx.showToast({ title: `密码错误次数过多，请${remainingTime}秒后再试`, icon: 'none' })
        return
      } else {
        // 锁定时间已过，重置
        this.setData({ passwordLocked: false, passwordAttempts: 0 })
      }
    }

    const input = this.data.adminPasswordInput
    if (input === ADMIN_PASSWORD) {
      this.setData({
        adminMode: true,
        showAdminPasswordModal: false,
        adminPasswordInput: '',
        passwordAttempts: 0,
        passwordLocked: false
      })
      wx.setStorageSync('admin_mode', true)
      wx.showToast({ title: '管理后台已激活', icon: 'success' })
    } else {
      const attempts = this.data.passwordAttempts + 1
      const maxAttempts = 5
      const lockDuration = 30 // 锁定30秒

      if (attempts >= maxAttempts) {
        this.setData({
          passwordAttempts: attempts,
          passwordLocked: true,
          passwordLockTime: Date.now() + lockDuration * 1000
        })
        wx.showToast({ title: `密码错误${maxAttempts}次，已锁定${lockDuration}秒`, icon: 'none' })
      } else {
        this.setData({ passwordAttempts: attempts })
        wx.showToast({ title: `密码错误，还剩${maxAttempts - attempts}次尝试机会`, icon: 'none' })
      }
    }
  },

  onCloseAdminPasswordModal() {
    this.setData({ showAdminPasswordModal: false, adminPasswordInput: '' })
  },

  goToAdmin() {
    wx.navigateTo({
      url: '/pages/admin/admin'
    })
  },

  goBackFromAdmin() {
    this.setData({ currentSubPage: '' })
  },

  onUploadJSON() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['json'],
      success: async (res) => {
        const filePath = res.tempFiles[0].path
        const fileName = res.tempFiles[0].name

        this.setData({ uploadStatus: '正在读取文件...' })

        const fs = wx.getFileSystemManager()
        try {
          const content = fs.readFileSync(filePath, 'utf-8')
          const jsonData = JSON.parse(content)

          this.setData({ uploadStatus: '正在上传数据...' })

          let tableName = ''
          if (Array.isArray(jsonData)) {
            if (fileName.includes('university') || fileName.includes('大学')) {
              tableName = 'universities'
            } else if (fileName.includes('major') || fileName.includes('专业')) {
              tableName = 'majors'
            } else if (fileName.includes('qa') || fileName.includes('问答')) {
              tableName = 'qa'
            } else {
              tableName = 'data'
            }
          } else {
            tableName = jsonData.table || 'data'
          }

          const records = Array.isArray(jsonData) ? jsonData : (jsonData.records || [jsonData])
          await insertData(tableName, records)

          this.setData({ uploadStatus: '上传成功！共 ' + records.length + ' 条记录' })
          wx.showToast({ title: '上传成功', icon: 'success' })
        } catch (err) {
          console.error('[Mine] 上传JSON失败:', err)
          this.setData({ uploadStatus: '上传失败：' + (err.message || '请检查文件格式') })
          wx.showToast({ title: '上传失败', icon: 'none' })
        }
      },
      fail: () => {
        this.setData({ uploadStatus: '已取消选择文件' })
      }
    })
  },

  onViewFakeUniversities() {
    this.setData({
      fakeUniversityList: fakeUniversities,
      showFakeUniversityModal: true
    })
  },

  onCloseFakeUniversityModal() {
    this.setData({ showFakeUniversityModal: false })
  },

  onUpdateFakeUniversities() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['json'],
      success: async (res) => {
        const filePath = res.tempFiles[0].path
        const fs = wx.getFileSystemManager()
        try {
          const content = fs.readFileSync(filePath, 'utf-8')
          const jsonData = JSON.parse(content)
          const records = Array.isArray(jsonData) ? jsonData : (jsonData.records || [])

          await insertData('fake_universities', records)

          this.setData({ fakeUniversityCount: records.length })
          wx.showToast({ title: '黑名单已更新', icon: 'success' })
        } catch (err) {
          wx.showToast({ title: '更新失败', icon: 'none' })
        }
      },
      fail: () => {
        // 用户取消
      }
    })
  },

  async onViewRewardRecords() {
    try {
      const records = await queryData('rewards', {
        order: 'created_at',
        ascending: false
      })
      this.setData({
        rewardRecords: records || [],
        showRewardRecords: true
      })
    } catch (err) {
      console.error('[Mine] 查询赞赏记录失败:', err)
      wx.showToast({ title: '查询失败', icon: 'none' })
    }
  },

  // ==================== 赞赏功能 ====================

  /**
   * 点击赞赏按钮 - 显示微信收款码
   */
  onRewardTap() {
    this.setData({ showRewardModal: true })
  },

  /**
   * 预览收款码 - 全屏查看
   */
  onPreviewRewardQr() {
    this.setData({ showFullImage: true })
  },

  /**
   * 关闭全屏预览
   */
  onCloseFullImage() {
    this.setData({ showFullImage: false })
  },

  /**
   * 关闭赞赏弹窗
   */
  onCloseRewardModal() {
    this.setData({ showRewardModal: false })
  },

  // ==================== 页面分享 ====================

  onShareAppMessage() {
    return {
      title: 'lanfanqie志愿网 - 高考志愿填报助手',
      path: '/pages/index/index'
    }
  }
})
