"use strict";
const Agent = (() => {
  const kinds = {
    行业周期: [
      /见底|触底|景气|行业.{0,8}(?:底部|周期|跌|出清)|周期反转/,
      "行业开工率、产品价格与库存拐点",
      "单一公司的营收不能确认行业拐点",
    ],
    估值: [
      /估值|市盈率|市净率|便宜|低估|[Pp][EeBb]\b/,
      "同口径历史 PB 分位、可比公司区间",
      "股价下跌不等于低估，亏损时 PE 难以解释",
    ],
    供需: [
      /供需|供应|需求|库存|供给|产能/,
      "订单、库存天数与产能利用率",
      "需区分行业数据和公司口径",
    ],
    经营增长: [
      /营业收入|营收|收入(?:及|和|与)?(?:利润)?增长|产品结构升级|出货量|销量|销售额|订单|交付|业绩增长/,
      "同口径营业收入同比、销量与单价",
      "累计和单季口径不能直接相减",
    ],
    盈利能力: [
      /毛利|净利|盈利|扭亏|利润/,
      "毛利率与归母净利润",
      "收入变化不能代替利润验证",
    ],
    量价趋势: [
      /趋势交易|放量|缩量|价格突破|前高|均线|成交量|支撑位|回踩|动量|量价|反弹|股价趋势|上升趋势|上行趋势|趋势向上/,
      "前期收盘区间、成交量相对前五日均量",
      "日线无法还原盘中信号或成交顺序",
    ],
    持有计划: [
      /持有|持仓|拿一段|持股|短线|长线|持到/,
      "计划与实际复核节点",
      "持有期限和验证期限需分开",
    ],
    行业趋势与政策: [
      /算力|资本开支|政策|补贴|产业趋势|行业趋势|产业升级|行业渗透/,
      "政策生效范围、渗透率与下游需求",
      "政策发布不能证明公司受益",
    ],
    技术壁垒与竞争优势: [
      /技术壁垒|技术优势|客户资源|竞争优势|护城河|技术领先|核心技术|技术门槛|技术突破/,
      "产品性能、客户留存与竞品对照",
      "技术描述需客户验证，不能代替持续竞争优势",
    ],
    研发能力与国产替代: [
      /研发|自主可控|国产(?:化)?替代|进口替代|国产化|自研/,
      "研发强度、产品落地、国产化率与客户拓展",
      "投入金额无法单独证实研发产出或替代份额",
    ],
    财务质量与风险: [
      /现金流|回款|应收|商誉|负债|减值|财务风险/,
      "经营现金流与利润、应收账龄、负债水平",
      "收入不等于现金回收",
    ],
    量价关系: [
      /量价|放量|缩量|换手率|成交量/,
      "成交量与前五个交易日均量、同期涨跌幅",
      "单日日线不能确认盘中量价",
    ],
    资金与情绪: [
      /资金流|主力|情绪|题材|热点|涨停|追涨/,
      "资金口径、交易活跃度与板块广度",
      "价量不直接证明资金意图",
    ],
    交易触发: [
      /入场|开仓|触发买入|金叉|突破前高|站上|突破均线/,
      "触发价、时间及成交记录",
      "触发不等于成交",
    ],
    风控与退出: [
      /止损|止盈|退出计划|风控|风险限制|退出条件|失效条件/,
      "触发条件与退出记录",
      "核对是否触发及当时可执行性",
    ],
    其他: [/$^/, "待确认可观察指标", "原话不足以推定验证方法"],
  };
  const types = Object.keys(kinds);
  const technical = ["量价趋势", "量价关系", "资金与情绪", "交易触发"];
  const fundamentals = [
    "行业趋势与政策",
    "行业周期",
    "供需",
    "技术壁垒与竞争优势",
    "研发能力与国产替代",
    "经营增长",
    "盈利能力",
    "财务质量与风险",
    "估值",
  ];
  // Only retrospective leads. This result is never added to sources() or D.assess.
  function financials(data, r, hs) {
    const types = new Set(hs.map(h=>h.type)), audit=data?.audit;
    if (!Array.isArray(audit) || !types.size) return [];
    const day=ms=>Number.isSafeInteger(ms) && ms>=1e12 && ms<1e13 ?
      new Date(ms+28800000).toISOString().slice(0,10) : "";
    const cutoff=r.time.slice(0,10);
    const seen=new Set(), duplicate=new Set(), rows=[];
    for (const v of audit) {
      const x=v.raw;
      if (!x || x.thscode!==r.code || x.period!=="annual") continue;
      const period=day(x.period_end_ms), at=day(x.report_date_ms);
      if (!period || !at || at>=cutoff || period>=cutoff) continue;
      if (seen.has(period)) duplicate.add(period);
      seen.add(period);
      if (at<=period || x.currency!=="CNY" || x.fiscal_period!=="FY" ||
          !Number.isInteger(x.fiscal_year) || period!==x.fiscal_year+"-12-31" ||
          x.period_end_ms!==Date.parse(period+"T00:00:00+08:00") ||
          period!==v.period || at!==v.at) continue;
      const val=k=>Number.isFinite(x[k])?x[k]:null;
      const revenue=val("operating_income"),cost=val("operating_costs"),rd=val("research_and_development_expenses");
      if (![revenue,val("parent_holder_net_profit"),rd,val("operating_profit"),val("basic_eps")].some(Number.isFinite)) continue;
      rows.push({id:"D"+x.fiscal_year,period,at,year:x.fiscal_year,revenue,
        profit:val("parent_holder_net_profit"), operating:val("operating_profit"),
        eps:val("basic_eps"),rd:rd>=0?rd:null,
        margin:revenue>0 && cost!==null && cost>=0 ? (revenue-cost)/revenue*100 : null,
        intensity:revenue>0 && rd!==null && rd>=0 ? rd/revenue*100 : null});
    }
    const valid=rows.filter(x=>!duplicate.has(x.period)).sort((a,b)=>a.year-b.year);
    const growth=(v,base)=>Number.isFinite(v) && base>0 && Number.isFinite(base)?(v-base)/base*100:null;
    const fmt=(v,unit,scale=1)=>Number.isFinite(v)?(v/scale).toFixed(2)+unit:"—";
    for (const x of valid) {
      const prev=valid.find(y=>y.year===x.year-1);
      x.revenueYoY=growth(x.revenue,prev?.revenue);
      x.profitYoY=growth(x.profit,prev?.profit);
      x.change=Number.isFinite(x.margin)&&Number.isFinite(prev?.margin)?x.margin-prev.margin:null;
      x.compare=valid.some(y=>y!==x && y.at===x.at) || +x.at.slice(0,4)>x.year+1;
      x.refs=prev?[x.id,prev.id]:[x.id];
      x.lines={
        revenue:"营业收入 "+fmt(x.revenue," 亿元",1e8)+"，同比 "+fmt(x.revenueYoY,"%"),
        profit:"归母净利润 "+fmt(x.profit," 亿元",1e8)+"，同比 "+fmt(x.profitYoY,"%"),
        margin:"毛利率 "+fmt(x.margin,"%")+"，同比变化 "+fmt(x.change," 个百分点"),
        rd:"研发费用 "+fmt(x.rd," 亿元",1e8)+"，费用率 "+fmt(x.intensity,"%"),
        extra:"营业利润 "+fmt(x.operating," 亿元",1e8)+"，基本 EPS "+fmt(x.eps," 元/股")};
      const direction=v=>v>0?"上升":v<0?"下降":"持平";
      x.links={};
      for (const t of types) {
        if (["经营增长","供需","行业趋势与政策"].includes(t) && x.revenue!==null)
          x.links[t]={line:x.lines.revenue,meaning:(x.revenueYoY===null?"缺少相邻年度正基数":("公司整体收入同比"+direction(x.revenueYoY)))+"，无法据此确认单一产品出货或客户需求。"};
        if (t==="盈利能力" && (x.profit!==null || x.margin!==null))
          x.links[t]={line:x.lines.profit+"；"+x.lines.margin,meaning:(x.profitYoY===null?"利润增速待核":"归母净利润同比"+direction(x.profitYoY))+"，"+(x.change===null?"毛利率变化待核":"综合毛利率同比"+direction(x.change))+"。产品结构、价格和成本的影响尚未分开。"};
        if (["研发能力与国产替代","技术壁垒与竞争优势"].includes(t) && x.rd!==null)
          x.links[t]={line:x.lines.rd,meaning:"研发支出反映投入规模，技术优势仍需量产、客户验证或竞品对照。"};
      }
    }
    return valid.reverse();
  }
  function metric(h, r) {
    if (/光模块|光通信|光互联|光收发/.test(narrative(r.raw).entry)) {
      const optics = {
        行业趋势与政策: "云厂商资本开支及数据中心建设进度",
        供需: "分速率光模块出货量、云厂商订单与库存",
        技术壁垒与竞争优势: "高速产品良率、客户认证与量产进度",
        经营增长: "分速率出货量、平均售价与光模块收入占比",
        盈利能力: "综合及分产品毛利率、产品组合与归母净利润",
      };
      if (optics[h.type]) return optics[h.type];
    }
    const equipment =
      r.code === "688305.SH" ||
      /机床|高端装备|数控|高端制造|精密设备/.test(r.raw);
    if (equipment)
      return (
        {
          技术壁垒与竞争优势:
            "产品精度、可靠性、核心功能部件自主化与客户复购验证",
          研发能力与国产替代: "研发投入、国产化率、进口替代进度与下游客户验证",
          经营增长: "在手及新增订单、交付验收与营业收入转化",
          盈利能力: "毛利率、归母净利润、产品结构与费用率",
          行业周期: "设备更新周期、下游资本开支与订单增速",
          估值: "同口径 PE / PB、历史区间、同行及增长假设",
        }[h.type] || kinds[h.type][1]
      );
    if (
      (r.code === "601012.SH" || /光伏|硅片/.test(r.raw)) &&
      ["行业周期", "供需"].includes(h.type)
    )
      return "硅片及组件报价、开工率和库存变化";
    return kinds[h.type][1];
  }
  const clauses = (t) =>
    t
      .split(/[。！？；，,；\n]/)
      .map((x) => x.trim())
      .filter(Boolean);
  // Preserve literal quotes. Later events are never inputs to the intent prompt.
  function narrative(raw = "") {
    const boundary = /(?:买入|入场|建仓|持仓|持有)(?:之后|以后|后|期间)|卖出前|实际(?:只|仅)?持有|后来|回头看|事后|最终|于是(?:我)?(?:持有|卖出)|(?:因|由于|担心)[^，。；]{1,25}(?:提前卖出|离场)|(?:没有|未)(?:重新|再)?(?:核查|复核|检查)|(?:只|仅)?持有(?:了)?[一二两三四五六七八九十\d]+个?(?:月|周|天|年)后(?:就|便)?卖出/;
    const cut = raw.search(boundary);
    const entry = (cut < 0 ? raw : raw.slice(0,cut)).replace(/[但，；\s]+$/,"");
    const later = cut < 0 ? "" : raw.slice(cut);
    const parts = clauses(later);
    return {entry,later,
      validation: clauses(entry).filter(t=>/验证|复核|是否符合预期/.test(t)),
      exit: parts.filter(t=>!/没|未/.test(t) && /担心|错过|估值|机会成本|资金需求|因.{1,16}卖/.test(t)),
      skipped: parts.filter(t=>/没|未/.test(t) && /核查|复核|检查/.test(t)),
      newInfo: parts.filter(t=>/新增|新信息|新证据|公告|披露/.test(t)),
      reflection: parts.filter(t=>/反思|回头看|事后/.test(t))};
  }
  function extract(raw, model = null) {
    const {entry} = narrative(raw);
    const lines = clauses(entry).filter(t=>!/(?:通过|后续|届时|再看).{0,14}(?:验证|复核)|是否符合预期/.test(t));
    let hs = [];
    const add = (type, quote, origin) => {
      if (
        !types.includes(type) ||
        typeof quote !== "string" ||
        quote.trim().length < 2 ||
        !entry.includes(quote) ||
        (origin === "DeepSeek" && (!lines.some(t=>t.includes(quote)) || (technical.includes(type) && !kinds[type][0].test(quote)))) ||
        hs.some((h) => h.type === type) ||
        hs.length >= 7
      )
        return;
      if (
        origin === "DeepSeek" &&
        !kinds[type][0].test(quote) &&
        types.some((k) => kinds[k][0].test(quote))
      )
        return;
      hs.push({
        type,
        quote,
        origin,
        meaning: type + " · " + quote,
        status: "待确认",
      });
    };
    for (const v of Array.isArray(model?.hypotheses) ? model.hypotheses : []) {
      if (!v) continue;
      const old = hs.length;
      add(v.type, v.quote, "DeepSeek");
      if (
        hs.length > old &&
        typeof v.meaning === "string" &&
        v.meaning.length <= 80
      )
        hs.at(-1).meaning = v.meaning;
    }
    for (const type of types.slice(0, -1)) {
      const choices = lines.filter(
        (l) =>
          kinds[type][0].test(l) &&
          (type === "风控与退出" || !/^(如果|若|一旦|否则)/.test(l)),
      );
      const selected =
        choices.find((l) =>
          /预[计期]|判断|认为|有望|可能|见底|将会|预计/.test(l),
        ) || choices[0];
      if (selected) add(type, selected, "本地提取");
    }
    if (!hs.length && entry.trim()) add("其他", entry.trim(), "原文待分解");
    return hs;
  }
  function strategy(hs, initial) {
    let ts = hs.map((x) => x.type),
      f = ts.some((t) => fundamentals.includes(t)),
      b = ts.some((t) => technical.includes(t));
    return f && b ? "混合" : f ? "基本面" : b ? "交易驱动" : "待确认";
  }
  function attributes(raw, model) {
    raw = narrative(raw).entry;
    const ls = clauses(raw);
    const deadline = ls.find(
      (x) =>
        /(复核|复查|再评估|验证|检验|检查|观察到|核对|回看|若年报.*失效)/.test(
          x,
        ) &&
        /财报|年报|半年报|季报|季度|[一二三四五六七八九十\d]+个?(交易日|天|周|月|年|日)|次日|明日|收盘时/.test(
          x,
        ) &&
        !/没|不确定|未写/.test(x),
    );
    const fail = raw
      .split(/[。；;！!？?\n]/)
      .map((x) => x.trim())
      .map((x) => {
        const t = x.match(
          /(?:如果|一旦|若|跌破|低于|高于|跌回|触发|失效条件)[^。；;！!？?\n]*/,
        );
        return t?.[0] || "";
      })
      .find(
        (x) =>
          /失效|不成立|退出|止损|放弃|评估|重新|证伪|推翻/.test(x) &&
          !/未写|没有|未设|不会失效|不失效/.test(x),
      );
    const use = (x) =>
      typeof x === "string" && x.trim().length >= 2 && raw.includes(x) ? x : "";
    return {
      deadline: deadline || "",
      fail: fail || "",
      suggested: [use(model?.deadline), use(model?.fail)].filter(
        (x) => x && x !== deadline && x !== fail,
      ),
    };
  }
  function plan(hs, strategy) {
    const types = hs.filter((x) => x.status !== "拒绝").map((x) => x.type);
    const tech =
      types.some((t) => technical.includes(t)) ||
      ["交易驱动", "混合"].includes(strategy);
    const finance =
      types.some((t) => fundamentals.includes(t)) ||
      ["基本面", "混合"].includes(strategy);
    return [
      ...(finance || !tech ? ["notice"] : []),
      ...(finance &&
      (!types.length ||
        types.some((t) =>
          [
            "经营增长",
            "盈利能力",
            "财务质量与风险",
            "研发能力与国产替代",
            "估值",
            "供需",
            "行业周期",
          ].includes(t),
        ) ||
        strategy === "混合")
        ? ["income"]
        : []),
      ...(tech ? ["bars"] : []),
    ];
  }
  const purpose = {
    notice: "回查历史公告，定位原文",
    income: "按披露日筛选年度收入",
    bars: "截取决策前已收盘的量价",
  };
  const filings = [
    [
      "L1",
      "2025-10-31",
      "2025-09-30",
      "三季报",
      "前三季度营业收入 509.15 亿元，同比下降 13.10%。第三季度单季同比下降 9.78%。",
      "1224771207",
      "2",
      "主要会计数据 · 营业收入，年初至期末与单季，人民币元转亿元、同比 %",
    ],
    [
      "L2",
      "2026-04-29",
      "2025-12-31",
      "年报",
      "全年营业收入 703.47 亿元，同比下降 14.82%。归母净亏损 64.20 亿元。",
      "1225251647",
      "13",
      "近三年主要会计数据 · 合并口径，人民币元转亿元、同比 %",
    ],
    [
      "L3",
      "2026-08-31",
      "2026-06-30",
      "半年报",
      "上半年营收 270.45 亿元，同比下降 17.58%。公司在经营讨论中称行业供需尚未明显改善。",
      "1225535067",
      "8",
      "第 8 页营业收入及第 12 页管理层讨论 · 元转亿元，供需为公司观点",
    ],
  ].map(([id, at, period, name, text, pdf, page, field]) => ({
    id,
    at,
    version: at,
    period,
    title: "隆基绿能 · " + period.slice(0, 4) + " 年" + name,
    code: "601012.SH",
    type: "公告",
    source: "巨潮资讯 · 第 " + page + " 页",
    url:
      "https://static.cninfo.com.cn/finalpage/" +
      at +
      "/" +
      pdf +
      ".PDF#page=" +
      page,
    text,
    field,
  }));
  const cnc = [
    [
      "K1",
      "2024-04-25",
      "2023-12-31",
      "2023 年报",
      "1219799100",
      9,
      "营业收入 452,256,130.89 元。2022 比较栏调整前后均为 315,441,224.14 元。",
      "主要会计数据 · 2023 本期、2022 比较期",
    ],
    [
      "K2",
      "2025-04-29",
      "2024-12-31",
      "2024 年报",
      "1223366666",
      9,
      "营业收入 605,474,164.58 元，2023 比较栏为 452,256,130.89 元。公司披露五轴联动数控机床新签订单复购率 40%，研发投入合计 162,634,774.05 元。",
      "主要会计数据、经营讨论第 15 页、核心技术第 39 页、研发投入第 46 页",
    ],
    [
      "K3",
      "2025-10-28",
      "2025-09-30",
      "2025 三季报",
      "1224738579",
      1,
      "前三季度营业收入 400,432,700.21 元，同比增 5.01%，归母净利润 63,928,222.65 元，同比降 11.53%。",
      "主要财务数据 · 累计口径，未经审计",
    ],
    [
      "K4",
      "2026-02-14",
      "2025-12-31",
      "2025 业绩快报",
      "1224980829",
      1,
      "营业总收入 551,801,177.92 元，同比降 8.86%。初步归母净利润 88,759,867.56 元，同比降 31.67%。",
      "第一节 · 初步核算，未经审计。表头为营业总收入",
    ],
    [
      "K5",
      "2026-04-21",
      "2025-12-31",
      "2025 年报",
      "1225129157",
      9,
      "营业收入 551,801,177.92 元，同比降 8.86%。归母净利润 88,604,963.05 元，同比降 31.79%。公司披露客户复购及国产产线替代案例，研发投入 195,492,568.21 元，同比增 20.20%。",
      "主要会计数据、客户案例第 38 页、电机订单第 40 页、研发投入第 55 页",
    ],
  ];
  for (const [id, at, period, title, pdf, page, text, field] of cnc)
    filings.push({
      id,
      at,
      period,
      version: at,
      earliest: new Date(Date.parse(at) - 86400000).toISOString().slice(0, 10),
      title: "科德数控 · " + title,
      code: "688305.SH",
      type: "公告",
      text,
      field: field + " · 人民币元 / %，归档前一日及当日时刻待核",
      source: "巨潮资讯 · 第 " + page + " 页",
      url:
        "https://static.cninfo.com.cn/finalpage/" +
        at +
        "/" +
        pdf +
        ".PDF#page=" +
        page,
    });
  const anchors = {
    技术壁垒与竞争优势: {
      K2: "公司披露五轴联动数控机床新签订单复购率 40%，是客户验证线索。",
      K5: "公司披露航空客户复购五轴设备的案例。缺同行精度、可靠性基准。",
    },
    研发能力与国产替代: {
      K2: "公司称掌握数控系统与关键部件自研技术。2024 研发投入 1.63 亿元。",
      K5: "研发投入同比增加 20.20%，年报列举国产生产线替换进口设备案例。整体替代份额仍需核查。",
    },
    盈利能力: {
      K3: "前三季度营收同比增长 5.01%，归母净利润同比下降 11.53%。",
      K4: "快报已提示归母净利润同比下降 31.67%（初步数）。",
      K5: "年报归母净利润同比下降 31.79%。",
    },
    经营增长: {
      K1: "2023 营业收入 4.52 亿元。",
      K2: "2024 营业收入 6.05 亿元。",
      K3: "前三季度营业收入同比增长 5.01%。",
      K4: "快报营业总收入同比降 8.86%，注意表头口径。",
      K5: "营业收入同比下降 8.86%。公司披露电机产品新签订单金额同比增长接近 50%，仅为一个细分产品。",
    },
  };
  function checkCNC(row, h, r, prior, later) {
    const a = anchors[h.type] || {};
    const before = prior.filter((e) => Object.hasOwn(a, e.id)).slice(-2);
    const after = later.filter((e) => Object.hasOwn(a, e.id)).slice(-2);
    const point = (e) => e.id + " · " + a[e.id];
    if (before.length)
      row.pre = before
        .map(
          (e) =>
            point(e) +
            (r.read?.includes(e.id) ? "（自述已读）" : "（获知未知）"),
        )
        .join(" ");
    if (after.length) row.post = after.map(point).join(" ");
    row.ids.push(...[...before, ...after].map((e) => e.id));
    const annual = after.some((e) => e.id === "K5");
    if (annual && h.type === "盈利能力" && before.some((e) => e.id === "K4")) {
      row.post +=
        " 相比快报下修 " +
        ((88759867.56 - 88604963.05) / 1e4).toFixed(2) +
        " 万元。利润下降方向在决策前已披露。";
    }
    if (
      ["技术壁垒与竞争优势", "研发能力与国产替代"].includes(h.type) &&
      row.ids.length > 1 &&
      !/没有|不具|落后|薄弱|不足|下降|缺乏|不会|丧失|减弱/.test(h.quote)
    ) {
      row.status = /未来|将|预计|提升|增长|扩大|份额/.test(h.quote)
        ? "仍待验证"
        : "部分支持 · 公司自述";
      row.limit += "。只提供能力或应用线索，未核实护城河和未来份额。";
    }
    if (h.type === "盈利能力" || h.type === "经营增长") {
      row.limit =
        h.type === "盈利能力"
          ? "利润额与利润率分开核对。"
          : "分产品订单不代表公司全部订单或收入。";
      if (
        annual &&
        /2025年?(?:度|全年|年报)/.test(h.quote.replace(/\s/g, "")) &&
        !/季度|半年|%|百分点|能否|不|预计.*以上/.test(h.quote) &&
        (h.type === "盈利能力"
          ? /归母净利润/.test(h.quote)
          : /营业收入|营收/.test(h.quote))
      ) {
        const up = /增长|上升/.test(h.quote),
          down = /下降|下滑/.test(h.quote);
        if (up !== down) row.status = up ? "方向被反驳" : "方向获支持";
      } else row.limit += "需明确目标报告期及指标，历史表现不能验证未来增长。";
    }
  }
  function verify(D, r, hs, events, m = null) {
    const docs = events.filter(
      (e) =>
        e.code === r.code &&
        e.type === "公告" &&
        !e.uncertain &&
        D.phase(e, r.end) === "事前公开",
    );
    const prior = docs.filter((e) => D.phase(e, r.time) === "事前公开"),
      later = docs.filter((e) => D.phase(e, r.time) === "事后新增");
    return hs.map((h) => {
      const row = {
        quote: h.quote,
        type: h.type,
        metric: metric(h, r),
        meaning: h.meaning,
        pre: "没有同口径证据",
        post: "尚无可对照数据",
        status: "仍待验证",
        limit: kinds[h.type][2],
        ids: ["R1"],
        confirmed: h.status === "已确认",
      };
      if (
        events.some(
          (e) =>
            e.code === r.code &&
            e.conflict &&
            e.at &&
            e.at.slice(0, 10) < r.end.slice(0, 10) &&
            e.related?.includes(h.type),
        )
      ) {
        row.ids.push(
          ...events
            .filter(
              (e) =>
                e.code === r.code &&
                e.conflict &&
                e.at &&
                e.at.slice(0, 10) < r.end.slice(0, 10) &&
                e.related?.includes(h.type),
            )
            .map((e) => e.id),
        );
        row.status = "证据冲突";
        row.limit = "存在冲突版本，需核对原始报表和更正公告。";
        return row;
      }
      if (
        r.code === "688305.SH" &&
        fundamentals.includes(h.type) &&
        h.type !== "估值"
      ) {
        checkCNC(row, h, r, prior, later);
        return row;
      }
      const year = later.find((x) => ["L2", "F2"].includes(x.id));
      const isFY =
        /(?:2025|25年)/.test(h.quote) &&
        /全年|年度|年报/.test(h.quote) &&
        /预计|预期|判断|预测|认为|有望|将|假设/.test(h.quote) &&
        /营业收入|营收/.test(h.quote) &&
        !/总收入|环比|季度|上半年|下半年|增速|放缓|不再|不增|能否|负增长|能不能|并非|若|如果|预计.*\d+\s*%/.test(
          h.quote,
        );
      if (
        ["经营增长", "盈利能力", "行业周期", "供需", "估值"].includes(h.type)
      ) {
        const p = prior.at(-1),
          e = later.at(-1);
        if (p) {
          row.pre =
            p.text +
            "（" +
            (r.read?.includes(p.id) ? "用户确认已读" : "是否已读未知") +
            "）";
          row.ids.push(p.id);
        }
        if (e) {
          row.post = e.text;
          row.ids.push(e.id);
        }
        if (h.type === "经营增长" && year && isFY) {
          const up = /增长|上升|提高/.test(h.quote),
            down = /下降|下滑|减少/.test(h.quote);
          if (up !== down) {
            row.status = up ? "方向被反驳" : "方向获支持";
            row.post = year.text;
            row.ids = ["R1", ...(p ? [p.id] : []), year.id];
            row.limit = "只核验全年营收同比方向，未据此解释股价或验证策略。";
          }
        } else if (
          h.type === "供需" &&
          later.some((e) => e.id === "L3" && D.date(r.time) < e.period) &&
          /改善|好转|回暖/.test(h.quote) &&
          !/未|不|没有/.test(h.quote)
        ) {
          row.status = "受到削弱";
          row.limit =
            "公司对上半年供需的判断仅作反向线索，无法外推全行业或未来时点。";
        }
        if (h.type === "估值") {
          row.pre = "缺历史估值基准";
          row.post = "未取得同口径估值分位";
          row.ids = ["R1"];
        }
        if (h.type === "盈利能力") {
          row.pre = "缺少同口径利润证据";
          row.ids = ["R1"];
          row.post = "缺少同口径利润证据";
          const loss = later.find((x) => x.id === "L2");
          if (loss) {
            row.ids.push(loss.id);
            row.post = loss.text;
          }
        }
        if (["供需", "行业周期"].includes(h.type)) {
          row.pre = "缺少同口径行业数据";
          row.ids = ["R1"];
          row.post = "没有行业级供需证据";
          const clue = later.find((x) => x.id === "L3");
          if (clue) {
            row.post = clue.text;
            row.ids.push(clue.id);
          }
        }
      }
      if (h.type === "持有计划") {
        const b = behavior(D, r);
        if (b.target && r.open === "已卖出") {
          row.status = b.early ? "早于计划期限" : "未早于计划期限";
          row.limit = "按买入日和日历周期换算至 " + b.target + "，仅核对时长。";
        }
        row.pre = "原文仅供对照";
        row.post =
          "买入至" +
          (r.open === "持有中" ? "截止" : "卖出") +
          "相隔 " +
          Math.floor((D.ms(r.end) - D.ms(r.buyTime)) / 86400000) +
          " 个整日";
        row.ids.push("T1");
      }
      if (technical.includes(h.type)) {
        row.pre = "盘中入场信号未独立核实";
        if (m) {
          row.post =
            (m.mock ? "构造数据 · " : "") +
            m.stock.length +
            " 个共同收盘日，个股变化 " +
            m.change.toFixed(2) +
            "%，相对指数 " +
            m.diff.toFixed(2) +
            " 个百分点";
          row.ids.push("M1", "M2");
        }
      }
      return row;
    });
  }
  // The holding plan is compared to civil calendar dates. It is not a sell rule.
  function behavior(D, r) {
    const user = [
      r.execution,
      r.reflection,
      ...(r.changes || []).map((x) => x.text),
    ]
      .filter(Boolean)
      .join("；");
    const story = (r.kind === "回忆" ? r.raw + "；" : "") + user;
    const parsed = narrative(r.raw);
    const plan = parsed.entry.match(/(?:原本|原来)?(?:计划|原定|打算|预计|准备)?(?:持有|持仓|持股|拿)[约至少达为 ]{0,2}(半年|[一二两三四五六七八九十\d]+)(?:个?(月|周|年|天)?(?:到|至|[-~—～])([一二两三四五六七八九十\d]+))?个?(月|周|年|天)?/);
    let target = "", latest = "", early = false;
    if (plan && r.buyTime && r.end) {
      const number = x => {
        const single = t=>t==="两"?2:"零一二三四五六七八九".indexOf(t);
        if (x==="半年") return 6;
        if (/^\d+$/.test(x)) return +x;
        if (!x.includes("十")) return x.length===1?single(x):NaN;
        const [a,b]=x.split("十");
        return (a?single(a):1)*10+(b?single(b):0);
      };
      const unit = plan[1]==="半年" ? "月" : plan[4];
      const shift = n => {
        const d = new Date(D.ms(D.date(r.buyTime)) + 28800000);
        if (unit==="天" || unit==="周") d.setUTCDate(d.getUTCDate()+n*(unit==="周"?7:1));
        else {
          const day=d.getUTCDate();
          d.setUTCDate(1);
          d.setUTCMonth(d.getUTCMonth()+n*(unit==="年"?12:1));
          d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));
        }
        return d.toISOString().slice(0,10);
      };
      const lo=number(plan[1]), hi=number(plan[3]||plan[1]);
      if (lo>0 && hi>=lo && hi<1000 && unit && (!plan[2]||plan[2]===unit) &&
          !parsed.entry.slice(plan.index+plan[0].length).startsWith("交易日")) {
        target=shift(lo);
        latest=shift(hi);
        early=r.open==="已卖出" && D.date(r.end)<target;
      }
    }
    const opportunity = /错过|机会成本|其他.{0,10}涨得?更快/.test(parsed.later + user);
    const valuationExit = /估值|市盈率/.test(parsed.exit.join("") + clauses(user).filter(t=>!/未|没有/.test(t)).join(""));
    const gap =
      /(?:没有|未曾|未|没有再|没)(?:进行|重新|再|按计划|做过|做)?(?:核查|复查|复核|跟踪|核对|检查)/.test(
        story,
      );
    const price =
      r.open === "已卖出" &&
      /(?:担心|害怕|因为|由于|因)[^。；]{0,18}(?:跌|股价|回撤)[^。；]{0,20}(?:卖|离场|退出)|(?:卖出|退出)[^。；]{0,12}(?:担心|害怕)[^。；]{0,15}跌/.test(
        story,
      ) &&
      !/并非|不是因为|没有卖/.test(story);
    const noExit =
      /(?:未|没有|没)(?:设定|设置|写明|明确|设|有)?(?:明确的?|具体的?)?(?:退出|止损|失效)/.test(
        story,
      );
    return {
      target, latest, opportunity, valuationExit, parsed,
      early,
      gap,
      price,
      noExit,
      plan: target ? plan[0] : "",
      user,
      facts: [
        "交易输入 T1 · " +
          (r.open === "已卖出" ? "实际持有" : "截至复盘") +
          " " +
          D.outcome(r).holding,
        plan && target
          ? "按「" +
            plan[0] +
            "」从买入日起算至 " +
            target + (latest!==target?" 至 "+latest:"") +
            (early ? "，录入的卖出日更早" : "")
          : "没有可按日历换算的持有计划",
      ].join("。"),
      notes: [
        opportunity ? "据重述，退出时你在比较其他机会。其他标的上涨更快，不能单独说明原判断已失效。" : null,
        valuationExit ? "退出时提到了估值担忧，缺少同日估值参照，无法判断当时是否高估。" : null,
        price && r.strategy === "基本面"
          ? "按重述，基本面入场与价格担忧下的退出依据不同。"
          : null,
        gap ? "据重述，持有期可能缺少对原假设的复核。" : null,
        noExit ? "据重述，退出条件可能未明确。" : null,
        early ? "提前结束持有不等于违反复核约定。" : null,
      ].filter(Boolean),
      unknown:
        "尚需核对新基本面证据、预设风险限制或资金安排是否变化。无法仅凭持有时间或价格认定动机。",
    };
  }
  function lessons(D, r, hs, events, mem = []) {
    const b = behavior(D, r),
      rows = verify(D, r, hs, events).sort(
        (a, b) => Number(b.confirmed) - Number(a.confirmed),
      );
    const items = [];
    const add = (scene, text, ids, scope) =>
      items.push({
        scene,
        text,
        scope,
        ids: [...new Set(["R1", ...ids, "T1"])],
        nature:
          r.A.input.status +
          (ids.some((id) => /^[FLK]/.test(id)) ? " · 披露原件" : "") +
          (ids.includes("B1") ? " · 执行重述" : ""),
        yes: false,
        origin: "本地规则",
      });
    const tech = rows.filter((x) => /技术壁垒|研发能力/.test(x.type));
    const disputed =
      r.choice === "拒绝这项推断" ||
      r.choice === "有新依据，主动调整" ||
      r.choice === "修改解释";
    if (r.A.state === -1)
      add(
        "消息核实",
        "采用消息作为依据前，先查原始出处并记录一项独立交叉验证。",
        r.A.ids,
        "消息",
      );
    if (!disputed && b.opportunity)
      add("机会变化与原判断", "改变持有计划前，分开写下其他机会的吸引力、原判断是否失效和预设退出条件。", b.user ? ["B1"] : [], "退出");
    if (tech.length) {
      const manuf = r.code === "688305.SH" || /装备|机床|制造|数控/.test(r.raw);
      add(
        manuf ? "装备制造 · 技术商业化" : "研发与竞争优势",
        "核对" +
          tech.map((x) => x.type.split("与")[0]).join("和") +
          "时，分开记录" +
          (manuf
            ? "核心部件自主化、客户验收、订单转为交付及收入的进度"
            : /光模块|光通信/.test(r.raw) ? "分速率出货、客户认证、量产良率和毛利率的变化" : "研发产出、客户复购与竞品差异") +
          "，避免用单个案例推断整体份额。",
        tech.flatMap((x) => x.ids),
        manuf ? "装备" : "研发",
      );
    }
    const executionIds = b.user ? ["B1"] : [];
    if (!disputed && (b.early || b.noExit || b.gap))
      add(
        "持有计划与复核",
        "写明" +
          (b.plan ? "「" + b.plan + "」期间的" : "") +
          "复核时间、原判断失效条件和独立风险限制，届时核对" +
          (tech.length
            ? metric(tech[0],r)
            : rows[0]?.metric || "当初的验证指标") +
          "。",
        executionIds,
        "计划",
      );
    if (!disputed && b.price)
      add(
        "价格变化与提前退出",
        "若考虑因价格波动改变计划，先记录" +
          (r.strategy === "基本面" ? "原基本面依据有无改变、" : "") +
          "是否触及预设风险限制，以及资金需求是否变化。",
        executionIds,
        "退出",
      );
    for (const x of rows) {
      if (tech.includes(x) || ["持有计划", "其他"].includes(x.type)) continue;
      const line =
        x.type === "经营增长"
          ? "把订单与收入分开。写明目标报告期和同比口径，逐次比较阶段披露、快报与正式年报。"
          : x.type === "估值"
            ? "先写下估值时点、盈利基数及同行区间，再核对历史分位，避免把价格下跌当作低估。"
            : technical.includes(x.type)
              ? "用信号发生前的" +
                x.metric +
                "记录触发依据，再单独记录实际成交与失效条件。"
              : "复核" +
                x.type +
                "时，提前记录" +
                x.metric +
                "及反例，约定核验日期。";
      add(x.type + " · " + x.status, line, x.ids, x.type);
    }
    for (const text of D.suggestions(r, r.A))
      if (items.length < 2 && !items.some((x) => x.text === text))
        add("来源与记录", text, r.A.ids, "通用");
    const seen = new Set(
      mem
        .filter((x) => x.accepted && x.strategy === r.strategy)
        .map((x) => x.text),
    );
    return items
      .sort((a, b) => Number(seen.has(a.text)) - Number(seen.has(b.text)))
      .slice(0, 3);
  }
  function packet(D, r, hs, events) {
    const rows = verify(D, r, hs, events),
      b = behavior(D, r),
      out = {};
    const reject = ["拒绝这项推断", "修改解释", "有新依据，主动调整"].includes(
      r.choice,
    );
    const eligible = events.filter(
      (e) =>
        e.code === r.code &&
        D.phase(e, r.end) === "事前公开" &&
        e.type === "公告",
    );
    for (const row of rows
      .sort((a, b) => Number(b.confirmed) - Number(a.confirmed))
      .slice(0, 5)) {
      const evidence = { R1: row.quote.slice(0, 120) };
      for (const e of eligible)
        if (row.ids.includes(e.id))
          evidence[e.id] = D.phase(e, r.time) + " " + e.title + " " + e.text;
      if (row.type === "持有计划" && !reject) {
        evidence.T1 = b.facts.slice(0, 170);
        if (b.user) evidence.B1 = "重述 · " + b.user.slice(0, 150);
      }
      out["H" + (Object.keys(out).length + 1)] = {
        quote: evidence.R1,
        type: row.type,
        metric: row.metric,
        status: row.status,
        origin:
          r.A.input.status +
          (row.confirmed ? " · 提取已确认" : " · 提取待确认"),
        evidence,
      };
    }
    return out;
  }
  function q4(D, r, events) {
    const pair = events.filter(
      (e) =>
        e.code === r.code &&
        e.type === "公告" &&
        D.phase(e, r.end) === "事前公开",
    );
    if (
      !pair.some((e) => e.id === "F1" && D.phase(e, r.time) === "事前公开") ||
      !pair.some((e) => e.id === "F2" && D.phase(e, r.time) === "事后新增")
    )
      return null;
    const current = 168838102514.79 - 128453707655.86,
      base = 170899152276.34 - 120776131874.69;
    return { current, base, yoy: (current / base - 1) * 100 };
  }

  return {
    financials,
    narrative,
    packet,
    behavior,
    lessons,
    verify,
    metric,
    technical,
    fundamentals,
    q4,
    filings,
    kinds,
    types,
    extract,
    strategy,
    attributes,
    plan,
    purpose,
  };
})();
if (typeof module !== "undefined") module.exports = Agent;
