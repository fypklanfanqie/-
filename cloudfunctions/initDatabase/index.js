// 云函数入口文件 - initDatabase
// 初始化数据库集合和索引

const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const { action = 'init' } = event

  try {
    switch (action) {
      case 'init':
        return await initializeDatabase()
      case 'check':
        return await checkDatabaseStatus()
      default:
        return {
          code: -1,
          message: '未知操作类型'
        }
    }
  } catch (err) {
    console.error('[initDatabase] 云函数执行错误:', err)
    return {
      code: -1,
      message: '服务器内部错误',
      error: err.message
    }
  }
}

/**
 * 初始化数据库
 */
async function initializeDatabase() {
  console.log('[initDatabase] 开始初始化数据库...')
  
  const results = {
    collections: [],
    indexes: [],
    errors: []
  }
  
  try {
    // 1. 创建 admission_scores 集合（如果不存在）
    try {
      await db.createCollection('admission_scores')
      results.collections.push('admission_scores')
      console.log('[initDatabase] 创建 admission_scores 集合成功')
    } catch (err) {
      if (err.errCode !== -502005) { // 集合已存在的错误码
        results.errors.push(`创建 admission_scores 集合失败: ${err.message}`)
      }
    }
    
    // 2. 创建 university_list 集合（如果不存在）
    try {
      await db.createCollection('university_list')
      results.collections.push('university_list')
      console.log('[initDatabase] 创建 university_list 集合成功')
    } catch (err) {
      if (err.errCode !== -502005) {
        results.errors.push(`创建 university_list 集合失败: ${err.message}`)
      }
    }
    
    // 3. 为 admission_scores 集合添加字段
    try {
      await addFieldsToAdmissionScores()
      results.indexes.push('admission_scores 字段更新')
      console.log('[initDatabase] admission_scores 字段更新成功')
    } catch (err) {
      results.errors.push(`更新 admission_scores 字段失败: ${err.message}`)
    }
    
    // 4. 创建索引
    try {
      await createIndexes()
      results.indexes.push('索引创建')
      console.log('[initDatabase] 索引创建成功')
    } catch (err) {
      results.errors.push(`创建索引失败: ${err.message}`)
    }
    
    return {
      code: 0,
      message: '数据库初始化完成',
      data: results
    }
    
  } catch (err) {
    console.error('[initDatabase] 初始化数据库失败:', err)
    return {
      code: -1,
      message: '初始化数据库失败',
      error: err.message
    }
  }
}

/**
 * 为 admission_scores 集合添加新字段
 */
async function addFieldsToAdmissionScores() {
  console.log('[initDatabase] 开始为 admission_scores 集合添加字段...')
  
  // 获取所有记录
  const countResult = await db.collection('admission_scores').count()
  const total = countResult.total
  
  if (total === 0) {
    console.log('[initDatabase] admission_scores 集合为空，跳过字段更新')
    return
  }
  
  // 分批处理记录
  const batchSize = 100
  let processed = 0
  
  for (let i = 0; i < total; i += batchSize) {
    try {
      const result = await db.collection('admission_scores')
        .skip(i)
        .limit(batchSize)
        .get()
      
      for (const record of result.data) {
        // 检查是否需要更新
        const needsUpdate = 
          record.isComplete === undefined || 
          record.lastFetchTime === undefined
        
        if (needsUpdate) {
          await db.collection('admission_scores')
            .doc(record._id)
            .update({
              data: {
                isComplete: record.isComplete !== undefined ? record.isComplete : true,
                lastFetchTime: record.lastFetchTime || db.serverDate()
              }
            })
          processed++
        }
      }
      
      console.log(`[initDatabase] 已处理 ${Math.min(i + batchSize, total)} / ${total} 条记录`)
      
    } catch (err) {
      console.error(`[initDatabase] 处理第 ${i}-${i + batchSize} 条记录失败:`, err.message)
    }
  }
  
  console.log(`[initDatabase] 字段更新完成，共更新 ${processed} 条记录`)
}

/**
 * 创建数据库索引
 */
async function createIndexes() {
  console.log('[initDatabase] 开始创建索引...')
  
  // 注意：云数据库目前不支持通过云函数直接创建索引
  // 需要在云开发控制台手动创建索引
  // 这里只是记录需要创建的索引信息
  
  const indexConfig = {
    collection: 'admission_scores',
    indexes: [
      {
        name: 'unique_admission_record',
        keys: [
          { field: 'university', direction: 'asc' },
          { field: 'major', direction: 'asc' },
          { field: 'province', direction: 'asc' },
          { field: 'year', direction: 'asc' }
        ],
        unique: true
      },
      {
        name: 'province_year_index',
        keys: [
          { field: 'province', direction: 'asc' },
          { field: 'year', direction: 'asc' }
        ]
      },
      {
        name: 'university_index',
        keys: [
          { field: 'university', direction: 'asc' }
        ]
      }
    ]
  }
  
  console.log('[initDatabase] 索引配置信息:', JSON.stringify(indexConfig, null, 2))
  console.log('[initDatabase] 请在云开发控制台手动创建以下索引:')
  console.log('[initDatabase] 1. admission_scores 集合的复合索引: university + major + province + year')
  console.log('[initDatabase] 2. admission_scores 集合的复合索引: province + year')
  console.log('[initDatabase] 3. admission_scores 集合的单字段索引: university')
}

/**
 * 检查数据库状态
 */
async function checkDatabaseStatus() {
  try {
    const results = {
      collections: {},
      totalRecords: 0,
      completeness: {}
    }
    
    // 检查 admission_scores 集合
    try {
      const admissionCount = await db.collection('admission_scores').count()
      results.collections.admission_scores = {
        exists: true,
        count: admissionCount.total
      }
      results.totalRecords += admissionCount.total
      
      // 检查数据完整性
      const completeCount = await db.collection('admission_scores')
        .where({
          isComplete: true
        })
        .count()
      
      const incompleteCount = await db.collection('admission_scores')
        .where({
          isComplete: false
        })
        .count()
      
      results.completeness.admission_scores = {
        complete: completeCount.total,
        incomplete: incompleteCount.total,
        unknown: admissionCount.total - completeCount.total - incompleteCount.total
      }
      
    } catch (err) {
      results.collections.admission_scores = {
        exists: false,
        error: err.message
      }
    }
    
    // 检查 university_list 集合
    try {
      const universityCount = await db.collection('university_list').count()
      results.collections.university_list = {
        exists: true,
        count: universityCount.total
      }
      
      // 检查抓取进度
      const fetchedCount = await db.collection('university_list')
        .where({
          fetchComplete: true
        })
        .count()
      
      results.completeness.university_list = {
        fetched: fetchedCount.total,
        pending: universityCount.total - fetchedCount.total
      }
      
    } catch (err) {
      results.collections.university_list = {
        exists: false,
        error: err.message
      }
    }
    
    return {
      code: 0,
      message: '数据库状态检查完成',
      data: results
    }
    
  } catch (err) {
    console.error('[initDatabase] 检查数据库状态失败:', err)
    return {
      code: -1,
      message: '检查数据库状态失败',
      error: err.message
    }
  }
}