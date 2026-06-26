// 云函数入口文件 - admission
// 高考录取数据查询云函数

const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command
const $ = db.command.aggregate

// 云函数入口函数
exports.main = async (event, context) => {
  const { action } = event

  try {
    switch (action) {
      case 'query':
        return await queryAdmissionScores(event)
      case 'getProvinces':
        return await getProvinces(event)
      case 'getUniversities':
        return await getUniversities(event)
      case 'getMajors':
        return await getMajors(event)
      case 'getStats':
        return await getStats(event)
      case 'getUniversityRankData':
        return await getUniversityRankData(event)
      default:
        return {
          code: -1,
          message: '未知操作类型'
        }
    }
  } catch (err) {
    console.error('[admission] 云函数执行错误:', err)
    return {
      code: -1,
      message: '服务器内部错误',
      error: err.message
    }
  }
}

/**
 * 查询录取数据
 * @param {Object} event - 查询参数
 * @param {string} event.province - 省份（必填）
 * @param {number} [event.year] - 年份（可选，2023/2024/2025）
 * @param {string} [event.university] - 院校名称（可选）
 * @param {string} [event.major] - 专业名称（可选）
 * @param {string} [event.subjectRequirement] - 选科要求（可选）
 * @param {string} [event.batch] - 批次（可选）
 * @param {number} [event.minScore] - 最低分数下限（可选）
 * @param {number} [event.maxScore] - 最低分数上限（可选）
 * @param {number} [event.minRank] - 最低位次下限（可选）
 * @param {number} [event.maxRank] - 最高位次上限（可选）
 * @param {number} [event.page] - 页码（默认1）
 * @param {number} [event.pageSize] - 每页数量（默认50）
 * @param {string} [event.sortBy] - 排序字段（可选：minScore/minRank）
 * @param {string} [event.sortOrder] - 排序方式（可选：asc/desc）
 */
async function queryAdmissionScores(event) {
  const {
    province,
    year,
    university,
    major,
    subjectRequirement,
    batch,
    minScore,
    maxScore,
    minRank,
    maxRank,
    page = 1,
pageSize = 50,
    sortBy = 'minScore',
    sortOrder = 'asc'
  } = event

  // 参数校验
  if (!province) {
    return {
      code: -1,
      message: '省份参数必填'
    }
  }

  // 构建查询条件
  const query = {
    province: province
  }

  // 年份筛选
  if (year) {
    query.year = year
  }

  // 院校筛选（支持模糊查询）
  if (university) {
    query.university = db.RegExp({
      regexp: university,
      options: 'i'
    })
  }

  // 专业筛选（支持模糊查询）
  if (major) {
    query.major = db.RegExp({
      regexp: major,
      options: 'i'
    })
  }

  // 选科要求筛选
  if (subjectRequirement) {
    query.subjectRequirement = subjectRequirement
  }

  // 批次筛选
  if (batch) {
    query.batch = batch
  }

  // 分数范围筛选
  if (minScore !== undefined || maxScore !== undefined) {
    const conditions = []
    if (minScore !== undefined) conditions.push(_.gte(minScore))
    if (maxScore !== undefined) conditions.push(_.lte(maxScore))
    query.minScore = _.and(conditions)
  }

  // 位次范围筛选
  if (minRank !== undefined || maxRank !== undefined) {
    const conditions = []
    if (minRank !== undefined) conditions.push(_.gte(minRank))
    if (maxRank !== undefined) conditions.push(_.lte(maxRank))
    query.minRank = _.and(conditions)
  }

  try {
    // 计算总数
    const countResult = await db.collection('admission_scores')
      .where(query)
      .count()

    const total = countResult.total

    // 查询数据
    const skip = (page - 1) * pageSize
    let queryBuilder = db.collection('admission_scores')
      .where(query)
      .skip(skip)
      .limit(pageSize)

    // 排序
    if (sortBy === 'minScore') {
      queryBuilder = sortOrder === 'asc' 
        ? queryBuilder.orderBy('minScore', 'asc')
        : queryBuilder.orderBy('minScore', 'desc')
    } else if (sortBy === 'minRank') {
      queryBuilder = sortOrder === 'asc'
        ? queryBuilder.orderBy('minRank', 'asc')
        : queryBuilder.orderBy('minRank', 'desc')
    }

    const result = await queryBuilder.get()

    return {
      code: 0,
      message: '查询成功',
      data: {
        list: result.data,
        total: total,
        page: page,
pageSize: pageSize,
        totalPages: Math.ceil(total / pageSize)
      }
    }
  } catch (err) {
    console.error('[admission] 查询录取数据失败:', err)
    return {
      code: -1,
      message: '查询失败',
      error: err.message
    }
  }
}

