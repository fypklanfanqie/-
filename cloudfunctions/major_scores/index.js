// 云函数入口文件 - major_scores
// 专业分数线数据管理云函数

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
        return await queryMajorScores(event)
      case 'getUniversities':
        return await getUniversities(event)
      case 'getMajors':
        return await getMajors(event)
      case 'getYears':
        return await getYears(event)
      case 'getStats':
        return await getStats(event)
      case 'importData':
        return await importData(event)
      case 'batchImport':
        return await batchImport(event)
      default:
        return {
          code: -1,
          message: '未知操作类型'
        }
    }
  } catch (err) {
    console.error('[major_scores] 云函数执行错误:', err)
    return {
      code: -1,
      message: '服务器内部错误',
      error: err.message
    }
  }
}

/**
 * 查询专业分数线数据
 * @param {Object} event - 查询参数
 * @param {string} event.province - 省份（必填）
 * @param {number} [event.year] - 年份（可选）
 * @param {string} [event.university] - 院校名称（可选）
 * @param {string} [event.major] - 专业名称（可选）
 * @param {string} [event.batch] - 批次（可选）
 * @param {number} [event.minScore] - 最低分数下限（可选）
 * @param {number} [event.maxScore] - 最低分数上限（可选）
 * @param {number} [event.page] - 页码（默认1）
 * @param {number} [event.pageSize] - 每页数量（默认50）
 * @param {string} [event.sortBy] - 排序字段（可选：minScore/minRank）
 * @param {string} [event.sortOrder] - 排序方式（可选：asc/desc）
 */
async function queryMajorScores(event) {
  const {
    province,
    year,
    university,
    major,
    subjectRequirement,
    batch,
    minScore,
    maxScore,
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
    query.subjectRequirement = db.RegExp({
      regexp: subjectRequirement,
      options: 'i'
    })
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

  try {
    // 计算总数
    const countResult = await db.collection('major_admission_scores')
      .where(query)
      .count()

    const total = countResult.total

    // 查询数据
    const skip = (page - 1) * pageSize
    let queryBuilder = db.collection('major_admission_scores')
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
    console.error('[major_scores] 查询专业分数线失败:', err)
    return {
      code: -1,
      message: '查询失败',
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

    const result = await db.collection('major_admission_scores')
      .aggregate()
      .match(query)
      .group({
        _id: '$university'
      })
      .sort({
        _id: 1
      })
      .limit(1000)
      .end()

    const universities = result.list.map(item => item._id)

    return {
      code: 0,
      message: '获取院校列表成功',
      data: universities
    }
  } catch (err) {
    console.error('[major_scores] 获取院校列表失败:', err)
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

    const result = await db.collection('major_admission_scores')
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
    console.error('[major_scores] 获取专业列表失败:', err)
    return {
      code: -1,
      message: '获取专业列表失败',
      error: err.message
    }
  }
}

/**
 * 获取可用的年份列表
 */
async function getYears(event) {
  try {
    const result = await db.collection('major_admission_scores')
      .aggregate()
      .group({
        _id: '$year'
      })
      .sort({
        _id: -1
      })
      .end()

    const years = result.list.map(item => item._id)

    return {
      code: 0,
      message: '获取年份列表成功',
      data: years
    }
  } catch (err) {
    console.error('[major_scores] 获取年份列表失败:', err)
    return {
      code: -1,
      message: '获取年份列表失败',
      error: err.message
    }
  }
}

/**
 * 获取数据统计信息
 */
async function getStats(event) {
  try {
    const [countResult, yearStats, provinceStats] = await Promise.all([
      db.collection('major_admission_scores').count(),
      db.collection('major_admission_scores')
        .aggregate()
        .group({ _id: '$year', count: $.sum(1) })
        .sort({ _id: -1 })
        .end(),
      db.collection('major_admission_scores')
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
    console.error('[major_scores] 获取统计信息失败:', err)
    return {
      code: -1,
      message: '获取统计信息失败',
      error: err.message
    }
  }
}

/**
 * 导入单条数据
 * @param {Object} event.data - 要导入的数据对象
 */
async function importData(event) {
  const { data } = event

  if (!data || !data.university || !data.major || !data.province || !data.year) {
    return {
      code: -1,
      message: '数据格式错误，缺少必要字段'
    }
  }

  try {
    // 检查是否已存在相同记录
    const existing = await db.collection('major_admission_scores')
      .where({
        university: data.university,
        major: data.major,
        province: data.province,
        year: data.year
      })
      .get()

    if (existing.data.length > 0) {
      // 更新现有记录
      await db.collection('major_admission_scores')
        .doc(existing.data[0]._id)
        .update({
          data: {
            ...data,
            updatedAt: db.serverDate()
          }
        })
    } else {
      // 创建新记录
      await db.collection('major_admission_scores')
        .add({
          data: {
            ...data,
            createdAt: db.serverDate(),
            updatedAt: db.serverDate()
          }
        })
    }

    return {
      code: 0,
      message: '导入成功'
    }
  } catch (err) {
    console.error('[major_scores] 导入数据失败:', err)
    return {
      code: -1,
      message: '导入失败',
      error: err.message
    }
  }
}

/**
 * 批量导入数据
 * @param {Array} event.dataList - 要导入的数据数组
 */
async function batchImport(event) {
  const { dataList } = event

  if (!Array.isArray(dataList) || dataList.length === 0) {
    return {
      code: -1,
      message: '数据格式错误，需要非空数组'
    }
  }

  const results = {
    success: 0,
    failed: 0,
    errors: []
  }

  // 分批处理，每批最多100条
  const BATCH_SIZE = 100
  for (let i = 0; i < dataList.length; i += BATCH_SIZE) {
    const batch = dataList.slice(i, i + BATCH_SIZE)
    
    try {
      // 使用批量操作
      const operations = batch.map(data => {
        return db.collection('major_admission_scores')
          .where({
            university: data.university,
            major: data.major,
            province: data.province,
            year: data.year
          })
          .get()
          .then(existing => {
            if (existing.data.length > 0) {
              return db.collection('major_admission_scores')
                .doc(existing.data[0]._id)
                .update({
                  data: {
                    ...data,
                    updatedAt: db.serverDate()
                  }
                })
            } else {
              return db.collection('major_admission_scores')
                .add({
                  data: {
                    ...data,
                    createdAt: db.serverDate(),
                    updatedAt: db.serverDate()
                  }
                })
            }
          })
      })

      await Promise.all(operations)
      results.success += batch.length
    } catch (err) {
      results.failed += batch.length
      results.errors.push(`批次 ${Math.floor(i / BATCH_SIZE) + 1} 失败: ${err.message}`)
    }
  }

  return {
    code: 0,
    message: `批量导入完成，成功 ${results.success} 条，失败 ${results.failed} 条`,
    data: results
  }
}