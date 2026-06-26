// utils/supabase.js - Supabase 客户端封装

let supabase = null

/**
 * 延迟初始化 Supabase 客户端（避免模块顶层调用 getApp() 时 App 尚未初始化）
 */
function _initSupabase() {
  if (supabase) return

  const app = getApp()
  if (!app || !app.CONFIG) {
    console.warn('[Supabase] App 尚未初始化，使用本地数据模式')
    _initMockSupabase()
    return
  }

  const { SUPABASE_URL, SUPABASE_ANON_KEY } = app.CONFIG

  // 如果配置为空，直接使用本地数据模式
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.log('[Supabase] 配置为空，使用本地数据模式')
    _initMockSupabase()
    return
  }

  try {
    // 注意：需要下载 supabase-wechat-stable 到 lib/ 目录
    // 小程序中使用：npm install supabase-wechat-stable，然后将 min.js 放置到 lib/ 下
    const { createClient } = require('../lib/supabase.min.js')
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    console.log('[Supabase] 客户端初始化成功')
  } catch (e) {
    console.warn('[Supabase] SDK 未安装（lib/supabase.min.js 缺失），将使用本地数据模式。')
    _initMockSupabase()
  }
}

/**
 * 初始化模拟 Supabase 客户端（支持链式调用）
 */
function _initMockSupabase() {
  // 创建支持链式调用的 mock 查询构建器
  const createChainablePromise = () => {
    const promise = Promise.resolve({ data: [], error: null })
    // 为 Promise 实例添加链式方法，使其兼容 Supabase 的查询构建器 API
    promise.eq = () => promise
    promise.neq = () => promise
    promise.gt = () => promise
    promise.gte = () => promise
    promise.lt = () => promise
    promise.lte = () => promise
    promise.in = () => promise
    promise.order = () => promise
    promise.range = () => promise
    promise.limit = () => promise
    promise.select = () => promise
    promise.single = () => Promise.resolve({ data: null, error: null })
    return promise
  }

  supabase = {
    from: () => ({
      select: () => createChainablePromise(),
      insert: () => ({ select: () => Promise.resolve({ data: null, error: null }) }),
      update: () => {
        const chain = {
          eq: () => Promise.resolve({ data: null, error: null }),
        }
        chain.select = () => chain
        return chain
      },
      delete: () => ({ eq: () => Promise.resolve({ data: null, error: null }) }),
    }),
    auth: {
      signInWithPassword: () => Promise.resolve({ data: null, error: new Error('Supabase 未配置') }),
      signUp: () => Promise.resolve({ data: null, error: new Error('Supabase 未配置') }),
      resetPasswordForEmail: () => Promise.resolve({ data: null, error: new Error('Supabase 未配置') }),
      signOut: () => Promise.resolve({ error: null }),
      getSession: () => Promise.resolve({ data: { session: null } }),
    },
    functions: {
      invoke: () => Promise.resolve({ data: null, error: new Error('Supabase 未配置') }),
    },
  }
}

// 首次调用时初始化
_initSupabase()

// ========== 数据查询相关 ==========

/**
 * 通用查询方法
 */
async function query(table, options = {}) {
  const {
    select: selectFields = '*',
    eq,
    range,
    order,
    ascending = false
  } = options

  let queryBuilder = supabase.from(table).select(selectFields)

  if (eq) {
    for (const [column, value] of Object.entries(eq)) {
      queryBuilder = queryBuilder.eq(column, value)
    }
  }

  if (order) {
    queryBuilder = queryBuilder.order(order, { ascending })
  }

  if (range) {
    queryBuilder = queryBuilder.range(range.from, range.to)
  }

  const { data, error } = await queryBuilder

  if (error) {
    console.error('[Supabase] 查询 ' + table + ' 失败:', error)
    throw error
  }

  return data
}

/**
 * 通用插入方法
 */
async function insert(table, records) {
  const { data, error } = await supabase
    .from(table)
    .insert(records)
    .select()

  if (error) {
    console.error('[Supabase] 插入 ' + table + ' 失败:', error)
    throw error
  }

  return data
}

/**
 * 通用更新方法
 */
async function update(table, updates, eqConditions) {
  let queryBuilder = supabase.from(table).update({
    ...updates,
    updated_at: new Date().toISOString()
  })

  for (const [column, value] of Object.entries(eqConditions)) {
    queryBuilder = queryBuilder.eq(column, value)
  }

  const { data, error } = await queryBuilder.select()

  if (error) {
    console.error('[Supabase] 更新 ' + table + ' 失败:', error)
    throw error
  }

  return data
}

// ========== 导出 ==========

module.exports = {
  get supabase() { return supabase },
  query,
  insert,
  update
}
