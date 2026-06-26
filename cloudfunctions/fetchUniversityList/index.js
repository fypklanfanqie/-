// 云函数入口文件 - fetchUniversityList
// 从百度高考API获取全国本科院校列表
// 数据来源：https://gaokao.baidu.com/gk/gkschool/list

const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 百度高考API - 院校列表
const BAIDU_SCHOOL_LIST_API = 'https://gaokao.baidu.com/gk/gkschool/list'

// 请求配置，模拟浏览器访问
const REQUEST_CONFIG = {
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    'Accept-Encoding': 'gzip, deflate',
    'Connection': 'keep-alive',
    'Referer': 'https://gaokao.baidu.com/',
  },
  timeout: 30000 // 30秒超时
}

// 请求间隔（毫秒），防止被封
const REQUEST_DELAY = 3000

/**
 * 延迟函数
 * @param {number} ms - 延迟毫秒数
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 云函数入口函数
 * @param {Object} event - 事件参数
 * @param {string} [event.action] - 操作类型：'fetch'（获取列表）、'getCount'（获取数量）
 * @param {number} [event.startPage] - 起始页码（默认0）
 * @param {number} [event.maxPages] - 最大抓取页数（默认50，用于分批处理）
 */
exports.main = async (event, context) => {
  const { action = 'fetch', startPage = 0, maxPages = 50 } = event

  try {
    switch (action) {
      case 'fetch':
        return await fetchUniversityList(startPage, maxPages)
      case 'getCount':
        return await getUniversityCount()
      default:
        return {
          code: -1,
          message: '未知操作类型'
        }
    }
  } catch (err) {
    console.error('[fetchUniversityList] 云函数执行错误:', err)
    return {
      code: -1,
      message: '服务器内部错误',
      error: err.message
    }
  }
}

/**
 * 获取全国本科院校列表
 * @param {number} startPage - 起始页码
 * @param {number} maxPages - 最大抓取页数
 */
async function fetchUniversityList(startPage, maxPages) {
  console.log(`[fetchUniversityList] 开始抓取院校列表，起始页: ${startPage}, 最大页数: ${maxPages}`)
  
  let currentPage = startPage
  let totalFetched = 0
  let hasMore = true
  const errors = []
  
  // 每页数量（百度高考API默认每页20条）
  const pageSize = 20

  while (hasMore && currentPage < startPage + maxPages) {
    try {
      console.log(`[fetchUniversityList] 正在抓取第 ${currentPage + 1} 页...`)
      
      // 构建百度高考API请求参数
      const params = {
        rn: pageSize,
        pn: currentPage * pageSize
      }
      
      // 发送请求
      const response = await axios.get(BAIDU_SCHOOL_LIST_API, {
        ...REQUEST_CONFIG,
        params: params
      })
      
      const data = response.data
      
      // 检查响应状态
      if (!data || !data.data || !data.data.tRow) {
        console.log('[fetchUniversityList] 没有更多数据，抓取完成')
        hasMore = false
        break
      }
      
      // 解析院校列表
      const universities = parseBaiduUniversityList(data.data.tRow)
      
      if (universities.length === 0) {
        console.log('[fetchUniversityList] 没有更多数据，抓取完成')
        hasMore = false
        break
      }
      
      // 保存到数据库
      const savedCount = await saveUniversities(universities)
      totalFetched += savedCount
      
      console.log(`[fetchUniversityList] 第 ${currentPage + 1} 页完成，抓取 ${universities.length} 所院校，保存 ${savedCount} 条新记录`)
      
      // 检查是否还有下一页
      if (universities.length < pageSize) {
        console.log('[fetchUniversityList] 已到达最后一页')
        hasMore = false
      }
      
      currentPage++
      
      // 请求间隔，防止被封
      if (hasMore) {
        await delay(REQUEST_DELAY)
      }
      
    } catch (err) {
      console.error(`[fetchUniversityList] 抓取第 ${currentPage + 1} 页失败:`, err.message)
      errors.push({
        page: currentPage + 1,
        error: err.message
      })
      
      // 如果是网络错误，等待更长时间后重试
      if (err.code === 'ECONNABORTED' || err.code === 'ENOTFOUND') {
        await delay(5000)
        continue
      }
      
      // 其他错误，跳过当前页
      currentPage++
    }
  }
  
  return {
    code: 0,
    message: '院校列表抓取完成',
    data: {
      totalFetched: totalFetched,
      pagesProcessed: currentPage - startPage,
      errors: errors.length > 0 ? errors : undefined
    }
  }
}

/**
 * 解析百度高考API返回的院校列表
 * @param {Array} tRow - API返回的院校数据数组
 * @returns {Array} 院校列表数组
 */
function parseBaiduUniversityList(tRow) {
  const universities = []
  
  for (let i = 0; i < tRow.length; i++) {
    try {
      const item = tRow[i]
      
      // 提取院校信息
      const name = item.college_name || ''
      const schoolId = item.school_id || `baidu_${i}`
      const province = item.province || ''
      const city = item.city || ''
      const schoolType = item.school_type || ''
      const nature = item.nature || ''
      const tags = item.tag || []
      
      // 只添加有效的院校记录
      if (name && name.length > 1) {
        universities.push({
          name: name,
          schoolId: schoolId,
          province: province,
          city: city,
          schoolType: schoolType,
          nature: nature,
          tags: tags,
          source: '百度高考'
        })
      }
    } catch (err) {
      console.error('[fetchUniversityList] 解析单个院校记录失败:', err.message)
    }
  }
  
  return universities
}

// 注意：使用百度高考API后，不再需要检查HTML分页
// 分页逻辑通过API参数 pn 和 rn 控制

/**
 * 保存院校列表到数据库
 * @param {Array} universities - 院校列表
 * @returns {number} 成功保存的数量
 */
async function saveUniversities(universities) {
  let savedCount = 0
  
  for (const university of universities) {
    try {
      // 检查是否已存在（通过name匹配）
      const existing = await db.collection('university_list')
        .where({
          name: university.name
        })
        .get()
      
      const data = {
        name: university.name,
        schoolId: university.schoolId,
        province: university.province || '',
        city: university.city || '',
        schoolType: university.schoolType || '',
        nature: university.nature || '',
        tags: university.tags || [],
        source: university.source || '百度高考',
        updatedAt: db.serverDate()
      }
      
      if (existing.data.length === 0) {
        // 不存在，插入新记录
        await db.collection('university_list').add({
          data: {
            ...data,
            fetchComplete: false,
            lastFetchTime: null,
            createdAt: db.serverDate()
          }
        })
        savedCount++
      } else {
        // 已存在，更新记录（保留fetchComplete状态）
        await db.collection('university_list')
          .doc(existing.data[0]._id)
          .update({
            data: data
          })
      }
    } catch (err) {
      console.error(`[fetchUniversityList] 保存院校 "${university.name}" 失败:`, err.message)
    }
  }
  
  return savedCount
}

/**
 * 获取已抓取的院校数量
 */
async function getUniversityCount() {
  try {
    const countResult = await db.collection('university_list').count()
    
    return {
      code: 0,
      message: '获取院校数量成功',
      data: {
        total: countResult.total
      }
    }
  } catch (err) {
    console.error('[fetchUniversityList] 获取院校数量失败:', err)
    return {
      code: -1,
      message: '获取院校数量失败',
      error: err.message
    }
  }
}