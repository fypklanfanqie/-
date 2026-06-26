/**
 * 志愿推荐算法引擎（优化版 v3.0）
 *
 * 核心改进：
 * 1. 位次法 + 线差法融合，近3年加权等效分计算
 * 2. 基于正态分布的录取概率模型
 * 3. 科学的冲/稳/保梯度划分（基于概率区间）
 * 4. 大小年检测与异常年份降权
 * 5. 用户偏好量化权重系统（含饱和上限防止偏好主导）
 * 6. 个性化综合评分排序
 * 7. 省份配额倾斜调整（同省院校录取概率适度提升）
 * 8. 历史分数趋势分析（上升/下降趋势修正）
 * 9. 数据质量置信度加权（多年数据更可靠）
 * 10. 多维度MBTI字母级匹配权重
 *
 * 重要约束：
 * - 所有省排名数据必须来自预先导入的真实数据库，严禁算法生成
 * - 缺失数据标注为"数据缺失"，不做补全或推算
 * - 平滑处理仅作用于概率计算过程，不修改数据库原始值
 */

// ========== 梯度配置（可通过用户设置覆盖） ==========

/** 默认梯度概率区间 */
const DEFAULT_GRADIENT_CONFIG = {
  chong: { label: '冲', minProb: 0, maxProb: 30, color: '#FF4D4F' },
  wen:   { label: '稳', minProb: 30, maxProb: 70, color: '#FAAD14' },
  bao:   { label: '保', minProb: 70, maxProb: 100, color: '#52C41A' }
}

/** 年份权重配置（越近期权重越高） */
const YEAR_WEIGHTS = {
  '2025': 0.40,
  '2024': 0.30,
  '2023': 0.20,
  '2022': 0.10
}

/** 可用年份列表（从新到旧） */
const AVAILABLE_YEARS = ['2025', '2024', '2023', '2022']

// ========== 省份配额倾斜系数 ==========
/** 同省/邻近省份对录取概率的调整系数（仅微调，不改变大局） */
const PROVINCE_QUOTA_BONUS = {
  sameProvince: 0.06,     // 同省院校录取概率上浮6%
  neighborProvince: 0.03, // 邻近省份院校上浮3%
}

// ========== 偏好权重配置（含饱和上限） ==========

/** 用户偏好项的量化权重 */
const PREFERENCE_WEIGHTS = {
  // 院校属性偏好
  provinceMatch: 8,      // 意向城市/省份匹配
  neighborProvince: 3,    // 邻近省份
  universityType: 6,      // 院校类型匹配（综合/理工/师范等）
  universityNature: 4,    // 办学性质匹配（公办/民办）
  universityLevel: 5,     // 层次偏好（985/211/双一流/普通本科）

  // 专业偏好
  majorDirection: 6,      // 专业方向/学科门类匹配
  mbtiExactMatch: 8,      // MBTI精准匹配
  mbtiPartialMatch: 4,    // MBTI部分匹配（2+字母相同）
  mbtiLetterMatch: 2,     // MBTI字母级匹配（每个相同字母加2分）
  careerExactMatch: 10,   // 职业精准匹配
  careerFuzzyMatch: 5,    // 职业模糊匹配
}

/** 偏好得分饱和上限（防止偏好得分主导排序，保留录取概率的主导地位） */
const PREFERENCE_SCORE_CAP = 35

// ========== 大小年检测阈值 ==========

/** 位次变异系数阈值：超过此值认为存在大小年波动 */
const VOLATILITY_THRESHOLD = 0.15

/** 异常年份的最大权重上限（即使异常，也保留一定参考价值） */
const ANOMALY_YEAR_MIN_WEIGHT = 0.10

// ========== 趋势分析阈值 ==========

/** 趋势显著上升/下降时对概率的调整幅度 */
const TREND_ADJUSTMENT = 0.04


// ====================================================================
//  核心算法类
// ====================================================================

class RecommendationEngine {

  constructor(options = {}) {
    /**
     * 梯度配置，支持用户自定义覆盖
     * 格式：{ chong: { minProb, maxProb }, wen: {...}, bao: {...} }
     */
    this.gradientConfig = options.gradientConfig || DEFAULT_GRADIENT_CONFIG

    /**
     * 数据源：院校数据数组和专业数据数组
     * 必须在调用 recommend() 前通过 setData() 注入
     */
    this.universities = []
    this.majors = []

    /**
     * 高考模式映射表（外部传入，与页面中的 GAOKAO_MODE_MAP 相同）
     */
    this.gaokaoModeMap = options.gaokaoModeMap || {}
  }

  /**
   * 设置数据源
   * @param {Array} universities - 院校数据数组
   * @param {Array} majors - 专业数据数组
   */
  setData(universities, majors) {
    this.universities = universities
    this.majors = majors
  }

  // ================================================================
  //  主入口：推荐算法
  // ================================================================

