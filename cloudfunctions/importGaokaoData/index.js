// 云函数 - importGaokaoData
// 高考数据批量导入云函数
// 支持从云存储读取JSON文件并批量导入到数据库

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

// 批量大小限制
const BATCH_SIZE = 20

exports.main = async (event, context) => {
  const { action, fileID, batchIndex, data, offset, limit } = event

  try {
    switch (action) {
      case 'importFromStorage':
        return await importFromStorage(fileID)
      case 'importFromStorageChunk':
        return await importFromStorageChunk(fileID, offset || 0, limit || 500)
      case 'getFileInfo':
        return await getFileInfo(fileID)
      case 'importBatch':
        return await importBatch(data, batchIndex)
      case 'importSingle':
        return await importSingle(data)
      case 'count':
        return await getCount()
      case 'clear':
        return await clearAll(event.confirm)
      case 'createIndexes':
        return await createIndexes()
      case 'status':
        return await getStatus()
      default:
        return { code: -1, message: '未知操作: ' + action }
    }
  } catch (err) {
    console.error('[importGaokaoData] 错误:', err)
    return { code: -1, message: err.message, stack: err.stack }
  }
}

/**
 * 从云存储读取JSON文件并导入（完整导入，适用于小文件）
 */
async function importFromStorage(fileID) {
  if (!fileID) {
    return { code: -1, message: '缺少fileID参数' }
  }

  try {
    // 从云存储下载文件
    const result = await cloud.downloadFile({ fileID })
    const data = JSON.parse(result.fileContent.toString('utf-8'))
    
    console.log(`[importGaokaoData] 从云存储读取到 ${data.length} 条数据`)
    
    return await importBatchData(data)
  } catch (err) {
    console.error('[importGaokaoData] 从云存储读取失败:', err)
    return { code: -1, message: '读取云存储文件失败: ' + err.message }
  }
}

// 文件信息缓存（同一函数实例内共享）
const fileInfoCache = {}

/**
 * 获取云存储文件的信息（总记录数）
 */
async function getFileInfo(fileID) {
  if (!fileID) {
    return { code: -1, message: '缺少fileID参数' }
  }

  try {
    // 检查缓存
    if (fileInfoCache[fileID]) {
      return { code: 0, data: fileInfoCache[fileID] }
    }

    const result = await cloud.downloadFile({ fileID })
    const data = JSON.parse(result.fileContent.toString('utf-8'))
    
    const info = {
      total: data.length,
      fileID
    }
    
    // 缓存结果（但不缓存数据以节省内存）
    fileInfoCache[fileID] = info
    
    return { code: 0, data: info }
  } catch (err) {
    console.error('[importGaokaoData] 获取文件信息失败:', err)
    return { code: -1, message: '获取文件信息失败: ' + err.message }
  }
}

/**
 * 分块从云存储导入（适用于大文件，避免超时）
 * @param {string} fileID - 云存储文件ID
 * @param {number} offset - 起始偏移量
 * @param {number} limit - 本次导入的记录数
 */
async function importFromStorageChunk(fileID, offset, limit) {
  if (!fileID) {
    return { code: -1, message: '缺少fileID参数' }
  }

  try {
    const result = await cloud.downloadFile({ fileID })
    const allData = JSON.parse(result.fileContent.toString('utf-8'))
    const total = allData.length
    
    // 取出本次需要导入的切片
    const chunk = allData.slice(offset, offset + limit)
    const hasMore = (offset + limit) < total
    
    console.log(`[importGaokaoData] 分块导入: offset=${offset}, limit=${limit}, chunk=${chunk.length}, total=${total}, hasMore=${hasMore}`)
    
    if (chunk.length === 0) {
      return {
        code: 0,
        message: '没有更多数据',
        data: { total, imported: 0, offset, hasMore: false, success: 0, failed: 0, updated: 0 }
      }
    }
    
    const result2 = await importBatchData(chunk)
    
    return {
      code: result2.code,
      message: result2.message,
      data: {
        ...result2.data,
        total,
        offset: offset + chunk.length,
        hasMore,
        chunkSize: chunk.length
      }
    }
  } catch (err) {
    console.error('[importGaokaoData] 分块导入失败:', err)
    return { code: -1, message: '分块导入失败: ' + err.message }
  }
}

/**
 * 导入一批数据
 */
