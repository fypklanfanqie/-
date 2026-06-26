// components/reward-modal/reward-modal.js - 赞赏弹窗组件逻辑

Component({
  /**
   * 组件属性
   * @property {boolean} show - 控制弹窗显示/隐藏
   * @property {Function} onClose - 关闭弹窗的回调
   */
  properties: {
    show: {
      type: Boolean,
      value: false
    }
  },

  /**
   * 组件数据
   */
  data: {
    qrUrl: '' // 收款码图片地址
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      // 在组件生命周期内调用 getApp()，确保 App 已初始化
      const app = getApp()
      if (app && app.CONFIG && app.CONFIG.REWARD_QR_URL) {
        this.setData({
          qrUrl: app.CONFIG.REWARD_QR_URL
        })
      }
    }
  },

  methods: {
    /**
     * 点击遮罩关闭（等同于关闭按钮）
     */
    onMaskTap() {
      this.close()
    },

    /**
     * 预览收款码大图
     */
    onPreviewQr() {
      wx.previewImage({
        current: this.data.qrUrl,
        urls: [this.data.qrUrl]
      })
    },

    /**
     * 点击主按钮 - 保存收款码并提示
     */
    onSaveQr() {
      // 先预览图片，用户可长按保存
      wx.previewImage({
        current: this.data.qrUrl,
        urls: [this.data.qrUrl],
        success: () => {
          wx.showToast({
            title: '长按图片可保存到相册',
            icon: 'none',
            duration: 2500
          })
        }
      })

      // 关闭弹窗
      this.close()
    },

    /**
     * 点击关闭按钮
     */
    onClose() {
      this.close()
    },

    /**
     * 统一关闭逻辑
     */
    close() {
      // 触发事件，供父组件用 bind:close 监听
      this.triggerEvent('close')
    }
  }
})