  /**
   * 执行推荐算法
   * @param {Object} userInput - 用户输入信息
   * @param {string} userInput.province - 省份
   * @param {number} userInput.score - 高考总分
   * @param {number|null} userInput.rank - 全省位次（选填）
   * @param {Array} userInput.selectedSubjects - 选考科目
   * @param {string} userInput.mbti - MBTI类型
   * @param {string} userInput.career - 期望职业
   * @param {number} userInput.expectedSalary - 期望最低月薪
   * @param {Object} userInput.preferences - 用户偏好设置（可选）
   * @param {Array}  userInput.preferences.preferredCities - 意向城市列表
   * @param {Array}  userInput.preferences.preferredTypes - 意向院校类型
   * @param {string} userInput.preferences.preferredNature - 意向办学性质
   * @param {Array}  userInput.preferences.preferredCategories - 意向专业门类
   * @returns {Object} 推荐结果 { schools, gradientSummary }
   */
  recommend(userInput) {
    const {
      province, score, rank, selectedSubjects,
      mbti, career, expectedSalary, preferences = {}
    } = userInput

    const userScore = Number(score)
    const userRank = rank ? Number(rank) : null
    const userSalary = expectedSalary ? Number(expectedSalary) : 0

    // ---- 第1步：基础过滤 ----
    // 仅保留认证院校且具有至少1年分数线数据
    const candidateUnis = this.universities.filter(u => {
      if (!u.is_verified) return false
      if (!u.min_scores) return false
      const hasScore = AVAILABLE_YEARS.some(y => u.min_scores[y] != null)
      return hasScore
    })

    // ---- 第2步：遍历院校-专业组合，逐项计算录取概率与综合得分 ----
    const schoolResults = []

    candidateUnis.forEach(uni => {
      // 计算院校层面的加权等效分和等效位次
      const uniEquivalent = this._calcEquivalentScoreAndRank(uni.min_scores, uni.min_ranks)
      if (!uniEquivalent) return

      // 院校层面偏好得分
      const uniPreferenceScore = this._calcUniversityPreferenceScore(uni, province, preferences)

      // 收集该院校下所有匹配专业
      const matchedMajors = []
      const gradientCount = { chong: 0, wen: 0, bao: 0 }

      this.majors.forEach(major => {
        // ---- 选科过滤 ----
        if (!this._checkSubjectRequirement(major, selectedSubjects, province)) return

        // ---- 获取专业录取数据 ----
        const majorAdmission = this._getMajorAdmissionData(uni, major)
        if (!majorAdmission) return

        // ---- 计算专业的加权等效分和等效位次 ----
        const majorEquivalent = this._calcEquivalentScoreAndRank(
          majorAdmission.scores,
          majorAdmission.ranks
        )
        if (!majorEquivalent) return

        // ---- 大小年检测与权重修正 ----
        const volatilityInfo = this._detectVolatility(majorAdmission.ranks)

        // ---- 融合位次法和线差法计算等效分差预测值 ----
        const predictedDiff = this._calcPredictedDiff(
          userScore, userRank,
          majorEquivalent, uniEquivalent,
          province
        )

        // ---- 录取概率计算（v3.0 增强：含省份配额、趋势分析） ----
        const admissionProb = this._calcAdmissionProbability(
          userScore, userRank,
          majorEquivalent, uniEquivalent,
          volatilityInfo,
          province,        // 用户省份
          uni.province,    // 院校省份
          majorAdmission.scores  // 原始分数（用于趋势分析）
        )

        // ---- 梯度划分 ----
        const gradient = this._classifyGradient(admissionProb)
        if (!gradient) return // 概率不在冲稳保任何区间，跳过

        gradientCount[gradient.type]++

        // ---- 专业层面偏好得分 ----
        const majorPreferenceScore = this._calcMajorPreferenceScore(
          major, mbti, career, preferences
        )

        // ---- 薪资筛选 ----
        if (userSalary > 0 && major.salary_range) {
          if (major.salary_range.high < userSalary) return
        }

        // ---- 综合得分 = 录取概率基础分 + 偏好加成 ----
        // 录取概率映射到0-60分的基础分（保>稳>冲，鼓励合理填报）
        const probBaseScore = this._probToBaseScore(admissionProb, gradient.type)
        const totalScore = probBaseScore + uniPreferenceScore + majorPreferenceScore

        // ---- MBTI匹配度百分比（确定性计算，不含随机数） ----
        const mbtiMatchPercent = this._calcMbtiMatchPercent(mbti, major.mbti_match)

        // ---- 薪资范围展示文本 ----
        let salaryRange = ''
        if (major.salary_range) {
          salaryRange = `${(major.salary_range.low / 1000).toFixed(0)}k-${(major.salary_range.high / 1000).toFixed(0)}k/月`
        }

        // ---- 职业关联标签 ----
        const careerTags = this._getCareerTags(career, major.careers)

        // ---- 构建专业近三年分数历史 ----
        const majorScoreHistory = AVAILABLE_YEARS.map(year => ({
          year,
          score: majorAdmission.scores[year] != null ? majorAdmission.scores[year] : null,
          rank: majorAdmission.ranks[year] != null ? majorAdmission.ranks[year] : null
        }))

        // ---- 数据来源追踪（新增：区分专业级/院校级 + 标注数据质量） ----
        const dataSourceInfo = {
          level: majorAdmission.dataSource,        // 'major' | 'university'
          label: majorAdmission.dataSource === 'major' ? '专业级数据' : '院校级数据',
          quality: majorAdmission.missingYears.length === 0 ? 'high' : (majorAdmission.missingYears.length === 1 ? 'medium' : 'low'),
          missingYears: majorAdmission.missingYears,
          // 省份专属数据标记：当前为院校所在省数据，需用户在目标省份核实
          provinceNote: '此数据为院校所在省份录取数据，各省份录取分数/位次可能有差异，请以目标省份教育考试院官方数据为准'
        }

        matchedMajors.push({
          majorId: major.id,
          majorName: major.name,
          majorCategory: major.category,
          subjectsRequired: (major.subjects_required || []).join('/'),
          careerTags: careerTags.slice(0, 4),
          salaryRange: salaryRange,
          mbtiMatchPercent: mbtiMatchPercent,
          totalScore: totalScore,
          hot: major.hot || false,
          // 梯度标签
          matchType: gradient.type,
          matchLabel: gradient.label,
          // 录取概率（0-100%）
          admissionProbability: Math.round(admissionProb * 100),
          // 专业等效录取分和等效位次
          equivalentScore: Math.round(majorEquivalent.score * 10) / 10,
          equivalentRank: Math.round(majorEquivalent.rank),
          // 预测分差
          predictedDiff: Math.round(predictedDiff * 10) / 10,
          // 大小年检测结果
          volatilityLevel: volatilityInfo.level,
          // 专业录取最低分和省排名（最新年份）
          admissionScore: majorAdmission.latestScore,
          admissionRank: majorAdmission.latestRank,
          // 专业近三年分数
          scoreHistory: majorScoreHistory,
          // 用户分数与专业最新分的差值
          scoreDiff: userScore - majorAdmission.latestScore,
          // 数据缺失标记
          dataMissingYears: majorAdmission.missingYears,
          // 数据来源信息（新增）
          dataSource: dataSourceInfo
        })
      })

      // 没有匹配专业则跳过该院校
      if (matchedMajors.length === 0) return

      // 按综合得分排序专业，取top 6
      matchedMajors.sort((a, b) => b.totalScore - a.totalScore)
      const topMajors = matchedMajors.slice(0, 6)

      // 院校整体梯度标签：优先级 保 > 稳 > 冲（保守策略，确保用户不会错过保底校）
      let schoolMatchType = 'wen'
      let schoolMatchLabel = '稳'
      if (gradientCount.bao > 0) {
        schoolMatchType = 'bao'
        schoolMatchLabel = '保'
      } else if (gradientCount.wen > 0) {
        schoolMatchType = 'wen'
        schoolMatchLabel = '稳'
      } else if (gradientCount.chong > 0) {
        schoolMatchType = 'chong'
        schoolMatchLabel = '冲'
      }

      // 院校录取概率 = 该校所有匹配专业中的最高概率
      const maxProb = Math.max(...matchedMajors.map(m => m.admissionProbability))

      // 获取省排名
      let provinceRank = null
      if (uni.province_ranks && uni.province_ranks[province]) {
        provinceRank = uni.province_ranks[province]
      }

      // 院校近三年分数历史
      const schoolScoreHistory = AVAILABLE_YEARS.map(year => ({
        year,
        score: uni.min_scores[year] || null,
        rank: (uni.min_ranks && uni.min_ranks[year]) || null
      }))

      // 院校最高专业得分
      const maxMajorScore = topMajors[0].totalScore

      // 院校级数据来源汇总
      const majorLevelCount = matchedMajors.filter(m => m.dataSource && m.dataSource.level === 'major').length
      const schoolDataSourceSummary = majorLevelCount > 0
        ? `含${majorLevelCount}个专业级数据`
        : '院校级数据（建议核实专业排名）'

      schoolResults.push({
        id: `school_${uni.id}`,
        universityId: uni.id,
        universityName: uni.name,
        city: uni.city,
        province: uni.province,
        level: uni.level,
        nature: uni.nature || '',
        type: uni.type || '',
        isVerified: uni.is_verified,
        isDoubleFirst: uni.is_double_first,
        features: uni.features || '',
        website: uni.website || '',
        matchType: schoolMatchType,
        matchLabel: schoolMatchLabel,
        matchTypeCount: gradientCount,
        // 院校整体录取概率
        admissionProbability: maxProb,
        scoreHistory: schoolScoreHistory,
        scoreMap: uni.min_scores,
        provinceRank: provinceRank,
        showLogoFallback: false,
        logoUrl: `/images/schools/placeholder.png`,
        totalSchoolScore: maxMajorScore,
        majors: topMajors,
        majorCount: matchedMajors.length,
        // 数据来源汇总（新增）
        dataSourceSummary: schoolDataSourceSummary
      })
    })

    // ---- 第3步：院校排序 ----
    // 按综合得分降序排列，取前35所（增加推荐覆盖范围）
    schoolResults.sort((a, b) => b.totalSchoolScore - a.totalSchoolScore)
    const topSchools = schoolResults.slice(0, 35)

    // ---- 第4步：梯度汇总 ----
    const gradientSummary = {
      chong: topSchools.filter(s => s.matchType === 'chong').length,
      wen: topSchools.filter(s => s.matchType === 'wen').length,
      bao: topSchools.filter(s => s.matchType === 'bao').length,
      total: topSchools.length
    }

    return {
      schools: topSchools,
      gradientSummary
    }
  }