/**
 * 获取所有省份列表
 */
async function getProvinces(event) {
  try {
    // 使用聚合查询获取去重的省份列表
    const result = await db.collection('admission_scores')
      .aggregate()
      .group({
        _id: '$province'
      })
      .sort({
        _id: 1
      })
      .limit(50)
      .end()

    const provinces = result.list.map(item => item._id)

    return {
      code: 0,
      message: '获取省份列表成功',
      data: provinces
    }
  } catch (err) {
    console.error('[admission] 获取省份列表失败:', err)
    return {
      code: -1,
      message: '获取省份列表失败',
      error: err.message
    }
  }
}

/**
 * 获取指定省份的院校列表
 * @param {string} event.province - 省份
 * @param {number} [event.year] - 年份
 */
async function getUniversities(event) {
  const { province, year } = event

  if (!province) {
    return {
      code: -1,
      message: '省份参数必填'
    }
  }

  try {
    const query = { province: province }
    if (year) {
      query.year = year
    }

    const result = await db.collection('admission_scores')
      .aggregate()
      .match(query)
      .group({
        _id: '$university'
      })
      .sort({
        _id: 1
      })
      .limit(500)
      .end()

    const universities = result.list.map(item => item._id)

    return {
      code: 0,
      message: '获取院校列表成功',
      data: universities
    }
  } catch (err) {
    console.error('[admission] 获取院校列表失败:', err)
    return {
      code: -1,
      message: '获取院校列表失败',
      error: err.message
    }
  }
}

/**
 * 获取指定院校的专业列表
 * @param {string} event.province - 省份
 * @param {string} event.university - 院校名称
 * @param {number} [event.year] - 年份
 */
async function getMajors(event) {
  const { province, university, year } = event

  if (!province || !university) {
    return {
      code: -1,
      message: '省份和院校参数必填'
    }
  }

  try {
    const query = {
      province: province,
      university: university
    }
    if (year) {
      query.year = year
    }

    const result = await db.collection('admission_scores')
      .aggregate()
      .match(query)
      .group({
        _id: '$major',
        minScore: $.min('$minScore'),
        minRank: $.min('$minRank')
      })
      .sort({
        minScore: -1
      })
      .limit(500)
      .end()

    const majors = result.list.map(item => ({
      name: item._id,
      minScore: item.minScore,
      minRank: item.minRank
    }))

    return {
      code: 0,
      message: '获取专业列表成功',
      data: majors
    }
  } catch (err) {
    console.error('[admission] 获取专业列表失败:', err)
    return {
      code: -1,
      message: '获取专业列表失败',
      error: err.message
    }
  }
}

/**
 * 获取数据统计信息
 * 优化：3个查询并行执行，减少总耗时
 */
async function getStats(event) {
  try {
    // 并行执行3个查询，减少总耗时
    const [countResult, yearStats, provinceStats] = await Promise.all([
      db.collection('admission_scores').count(),
      db.collection('admission_scores')
        .aggregate()
        .group({ _id: '$year', count: $.sum(1) })
        .sort({ _id: -1 })
        .limit(10)
        .end(),
      db.collection('admission_scores')
        .aggregate()
        .group({ _id: '$province', count: $.sum(1) })
        .sort({ count: -1 })
        .limit(50)
        .end()
    ])

    return {
      code: 0,
      message: '获取统计信息成功',
      data: {
        total: countResult.total,
        yearStats: yearStats.list,
        provinceStats: provinceStats.list
      }
    }
  } catch (err) {
    console.error('[admission] 获取统计信息失败:', err)
    return {
      code: -1,
      message: '获取统计信息失败',
      error: err.message
    }
  }
}

/**
 * 获取所有院校的省排名和省位次数据（动态API）
 * 优化版：使用分页聚合避免单次查询数据量过大导致超时
 * 
 * 重要约束：
 * - 查询条件 major: '院校整体录取' 必须与数据库中的标记完全一致
 * - 如果数据库中没有此标记的数据，查询将返回空结果
 * - 确保导入数据时使用一致的标记格式
 * 
 * @returns {Object} { universityName: { min_ranks: { year: rank }, province_ranks: { province: rank } } }
 */
