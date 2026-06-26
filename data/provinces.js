/**
 * 中国31省高考信息数据
 *
 * 包含各省高考批次设置、志愿填报时间线、官方网址等信息。
 * 数据仅供参考，具体以各省教育考试院公布为准。
 */

module.exports = [
  {
    name: '北京',
    code: '110000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月27日-7月1日', count: 'A段可填报2所，B段可填报2所' },
      { name: '本科普通批', time: '7月5日-7月8日', count: '可填报16所，每所6个专业' },
      { name: '专科提前批', time: '7月22日-7月23日', count: '可填报2所' },
      { name: '专科普通批', time: '7月25日-7月26日', count: '可填报10所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-10日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月27日-7月1日', desc: '本科提前批志愿填报' },
      { stage: '本科志愿填报', date: '7月5日-7月8日', desc: '本科普通批志愿填报' },
      { stage: '录取开始', date: '7月6日', desc: '本科提前批录取' }
    ],
    official_url: 'https://www.bjeea.cn'
  },
  {
    name: '天津',
    code: '120000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-28日', count: '可填报2所' },
      { name: '本科批A阶段', time: '6月26日-28日', count: '可填报50所' },
      { name: '本科批B阶段', time: '7月24日-25日', count: '可填报25所' },
      { name: '专科批', time: '7月29日-31日', count: '可填报20所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-10日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-28日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.zhaokao.net'
  },
  {
    name: '上海',
    code: '310000',
    total_score: 660,
    batches: [
      { name: '综合评价批', time: '6月26日-28日', count: '可填报4个专业组' },
      { name: '本科提前批', time: '6月26日-28日', count: '可填报4个专业组' },
      { name: '本科普通批', time: '7月1日-3日', count: '可填报24个专业组' },
      { name: '专科批', time: '8月3日-4日', count: '可填报8个专业组' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月23日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月3日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.shmeea.edu.cn'
  },
  {
    name: '重庆',
    code: '500000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月27日-30日', count: '可填报30个志愿' },
      { name: '本科批', time: '6月27日-30日', count: '可填报96个专业平行志愿' },
      { name: '专科提前批', time: '7月13日-14日', count: '可填报30个志愿' },
      { name: '专科批', time: '7月13日-14日', count: '可填报96个专业平行志愿' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月27日-30日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.cqksy.cn'
  },
  {
    name: '河北',
    code: '130000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-28日', count: 'A段1所，B段可填报96个志愿' },
      { name: '本科批', time: '6月28日-7月2日', count: '可填报96个专业平行志愿' },
      { name: '专科提前批', time: '7月25日-26日', count: '可填报96个志愿' },
      { name: '专科批', time: '7月25日-26日', count: '可填报96个专业平行志愿' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月2日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.hebeea.edu.cn'
  },
  {
    name: '山西',
    code: '140000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-27日', count: '可填报1所' },
      { name: '本科一批A', time: '6月30日-7月2日', count: '可填报8所' },
      { name: '本科一批B', time: '7月16日-17日', count: '可填报8所' },
      { name: '本科二批A', time: '7月22日-24日', count: '可填报8所' },
      { name: '专科批', time: '8月3日-4日', count: '可填报8所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-8日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月2日', desc: '本科一批志愿填报' }
    ],
    official_url: 'https://www.sxkszx.cn'
  },
  {
    name: '内蒙古',
    code: '150000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-27日', count: '可填报1所' },
      { name: '本科一批', time: '6月29日-7月1日', count: '可填报6所' },
      { name: '本科二批', time: '7月18日-20日', count: '可填报6所' },
      { name: '专科批', time: '8月3日-4日', count: '可填报6所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月23日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月1日', desc: '本科一批志愿填报' }
    ],
    official_url: 'https://www.nm.zsks.cn'
  },
  {
    name: '辽宁',
    code: '210000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月25日-28日', count: '可填报2所' },
      { name: '本科批', time: '6月25日-28日', count: '可填报112个专业平行志愿' },
      { name: '专科批', time: '7月25日-26日', count: '可填报60个专业平行志愿' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-10日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月25日-28日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.lnzsks.com'
  },
  {
    name: '吉林',
    code: '220000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-27日', count: '可填报1所' },
      { name: '本科一批', time: '6月28日-29日', count: '可填报7所' },
      { name: '本科二批', time: '7月18日-19日', count: '可填报7所' },
      { name: '专科批', time: '8月3日-4日', count: '可填报7所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-29日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.jl.zsks.cn'
  },
  {
    name: '黑龙江',
    code: '230000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-27日', count: '可填报1所' },
      { name: '本科一批', time: '6月28日-7月1日', count: '可填报10所' },
      { name: '本科二批', time: '7月20日-22日', count: '可填报10所' },
      { name: '专科批', time: '8月3日-5日', count: '可填报10所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-10日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月1日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.hl.zzsks.cn'
  },
  {
    name: '江苏',
    code: '320000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月28日-7月2日', count: '可填报20个专业组' },
      { name: '本科批', time: '6月28日-7月2日', count: '可填报40个专业组' },
      { name: '专科批', time: '7月27日-28日', count: '可填报40个专业组' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月28日-7月2日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.jseea.cn'
  },
  {
    name: '浙江',
    code: '330000',
    total_score: 750,
    batches: [
      { name: '提前批', time: '6月29日-30日', count: '可填报5个志愿' },
      { name: '普通类第一段', time: '6月29日-30日', count: '可填报80个专业平行志愿' },
      { name: '普通类第二段', time: '7月24日-25日', count: '可填报80个专业平行志愿' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-10日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月29日-30日', desc: '第一段志愿填报' }
    ],
    official_url: 'https://www.zjzs.net'
  },
  {
    name: '安徽',
    code: '340000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月28日-30日', count: '可填报6所' },
      { name: '本科一批', time: '7月3日-6日', count: '可填报6所' },
      { name: '本科二批', time: '7月3日-6日', count: '可填报10所' },
      { name: '专科批', time: '7月17日-19日', count: '可填报6所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月28日-7月6日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.ahzsks.cn'
  },
  {
    name: '福建',
    code: '350000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月30日-7月2日', count: '可填报1所' },
      { name: '本科批', time: '7月4日-6日', count: '可填报40个专业组' },
      { name: '专科批', time: '7月29日-31日', count: '可填报40个专业组' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月30日-7月6日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.eeafj.cn'
  },
  {
    name: '江西',
    code: '360000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-28日', count: '可填报1所' },
      { name: '本科一批', time: '6月29日-7月1日', count: '可填报16所' },
      { name: '本科二批', time: '7月22日-24日', count: '可填报16所' },
      { name: '专科批', time: '8月3日-5日', count: '可填报16所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月23日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月1日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.jxeea.cn'
  },
  {
    name: '山东',
    code: '370000',
    total_score: 750,
    batches: [
      { name: '提前批', time: '6月29日-30日', count: '可填报1所' },
      { name: '常规批第一次', time: '7月5日-7日', count: '可填报96个专业平行志愿' },
      { name: '常规批第二次', time: '7月24日-25日', count: '可填报96个志愿' },
      { name: '常规批第三次', time: '8月2日-3日', count: '可填报96个志愿' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-10日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月29日-7月7日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.sdzk.cn'
  },
  {
    name: '河南',
    code: '410000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-28日', count: '可填报1所' },
      { name: '本科一批', time: '6月30日-7月2日', count: '可填报12所' },
      { name: '本科二批', time: '6月30日-7月2日', count: '可填报12所' },
      { name: '专科批', time: '7月25日-27日', count: '可填报12所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-8日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月2日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.heao.gov.cn'
  },
  {
    name: '湖北',
    code: '420000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月29日-7月1日', count: '可填报20个专业组' },
      { name: '本科普通批', time: '6月29日-7月1日', count: '可填报45个专业组' },
      { name: '专科批', time: '8月3日-5日', count: '可填报20个专业组' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月29日-7月1日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.hbea.edu.cn'
  },
  {
    name: '湖南',
    code: '430000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-27日', count: '可填报30个志愿' },
      { name: '本科批', time: '6月29日-7月2日', count: '可填报45个专业组' },
      { name: '专科批', time: '8月3日-5日', count: '可填报30个专业组' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月2日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.hneeb.cn'
  },
  {
    name: '广东',
    code: '440000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月28日-29日', count: '可填报1所' },
      { name: '本科批', time: '6月29日-7月1日', count: '可填报45个专业组' },
      { name: '专科批', time: '8月1日-2日', count: '可填报45个专业组' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月28日-7月1日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.eeafj.cn'
  },
  {
    name: '广西',
    code: '450000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-27日', count: '可填报1所' },
      { name: '本科一批', time: '6月28日-29日', count: '可填报10所' },
      { name: '本科二批', time: '7月20日-21日', count: '可填报10所' },
      { name: '专科批', time: '8月3日-4日', count: '可填报10所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-8日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-29日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.gxeea.cn'
  },
  {
    name: '海南',
    code: '460000',
    total_score: 900,
    batches: [
      { name: '本科提前批', time: '6月27日-28日', count: '可填报1所' },
      { name: '本科批', time: '7月4日-7日', count: '可填报30个专业组' },
      { name: '专科批', time: '8月4日-5日', count: '可填报10个专业组' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-10日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月27日-7月7日', desc: '本科志愿填报' }
    ],
    official_url: 'https://ea.hainan.gov.cn'
  },
  {
    name: '四川',
    code: '510000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-27日', count: '可填报1所' },
      { name: '本科一批', time: '6月29日-7月2日', count: '可填报9所' },
      { name: '本科二批', time: '7月23日-25日', count: '可填报9所' },
      { name: '专科批', time: '8月3日-5日', count: '可填报9所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-8日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月23日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月2日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.sceea.cn'
  },
  {
    name: '贵州',
    code: '520000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月27日-28日', count: '可填报1所' },
      { name: '本科一批', time: '6月29日-7月2日', count: '可填报8所' },
      { name: '本科二批', time: '7月26日-28日', count: '可填报8所' },
      { name: '专科批', time: '8月3日-5日', count: '可填报8所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-8日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月27日-7月2日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.gzszk.com'
  },
  {
    name: '云南',
    code: '530000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月27日-28日', count: '可填报1所' },
      { name: '本科一批', time: '6月29日-7月1日', count: '可填报5所' },
      { name: '本科二批', time: '7月25日-27日', count: '可填报10所' },
      { name: '专科批', time: '8月3日-5日', count: '可填报10所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-8日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月23日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月27日-7月1日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.ynzs.cn'
  },
  {
    name: '西藏',
    code: '540000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-28日', count: '可填报1所' },
      { name: '本科一批', time: '6月29日-7月1日', count: '可填报8所' },
      { name: '本科二批', time: '7月23日-25日', count: '可填报8所' },
      { name: '专科批', time: '8月3日-4日', count: '可填报8所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月26日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月1日', desc: '本科志愿填报' }
    ],
    official_url: 'http://zsks.edu.xizang.gov.cn'
  },
  {
    name: '陕西',
    code: '610000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月24日-27日', count: '可填报3所' },
      { name: '本科一批', time: '6月24日-27日', count: '可填报6所' },
      { name: '本科二批', time: '7月25日-27日', count: '可填报12所' },
      { name: '专科批', time: '8月3日-5日', count: '可填报8所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-8日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月24日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月24日-27日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.sneea.cn'
  },
  {
    name: '甘肃',
    code: '620000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月25日-27日', count: '可填报1所' },
      { name: '本科一批', time: '6月27日-29日', count: '可填报6所' },
      { name: '本科二批', time: '7月24日-26日', count: '可填报6所' },
      { name: '专科批', time: '8月3日-4日', count: '可填报6所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月25日-29日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.ganseea.cn'
  },
  {
    name: '青海',
    code: '630000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月27日-28日', count: '可填报2所' },
      { name: '本科一段', time: '6月29日-7月2日', count: '可填报12所' },
      { name: '本科二段', time: '7月26日-28日', count: '可填报6所' },
      { name: '专科批', time: '8月3日-4日', count: '可填报6所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月27日-7月2日', desc: '本科志愿填报' }
    ],
    official_url: 'http://www.qhjyks.com'
  },
  {
    name: '宁夏',
    code: '640000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月23日-27日', count: '可填报1所' },
      { name: '本科一批', time: '6月23日-27日', count: '可填报8所' },
      { name: '本科二批', time: '7月22日-24日', count: '可填报8所' },
      { name: '专科批', time: '8月3日-4日', count: '可填报8所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-8日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月23日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月23日-27日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.nxjyks.cn'
  },
  {
    name: '新疆',
    code: '650000',
    total_score: 750,
    batches: [
      { name: '本科提前批', time: '6月26日-28日', count: '可填报2所' },
      { name: '本科一批', time: '6月29日-7月1日', count: '可填报9所' },
      { name: '本科二批', time: '7月22日-24日', count: '可填报9所' },
      { name: '专科批', time: '8月3日-5日', count: '可填报9所' }
    ],
    timeline: [
      { stage: '高考', date: '6月7日-9日', desc: '全国统一高考' },
      { stage: '成绩公布', date: '6月25日', desc: '高考成绩及分数线公布' },
      { stage: '志愿填报', date: '6月26日-7月1日', desc: '本科志愿填报' }
    ],
    official_url: 'https://www.xjzk.gov.cn'
  }
]