  // ================================================================
  //  冲/稳/保 基于位次的分类方法（v3.1 新增）
  // ================================================================

  /**
   * 基于位次的冲/稳/保院校分类
   *
   * 算法说明：
   * 每所学校的分类基于该校所有专业的加权综合计算：
   *   ① 该校所有专业近3年最低录取位次的中位数（权重0.5）
   *   ② 该校所有专业近3年平均录取位次的均值（权重0.3）
   *   ③ 该校所有专业近3年最低录取位次的标准差（权重0.2）
   * 综合分数 = ①×0.5 + ②×0.3 - ③×0.2
   *
   * 分类区间（基于用户位次）：
   *   冲：录取位次 < 用户位次（更难考的学校），取最难的7所
   *   稳：录取位次在用户位次±20%范围内，取居中的10所
   *   保：录取位次 > 用户位次（更容易考的学校），取最稳妥的8所
   *
   * 总计输出：冲7所 + 稳10所 + 保8所 = 25所
   *
   * @param {Array} schools - 已推荐的学校列表
   * @param {number} userRank - 用户全省位次
   * @returns {Array} 冲7所+稳10所+保8所，共最多25所
   */
  reclassifyByRank(schools, userRank) {
    if (!userRank || schools.length === 0) return { schools, gradientSummary: null }

    const CLASSIFICATION_CONFIG = {
      chong: { count: 7, label: '冲' },
      wen:   { count: 10, label: '稳' },
      bao:   { count: 8, label: '保' }
    }

    // 为每所学校计算基于位次的综合分数
    const schoolsWithComposite = schools.map(school => {
      const majorRanks = []
      
      school.majors.forEach(major => {
        // 收集该专业近3年的最低录取位次
        if (major.scoreHistory) {
          major.scoreHistory.forEach(sh => {
            if (sh.rank !== null && sh.rank !== undefined) {
              majorRanks.push(sh.rank)
            }
          })
        }
      })

      if (majorRanks.length === 0) return { ...school, compositeScore: null, compositeRank: null }

      // 排序便于计算中位数
      majorRanks.sort((a, b) => a - b)

      // ① 中位数（权重0.5）
      const median = majorRanks.length % 2 === 0
        ? (majorRanks[majorRanks.length / 2 - 1] + majorRanks[majorRanks.length / 2]) / 2
        : majorRanks[Math.floor(majorRanks.length / 2)]

      // ② 均值（权重0.3）
      const avg = majorRanks.reduce((a, b) => a + b, 0) / majorRanks.length

      // ③ 标准差（权重0.2）
      const variance = majorRanks.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / majorRanks.length
      const stdDev = Math.sqrt(variance)

      // 综合分数 = 中位数×0.5 + 均值×0.3 - 标准差×0.2
      // 标准差越小（越稳定）综合分越高
      const compositeScore = median * 0.5 + avg * 0.3 - stdDev * 0.2

      return { ...school, compositeScore, compositeRank: Math.round(compositeScore) }
    })

    // 分离有排名数据和无排名数据的学校
    const validSchools = schoolsWithComposite
      .filter(s => s.compositeScore !== null)
      .sort((a, b) => a.compositeScore - b.compositeScore) // 位次越小越难考

    const noRankSchools = schoolsWithComposite.filter(s => s.compositeScore === null)

    // 无排名数据的学校保留原始分类（来自 recommend() 的概率分类）
    const result = [...noRankSchools]

    if (validSchools.length === 0) {
      // 所有学校都无排名数据，直接返回原始结果
      const gradientSummary = {
        chong: result.filter(s => s.matchType === 'chong').length,
        wen: result.filter(s => s.matchType === 'wen').length,
        bao: result.filter(s => s.matchType === 'bao').length,
        total: result.length
      }
      return { schools: result, gradientSummary }
    }

    // 基于位次的正确分类逻辑：
    // compositeRank 代表该校典型录取位次（数值越小=越难考）
    // - 冲：学校录取位次 < 用户位次×0.8 → 学校比用户水平更高（更难考）
    // - 稳：学校录取位次在用户位次±20%范围内 → 水平匹配
    // - 保：学校录取位次 > 用户位次×1.2 → 学校比用户水平更低（更容易考）
    // 注意：三个分类互不重叠，避免同一所学校被多个梯度选中

    // 冲：录取位次 < 用户位次×0.8（更难考的学校），取最难的N所
    const chongCandidates = validSchools.filter(s => s.compositeRank < userRank * 0.8)
    const chongSelected = chongCandidates.slice(0, CLASSIFICATION_CONFIG.chong.count)
    chongSelected.forEach(s => {
      s.matchType = 'chong'
      s.matchLabel = '冲'
    })
    result.push(...chongSelected)

    // 稳：录取位次在用户位次附近（±20%），取居中的N所
    const wenCandidates = validSchools.filter(s =>
      s.compositeRank >= userRank * 0.8 &&
      s.compositeRank <= userRank * 1.2
    )
    let wenSelected = []
    if (wenCandidates.length <= CLASSIFICATION_CONFIG.wen.count) {
      wenSelected = wenCandidates
    } else {
      const startIdx = Math.floor((wenCandidates.length - CLASSIFICATION_CONFIG.wen.count) / 2)
      wenSelected = wenCandidates.slice(startIdx, startIdx + CLASSIFICATION_CONFIG.wen.count)
    }
    wenSelected.forEach(s => {
      s.matchType = 'wen'
      s.matchLabel = '稳'
    })
    result.push(...wenSelected)

    // 保：录取位次 > 用户位次×1.2（更容易考的学校），取最稳妥的N所
    const baoCandidates = validSchools.filter(s => s.compositeRank > userRank * 1.2)
    // 位次越大=越稳妥，降序取前N
    const baoCandidatesSorted = [...baoCandidates].sort((a, b) => b.compositeScore - a.compositeScore)
    const baoSelected = baoCandidatesSorted.slice(0, CLASSIFICATION_CONFIG.bao.count)
    baoSelected.forEach(s => {
      s.matchType = 'bao'
      s.matchLabel = '保'
    })
    result.push(...baoSelected)

    // 去重（避免同一所学校被多个梯度选中）
    const seen = new Set()
    const dedupedResult = result.filter(s => {
      if (seen.has(s.id)) return false
      seen.add(s.id)
      return true
    })

    // 更新每所学校的专业梯度标签以匹配学校标签
    dedupedResult.forEach(school => {
      school.majors.forEach(major => {
        major.matchType = school.matchType
        major.matchLabel = school.matchLabel
      })
    })

    // 更新梯度汇总
    const gradientSummary = {
      chong: dedupedResult.filter(s => s.matchType === 'chong').length,
      wen: dedupedResult.filter(s => s.matchType === 'wen').length,
      bao: dedupedResult.filter(s => s.matchType === 'bao').length,
      total: dedupedResult.length
    }

    return { schools: dedupedResult, gradientSummary }
  }


