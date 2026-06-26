// 云函数入口文件 - fetchSchoolScores
// 根据院校ID和省份，抓取该校在指定省份、指定年份的录取分数
// 粒度：单院校 + 单省份 + 单年份，避免云函数超时（单次执行限时60秒）
// 数据来源：百度高考API

const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const $ = db.command.aggregate

// 百度高考API基础URL
const BAIDU_GAOKAO_API = {
  SCHOOL_SCORE: 'https://gaokao.baidu.com/gk/gkschool/schoolscore',
  MAJOR_SCORE: 'https://gaokao.baidu.com/gk/gkschool/majorscore'
}

// 请求配置
const REQUEST_CONFIG = {
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    'Accept-Encoding': 'gzip, deflate',
    'Connection': 'keep-alive',
    'Referer': 'https://gaokao.baidu.com/',
  },
  timeout: 15000 // 15秒超时
}

// 请求间隔（毫秒）
const REQUEST_DELAY = 500

/**
 * 延迟函数
 * @param {number} ms - 延迟毫秒数
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// 中国主要省份列表
const PROVINCES = [
  '北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江',
  '上海', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南',
  '湖北', '湖南', '广东', '广西', '海南', '重庆', '四川', '贵州',
  '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆'
]

/**
 * 云函数入口函数
 * @param {Object} event - 事件参数
 * @param {string} [event.action] - 操作类型
 *   - 'fetch'：抓取单个院校在单个省份的数据（schoolId + province + year 必填）
 *   - 'fetchBatch'：抓取单个院校在多个省份的数据（schoolId + year + provinces 必填）
 *   - 'checkProgress'：检查抓取进度
 *   - 'getProvinces'：获取省份列表
 */
exports.main = async (event, context) => {
  const { action, schoolId, schoolName, province, year = 2024, provinces } = event

  try {
    switch (action) {
      case 'fetch':
        if (!schoolId || !province) {
          return { code: -1, message: '院校ID和省份参数必填' }
        }
        return await fetchSingleProvince(schoolId, schoolName, province, year)

      case 'fetchBatch':
        if (!schoolId || !provinces || !Array.isArray(provinces)) {
          return { code: -1, message: '院校ID和省份列表参数必填' }
        }
        return await fetchBatchProvinces(schoolId, schoolName, provinces, year)

      case 'checkProgress':
        return await checkFetchProgress()

      case 'getProvinces':
        return { code: 0, message: '获取省份列表成功', data: PROVINCES }

      default:
        return { code: -1, message: '未知操作类型' }
    }
  } catch (err) {
    console.error('[fetchSchoolScores] 云函数执行错误:', err)
    return { code: -1, message: '服务器内部错误', error: err.message }
  }
}

/**
 * 抓取单个院校在单个省份的录取数据
 * @param {string} schoolId - 院校ID
 * @param {string} schoolName - 院校名称
 * @param {string} province - 省份
 * @param {number} year - 年份
 */
async function fetchSingleProvince(schoolId, schoolName, province, year) {
  console.log(`[fetchSchoolScores] 抓取 ${schoolName || schoolId} 在 ${province} 的 ${year} 年录取数据`)

  let successCount = 0
  let failCount = 0

  try {
    // 1. 获取院校录取分数线
    const schoolScores = await fetchSchoolScore(schoolId, province, year)
    for (const record of schoolScores) {
      try {
        await saveScoreRecord(record, schoolName)
        successCount++
      } catch (err) {
        console.error(`[fetchSchoolScores] 保存院校分数线失败:`, err.message)
        failCount++
      }
    }

    await delay(REQUEST_DELAY)

    // 2. 获取专业录取分数线
    const majorScores = await fetchMajorScores(schoolId, province, year)
    for (const record of majorScores) {
      try {
        await saveScoreRecord(record, schoolName)
        successCount++
      } catch (err) {
        console.error(`[fetchSchoolScores] 保存专业分数线失败:`, err.message)
        failCount++
      }
    }

    console.log(`[fetchSchoolScores] ${schoolName} 在 ${province} 的 ${year} 年数据完成: 成功 ${successCount}, 失败 ${failCount}`)

    return {
      code: 0,
      message: '抓取完成',
      data: {
        schoolId: schoolId,
        schoolName: schoolName,
        province: province,
        year: year,
        successRecords: successCount,
        failedRecords: failCount
      }
    }

  } catch (err) {
    console.error(`[fetchSchoolScores] 抓取失败:`, err.message)
    return {
      code: -1,
      message: '抓取失败',
      error: err.message,
      data: { successRecords: successCount, failedRecords: failCount }
    }
  }
}

