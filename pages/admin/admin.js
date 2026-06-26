// pages/admin/admin.js - 数据管理页面

Page({
  data: {
    // 数据库状态
    dbStatus: null,
    loading: false,
    
    // 导入状态
    importing: false,
    importProgress: '',
    importResult: null,
    
    // 数据文件列表
    dataFiles: [],
    selectedFile: '',
    
    // 手动导入
    manualData: '',
    
    // 日志
    logs: []
  },

  onLoad() {
    this.checkDatabaseStatus()
    this.loadDataFileList()
  },

  /**
   * 检查数据库状态
   */
  async checkDatabaseStatus() {
    this.setData({ loading: true })
    try {
      const res = await wx.cloud.callFunction({
        name: 'importGaokaoData',
        data: { action: 'status' }
      })
      
      if (res.result && res.result.code === 0) {
        this.setData({ dbStatus: res.result.data })
        this.addLog('数据库状态获取成功')
      } else {
        this.addLog('获取状态失败: ' + (res.result ? res.result.message : '未知错误'))
      }
    } catch (err) {
      this.addLog('调用云函数失败: ' + err.message)
    }
    this.setData({ loading: false })
  },

  /**
   * 加载数据文件列表
   */
  loadDataFileList() {
    // 预定义的数据文件列表（按省份和年份分割）
    const files = [
      // 原有省份
      { name: '浙江_2023', province: '浙江', year: 2023, count: 17028 },
      { name: '浙江_2024', province: '浙江', year: 2024, count: 17440 },
      { name: '浙江_2025', province: '浙江', year: 2025, count: 18643 },
      { name: '安徽_2023', province: '安徽', year: 2023, count: 569 },
      { name: '安徽_2024', province: '安徽', year: 2024, count: 531 },
      { name: '安徽_2025', province: '安徽', year: 2025, count: 896 },
      { name: '河北_2023', province: '河北', year: 2023, count: 24108 },
      { name: '河北_2024', province: '河北', year: 2024, count: 25842 },
      { name: '河北_2025', province: '河北', year: 2025, count: 26842 },
      { name: '辽宁_2023', province: '辽宁', year: 2023, count: 14679 },
      { name: '辽宁_2024', province: '辽宁', year: 2024, count: 14880 },
      { name: '辽宁_2025', province: '辽宁', year: 2025, count: 15218 },
      { name: '山东_2023', province: '山东', year: 2023, count: 20284 },
      { name: '山东_2024', province: '山东', year: 2024, count: 21001 },
      { name: '山东_2025', province: '山东', year: 2025, count: 23124 },
      { name: '江苏_2023', province: '江苏', year: 2023, count: 3959 },
      { name: '江苏_2024', province: '江苏', year: 2024, count: 4355 },
      { name: '江苏_2025', province: '江苏', year: 2025, count: 1180 },
      // 新增省份
      { name: '广东_2023', province: '广东', year: 2023, count: 4376 },
      { name: '广东_2024', province: '广东', year: 2024, count: 2121 },
      { name: '广东_2025', province: '广东', year: 2025, count: 5596 },
      { name: '江西_2023', province: '江西', year: 2023, count: 1309 },
      { name: '江西_2024', province: '江西', year: 2024, count: 4760 },
      { name: '江西_2025', province: '江西', year: 2025, count: 5974 },
      { name: '河南_2023', province: '河南', year: 2023, count: 740 },
      { name: '河南_2024', province: '河南', year: 2024, count: 1604 },
      { name: '河南_2025', province: '河南', year: 2025, count: 5510 },
      { name: '海南_2023', province: '海南', year: 2023, count: 2880 },
      { name: '海南_2024', province: '海南', year: 2024, count: 2568 },
      { name: '海南_2025', province: '海南', year: 2025, count: 3070 },
      { name: '湖北_2023', province: '湖北', year: 2023, count: 4450 },
      { name: '湖北_2024', province: '湖北', year: 2024, count: 4796 },
      { name: '湖北_2025', province: '湖北', year: 2025, count: 5537 },
      { name: '湖南_2023', province: '湖南', year: 2023, count: 5114 },
      { name: '湖南_2024', province: '湖南', year: 2024, count: 5258 },
      { name: '湖南_2025', province: '湖南', year: 2025, count: 5726 },
      { name: '甘肃_2023', province: '甘肃', year: 2023, count: 213 },
      { name: '甘肃_2024', province: '甘肃', year: 2024, count: 4973 },
      { name: '甘肃_2025', province: '甘肃', year: 2025, count: 415 },
      { name: '福建_2023', province: '福建', year: 2023, count: 1079 },
      { name: '福建_2024', province: '福建', year: 2024, count: 2073 },
      { name: '福建_2025', province: '福建', year: 2025, count: 2460 },
      { name: '贵州_2023', province: '贵州', year: 2023, count: 2407 },
      { name: '贵州_2024', province: '贵州', year: 2024, count: 24671 },
      { name: '贵州_2025', province: '贵州', year: 2025, count: 24955 },
      { name: '陕西_2023', province: '陕西', year: 2023, count: 1816 },
      { name: '陕西_2024', province: '陕西', year: 2024, count: 2720 },
      { name: '陕西_2025', province: '陕西', year: 2025, count: 1102 },
      { name: '黑龙江_2023', province: '黑龙江', year: 2023, count: 1241 },
      { name: '黑龙江_2024', province: '黑龙江', year: 2024, count: 4403 },
      { name: '黑龙江_2025', province: '黑龙江', year: 2025, count: 5441 },
      // 青海/全国数据
      { name: '四川_2023', province: '四川', year: 2023, count: 270 },
      { name: '四川_2024', province: '四川', year: 2024, count: 315 },
      { name: '四川_2025', province: '四川', year: 2025, count: 702 },
      { name: '云南_2023', province: '云南', year: 2023, count: 592 },
      { name: '云南_2024', province: '云南', year: 2024, count: 633 },
      { name: '云南_2025', province: '云南', year: 2025, count: 432 },
      { name: '吉林_2023', province: '吉林', year: 2023, count: 491 },
      { name: '吉林_2024', province: '吉林', year: 2024, count: 816 },
      { name: '吉林_2025', province: '吉林', year: 2025, count: 1019 },
      { name: '山西_2023', province: '山西', year: 2023, count: 74 },
      { name: '山西_2024', province: '山西', year: 2024, count: 407 },
      { name: '山西_2025', province: '山西', year: 2025, count: 527 },
      // 新增自治区数据
      { name: '内蒙古_2023', province: '内蒙古', year: 2023, count: 106 },
      { name: '内蒙古_2024', province: '内蒙古', year: 2024, count: 442 },
      { name: '内蒙古_2025', province: '内蒙古', year: 2025, count: 451 },
      { name: '宁夏_2023', province: '宁夏', year: 2023, count: 127 },
      { name: '宁夏_2024', province: '宁夏', year: 2024, count: 110 },
      { name: '宁夏_2025', province: '宁夏', year: 2025, count: 134 },
      { name: '广西_2023', province: '广西', year: 2023, count: 288 },
      { name: '广西_2024', province: '广西', year: 2024, count: 312 },
      { name: '广西_2025', province: '广西', year: 2025, count: 969 },
      { name: '新疆_2023', province: '新疆', year: 2023, count: 198 },
      { name: '新疆_2024', province: '新疆', year: 2024, count: 361 },
      { name: '新疆_2025', province: '新疆', year: 2025, count: 203 },
      { name: '西藏_2023', province: '西藏', year: 2023, count: 91 },
      { name: '西藏_2024', province: '西藏', year: 2024, count: 62 },
      { name: '西藏_2025', province: '西藏', year: 2025, count: 50 },
      { name: '青海_2023', province: '青海', year: 2023, count: 159 },
      { name: '青海_2024', province: '青海', year: 2024, count: 163 },
    ]
    
    this.setData({ dataFiles: files })
  },

  /**
   * 选择数据文件
   */
  onSelectFile(e) {
    const file = e.currentTarget.dataset.file
    this.setData({ selectedFile: file.name })
    this.addLog(`选择文件: ${file.name} (${file.count} 条)`)
  },

  /**
   * 从本地文件导入数据
   * 用户需要先将数据文件放到小程序目录中
   */
  async importFromLocal() {
    if (!this.data.selectedFile) {
      wx.showToast({ title: '请先选择数据文件', icon: 'none' })
      return
    }

    this.setData({ importing: true, importProgress: '准备导入...' })
    this.addLog(`开始导入: ${this.data.selectedFile}`)

    try {
      // 读取本地数据文件
      const fs = wx.getFileSystemManager()
      const filePath = `${wx.env.USER_DATA_PATH}/gaokao_data/${this.data.selectedFile}.json`
      
      let data
      try {
        const content = fs.readFileSync(filePath, 'utf-8')
        data = JSON.parse(content)
      } catch (e) {
        // 如果本地没有，尝试从云存储下载
        this.addLog('本地文件不存在，尝试从云存储获取...')
        wx.showToast({ title: '请先上传数据文件', icon: 'none' })
        this.setData({ importing: false })
        return
      }

      await this.importDataBatch(data)
    } catch (err) {
      this.addLog('导入失败: ' + err.message)
      wx.showToast({ title: '导入失败', icon: 'none' })
    }
    
    this.setData({ importing: false })
  },

  /**
   * 从云存储导入（单个文件，适用于小文件）
   */
  async importFromCloudStorage() {
    if (!this.data.selectedFile) {
      wx.showToast({ title: '请先选择数据文件', icon: 'none' })
      return
    }

    this.setData({ importing: true, importProgress: '从云存储读取...' })
    
    try {
      const fileID = this._getFileID(this.data.selectedFile)
      
      const res = await wx.cloud.callFunction({
        name: 'importGaokaoData',
        data: {
          action: 'importFromStorage',
          fileID: fileID
        }
      })

      if (res.result && res.result.code === 0) {
        const result = res.result.data
        this.addLog(`导入完成: 成功${result.success}条, 更新${result.updated}条, 失败${result.failed}条`)
        this.setData({ importResult: result })
        wx.showToast({ title: '导入完成', icon: 'success' })
        this.checkDatabaseStatus() // 刷新状态
      } else {
        this.addLog('导入失败: ' + (res.result ? res.result.message : '未知错误'))
        wx.showToast({ title: '导入失败', icon: 'none' })
      }
    } catch (err) {
      this.addLog('导入失败: ' + err.message)
    }
    
    this.setData({ importing: false })
  },

  /**
   * 获取云存储文件ID
   */
  _getFileID(fileName) {
    return `cloud://lanfanqie-d8go1l51d56f44d20.6c61-lanfanqie-d8go1l51d56f44d20-1251007657/gaokao_data/${fileName}.json`
  },

  /**
   * 分块导入单个大文件（避免超时）
   */
  async importFileWithChunks(fileName, chunkSize) {
    chunkSize = chunkSize || 500
    const fileID = this._getFileID(fileName)
    let offset = 0
    let total = 0
    let totalSuccess = 0
    let totalFailed = 0
    let totalUpdated = 0

    // 先获取文件信息
    try {
      const infoRes = await wx.cloud.callFunction({
        name: 'importGaokaoData',
        data: { action: 'getFileInfo', fileID }
      })
      if (infoRes.result && infoRes.result.code === 0) {
        total = infoRes.result.data.total
      }
    } catch (e) {
      // 忽略，后续导入时会获取total
    }

    this.addLog(`开始导入 ${fileName} (${total} 条, 每批${chunkSize}条)`)

    while (true) {
      this.setData({
        importProgress: `${fileName}: ${offset}/${total || '?'} (成功:${totalSuccess} 失败:${totalFailed})`
      })

      try {
        const res = await wx.cloud.callFunction({
          name: 'importGaokaoData',
          data: {
            action: 'importFromStorageChunk',
            fileID,
            offset,
            limit: chunkSize
          }
        })

        if (!res.result || res.result.code !== 0) {
          this.addLog(`  ${fileName} offset=${offset} 失败: ${res.result ? res.result.message : '未知错误'}`)
          break
        }

        const d = res.result.data
        total = d.total || total
        totalSuccess += (d.success || 0)
        totalFailed += (d.failed || 0)
        totalUpdated += (d.updated || 0)
        offset = d.offset || (offset + chunkSize)

        if (!d.hasMore) break
      } catch (err) {
        this.addLog(`  ${fileName} offset=${offset} 错误: ${err.message}`)
        break
      }
    }

    this.addLog(`${fileName} 导入完成: 成功${totalSuccess}, 更新${totalUpdated}, 失败${totalFailed}`)
    return { success: totalSuccess, failed: totalFailed, updated: totalUpdated, total }
  },

  /**
   * 一键导入全部文件（批量分块导入）
   */
  async batchImportAll() {
    const files = this.data.dataFiles
    if (!files || files.length === 0) {
      wx.showToast({ title: '没有数据文件', icon: 'none' })
      return
    }

    const res = await wx.showModal({
      title: '确认批量导入',
      content: `即将导入全部 ${files.length} 个文件到数据库，预计需要较长时间。确定继续？`,
      confirmText: '开始导入'
    })

    if (!res.confirm) return

    this.setData({
      importing: true,
      importProgress: '准备批量导入...',
      logs: []
    })
    this.addLog(`开始批量导入 ${files.length} 个文件...`)

    const startTime = Date.now()
    let completedFiles = 0
    let grandSuccess = 0
    let grandFailed = 0
    let grandUpdated = 0
    const failedFiles = []

    // 跳过已导入的文件（可选：从某个文件开始）
    const startIndex = 0

    for (let i = startIndex; i < files.length; i++) {
      const file = files[i]
      this.addLog(`\n[${i + 1}/${files.length}] 导入: ${file.name}`)

      try {
        const result = await this.importFileWithChunks(file.name, 500)
        grandSuccess += result.success
        grandFailed += result.failed
        grandUpdated += result.updated
        completedFiles++

        this.setData({
          importProgress: `进度: ${i + 1}/${files.length} | 成功:${grandSuccess} 更新:${grandUpdated} 失败:${grandFailed}`
        })
      } catch (err) {
        this.addLog(`  ${file.name} 导入异常: ${err.message}`)
        failedFiles.push(file.name)
      }

      // 每导入5个文件刷新一次数据库状态
      if ((i + 1) % 5 === 0) {
        this.checkDatabaseStatus()
      }
    }

    const elapsed = Math.round((Date.now() - startTime) / 1000)
    const minutes = Math.floor(elapsed / 60)
    const seconds = elapsed % 60

    this.addLog(`\n========== 批量导入完成 ==========`)
    this.addLog(`耗时: ${minutes}分${seconds}秒`)
    this.addLog(`完成文件: ${completedFiles}/${files.length}`)
    this.addLog(`成功: ${grandSuccess}, 更新: ${grandUpdated}, 失败: ${grandFailed}`)
    if (failedFiles.length > 0) {
      this.addLog(`失败文件: ${failedFiles.join(', ')}`)
    }

    this.setData({
      importing: false,
      importResult: {
        success: grandSuccess,
        updated: grandUpdated,
        failed: grandFailed,
        completedFiles,
        totalFiles: files.length,
        failedFiles
      }
    })

    this.checkDatabaseStatus()
    wx.showToast({ title: '批量导入完成', icon: 'success' })
  },

  /**
   * 分批导入数据
   */
  async importDataBatch(data) {
    const BATCH_SIZE = 100
    const totalBatches = Math.ceil(data.length / BATCH_SIZE)
    let totalSuccess = 0
    let totalFailed = 0

    for (let i = 0; i < totalBatches; i++) {
      const batch = data.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE)
      this.setData({ 
        importProgress: `导入中... ${i + 1}/${totalBatches} (${totalSuccess}条成功)` 
      })

      try {
        const res = await wx.cloud.callFunction({
          name: 'importGaokaoData',
          data: {
            action: 'importBatch',
            data: batch,
            batchIndex: i
          }
        })

        if (res.result && res.result.code === 0) {
          totalSuccess += res.result.data.success
          totalFailed += res.result.data.failed
        } else {
          totalFailed += batch.length
          this.addLog(`批次${i + 1}失败: ${res.result ? res.result.message : '未知错误'}`)
        }
      } catch (err) {
        totalFailed += batch.length
        this.addLog(`批次${i + 1}错误: ${err.message}`)
      }

      // 更新进度
      this.setData({
        importProgress: `导入中... ${i + 1}/${totalBatches} (成功:${totalSuccess} 失败:${totalFailed})`
      })
    }

    this.addLog(`导入完成: 成功${totalSuccess}条, 失败${totalFailed}条`)
    this.setData({ 
      importResult: { success: totalSuccess, failed: totalFailed, total: data.length }
    })
    
    wx.showToast({ title: '导入完成', icon: 'success' })
    this.checkDatabaseStatus()
  },

  /**
   * 上传数据文件到云存储（支持批量选择）
   */
  async uploadToCloudStorage() {
    wx.showActionSheet({
      itemList: ['选择JSON文件上传（可多选）'],
      success: async (res) => {
        if (res.tapIndex === 0) {
          try {
            const fileRes = await wx.chooseMessageFile({
              count: 100,  // 最多选择100个文件
              type: 'file',
              extension: ['json']
            })

            if (fileRes.tempFiles.length === 0) return

            const files = fileRes.tempFiles
            this.setData({ importing: true, importProgress: `上传中... 0/${files.length}` })
            this.addLog(`开始上传 ${files.length} 个文件到云存储`)

            let successCount = 0
            let failCount = 0

            for (let i = 0; i < files.length; i++) {
              const file = files[i]
              this.setData({ importProgress: `上传中... ${i + 1}/${files.length} (成功:${successCount})` })

              try {
                const cloudPath = `gaokao_data/${file.name}`
                const uploadRes = await wx.cloud.uploadFile({
                  cloudPath: cloudPath,
                  filePath: file.path
                })
                successCount++
                this.addLog(`  [${i + 1}/${files.length}] 上传成功: ${file.name}`)
              } catch (err) {
                failCount++
                this.addLog(`  [${i + 1}/${files.length}] 上传失败: ${file.name} - ${err.message}`)
              }
            }

            this.addLog(`上传完成: 成功${successCount}个, 失败${failCount}个`)
            wx.showToast({ title: `上传完成 ${successCount}/${files.length}`, icon: 'success' })
          } catch (err) {
            this.addLog('上传失败: ' + err.message)
          }
          this.setData({ importing: false })
        }
      }
    })
  },

  /**
   * 清空数据库（谨慎使用）
   */
  async clearDatabase() {
    const res = await wx.showModal({
      title: '警告',
      content: '确定要清空所有录取数据吗？此操作不可恢复！',
      confirmText: '确定清空',
      confirmColor: '#ff4d4f'
    })

    if (res.confirm) {
      this.setData({ importing: true, importProgress: '清空中...' })
      
      try {
        const result = await wx.cloud.callFunction({
          name: 'importGaokaoData',
          data: { action: 'clear', confirm: true }
        })

        if (result.result && result.result.code === 0) {
          this.addLog(`清空完成，删除${result.result.deleted}条记录`)
          wx.showToast({ title: '清空完成', icon: 'success' })
          this.checkDatabaseStatus()
        } else {
          this.addLog('清空失败: ' + (result.result ? result.result.message : '未知错误'))
        }
      } catch (err) {
        this.addLog('清空失败: ' + err.message)
      }
      
      this.setData({ importing: false })
    }
  },

  /**
   * 测试查询
   */
  async testQuery() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'admission',
        data: {
          action: 'query',
          province: '浙江',
          year: 2025,
          limit: 5
        }
      })

      if (res.result && res.result.code === 0) {
        this.addLog(`测试查询成功: 返回${res.result.data.length}条记录`)
        if (res.result.data.length > 0) {
          this.addLog(`样例: ${res.result.data[0].university} - ${res.result.data[0].major}`)
        }
      } else {
        this.addLog('测试查询失败: ' + (res.result ? res.result.message : '未知错误'))
      }
    } catch (err) {
      this.addLog('测试查询错误: ' + err.message)
    }
  },

  /**
   * 添加日志
   */
  addLog(message) {
    const time = new Date().toLocaleTimeString()
    const logs = this.data.logs
    logs.unshift(`[${time}] ${message}`)
    
    // 只保留最近50条日志
    if (logs.length > 50) {
      logs.length = 50
    }
    
    this.setData({ logs })
  },

  /**
   * 清空日志
   */
  clearLogs() {
    this.setData({ logs: [] })
  },

  /**
   * 返回
   */
  goBack() {
    wx.navigateBack()
  }
})