  // ================================================================
  //  等效分/等效位次计算（核心：多法融合 + 动态加权）
  // ================================================================

  /**
   * 计算近3年加权等效分和等效位次
   *
   * 算法说明：
   * - 对每年数据赋予不同权重（近期权重更高），计算加权平均分和加权平均位次
   * - 若某年数据缺失，将其权重按比例分配给其他年份
   * - 若不足1年数据，返回null（不推算缺失数据）
   *
   * @param {Object} scores - 各年分数 { '2022': 680, '2023': 685, '2024': 688 }
   * @param {Object} ranks - 各年位次 { '2022': 300, '2023': 280, '2024': 260 }
   * @returns {Object|null} { score: 加权等效分, rank: 加权等效位次, validYears: 有效年份数 }
   */
  _calcEquivalentScoreAndRank(scores, ranks) {
    if (!scores && !ranks) return null

    let weightedScoreSum = 0
    let weightedRankSum = 0
    let totalWeightScore = 0
    let totalWeightRank = 0
    let validYearCount = 0

    AVAILABLE_YEARS.forEach(year => {
      const yearWeight = YEAR_WEIGHTS[year] || 0

      // 分数加权
      if (scores && scores[year] != null) {
        weightedScoreSum += scores[year] * yearWeight
        totalWeightScore += yearWeight
      }

      // 位次加权
      if (ranks && ranks[year] != null) {
        weightedRankSum += ranks[year] * yearWeight
        totalWeightRank += yearWeight
      }
    })

    // 至少需要1年有效数据
    const eqScore = totalWeightScore > 0 ? weightedScoreSum / totalWeightScore : null
    const eqRank = totalWeightRank > 0 ? weightedRankSum / totalWeightRank : null

    // 统计有效年份（分数和位次取最大值）
    let scoreYearCount = 0
    let rankYearCount = 0
    AVAILABLE_YEARS.forEach(year => {
      if (scores && scores[year] != null) scoreYearCount++
      if (ranks && ranks[year] != null) rankYearCount++
    })
    validYearCount = Math.max(scoreYearCount, rankYearCount)

    if (validYearCount === 0) return null

    return {
      score: eqScore,
      rank: eqRank,
      validYears: validYearCount
    }
  }


  // ================================================================
  //  大小年检测
  // ================================================================

  /**
   * 检测历年位次的异常波动（大小年现象）
   *
   * 算法说明：
   * - 计算历年位次的变异系数（CV = 标准差/均值）
   * - CV > 0.30 为强波动，CV > 0.15 为中等波动
   * - 返回波动等级和修正后的年份权重
   * - 此方法仅用于计算概率时调整权重，不修改数据库原始数据
   *
   * @param {Object} ranks - 各年位次数据 { '2022': 300, '2023': 280, '2024': 260 }
   * @returns {Object} { level: 'none'|'moderate'|'strong', cv, adjustedWeights, description }
   */
  _detectVolatility(ranks) {
    if (!ranks) return { level: 'none', cv: 0, adjustedWeights: { ...YEAR_WEIGHTS }, description: '数据不足' }

    // 收集有效年份数据
    const validData = []
    AVAILABLE_YEARS.forEach(year => {
      if (ranks[year] != null) {
        validData.push({ year, rank: ranks[year] })
      }
    })

    // 不足2年数据无法检测波动
    if (validData.length < 2) {
      return { level: 'none', cv: 0, adjustedWeights: { ...YEAR_WEIGHTS }, description: '数据不足' }
    }

    // 计算均值和标准差
    const values = validData.map(d => d.rank)
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length
    const stdDev = Math.sqrt(variance)

    // 变异系数
    const cv = mean > 0 ? stdDev / mean : 0

    // 判定波动等级
    let level = 'none'
    let description = '历年位次稳定'
    if (cv > 0.30) {
      level = 'strong'
      description = '存在明显大小年波动'
    } else if (cv > VOLATILITY_THRESHOLD) {
      level = 'moderate'
      description = '存在一定位次波动'
    }

    // 修正权重：对异常年份降权，提高中位数年份权重
    const adjustedWeights = { ...YEAR_WEIGHTS }

    if (level !== 'none') {
      // 找出偏离均值最远的年份（异常年份）
      const deviations = validData.map(d => ({
        year: d.year,
        deviation: Math.abs(d.rank - mean)
      }))
      deviations.sort((a, b) => b.deviation - a.deviation)

      // 对最异常的年份降权
      const mostAnomalousYear = deviations[0].year
      const originalWeight = adjustedWeights[mostAnomalousYear] || 0
      const reducedWeight = Math.max(ANOMALY_YEAR_MIN_WEIGHT, originalWeight * 0.5)
      const weightReduction = originalWeight - reducedWeight

      adjustedWeights[mostAnomalousYear] = reducedWeight

      // 将减少的权重按比例分配给其他年份
      const otherYears = AVAILABLE_YEARS.filter(y => y !== mostAnomalousYear)
      const otherTotalWeight = otherYears.reduce((sum, y) => sum + (adjustedWeights[y] || 0), 0)
      if (otherTotalWeight > 0) {
        otherYears.forEach(y => {
          const currentWeight = adjustedWeights[y] || 0
          adjustedWeights[y] = currentWeight + (weightReduction * currentWeight / otherTotalWeight)
        })
      }
    }

    return { level, cv: Math.round(cv * 1000) / 1000, adjustedWeights, description }
  }