async function getUniversityRankData(event) {
  try {
    console.log('[admission] 开始获取院校省排名和位次数据...')

    // 使用分页方式获取所有聚合记录，避免 .limit(1000) 截断数据
    const PAGE_SIZE = 500
    let allRecords = []
    let skip = 0
    let hasMore = true

    // 注意：此处查询条件 major: '院校整体录取' 必须与数据库中的标记完全一致
    // 如果查询结果为空，请检查数据库中的 major 字段值是否为 '院校整体录取'
    const MAJOR_MARK = '院校整体录取'

    while (hasMore) {
      const result = await db.collection('admission_scores')
        .aggregate()
        .match({
          major: MAJOR_MARK,
          minRank: _.gt(0)
        })
        .group({
          _id: {
            university: '$university',
            province: '$province',
            year: '$year'
          },
          minRank: $.min('$minRank')
        })
        .skip(skip)
        .limit(PAGE_SIZE)
        .end()

      allRecords = allRecords.concat(result.list)
      skip += PAGE_SIZE
      hasMore = result.list.length === PAGE_SIZE

      console.log(`[admission] 已获取 ${allRecords.length} 条聚合记录...`)
    }

    // 如果没有找到数据，记录警告日志
    if (allRecords.length === 0) {
      console.warn(`[admission] 警告：未找到 major='${MAJOR_MARK}' 的数据，请检查数据库中的标记格式`)
    }

    console.log(`[admission] 共获取 ${allRecords.length} 条聚合记录`)

    // 使用 Map 提高查询效率
    const universityData = new Map()

    for (const item of allRecords) {
      const { university, province, year } = item._id
      const minRank = item.minRank

      if (!universityData.has(university)) {
        universityData.set(university, {
          min_ranks: {},
          province_data: {}
        })
      }

      const uniData = universityData.get(university)

      // 记录每个年份的最低位次（跨所有省份取最小值）
      if (!uniData.min_ranks[year] || minRank < uniData.min_ranks[year]) {
        uniData.min_ranks[year] = minRank
      }

      // 记录每个省份每个年份的最低位次
      if (!uniData.province_data[province]) {
        uniData.province_data[province] = {}
      }
      uniData.province_data[province][year] = minRank
    }

    // 按省份分组计算排名（使用更高效的算法）
    const provinceUniversities = new Map() // province -> [{name, rank}]

    for (const [uniName, uniData] of universityData) {
      for (const [province, yearRanks] of Object.entries(uniData.province_data)) {
        // 取最新年份的位次
        const years = Object.keys(yearRanks).map(Number).sort((a, b) => b - a)
        const latestRank = yearRanks[years[0]]

        if (!provinceUniversities.has(province)) {
          provinceUniversities.set(province, [])
        }
        provinceUniversities.get(province).push({ name: uniName, rank: latestRank })
      }
    }

    // 为每个省份排序并分配排名
    const provinceRanksByUniversity = {}

    for (const [province, unis] of provinceUniversities) {
      // 按位次升序排序
      unis.sort((a, b) => a.rank - b.rank)

      // 分配排名（密集排名，相同位次相同排名）
      let currentRank = 1
      for (let i = 0; i < unis.length; i++) {
        if (i > 0 && unis[i].rank !== unis[i - 1].rank) {
          currentRank = i + 1
        }
        const uniName = unis[i].name

        if (!provinceRanksByUniversity[uniName]) {
          provinceRanksByUniversity[uniName] = {}
        }
        provinceRanksByUniversity[uniName][province] = currentRank
      }
    }

    // 组装最终结果
    const finalResult = {}
    for (const [uniName, uniData] of universityData) {
      finalResult[uniName] = {
        min_ranks: uniData.min_ranks,
        province_ranks: provinceRanksByUniversity[uniName] || {}
      }
    }

    console.log(`[admission] 处理完成，共 ${Object.keys(finalResult).length} 所院校`)

    return {
      code: 0,
      message: '获取院校排名数据成功',
      data: finalResult
    }
  } catch (err) {
    console.error('[admission] 获取院校排名数据失败:', err)
    return {
      code: -1,
      message: '获取院校排名数据失败',
      error: err.message
    }
  }
}