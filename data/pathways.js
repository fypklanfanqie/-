/**
 * 多元升学途径数据
 *
 * 包含8大类19种升学途径的详细信息。
 */

module.exports = [
  {
    category: '特殊招生',
    items: [
      {
        name: '强基计划',
        description: '基础学科招生改革试点，聚焦高端芯片与软件、智能科技、新材料、先进制造和国家安全等关键领域以及国家人才紧缺的人文社会科学领域。',
        conditions: '高考成绩优异，基础学科拔尖，综合素质优秀。高考成绩占85%，校考成绩占15%。',
        target_universities: '39所双一流A类高校（北大、清华、复旦、上交、浙大等）',
        application_process: '4月初公布简章 → 4月网上报名 → 6月高考 → 6月底确定入围名单 → 7月初参加高校考核 → 7月上旬综合录取',
        official_links: ['https://www.moe.gov.cn/jyb_xxgk/s5743/s5744/A03/'],
        suitable_for: '基础学科兴趣浓厚、成绩拔尖的考生，有志于服务国家重大战略需求'
      },
      {
        name: '综合评价招生',
        description: '综合考量考生高考成绩、高校考核结论、高中学业水平测试成绩、综合素质评价以及高校自身培养特色要求等维度的多元选拔机制。',
        conditions: '高考成绩占比一般不低于50%，高校测试成绩占比不高于30%，学业水平考试成绩占比不高于20%',
        target_universities: '中国科学院大学、南方科技大学、上海科技大学、北京外国语大学、上海纽约大学、昆山杜克大学等',
        application_process: '4-5月网上报名 → 5月底初审结果公布 → 6月高考 → 6月中下旬参加高校测试 → 7月综合录取',
        official_links: [],
        suitable_for: '综合素质全面、有学科特长和创新潜质的考生'
      },
      {
        name: '保送生',
        description: '符合特定条件的优秀学生可以免于参加普通高考，直接由高校录取。',
        conditions: '中学生学科奥林匹克竞赛国家集训队成员、部分外国语中学推荐优秀学生、公安英烈子女、退役运动员',
        target_universities: '北京大学、清华大学、复旦大学、上海交通大学等具备保送生资格的高校',
        application_process: '12月-1月高校公布简章 → 1-2月报名及测试 → 2-3月公示拟录取名单 → 7月正式录取',
        official_links: [],
        suitable_for: '奥赛国家集训队成员、优秀外语类保送生等'
      }
    ]
  },
  {
    category: '专项计划',
    items: [
      {
        name: '国家专项计划',
        description: '面向脱贫地区定向招生的专项计划，由中央部门高校和地方本科一批高校承担。',
        conditions: '报考学生须同时具备：1.符合当年统一高考报名条件；2.本人具有实施区域当地连续3年以上户籍；3.父亲或母亲或法定监护人具有当地户籍',
        target_universities: '中央部门高校和各省（区、市）所属重点高校',
        application_process: '高考报名时申报 → 资格审核 → 高考 → 填报专项计划志愿 → 单独划线录取',
        official_links: ['https://www.moe.gov.cn/'],
        suitable_for: '脱贫地区（原集中连片特殊困难县、国家级扶贫开发重点县）农村学生'
      },
      {
        name: '地方专项计划',
        description: '地方重点高校招收农村学生专项计划，由各省（区、市）本地所属重点高校承担。',
        conditions: '报考学生须同时具备：1.符合当年统一高考报名条件；2.本人及父亲或母亲或法定监护人户籍地在实施区域的农村；3.本人具有当地连续3年以上户籍',
        target_universities: '各省（区、市）所属重点高校',
        application_process: '高考报名时申报 → 资格审核 → 高考 → 填报专项计划志愿 → 单独划线录取',
        official_links: [],
        suitable_for: '各省实施区域的农村户籍学生'
      },
      {
        name: '高校专项计划',
        description: '教育部直属高校和其他自主招生试点高校单独招收农村学生，又称"农村学生单独招生"。',
        conditions: '报考学生须同时具备：1.符合当年统一高考报名条件；2.本人及父亲或母亲或法定监护人户籍地在实施区域的农村；3.本人具有当地连续3年以上户籍',
        target_universities: '教育部直属72所高校和其他23所自主招生试点高校',
        application_process: '4月初公布简章 → 4月网上报名 → 5月底公布初审名单 → 6月高考 → 高考后出分前参加高校考核 → 单独录取',
        official_links: ['https://gaokao.chsi.com.cn/gkxx/gxzs/gxzxz/'],
        suitable_for: '边远、贫困、民族等地区县（含县级市）以下高中勤奋好学、成绩优良的农村学生'
      }
    ]
  },
  {
    category: '艺术体育类',
    items: [
      {
        name: '艺术类专业招生',
        description: '面向艺术类考生的专业招生，需参加省级统考和/or校考，文化课和专业课双过线后按综合分录取。',
        conditions: '通过省级艺术类专业统考（部分院校需校考），高考文化课成绩达到艺术类本科控制线',
        target_universities: '中央美术学院、中国美术学院、中央音乐学院、北京电影学院等艺术院校及综合大学艺术专业',
        application_process: '11-12月高考报名（艺术类） → 12月-次年2月参加统考/校考 → 6月高考 → 6-7月填报志愿',
        official_links: [],
        suitable_for: '有艺术特长、接受过系统专业训练的考生'
      },
      {
        name: '高水平艺术团',
        description: '部分高校为丰富校园文化生活而招收具有艺术特长的考生，入学后学习普通专业，课余参加文艺排练和演出。',
        conditions: '艺术特长突出，通过高校艺术团测试，高考成绩达到学校在生源省份相应批次录取控制分数线',
        target_universities: '北京大学、清华大学、中国人民大学等约50所试点高校',
        application_process: '12月-1月公布简章 → 1-2月报名及测试 → 3月公示合格名单 → 6月高考 → 填报志愿录取',
        official_links: [],
        suitable_for: '有艺术特长且文化课成绩优秀的考生'
      },
      {
        name: '体育类专业招生',
        description: '面向体育类考生的专业招生，需参加省级体育专业考试和高考，按综合分录取。',
        conditions: '通过省级体育类专业考试，高考文化课成绩达到体育类本科控制线',
        target_universities: '北京体育大学、上海体育大学、武汉体育学院等体育院校及综合大学体育专业',
        application_process: '11-12月高考报名（体育类） → 次年3-4月参加体育专业考试 → 6月高考 → 6-7月填报志愿',
        official_links: [],
        suitable_for: '有体育特长、身体素质好的考生'
      },
      {
        name: '高水平运动队',
        description: '部分高校为参加国内外重大体育比赛而招收具有体育特长的考生，入学后学习普通专业，课余参加运动训练和比赛。',
        conditions: '运动成绩达到国家二级运动员及以上标准，通过高校运动队专业测试，高考成绩达到相应要求',
        target_universities: '清华大学、北京大学、北京师范大学等约200余所试点高校',
        application_process: '12月-1月公布简章 → 1-3月报名及测试 → 4月公示合格名单 → 6月高考 → 填报志愿录取',
        official_links: [],
        suitable_for: '运动成绩突出且文化课成绩达标的考生'
      }
    ]
  },
  {
    category: '军事公安类',
    items: [
      {
        name: '军校招生',
        description: '军队院校招收普通高中毕业生，入学即参军，享受军人待遇，毕业后分配到部队工作。',
        conditions: '年龄不低于17周岁不超过20周岁，未婚，参加政治考核、面试和体格检查均合格，高考成绩达到军检线',
        target_universities: '国防科技大学、陆军工程大学、海军工程大学、空军工程大学等27所军校',
        application_process: '6月高考 → 6月底政治考核 → 6月底-7月初军检面试 → 7月填报志愿 → 提前批录取',
        official_links: ['https://www.81.cn/'],
        suitable_for: '有志于国防事业、身体条件达标的考生'
      },
      {
        name: '公安院校招生',
        description: '公安类院校招收普通高中毕业生，毕业后参加公安联考入警。',
        conditions: '年龄16-22周岁，参加政治考察、面试、体检和体能测试均合格',
        target_universities: '中国人民公安大学、中国刑事警察学院、中国人民警察大学等',
        application_process: '6月高考 → 6月底-7月初政治考察、面试体检体测 → 7月填报志愿 → 提前批录取',
        official_links: [],
        suitable_for: '有志于公安事业、身体条件达标的考生'
      }
    ]
  },
  {
    category: '民族类',
    items: [
      {
        name: '民族班',
        description: '在部分高校举办民族班，面向少数民族考生招生，适当降分录取。',
        conditions: '少数民族考生，户籍在少数民族地区',
        target_universities: '中央民族大学、西南民族大学、中南民族大学等',
        application_process: '高考报名时选择民族班 → 高考 → 填报志愿 → 降分录取',
        official_links: [],
        suitable_for: '少数民族地区少数民族考生'
      },
      {
        name: '少数民族预科班',
        description: '面向少数民族考生招生，先在预科阶段学习一年后转入本科阶段学习。',
        conditions: '少数民族考生，高考成绩达到预科班录取分数线（一般低于正常录取线80分以内）',
        target_universities: '多数本科院校均开设预科班',
        application_process: '高考报名时选择预科班 → 高考 → 填报志愿 → 降分录取 → 预科学习一年 → 本科学习',
        official_links: [],
        suitable_for: '基础稍弱但有发展潜力的少数民族考生'
      }
    ]
  },
  {
    category: '定向招生',
    items: [
      {
        name: '定向就业招生',
        description: '高校面向特定地区或行业定向招生，学生毕业后须到定向单位就业。',
        conditions: '志愿到定向单位就业，高考成绩达到定向招生录取分数线',
        target_universities: '部分中央部委属高校和地方高校',
        application_process: '高考 → 填报定向志愿 → 签订定向就业协议 → 录取',
        official_links: [],
        suitable_for: '愿意到特定地区或行业工作的考生'
      }
    ]
  },
  {
    category: '中外合作办学',
    items: [
      {
        name: '中外合作办学',
        description: '中国教育机构与外国教育机构依法在中国境内合作举办的教学活动，学生可获得中外双学位。',
        conditions: '高考成绩达到录取分数线，家庭经济条件较好（学费普遍较高，每年5-15万元）',
        target_universities: '上海纽约大学、昆山杜克大学、西交利物浦大学、宁波诺丁汉大学等',
        application_process: '综合评价招生或普通高考 → 填报志愿 → 录取',
        official_links: ['https://www.crs.jsj.edu.cn/'],
        suitable_for: '家庭经济条件较好、有出国留学意向、英语能力强的考生'
      }
    ]
  },
  {
    category: '其他途径',
    items: [
      {
        name: '港澳高校招生',
        description: '香港和澳门地区高校在内地招收自费生，部分高校参加内地统招，部分高校独立招生。',
        conditions: '高考成绩优秀（一般需超一本线100分以上），英语成绩突出，部分需面试',
        target_universities: '香港大学、香港中文大学、香港科技大学、澳门大学等',
        application_process: '香港中文大学、香港城市大学参加统招；其他港校独立招生，需网上报名 → 面试 → 录取',
        official_links: ['https://www.jupas.edu.hk/'],
        suitable_for: '成绩优秀、英语能力强、家庭经济条件较好的考生'
      },
      {
        name: '免费医学定向生',
        description: '国家为中西部乡镇卫生院定向培养的医学生，免学费住宿费并补助生活费，毕业后须到定向乡镇卫生院服务6年。',
        conditions: '农村户籍，志愿到乡镇卫生院服务，高考成绩达到录取线',
        target_universities: '中西部各省医科大学',
        application_process: '高考报名 → 高考 → 填报免费医学生志愿 → 签订定向就业协议 → 录取',
        official_links: [],
        suitable_for: '农村户籍、有志于基层医疗卫生事业的考生'
      },
      {
        name: '公费师范生',
        description: '教育部直属师范大学及部分省属师范院校公费培养师范生，免学费住宿费并补助生活费，毕业后须回生源省份中小学任教6年。',
        conditions: '有志于从事教育事业，高考成绩达到公费师范生录取分数线',
        target_universities: '北京师范大学、华东师范大学、华中师范大学、东北师范大学、陕西师范大学、西南大学',
        application_process: '高考 → 填报提前批公费师范生志愿 → 签订协议 → 录取',
        official_links: [],
        suitable_for: '有志于从事教育事业的考生，家庭经济条件有限者'
      }
    ]
  }
]