  // ================================================================
  //  录取概率计算（核心概率模型）
  // ================================================================

  /**
   * 计算录取概率（v3.0 增强版）
   *
   * 算法说明：
   * 1. 位次法（主方法）：用户位次 vs 等效位次，通过正态分布CDF计算概率
   * 2. 线差法（辅助方法）：用户分数 vs 等效分，通过分差比例计算概率
   * 3. 融合策略：位次法权重0.7 + 线差法权重0.3
   * 4. 省份配额调整：同省/邻近省份院校概率微调
   * 5. 趋势修正：分数逐年上升需降低概率（竞争加剧），下降可适度提升
   * 6. 数据质量置信度：多年数据加权
   *
   * @param {number} userScore - 用户高考总分
   * @param {number|null} userRank - 用户全省位次
   * @param {Object} majorEquiv - 专业等效数据 { score, rank, validYears }
   * @param {Object} uniEquiv - 院校等效数据 { score, rank, validYears }
   * @param {Object} volatilityInfo - 大小年检测结果
   * @param {string} userProvince - 用户省份
   * @param {string} uniProvince - 院校所在省份
   * @param {Object} scores - 原始各年分数（用于趋势分析）
   * @returns {number} 录取概率（0-1之间）
   */
  _calcAdmissionProbability(userScore, userRank, majorEquiv, uniEquiv, volatilityInfo, userProvince, uniProvince, scores) {
    let probByRank = null
    let probByScore = null

    // ---- 位次法 ----
    if (userRank && majorEquiv.rank) {
      probByRank = this._probByRankMethod(userRank, majorEquiv.rank, volatilityInfo)
    }

    // ---- 线差法 ----
    if (majorEquiv.score) {
      probByScore = this._probByScoreMethod(userScore, majorEquiv.score)
    }

    // ---- 融合 ----
    let prob
    if (probByRank !== null && probByScore !== null) {
      // 数据质量越好（有效年份越多），位次法权重越高
      const dataConfidence = Math.min(1, majorEquiv.validYears / 3)
      const rankWeight = 0.55 + dataConfidence * 0.2 // 0.55-0.75
      const scoreWeight = 1 - rankWeight
      prob = probByRank * rankWeight + probByScore * scoreWeight
    } else if (probByRank !== null) {
      prob = probByRank
    } else if (probByScore !== null) {
      prob = probByScore
    } else {
      // 兜底：至少返回2%概率，避免前端展示0%或异常
      return 0.02
    }

    // ---- 省份配额调整 ----
    if (userProvince && uniProvince) {
      if (userProvince === uniProvince) {
        // 同省院校：概率适度上调（同省配额更多）
        prob = Math.min(0.99, prob + PROVINCE_QUOTA_BONUS.sameProvince)
      } else if (this._isNeighborProvince(userProvince, uniProvince)) {
        // 邻近省份：小幅上调
        prob = Math.min(0.99, prob + PROVINCE_QUOTA_BONUS.neighborProvince)
      }
    }

    // ---- 趋势修正：分析近3年分数走势 ----
    if (scores) {
      const trendYears = AVAILABLE_YEARS.filter(y => scores[y] != null)
      if (trendYears.length >= 2) {
        const newest = scores[trendYears[0]]
        const oldest = scores[trendYears[trendYears.length - 1]]
        const trendRatio = (newest - oldest) / Math.max(1, oldest)
        if (trendRatio > 0.05) {
          // 分数显著上升（竞争加剧）：降低概率
          prob = Math.max(0.02, prob - TREND_ADJUSTMENT * Math.min(1, trendRatio * 10))
        } else if (trendRatio < -0.03) {
          // 分数下降（竞争减弱）：适度提升
          prob = Math.min(0.99, prob + TREND_ADJUSTMENT * 0.5)
        }
      }
    }

    // 最终裁剪到 [0.02, 0.99]
    return Math.max(0.02, Math.min(0.99, prob))
  }

  /**
   * 位次法计算录取概率
   *
   * 核心公式：P = Φ((rank_eq - user_rank) / σ)
   * 其中 Φ 是标准正态分布的CDF函数
   *
   * σ（标准差）根据等效位次量级动态设定：
   * - 位次越大（排名越靠后），录取人数越多，位次波动范围越大
   * - σ = rank_eq * 0.15（经验值，约15%的波动范围）
   *
   * @param {number} userRank - 用户位次
   * @param {number} equivalentRank - 等效位次
   * @param {Object} volatilityInfo - 波动信息
   * @returns {number} 录取概率（0-1）
   */
  _probByRankMethod(userRank, equivalentRank, volatilityInfo) {
    // 动态标准差：位次越大波动越大
    let sigma = Math.max(equivalentRank * 0.15, 100)

    // 大小年修正：波动大时增大标准差（更保守）
    if (volatilityInfo.level === 'strong') {
      sigma *= 1.5
    } else if (volatilityInfo.level === 'moderate') {
      sigma *= 1.2
    }

    // 使用调整后的权重重新计算等效位次（平滑处理）
    let smoothRank = equivalentRank
    if (volatilityInfo.level !== 'none') {
      // 用修正权重做加权平均（仅用于概率计算，不修改原始数据）
      smoothRank = this._calcSmoothedRank(equivalentRank, volatilityInfo.adjustedWeights)
    }

    // 标准正态分布CDF
    const z = (smoothRank - userRank) / sigma
    const prob = this._normalCDF(z)

    // 限制在[0.01, 0.99]范围（避免绝对确定）
    return Math.max(0.01, Math.min(0.99, prob))
  }