/**
 * 批量抓取单个院校在多个省份的录取数据
 * 控制总执行时间在50秒以内，避免云函数超时
 * @param {string} schoolId - 院校ID
 * @param {string} schoolName - 院校名称
 * @param {Array} provinces - 省份列表
 * @param {number} year - 年份
 */
async function fetchBatchProvinces(schoolId, schoolName, provinces, year) {
  console.log(`[fetchSchoolScores] 批量抓取 ${schoolName} 在 ${provinces.length} 个省份的 ${year} 年数据`)

  let totalSuccess = 0
  let totalFail = 0
  const processed = []
  const errors = []

  // 记录开始时间，确保不超过50秒
  const startTime = Date.now()
  const MAX_DURATION = 50000 // 50秒

  for (const province of provinces) {
    // 检查是否即将超时
    if (Date.now() - startTime > MAX_DURATION) {
      console.log(`[fetchSchoolScores] 即将超时，已处理 ${processed.length} 个省份，停止`)
      break
    }

    try {
      const result = await fetchSingleProvince(schoolId, schoolName, province, year)
      if (result.code === 0) {
        totalSuccess += result.data.successRecords
        totalFail += result.data.failedRecords
        processed.push(province)
      } else {
        errors.push({ province, error: result.message })
      }
    } catch (err) {
      console.error(`[fetchSchoolScores] 抓取 ${province} 失败:`, err.message)
      errors.push({ province, error: err.message })
    }
  }

  return {
    code: 0,
    message: `批量抓取完成，处理 ${processed.length}/${provinces.length} 个省份`,
    data: {
      schoolId: schoolId,
      schoolName: schoolName,
      year: year,
      totalSuccess: totalSuccess,
      totalFail: totalFail,
      processedProvinces: processed,
      remainingProvinces: provinces.filter(p => !processed.includes(p)),
      errors: errors.length > 0 ? errors : undefined
    }
  }
}

/**
 * 获取院校在指定省份的录取分数线
 * @param {string} schoolId - 院校ID
 * @param {string} province - 省份
 * @param {number} year - 年份
 * @returns {Array} 录取数据数组
 */
async function fetchSchoolScore(schoolId, province, year) {
  const records = []

  try {
    const params = {
      school: schoolId,
      province: province,
      year: year
    }

    const response = await axios.get(BAIDU_GAOKAO_API.SCHOOL_SCORE, {
      ...REQUEST_CONFIG,
      params: params
    })

    const data = response.data

    if (data && data.data && data.data.dataList) {
      for (const item of data.data.dataList) {
        const minScore = parseFloat(item.minScore)
        const minRank = parseInt(item.minScoreOrder)

        // 只保存有效数据（分数和位次不为0或NaN）
        if (minScore > 0) {
          records.push({
            year: parseInt(item.year) || year,
            province: item.province || province,
            university: item.legalName || schoolId,
            major: '院校整体录取',
            subjectRequirement: '',
            batch: item.batchName || '',
            minScore: minScore,
            minRank: minRank || 0,
            dataSource: '百度高考',
            updateTime: new Date().toISOString().split('T')[0]
          })
        }
      }
    }
  } catch (err) {
    console.error(`[fetchSchoolScores] 获取院校 ${schoolId} 在 ${province} 的录取分数线失败:`, err.message)
  }

  return records
}

