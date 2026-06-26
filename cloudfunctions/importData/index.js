// 云函数入口文件 - importData
// 录取数据导入云函数

const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { action } = event

  try {
    switch (action) {
      case 'import':
        return await importData(event)
      case 'validate':
        return await validateData(event)
      case 'clear':
        return await clearData(event)
      default:
        return {
          code: -1,
          message: '未知操作类型'
        }
    }
  } catch (err) {
    console.error('[importData] 云函数执行错误:', err)
    return {
      code: -1,
      message: '服务器内部错误',
      error: err.message
    }
  }
}

/**
 * 导入录取数据
 * @param {Array} event.data - 要导入的数据数组
 */
async function importData(event) {
  const { data } = event

  if (!data || !Array.isArray(data) || data.length === 0) {
    return {
      code: -1,
      message: '数据格式错误，需要数组格式'
    }
  }

  // 验证数据
  const validationResult = validateDataArray(data)
  if (!validationResult.valid) {
    return {
      code: -1,
      message: '数据验证失败',
      errors: validationResult.errors
    }
  }

  try {
    // 批量导入数据
    const batchSize = 20 // 云数据库单次最多添加20条
    let successCount = 0
    let failCount = 0
    const errors = []

    for (let i = 0; i < data.length; i += batchSize) {
      const batch = data.slice(i, i + batchSize)
      
      try {
        // 使用Promise.all并行添加
        const promises = batch.map(item => {
          return db.collection('admission_scores').add({
            data: item
          })
        })
        
        await Promise.all(promises)
        successCount += batch.length
      } catch (err) {
        failCount += batch.length
        errors.push(`批次 ${Math.floor(i / batchSize) + 1} 失败: ${err.message}`)
      }
    }

    return {
      code: 0,
      message: '导入完成',
      data: {
        total: data.length,
        success: successCount,
        fail: failCount,
        errors: errors
      }
    }
  } catch (err) {
    console.error('[importData] 导入数据失败:', err)
    return {
      code: -1,
      message: '导入失败',
      error: err.message
    }
  }
}

/**
 * 验证数据格式
 * @param {Array} data - 要验证的数据数组
 */
async function validateData(event) {
  const { data } = event

  if (!data || !Array.isArray(data)) {
    return {
      code: -1,
      message: '数据格式错误，需要数组格式'
    }
  }

  const result = validateDataArray(data)
  
  return {
    code: 0,
    message: '验证完成',
    data: result
  }
}

/**
 * 清空数据（谨慎使用）
 */
async function clearData(event) {
  const { confirm } = event

  if (!confirm) {
    return {
      code: -1,
      message: '需要确认参数才能清空数据'
    }
  }

  try {
    // 获取所有记录
    const countResult = await db.collection('admission_scores').count()
    const total = countResult.total

    if (total === 0) {
      return {
        code: 0,
        message: '数据已经为空',
        data: { deleted: 0 }
      }
    }

    // 批量删除
    const batchSize = 20
    let deletedCount = 0

    for (let i = 0; i < total; i += batchSize) {
      const result = await db.collection('admission_scores')
        .limit(batchSize)
        .get()

      if (result.data.length === 0) break

      const deletePromises = result.data.map(item => {
        return db.collection('admission_scores').doc(item._id).remove()
      })

      await Promise.all(deletePromises)
      deletedCount += result.data.length
    }

    return {
      code: 0,
      message: '数据清空完成',
      data: { deleted: deletedCount }
    }
  } catch (err) {
    console.error('[importData] 清空数据失败:', err)
    return {
      code: -1,
      message: '清空失败',
      error: err.message
    }
  }
}

/**
 * 验证数据数组
 * @param {Array} data - 要验证的数据数组
 * @returns {Object} 验证结果
 */
function validateDataArray(data) {
  const errors = []
  const validProvinces = [
    '北京', '天津', '上海', '重庆',
    '河北', '山西', '辽宁', '吉林', '黑龙江',
    '江苏', '浙江', '安徽', '福建', '江西', '山东',
    '河南', '湖北', '湖南', '广东', '海南',
    '四川', '贵州', '云南', '西藏',
    '陕西', '甘肃', '青海', '宁夏', '新疆',
    '广西', '内蒙古'
  ]
  const validYears = [2023, 2024, 2025]
  const validBatches = ['本科批', '专科批', '提前批', '本科一批', '本科二批']

  data.forEach((item, index) => {
    const itemErrors = []

    // 检查必填字段
    if (!item.year) {
      itemErrors.push('year字段必填')
    } else if (!validYears.includes(item.year)) {
      itemErrors.push('year必须是2023、2024或2025')
    }

    if (!item.province) {
      itemErrors.push('province字段必填')
    } else if (!validProvinces.includes(item.province)) {
      itemErrors.push('province不是有效的省份名称')
    }

    if (!item.university) {
      itemErrors.push('university字段必填')
    }

    if (!item.major) {
      itemErrors.push('major字段必填')
    }

    if (!item.batch) {
      itemErrors.push('batch字段必填')
    } else if (!validBatches.includes(item.batch)) {
      itemErrors.push('batch不是有效的批次名称')
    }

    if (item.minScore === undefined || item.minScore === null) {
      itemErrors.push('minScore字段必填')
    } else if (typeof item.minScore !== 'number' || item.minScore <= 0) {
      itemErrors.push('minScore必须是正数')
    }

    if (item.minRank === undefined || item.minRank === null) {
      itemErrors.push('minRank字段必填')
    } else if (typeof item.minRank !== 'number' || item.minRank <= 0) {
      itemErrors.push('minRank必须是正数')
    }

    if (!item.dataSource) {
      itemErrors.push('dataSource字段必填')
    }

    if (!item.updateTime) {
      itemErrors.push('updateTime字段必填')
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(item.updateTime)) {
      itemErrors.push('updateTime格式必须是YYYY-MM-DD')
    }

    if (itemErrors.length > 0) {
      errors.push({
        index: index,
        errors: itemErrors,
        data: item
      })
    }
  })

  return {
    valid: errors.length === 0,
    total: data.length,
    validCount: data.length - errors.length,
    errorCount: errors.length,
    errors: errors
  }
}