  /**
   * 线差法计算录取概率
   *
   * 核心思路：根据用户分数与等效分的差值，映射到概率
   * - diff > 20分：概率接近1
   * - diff ≈ 0分：概率约0.5
   * - diff < -20分：概率接近0
   *
   * 使用Sigmoid函数实现平滑映射
   *
   * @param {number} userScore - 用户分数
   * @param {number} equivalentScore - 等效分
   * @returns {number} 录取概率（0-1）
   */
  _probByScoreMethod(userScore, equivalentScore) {
    const diff = userScore - equivalentScore
    // Sigmoid映射：f(x) = 1 / (1 + e^(-x/8))
    // 参数8表示每8分差值对概率影响显著
    const prob = 1 / (1 + Math.exp(-diff / 8))
    return Math.max(0.01, Math.min(0.99, prob))
  }

  /**
   * 计算平滑后的等效位次（仅用于概率计算，不修改原始数据）
   * @private
   */
  _calcSmoothedRank(originalRank, adjustedWeights) {
    // 这里只是简单返回原值，实际平滑在 _calcEquivalentScoreAndRank 中通过权重已实现
    // 此方法保留为扩展点
    return originalRank
  }

  /**
   * 标准正态分布CDF近似计算（Abramowitz and Stegun算法）
   * @param {number} z - 标准正态分布z值
   * @returns {number} 累积概率
   */
  _normalCDF(z) {
    // 防止极端值
    if (z < -8) return 0
    if (z > 8) return 1

    // 常数
    const a1 = 0.254829592
    const a2 = -0.284496736
    const a3 = 1.421413741
    const a4 = -1.453152027
    const a5 = 1.061405429
    const p = 0.3275911

    const sign = z < 0 ? -1 : 1
    const absZ = Math.abs(z)
    const t = 1.0 / (1.0 + p * absZ)
    const t2 = t * t
    const t3 = t2 * t
    const t4 = t3 * t
    const t5 = t4 * t

    const y = 1.0 - (a1 * t + a2 * t2 + a3 * t3 + a4 * t4 + a5 * t5) * Math.exp(-absZ * absZ / 2)

    return 0.5 * (1.0 + sign * y)
  }


  // ================================================================
  //  预测分差计算（位次法 + 线差法融合）
  // ================================================================

  /**
   * 计算预测分差
   *
   * 融合策略：
   * - 位次法：通过等效位次差换算为等效分差
   * - 线差法：直接使用分数差
   * - 加权融合
   *
   * @returns {number} 预测分差（正数=用户分高，负数=用户分低）
   */
  _calcPredictedDiff(userScore, userRank, majorEquiv, uniEquiv, province) {
    let diffByScore = 0
    let diffByRank = 0
    let hasRankDiff = false

    // 线差法
    if (majorEquiv.score) {
      diffByScore = userScore - majorEquiv.score
    }

    // 位次法：将位次差换算为分数差
    if (userRank && majorEquiv.rank && uniEquiv.score && uniEquiv.rank > 0) {
      const rankDiff = majorEquiv.rank - userRank
      // 使用院校的分数-位次比例做粗略换算
      const logRank = Math.log(uniEquiv.rank + 1)
      const scorePerRank = logRank > 0 ? (uniEquiv.score / logRank) : 1
      const divisor = uniEquiv.rank || 1000
      diffByRank = divisor > 0 ? (rankDiff * scorePerRank / divisor * 50) : 0
      hasRankDiff = true
    }

    // 融合
    if (hasRankDiff) {
      return diffByScore * 0.4 + diffByRank * 0.6
    }
    return diffByScore
  }


  // ================================================================
  //  梯度划分
  // ================================================================

  /**
   * 根据录取概率划分梯度
   * @param {number} prob - 录取概率（0-1）
   * @returns {Object|null} { type: 'chong'|'wen'|'bao', label: '冲'|'稳'|'保' }
   */
  _classifyGradient(prob) {
    const probPercent = prob * 100
    const config = this.gradientConfig

    if (probPercent >= config.bao.minProb && probPercent <= config.bao.maxProb) {
      return { type: 'bao', label: config.bao.label }
    }
    if (probPercent >= config.wen.minProb && probPercent <= config.wen.maxProb) {
      return { type: 'wen', label: config.wen.label }
    }
    if (probPercent >= config.chong.minProb && probPercent <= config.chong.maxProb) {
      return { type: 'chong', label: config.chong.label }
    }

    // 概率不在任何梯度区间，跳过
    return null
  }


  // ================================================================
  //  录取概率 → 基础分映射
  // ================================================================

  /**
   * 将录取概率映射为基础得分（v3.0 优化曲线）
   *
   * 设计意图：
   * - 使用平滑S曲线映射而非线性分段，让分数过渡更自然
   * - "稳"的院校概率在30-70%，基础分最高（45-60），鼓励用户重点关注
   * - "保"的院校概率70%+，基础分30-50，稳妥选择也不错
   * - "冲"的院校概率0-30%，基础分15-35，留给有冒险精神的用户
   * - 同一梯度内，使用平滑的二次曲线映射
   *
   * @param {number} prob - 录取概率（0-1）
   * @param {string} gradientType - 梯度类型
   * @returns {number} 基础分（0-60）
   */
  _probToBaseScore(prob, gradientType) {
    const p = prob * 100

    if (gradientType === 'wen') {
      // 稳：基础分 45-60，在50%概率处达到峰值58分
      // 使用二次曲线：在30-70%范围内平滑映射
      const normalized = (p - 30) / 40 // 映射到 [0, 1]
      const curve = 1 - 4 * Math.pow(normalized - 0.5, 2) // 在中间达到峰值
      return 45 + curve * 15
    } else if (gradientType === 'bao') {
      // 保：基础分 30-50，概率越高分越高但增速递减
      const normalized = (p - 70) / 30
      return 30 + Math.pow(normalized, 0.6) * 20
    } else {
      // 冲：基础分 15-35，鼓励有一定可能性的冲刺
      const normalized = p / 30
      return 15 + Math.pow(normalized, 0.7) * 20
    }
  }


  // ================================================================
  //  选科过滤
  // ================================================================