/**
 * 获取院校在指定省份的专业录取分数线
 * @param {string} schoolId - 院校ID
 * @param {string} province - 省份
 * @param {number} year - 年份
 * @returns {Array} 录取数据数组
 */
async function fetchMajorScores(schoolId, province, year) {
  const records = []

  try {
    const params = {
      school: schoolId,
      province: province,
      year: year,
      rn: 200, // 每页最多200条专业数据
      pn: 0
    }

    const response = await axios.get(BAIDU_GAOKAO_API.MAJOR_SCORE, {
      ...REQUEST_CONFIG,
      params: params
    })

    const data = response.data

    if (data && data.data && data.data.dataList) {
      for (const item of data.data.dataList) {
        const minScore = parseFloat(item.minScore)
        const minRank = parseInt(item.minScoreOrder)

        // 只保存有效数据
        if (minScore > 0 && item.majorName) {
          records.push({
            year: parseInt(item.year) || year,
            province: item.province || province,
            university: item.legalName || schoolId,
            major: item.majorName,
            subjectRequirement: '',
            batch: item.batchName || '',
            minScore: minScore,
            minRank: minRank || 0,
            dataSource: '百度高考',
            updateTime: new Date().toISOString().split('T')[0]
          })
        }
      }
    }
  } catch (err) {
    console.error(`[fetchSchoolScores] 获取院校 ${schoolId} 在 ${province} 的专业录取分数线失败:`, err.message)
  }

  return records
}

/**
 * 保存录取数据记录（支持断点续传：已存在则更新，不存在则插入）
 * @param {Object} record - 录取数据记录
 * @param {string} schoolName - 院校名称
 */
async function saveScoreRecord(record, schoolName) {
  // 确定院校名称，优先使用传入的名称
  const universityName = schoolName || record.university || record.schoolId

  // 构建查询条件，检查是否已存在
  const query = {
    university: universityName,
    major: record.major,
    province: record.province,
    year: record.year
  }

  // 如果有批次信息，也加入查询条件
  if (record.batch) {
    query.batch = record.batch
  }

  const existing = await db.collection('admission_scores')
    .where(query)
    .limit(1)
    .get()

  const data = {
    year: record.year,
    province: record.province,
    university: universityName,
    major: record.major,
    subjectRequirement: record.subjectRequirement || '',
    batch: record.batch || '',
    minScore: record.minScore || 0,
    minRank: record.minRank || 0,
    dataSource: record.dataSource || '百度高考',
    updateTime: record.updateTime,
    isComplete: record.minRank > 0,
    lastFetchTime: db.serverDate()
  }

  if (existing.data.length === 0) {
    // 不存在，插入新记录
    await db.collection('admission_scores').add({ data })
  } else {
    // 已存在，更新记录
    await db.collection('admission_scores')
      .doc(existing.data[0]._id)
      .update({ data })
  }
}

/**
 * 检查抓取进度
 */
async function checkFetchProgress() {
  try {
    const totalResult = await db.collection('university_list').count()
    const total = totalResult.total

    const completedResult = await db.collection('university_list')
      .where({ fetchComplete: true })
      .count()
    const completed = completedResult.total

    const scoresResult = await db.collection('admission_scores').count()
    const totalScores = scoresResult.total

    // 获取各省份数据量
    const provinceStats = await db.collection('admission_scores')
      .aggregate()
      .group({ _id: '$province', count: $.sum(1) })
      .sort({ count: -1 })
      .limit(50)
      .end()

    return {
      code: 0,
      message: '获取进度成功',
      data: {
        totalUniversities: total,
        completedUniversities: completed,
        pendingUniversities: total - completed,
        totalScores: totalScores,
        progress: total > 0 ? Math.round((completed / total) * 100) : 0,
        provinceStats: provinceStats.list
      }
    }
  } catch (err) {
    console.error('[fetchSchoolScores] 检查进度失败:', err)
    return { code: -1, message: '检查进度失败', error: err.message }
  }
}