async function importBatch(data, batchIndex) {
  if (!data || !Array.isArray(data)) {
    return { code: -1, message: '数据格式错误，需要数组' }
  }
  
  console.log(`[importGaokaoData] 导入批次 ${batchIndex || 'unknown'}, ${data.length} 条`)
  return await importBatchData(data)
}

/**
 * 导入单条数据
 */
async function importSingle(data) {
  if (!data) {
    return { code: -1, message: '缺少数据' }
  }
  
  try {
    await db.collection('admission_scores').add({ data })
    return { code: 0, message: '导入成功' }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}

/**
 * 批量导入数据（核心逻辑）
 */
async function importBatchData(data) {
  let success = 0
  let failed = 0
  let updated = 0
  const errors = []

  for (let i = 0; i < data.length; i += BATCH_SIZE) {
    const batch = data.slice(i, i + BATCH_SIZE)
    
    const promises = batch.map(async (item) => {
      try {
        // 检查是否已存在（通过院校+专业+省份+年份去重）
        const existing = await db.collection('admission_scores')
          .where({
            university: item.university,
            major: item.major,
            province: item.province,
            year: item.year
          })
          .limit(1)
          .get()

        if (existing.data.length > 0) {
          // 更新现有记录
          await db.collection('admission_scores')
            .doc(existing.data[0]._id)
            .update({
              data: {
                ...item,
                updatedAt: db.serverDate()
              }
            })
          updated++
        } else {
          // 新增记录
          await db.collection('admission_scores').add({
            data: {
              ...item,
              createdAt: db.serverDate(),
              updatedAt: db.serverDate()
            }
          })
          success++
        }
      } catch (err) {
        failed++
        errors.push(`${item.university}-${item.major}: ${err.message}`)
      }
    })

    await Promise.all(promises)
  }

  return {
    code: 0,
    message: '导入完成',
    data: {
      total: data.length,
      success,
      updated,
      failed,
      errors: errors.slice(0, 10) // 只返回前10个错误
    }
  }
}

/**
 * 获取记录数
 */
async function getCount() {
  try {
    const result = await db.collection('admission_scores').count()
    return { code: 0, total: result.total }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}

/**
 * 获取数据库状态
 */
async function getStatus() {
  try {
    const countResult = await db.collection('admission_scores').count()
    const total = countResult.total

    // 按省份统计（所有28个省份/地区）
    const provinces = [
      '浙江', '安徽', '河北', '辽宁', '山东', '江苏',
      '广东', '江西', '河南', '海南', '湖南', '甘肃',
      '福建', '贵州', '陕西', '黑龙江', '湖北',
      '四川', '云南', '内蒙古', '吉林', '宁夏',
      '山西', '广西', '新疆', '西藏', '青海'
    ]
    const provinceStats = {}
    
    for (const province of provinces) {
      try {
        const r = await db.collection('admission_scores')
          .where({ province })
          .count()
        provinceStats[province] = r.total
      } catch (e) {
        provinceStats[province] = 'error'
      }
    }

    // 按年份统计
    const yearStats = {}
    for (const year of [2023, 2024, 2025]) {
      try {
        const r = await db.collection('admission_scores')
          .where({ year })
          .count()
        yearStats[year] = r.total
      } catch (e) {
        yearStats[year] = 'error'
      }
    }

    return {
      code: 0,
      data: {
        total,
        byProvince: provinceStats,
        byYear: yearStats
      }
    }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}

/**
 * 清空所有数据（谨慎使用）
 */
async function clearAll(confirm) {
  if (!confirm) {
    return { code: -1, message: '需要 confirm=true 才能清空数据' }
  }

  try {
    const countResult = await db.collection('admission_scores').count()
    const total = countResult.total
    
    let deleted = 0
    while (deleted < total) {
      const result = await db.collection('admission_scores')
        .limit(20)
        .get()
      
      if (result.data.length === 0) break
      
      const deletePromises = result.data.map(item =>
        db.collection('admission_scores').doc(item._id).remove()
      )
      await Promise.all(deletePromises)
      deleted += result.data.length
    }

    return { code: 0, message: '清空完成', deleted }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}

/**
 * 创建索引（提示信息，实际需要在控制台操作）
 */
async function createIndexes() {
  return {
    code: 0,
    message: '请在云开发控制台手动创建以下索引',
    indexes: [
      { collection: 'admission_scores', fields: ['province', 'year'], type: 'compound' },
      { collection: 'admission_scores', fields: ['university'], type: 'single' },
      { collection: 'admission_scores', fields: ['university', 'major', 'province', 'year'], type: 'unique' }
    ]
  }
}