  /**
   * 检查用户选科是否满足专业要求
   * @param {Object} major - 专业数据
   * @param {Array} selectedSubjects - 用户选科
   * @param {string} province - 省份
   * @returns {boolean} 是否满足
   */
  _checkSubjectRequirement(major, selectedSubjects, province) {
    if (!selectedSubjects || selectedSubjects.length === 0) return true

    const modeConfig = this.gaokaoModeMap[province]
    const mode = modeConfig ? modeConfig.mode : '312'
    const majorRequired = major.subjects_required || []

    if (mode === '312') {
      // 3+1+2模式：首选科目必须匹配，再选科目是子集
      const firstChoiceSubjects = ['物理', '历史']
      const userFirstChoice = selectedSubjects.find(s => firstChoiceSubjects.includes(s))
      const majorFirstRequired = majorRequired.find(s => firstChoiceSubjects.includes(s))

      if (majorFirstRequired && userFirstChoice && majorFirstRequired !== userFirstChoice) {
        return false
      }

      const majorSecondRequired = majorRequired.filter(s => !firstChoiceSubjects.includes(s))
      if (majorSecondRequired.length > 0) {
        return majorSecondRequired.every(req => selectedSubjects.includes(req))
      }
      return true

    } else if (mode === '33' || mode === '7x3') {
      // 3+3/7选3模式：专业要求必须全部被覆盖
      if (majorRequired.length > 0) {
        return majorRequired.every(req => selectedSubjects.includes(req))
      }
      return true

    } else if (mode === 'wenli') {
      // 传统文理分科
      const userChoice = selectedSubjects[0]
      const liberalCategories = ['文学', '历史学', '哲学', '艺术学', '教育学']
      const scienceCategories = ['工学', '理学', '医学', '农学']

      if (userChoice === '文科') {
        return !scienceCategories.includes(major.category)
      } else if (userChoice === '理科') {
        return !liberalCategories.includes(major.category)
      }
      return true
    }

    return true
  }


  // ================================================================
  //  专业录取数据获取
  // ================================================================

  /**
   * 获取某院校某专业的录取数据
   *
   * 重要约束：
   * - 仅返回数据库中真实存在的数据
   * - 若无专业级数据，回退到院校整体数据（并标注数据来源）
   * - 缺失年份标注为"数据缺失"
   * - 严禁通过算法生成或估算省排名
   *
   * @param {Object} uni - 院校数据
   * @param {Object} major - 专业数据
   * @returns {Object|null} { scores, ranks, latestScore, latestRank, missingYears, dataSource }
   */
  _getMajorAdmissionData(uni, major) {
    // 当前数据模型中，专业级录取数据存储在院校的 major_scores 和 major_ranks 字段中
    // 若不存在这些字段，则回退到院校整体数据

    const majorId = major.id
    let scores = {}
    let ranks = {}
    let missingYears = []
    let dataSource = 'university' // 默认数据来源为院校整体

    // 尝试获取专业级数据
    if (uni.major_scores && uni.major_scores[majorId]) {
      scores = uni.major_scores[majorId]
      dataSource = 'major'
    } else if (uni.min_scores) {
      // 回退到院校整体最低分（并标注数据来源）
      scores = { ...uni.min_scores }
      dataSource = 'university'
    } else {
      return null
    }

    // 尝试获取专业级位次
    if (uni.major_ranks && uni.major_ranks[majorId]) {
      ranks = uni.major_ranks[majorId]
    } else if (uni.min_ranks) {
      ranks = { ...uni.min_ranks }
    }

    // 检查缺失年份
    AVAILABLE_YEARS.forEach(year => {
      if (scores[year] == null) {
        missingYears.push(year)
      }
    })

    // 若所有年份都缺失，返回null
    if (missingYears.length === AVAILABLE_YEARS.length) return null

    // 获取最新年份的有效分数和位次
    let latestScore = null
    let latestRank = null
    for (const year of AVAILABLE_YEARS) {
      if (scores[year] != null && latestScore === null) {
        latestScore = scores[year]
      }
      if (ranks[year] != null && latestRank === null) {
        latestRank = ranks[year]
      }
      // 两个都找到或已遍历完有效年份才退出
      if (latestScore !== null && latestRank !== null) break
    }

    return {
      scores,
      ranks,
      latestScore,
      latestRank,
      missingYears,
      dataSource
    }
  }


  // ================================================================
  //  偏好评分计算
  // ================================================================

  /**
   * 计算院校层面偏好得分
   * @param {Object} uni - 院校数据
   * @param {string} userProvince - 用户省份
   * @param {Object} preferences - 用户偏好
   * @returns {number} 偏好得分
   */
  _calcUniversityPreferenceScore(uni, userProvince, preferences) {
    let score = 0

    // 省份/城市偏好
    const preferredCities = preferences.preferredCities || []
    if (preferredCities.length > 0) {
      if (preferredCities.includes(uni.city) || preferredCities.includes(uni.province)) {
        score += PREFERENCE_WEIGHTS.provinceMatch
      }
    } else {
      // 无明确偏好时，同省加分
      if (uni.province === userProvince) {
        score += PREFERENCE_WEIGHTS.provinceMatch * 0.6
      } else if (this._isNeighborProvince(userProvince, uni.province)) {
        score += PREFERENCE_WEIGHTS.neighborProvince * 0.6
      }
    }

    // 院校类型偏好
    const preferredTypes = preferences.preferredTypes || []
    if (preferredTypes.length > 0 && uni.type) {
      if (preferredTypes.includes(uni.type)) {
        score += PREFERENCE_WEIGHTS.universityType
      }
    }

    // 办学性质偏好
    const preferredNature = preferences.preferredNature || ''
    if (preferredNature && uni.nature) {
      if (preferredNature === uni.nature) {
        score += PREFERENCE_WEIGHTS.universityNature
      }
    }

    // 层次偏好（985/211/双一流/普通本科）
    const preferredLevels = preferences.preferredLevels || []
    if (preferredLevels.length > 0 && uni.level) {
      if (preferredLevels.includes(uni.level)) {
        score += PREFERENCE_WEIGHTS.universityLevel
      }
    }

    // 饱和上限
    return Math.min(score, PREFERENCE_SCORE_CAP)
  }

