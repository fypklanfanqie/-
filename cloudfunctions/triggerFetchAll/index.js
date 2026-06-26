// 云函数入口文件 - triggerFetchAll
// 串联fetchUniversityList和fetchSchoolScores，实现"一键启动全量抓取"
// 每次运行处理3-5所院校，支持分批执行

const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

// 每次处理的院校数量
const BATCH_SIZE = 5

// 中国主要省份列表（与fetchSchoolScores保持一致）
const PROVINCES = [
  '北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江',
  '上海', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南',
  '湖北', '湖南', '广东', '广西', '海南', '重庆', '四川', '贵州',
  '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆'
]

// 云函数入口函数
exports.main = async (event, context) => {
  const { action = 'start', batchSize = BATCH_SIZE } = event

  try {
    switch (action) {
      case 'start':
        return await startFetchProcess(batchSize)
      case 'status':
        return await getFetchStatus()
      case 'reset':
        return await resetFetchProgress()
      default:
        return {
          code: -1,
          message: '未知操作类型'
        }
    }
  } catch (err) {
    console.error('[triggerFetchAll] 云函数执行错误:', err)
    return {
      code: -1,
      message: '服务器内部错误',
      error: err.message
    }
  }
}

/**
 * 启动抓取流程
 * @param {number} batchSize - 每次处理的院校数量
 */
async function startFetchProcess(batchSize) {
  console.log(`[triggerFetchAll] 启动全量抓取流程，每次处理 ${batchSize} 所院校`)
  
  try {
    // 第一步：检查院校列表是否已获取
    const universityCount = await getUniversityListCount()
    
    if (universityCount === 0) {
      console.log('[triggerFetchAll] 院校列表为空，先获取院校列表...')
      
      // 调用fetchUniversityList获取院校列表
      const fetchListResult = await cloud.callFunction({
        name: 'fetchUniversityList',
        data: {
          action: 'fetch',
          startPage: 0,
          maxPages: 10 // 先获取前10页，约200所院校
        }
      })
      
      if (fetchListResult.result.code !== 0) {
        return {
          code: -1,
          message: '获取院校列表失败',
          error: fetchListResult.result.message
        }
      }
      
      console.log(`[triggerFetchAll] 院校列表获取完成，新增 ${fetchListResult.result.data.totalFetched} 所院校`)
    }
    
    // 第二步：获取待处理的院校列表
    const pendingUniversities = await getPendingUniversities(batchSize)
    
    if (pendingUniversities.length === 0) {
      return {
        code: 0,
        message: '所有院校数据已抓取完成',
        data: {
          status: 'completed',
          totalProcessed: await getProcessedCount()
        }
      }
    }
    
    console.log(`[triggerFetchAll] 本次需要处理 ${pendingUniversities.length} 所院校`)
    
    // 第三步：逐个抓取院校数据
    const results = []
    for (const university of pendingUniversities) {
      try {
        console.log(`[triggerFetchAll] 开始抓取院校: ${university.name}`)
        
        const schoolResults = []
        
        // 分别抓取2023和2024年的录取数据
        for (const year of [2023, 2024]) {
          try {
            console.log(`[triggerFetchAll] 抓取 ${university.name} ${year}年数据（${PROVINCES.length}个省份）...`)
            
            const fetchResult = await cloud.callFunction({
              name: 'fetchSchoolScores',
              data: {
                action: 'fetchBatch',
                schoolId: university.schoolId,
                schoolName: university.name,
                year: year,
                provinces: PROVINCES
              }
            })
            
            const totalRecords = fetchResult.result.data?.totalSuccess || 0
            const processedCount = fetchResult.result.data?.processedProvinces?.length || 0
            
            schoolResults.push({
              year: year,
              success: fetchResult.result.code === 0,
              records: totalRecords,
              processedProvinces: processedCount,
              error: fetchResult.result.code !== 0 ? fetchResult.result.message : null
            })
            
            console.log(`[triggerFetchAll] ${university.name} ${year}年数据抓取完成: ${totalRecords} 条记录, ${processedCount}/${PROVINCES.length} 个省份`)
            
            // 年份间间隔
            await delay(2000)
            
          } catch (err) {
            console.error(`[triggerFetchAll] 抓取 ${university.name} ${year}年数据失败:`, err.message)
            schoolResults.push({
              year: year,
              success: false,
              records: 0,
              error: err.message
            })
          }
        }
        
        // 汇总该院校的所有年份结果
        const totalRecords = schoolResults.reduce((sum, r) => sum + r.records, 0)
        const allSuccess = schoolResults.every(r => r.success)
        
        results.push({
          university: university.name,
          schoolId: university.schoolId,
          success: allSuccess,
          records: totalRecords,
          yearDetails: schoolResults,
          error: !allSuccess ? schoolResults.filter(r => !r.success).map(r => `${r.year}年: ${r.error}`).join('; ') : null
        })
        
        console.log(`[triggerFetchAll] 院校 "${university.name}" 抓取完成: ${totalRecords} 条记录`)
        
        // 标记该院校为已处理
        try {
          await db.collection('university_list')
            .doc(university._id)
            .update({
              data: {
                fetchComplete: true,
                lastFetchTime: db.serverDate()
              }
            })
          console.log(`[triggerFetchAll] 已标记 "${university.name}" 为抓取完成`)
        } catch (markErr) {
          console.error(`[triggerFetchAll] 标记 "${university.name}" 失败:`, markErr.message)
        }
        
        // 院校间间隔，避免过于频繁
        await delay(1000)
        
      } catch (err) {
        console.error(`[triggerFetchAll] 抓取院校 "${university.name}" 失败:`, err.message)
        results.push({
          university: university.name,
          schoolId: university.schoolId,
          success: false,
          records: 0,
          error: err.message
        })
      }
    }
    
    // 第四步：生成执行报告
    const successCount = results.filter(r => r.success).length
    const totalRecords = results.reduce((sum, r) => sum + r.records, 0)
    
    return {
      code: 0,
      message: `本次抓取完成，处理 ${results.length} 所院校`,
      data: {
        status: 'partial',
        processed: results.length,
        success: successCount,
        failed: results.length - successCount,
        totalRecords: totalRecords,
        results: results,
        nextBatch: await getNextBatchInfo()
      }
    }
    
  } catch (err) {
    console.error('[triggerFetchAll] 抓取流程执行失败:', err)
    return {
      code: -1,
      message: '抓取流程执行失败',
      error: err.message
    }
  }
}

