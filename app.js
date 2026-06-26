// app.js - lanfanqie志愿网 全局逻辑

// ========== 全局配置 ==========
const CONFIG = {
  // 赞赏收款码图片地址
  REWARD_QR_URL: '/images/reward-qr.png',
  // 管理员密码（默认密码仅用于开发，生产环境建议改为服务端验证或加密存储）
  ADMIN_PASSWORD: 'admin2026',
  // Supabase 配置（可选，用于数据持久化和远程存储）
  // 如果不配置，系统会自动使用本地数据模式（数据仅保存在云开发数据库中）
  // 如需使用 Supabase，请填入以下配置：
  // SUPABASE_URL: 'https://your-project.supabase.co',
  // SUPABASE_ANON_KEY: 'your-anon-key',
}

App({
  // ========== 全局状态 ==========
  userInfo: null,
  isLoggedIn: false,

  // ========== 应用启动 ==========
  onLaunch() {
    console.log('[App] lanfanqie志愿网 启动')

    // 初始化云开发环境
    if (!wx.cloud) {
      console.error('[App] 请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        // env 参数说明：
        // 此处请填入环境 ID, 环境 ID 可登录云控制台查看
        // 如不填则使用默认环境（第一个创建的环境）
        env: 'lanfanqie-d8go1l51d56f44d20', // 云开发环境ID（腾讯云 CloudBase）
        traceUser: true,
      })
      console.log('[App] 云开发环境初始化完成')
    }

    // 检查更新
    this.checkUpdate()

    // 尝试从缓存恢复登录态
    this.restoreLogin()
  },

  /**
   * 检查小程序版本更新
   */
  checkUpdate() {
    if (wx.canIUse('getUpdateManager')) {
      const updateManager = wx.getUpdateManager()
      updateManager.onUpdateReady(() => {
        wx.showModal({
          title: '更新提示',
          content: '新版本已经准备好，是否重启应用？',
          success: (res) => {
            if (res.confirm) {
              updateManager.applyUpdate()
            }
          }
        })
      })
      updateManager.onUpdateFailed(() => {
        console.warn('[App] 新版本下载失败')
      })
    }
  },

  /**
   * 从本地缓存恢复登录态
   */
  restoreLogin() {
    try {
      const cachedUser = wx.getStorageSync('userInfo')
      const cachedToken = wx.getStorageSync('access_token')
      if (cachedUser && cachedToken) {
        this.userInfo = cachedUser
        this.isLoggedIn = true
        console.log('[App] 已恢复登录态:', cachedUser.nickname || cachedUser.openid)
      }
    } catch (e) {
      console.warn('[App] 恢复登录态失败:', e)
    }
  },

  /**
   * 赞赏弹窗 - 统一封装，处理每日2次频率限制
   */
  showRewardModal() {
    const today = new Date().toISOString().slice(0, 10)
    const cacheKey = 'reward_count_' + today
    let todayCount = wx.getStorageSync(cacheKey) || 0

    // 每日最多弹窗2次
    if (todayCount >= 2) {
      console.log('[App] 今日赞赏弹窗次数已达上限')
      return
    }

    todayCount++
    wx.setStorageSync(cacheKey, todayCount)

    // 预览收款码（点击确认后直接展示）
    wx.previewImage({
      current: CONFIG.REWARD_QR_URL,
      urls: [CONFIG.REWARD_QR_URL],
      success: () => {
        wx.showToast({
          title: '长按图片可保存收款码',
          icon: 'none',
          duration: 2500
        })
      },
      fail: () => {
        // 降级：展示系统弹窗
        wx.showModal({
          title: '支持一下',
          content: '本小程序完全免费使用，如果你觉得做得不错，可以给作者一些激励！',
          confirmText: '好的',
          showCancel: false,
          confirmColor: '#FF8C42',
        })
      }
    })
  },

  /**
   * 野鸡大学检测
   * 使用 data/fake_universities.js 中的完整 392 所黑名单
   */
  fakeUniversityList: null,

  _getFakeUniversityList() {
    if (!this.fakeUniversityList) {
      try {
        this.fakeUniversityList = require('./data/fake_universities')
      } catch (e) {
        this.fakeUniversityList = []
      }
    }
    return this.fakeUniversityList
  },

  checkFakeUniversity(universityName) {
    if (!universityName || typeof universityName !== 'string') {
      return { isFake: false, message: '' }
    }

    const fakeUniversities = this._getFakeUniversityList()
    const trimmedName = universityName.replace(/\s+/g, '')

    for (const fake of fakeUniversities) {
      if (trimmedName.includes(fake) || fake.includes(trimmedName)) {
        return {
          isFake: true,
          message: '"' + universityName + '" 可能是野鸡大学，请务必核实其教育部备案信息！'
        }
      }
    }

    const suspiciousPatterns = [
      /中国.{0,4}(科技|经济|工商|工程|信息|管理).*(学院|大学)/,
      /(首都|华夏|中华).*(科技|工商|工程|经济).*(学院|大学)/,
    ]

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(trimmedName)) {
        return {
          isFake: true,
          message: '"' + universityName + '" 名称可疑，请务必在教育部官网核实其备案信息！'
        }
      }
    }

    return { isFake: false, message: '' }
  },

  CONFIG
})