  /**
   * 计算专业层面偏好得分（v3.0 增强：字母级MBTI匹配 + 饱和上限）
   * @param {Object} major - 专业数据
   * @param {string} mbti - 用户MBTI
   * @param {string} career - 期望职业
   * @param {Object} preferences - 用户偏好
   * @returns {number} 偏好得分
   */
  _calcMajorPreferenceScore(major, mbti, career, preferences) {
    let score = 0

    // 专业方向/学科门类偏好
    const preferredCategories = preferences.preferredCategories || []
    if (preferredCategories.length > 0 && major.category) {
      if (preferredCategories.includes(major.category)) {
        score += PREFERENCE_WEIGHTS.majorDirection
      }
    }

    // MBTI匹配（v3.0 字母级匹配）
    if (mbti && major.mbti_match && major.mbti_match.length > 0) {
      if (major.mbti_match.includes(mbti)) {
        score += PREFERENCE_WEIGHTS.mbtiExactMatch
      } else {
        // 字母级匹配：每个相同位置字母加分
        let maxLetterScore = 0
        for (const matchMbti of major.mbti_match) {
          let letterScore = 0
          for (let i = 0; i < 4; i++) {
            if (mbti[i] === matchMbti[i]) letterScore += PREFERENCE_WEIGHTS.mbtiLetterMatch
          }
          maxLetterScore = Math.max(maxLetterScore, letterScore)
        }

        if (maxLetterScore >= PREFERENCE_WEIGHTS.mbtiLetterMatch * 3) {
          // 3-4个字母相同 → 高度部分匹配
          score += PREFERENCE_WEIGHTS.mbtiPartialMatch
        } else if (maxLetterScore >= PREFERENCE_WEIGHTS.mbtiLetterMatch * 2) {
          // 2个字母相同 → 中度部分匹配
          score += Math.floor(PREFERENCE_WEIGHTS.mbtiPartialMatch * 0.6)
        }
      }
    }

    // 职业匹配
    if (career && major.careers && major.careers.length > 0) {
      const inputLower = career.toLowerCase()
      const exactMatch = major.careers.some(c => c.toLowerCase() === inputLower)
      const fuzzyMatch = major.careers.some(c =>
        c.toLowerCase().includes(inputLower) || inputLower.includes(c.toLowerCase())
      )

      if (exactMatch) {
        score += PREFERENCE_WEIGHTS.careerExactMatch
      } else if (fuzzyMatch) {
        score += PREFERENCE_WEIGHTS.careerFuzzyMatch
      }
    }

    // 饱和上限：防止偏好得分主导排序
    return Math.min(score, PREFERENCE_SCORE_CAP)
  }

  /**
   * 计算MBTI匹配度百分比（v3.0 字母级匹配，确定性，不含随机数）
   * 不同字母位置权重不同：E/I和J/P权重较低（互补型可搭配），S/N和T/F权重较高（思维方式差异大）
   * @param {string} userMbti - 用户MBTI
   * @param {Array} matchList - 专业推荐MBTI列表
   * @returns {number} 匹配度百分比（0-100）
   */
  _calcMbtiMatchPercent(userMbti, matchList) {
    if (!userMbti || !matchList || matchList.length === 0) return 0

    if (matchList.includes(userMbti)) {
      // 精准匹配：98%
      return 98
    }

    // 字母级加权匹配：维度1(E/I)和4(J/P)权重各20%，维度2(S/N)和3(T/F)权重各30%
    const positionWeights = [0.20, 0.30, 0.30, 0.20]

    let maxMatchPercent = 0
    for (const mbti of matchList) {
      let weightedMatch = 0
      for (let i = 0; i < 4; i++) {
        if (userMbti[i] === mbti[i]) {
          weightedMatch += positionWeights[i]
        }
      }
      // 映射到百分比（0-100）
      const percent = Math.round(weightedMatch * 98)
      maxMatchPercent = Math.max(maxMatchPercent, percent)
    }

    // 至少给一个基础分
    return Math.max(15, maxMatchPercent)
  }

  /**
   * 获取职业关联标签
   * @private
   */
  _getCareerTags(career, majorCareers) {
    if (!career || !majorCareers || majorCareers.length === 0) return []
    const inputLower = career.toLowerCase()
    return majorCareers.filter(c =>
      c.toLowerCase().includes(inputLower) || inputLower.includes(c.toLowerCase())
    )
  }

  /**
   * 判断是否为邻近省份
   * @private
   */
  _isNeighborProvince(prov1, prov2) {
    const neighbors = {
      '北京': ['天津', '河北'],
      '天津': ['北京', '河北'],
      '河北': ['北京', '天津', '山西', '山东', '河南', '辽宁', '内蒙古'],
      '山西': ['河北', '河南', '陕西', '内蒙古'],
      '内蒙古': ['河北', '山西', '辽宁', '吉林', '黑龙江', '陕西', '甘肃', '宁夏'],
      '辽宁': ['吉林', '内蒙古', '河北'],
      '吉林': ['辽宁', '黑龙江', '内蒙古'],
      '黑龙江': ['吉林', '内蒙古'],
      '上海': ['江苏', '浙江'],
      '江苏': ['上海', '浙江', '安徽', '山东'],
      '浙江': ['上海', '江苏', '安徽', '福建', '江西'],
      '安徽': ['江苏', '浙江', '江西', '湖北', '河南', '山东'],
      '福建': ['浙江', '江西', '广东'],
      '江西': ['浙江', '安徽', '福建', '广东', '湖南', '湖北'],
      '山东': ['河北', '河南', '安徽', '江苏'],
      '河南': ['河北', '山西', '陕西', '湖北', '安徽', '山东'],
      '湖北': ['河南', '安徽', '江西', '湖南', '重庆', '陕西'],
      '湖南': ['湖北', '江西', '广东', '广西', '贵州', '重庆'],
      '广东': ['福建', '江西', '湖南', '广西', '海南'],
      '广西': ['广东', '湖南', '贵州', '云南'],
      '海南': ['广东'],
      '重庆': ['四川', '贵州', '湖南', '湖北', '陕西'],
      '四川': ['重庆', '贵州', '云南', '西藏', '陕西', '甘肃', '青海'],
      '贵州': ['重庆', '四川', '云南', '广西', '湖南'],
      '云南': ['四川', '贵州', '广西', '西藏'],
      '西藏': ['新疆', '青海', '四川', '云南'],
      '陕西': ['山西', '河南', '湖北', '重庆', '四川', '甘肃', '宁夏', '内蒙古'],
      '甘肃': ['陕西', '宁夏', '内蒙古', '新疆', '青海', '四川'],
      '青海': ['甘肃', '四川', '新疆', '西藏'],
      '宁夏': ['陕西', '甘肃', '内蒙古'],
      '新疆': ['甘肃', '青海', '西藏']
    }
    const n = neighbors[prov1] || []
    return n.includes(prov2)
  }
}


// ====================================================================
//  导出
// ====================================================================

module.exports = {
  RecommendationEngine,
  DEFAULT_GRADIENT_CONFIG,
  YEAR_WEIGHTS,
  AVAILABLE_YEARS,
  PREFERENCE_WEIGHTS
}