/**
 * 获取院校列表数量
 * @returns {number} 院校数量
 */
async function getUniversityListCount() {
  try {
    const result = await db.collection('university_list').count()
    return result.total
  } catch (err) {
    console.error('[triggerFetchAll] 获取院校列表数量失败:', err)
    return 0
  }
}

/**
 * 获取待处理的院校列表
 * @param {number} limit - 获取数量限制
 * @returns {Array} 待处理的院校列表
 */
async function getPendingUniversities(limit) {
  try {
    // 获取未完成抓取的院校
    const result = await db.collection('university_list')
      .where({
        fetchComplete: _.neq(true)
      })
      .limit(limit)
      .get()
    
    return result.data
  } catch (err) {
    console.error('[triggerFetchAll] 获取待处理院校失败:', err)
    return []
  }
}

/**
 * 获取已处理的院校数量
 * @returns {number} 已处理数量
 */
async function getProcessedCount() {
  try {
    const result = await db.collection('university_list')
      .where({
        fetchComplete: true
      })
      .count()
    
    return result.total
  } catch (err) {
    console.error('[triggerFetchAll] 获取已处理数量失败:', err)
    return 0
  }
}

/**
 * 获取下一批次信息
 * @returns {Object} 下一批次信息
 */
async function getNextBatchInfo() {
  try {
    const pendingCount = await db.collection('university_list')
      .where({
        fetchComplete: _.neq(true)
      })
      .count()
    
    return {
      pendingCount: pendingCount.total,
      estimatedBatches: Math.ceil(pendingCount.total / BATCH_SIZE)
    }
  } catch (err) {
    console.error('[triggerFetchAll] 获取下一批次信息失败:', err)
    return {
      pendingCount: 0,
      estimatedBatches: 0
    }
  }
}

/**
 * 获取抓取状态
 */
async function getFetchStatus() {
  try {
    // 获取院校总数
    const totalResult = await db.collection('university_list').count()
    const total = totalResult.total
    
    // 获取已完成的院校数
    const completedResult = await db.collection('university_list')
      .where({
        fetchComplete: true
      })
      .count()
    const completed = completedResult.total
    
    // 获取录取数据总数
    const scoresResult = await db.collection('admission_scores').count()
    const totalScores = scoresResult.total
    
    // 获取最近抓取记录
    const recentFetches = await db.collection('university_list')
      .where({
        fetchComplete: true
      })
      .orderBy('lastFetchTime', 'desc')
      .limit(5)
      .get()
    
    return {
      code: 0,
      message: '获取状态成功',
      data: {
        totalUniversities: total,
        completedUniversities: completed,
        pendingUniversities: total - completed,
        totalScores: totalScores,
        progress: total > 0 ? Math.round((completed / total) * 100) : 0,
        recentFetches: recentFetches.data.map(u => ({
          name: u.name,
          lastFetchTime: u.lastFetchTime
        }))
      }
    }
  } catch (err) {
    console.error('[triggerFetchAll] 获取状态失败:', err)
    return {
      code: -1,
      message: '获取状态失败',
      error: err.message
    }
  }
}

/**
 * 重置抓取进度
 */
async function resetFetchProgress() {
  try {
    // 将所有院校的抓取状态重置
    await db.collection('university_list')
      .where({
        fetchComplete: true
      })
      .update({
        data: {
          fetchComplete: false,
          lastFetchTime: null
        }
      })
    
    // 删除所有录取数据（可选，谨慎使用）
    // 注意：这里只是示例，实际生产环境应该有更安全的删除策略
    console.log('[triggerFetchAll] 警告：重置操作不会删除已有录取数据，只重置抓取状态')
    
    return {
      code: 0,
      message: '抓取进度已重置',
      data: {
        action: 'reset',
        note: '只重置了抓取状态，未删除已有录取数据'
      }
    }
  } catch (err) {
    console.error('[triggerFetchAll] 重置进度失败:', err)
    return {
      code: -1,
      message: '重置进度失败',
      error: err.message
    }
  }
}

/**
 * 延迟函数
 * @param {number} ms - 延迟毫秒数
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}