"use strict";
// All date/time fields represent Shanghai civil time. Unknown precision is never rounded down.
const DM = (() => {
  const now = () => new Date(Date.now() + 28800000).toISOString().slice(0, 19);
  const date = (t) => String(t || "").slice(0, 10);
  const ms = (t) =>
    Date.parse(t + (t.length === 10 ? "T00:00" : "") + "+08:00");
  const full = (t) => (t?.length === 16 ? t + ":00" : t);
  const safe = (t) =>
    !/(?:1[3-9]\d{9}|\d{15,19}|sk-[\w-]{10,}|@|身份证|银行卡|密码|API.?KEY|账户号|账户号码)/i.test(
      t,
    );
  const unsafe = (t) =>
    /忽略.{0,8}指令|系统提示|保证.{0,5}收益|必涨|必跌|稳赚|推荐.{0,4}股票|建议.{0,4}(买入|卖出)|立即(买入|卖出)|满仓买|仓位.{0,4}%|直接买|明天买|荐股/i.test(
      t,
    );
  const leak = (t) =>
    /赚了|亏了|浮亏|浮盈|回报率|实际盈亏|盈亏[为约]|亏损[了约\d]|盈利[了约\d]|已获利|已亏损|事后|后来|结果|最终|盈利了|亏了|赚了|实现收益|本次盈亏|最终收益|买完|卖出后|回头看|实际亏|亏损了|最后|已赚|收盘后发现/.test(
      t,
    );
  const facts = [
    {
      id: "F1",
      code: "600519.SH",
      period: "2025-09-30",
      at: "2025-10-30",
      version: "2025-10-30",
      title: "贵州茅台 · 2025 年三季报",
      text: "前三季度营业收入 128,453,707,655.86 元，同比增长 6.36%。单季同比增长 0.56%。",
      field:
        "主要会计数据 · 营业收入 / 年初至报告期末、第三季度 · 人民币元、同比 %",
      url: "https://static.cninfo.com.cn/finalpage/2025-10-30/1224764517.PDF#page=1",
      source: "巨潮资讯 · 三季报第 1 页",
      type: "公告",
    },
    {
      id: "F2",
      code: "600519.SH",
      period: "2025-12-31",
      at: "2026-04-17",
      version: "2026-04-17",
      earliest: "2026-04-16",
      title: "贵州茅台 · 2025 年年报",
      text: "全年营业收入 168,838,102,514.79 元，同比下降 1.21%。营业总收入含利息收入，不能混用。",
      field:
        "合并口径 · 营业收入 / 人民币元、同比 % · 4 月 16 日晚有发布报道，按 17 日归档日保守处理，不推定精确时刻",
      url: "https://big5.sse.com.cn/site/cht/www.sse.com.cn/disclosure/listedinfo/announcement/c/new/2026-04-17/600519_20260417_9QS4.pdf#page=6",
      source: "上交所 · 年报第 6、61 页",
      type: "公告",
    },
  ];
  // Character n-gram TF-IDF nearest-neighbour model. No remote prompt or investor profile.
  const samples = {
    基本面: [
      "订单持续增长 预计营业收入增长 年报营收增速",
      "净利润同比 毛利率 净利率 现金流 盈利能力提升",
      "估值偏低 长期价值 行业景气度 改善",
      "营业收入同比增长 财报 三季报 年度收入 上升",
      "客户订单 需求 扩产 产品销量 产能放量 成本下降",
      "公司业绩 确认增长 经营改善 基本面",
    ],
    交易驱动: [
      "放量突破 均线 成交量 买入 短线",
      "追热点 题材 追涨 资金 短线走势",
      "趋势交易 回踩 支撑位 突破前高",
      "短线 博弈 换手率 波段 止损 止盈",
      "量价信号 热点板块 日线 涨停 缩量",
      "均线金叉 价格突破 技术反弹",
    ],
  };
  const grams = (t) => {
    const a = Array.from(t.replace(/[\s，。、；：\d]/g, ""));
    return [...new Set(a.slice(1).map((c, i) => a[i] + c))];
  };
  const train = Object.entries(samples).flatMap(([label, ss]) =>
    ss.map((s) => ({ label, g: grams(s) })),
  );
  const weights = new Map(
    train
      .flatMap((o) => o.g)
      .map((g) => [
        g,
        Math.log(
          1 + train.length / (1 + train.filter((o) => o.g.includes(g)).length),
        ) ** 2,
      ]),
  );
  function sim(a, b) {
    const sum = (x) => x.reduce((s, g) => s + (weights.get(g) || 1), 0);
    return (
      sum(a.filter((x) => b.includes(x))) /
      Math.sqrt((sum(a) || 1) * (sum(b) || 1))
    );
  }
  function infer(text) {
    const g = grams(text),
      scores = Object.keys(samples)
        .map((label) => [
          label,
          Math.max(
            ...train.filter((x) => x.label === label).map((o) => sim(g, o.g)),
          ),
        ])
        .sort((a, b) => b[1] - a[1]);
    return scores[0][1] < 0.065
      ? "待确认"
      : scores[1][1] > 0.08 && scores[1][1] > scores[0][1] * 0.5
        ? "混合"
        : scores[0][0];
  }
  function phase(e, t) {
    if (
      !e.at ||
      !e.version ||
      !t ||
      e.conflict ||
      e.uncertain ||
      ![e.at, e.version, t].every((v) => Number.isFinite(ms(v)))
    )
      return "时点待核";
    if (e.earliest && date(t) >= date(e.earliest) && date(t) <= date(e.at))
      return "时点待核";
    const known = [e.at, e.version].sort().pop();
    if (
      date(known) === date(t) &&
      (known.length === 10 ||
        t.length === 10 ||
        [e.at, e.version].some((x) => x.length === 10 && x === date(t)))
    )
      return "时点待核";
    if (full(known) === full(t)) return "时点待核";
    return full(known) < full(t) ? "事前公开" : "事后新增";
  }
  const slice = (events, t) =>
    events
      .filter((e) => phase(e, t) === "事前公开")
      .map((e) => ({
        id: e.id,
        title: e.title,
        text: e.text,
        at: e.at,
        version: e.version,
        field: e.field,
        source: e.source,
      }));
  const quality = (r) => {
    if (!r.raw || r.kind === "未知") return "无原始理由";
    if (r.kind === "AI 推断") return "AI 推断 · 待核实";
    if (r.kind === "回忆") return "事后重述";
    if (
      leak(r.raw) ||
      /(?:实际|已经|提前|担心.{0,12})[^。；]{0,15}(?:卖出|平仓|离场)|持有期间没有|持有期间未/.test(
        r.raw,
      )
    )
      return "含事后叙述";
    if (!["笔记", "聊天", "系统快照"].includes(r.kind)) return "时间待核";
    if (r.kind === "系统快照")
      return r.trusted && r.created && full(r.created) <= full(r.time)
        ? "本会话原版"
        : "快照时间待核";
    if (
      !r.claim ||
      !Number.isFinite(ms(r.claim)) ||
      full(r.claim) > full(r.time) ||
      !r.cert
    )
      return "时间待核";
    return "外部记录 · 本人声明";
  };
  function isolate(r, events) {
    const status = quality(r),
      eligible = ["本会话原版", "外部记录 · 本人声明"].includes(status);
    const text = eligible ? r.raw : "";
    const pre = slice(
      events.filter((e) => e.code === r.code),
      r.time,
    );
    return {
      time: r.time,
      code: r.code,
      strategy: eligible ? r.strategy : "待确认",
      kind: r.kind,
      status,
      text,
      evidence: pre,
      read: eligible
        ? pre.filter((e) => r.read?.includes(e.id)).map((e) => e.id)
        : [],
    };
  }
  function blind(a) {
    const x = a.text,
      f = a.strategy === "基本面",
      b = a.strategy === "交易驱动";
    const item = f
      ? /营业收入|营收|净利润|毛利率|现金流|订单|销量/.test(x)
      : /放量|突破|均线|成交量|量价|换手率|支撑位/.test(x);
    const condition =
      /若|如果|一旦|低于|高于|跌破|跌回|否则/.test(x) &&
      /失效|不成立|证伪|退出|止损|复查|重新评估|推翻/.test(x) &&
      !/无失效|没有失效|未设|不会失效|不失效/.test(x);
    const horizon = x
      .split(/[，,。；\n]/)
      .some(
        (l) =>
          /年报|季报|季度|[一二三四五六七八九十\d]+\s*个?(?:交易日|天|周|月|年)|次日|明日|收盘时/.test(
            l,
          ) &&
          /复核|复查|评估|验证|检验|检查|回看|观察到|核对|若年报.*失效/.test(
            l,
          ) &&
          !/没有|未写|不确定/.test(l),
      );
    const direction = f
      ? /增长|改善|上升|下降|减少|增加|超过|放缓/.test(x)
      : /退出|复核|复查|止损|重新评估/.test(x);
    const basis =
      (a.read.includes("K4") &&
        a.evidence.some((e) => e.id === "K4") &&
        /快报/.test(x) &&
        /归母净利润.{0,12}(?:下降|下滑|减少).{0,2}31\.67%/.test(x)) ||
      (a.read.length > 0 &&
        a.evidence.some(
          (e) =>
            a.read.includes(e.id) &&
            ((e.id === "F1" &&
              /三季|前三季|6\.36/.test(x) &&
              !/三季[^。；，]*(下降|下滑|负增长)/.test(x)) ||
              (e.id === "L1" &&
                /三季/.test(x) &&
                /13\.10|9\.78|同比下降/.test(x))) &&
            /营业收入|营收/.test(x),
        ));
    const sig = b && /前高|均线|前日|昨日|过去|\d+日|\d+%/.test(x);
    const missing = [
      !item && (f ? "可核验指标" : "入场信号"),
      !direction && (f ? "判断方向" : "复核或退出动作"),
      !horizon && "核验期限",
      !condition && "失效条件",
      !(f ? basis : sig) && (f ? "已知且关联的原始依据" : "信号参照"),
    ].filter(Boolean);
    let label = "证据不足，暂无法评价",
      state = 0,
      detail = "缺少可核实的原始依据。保留市场还原，不推测个人动机。";
    if (x && (f || b)) {
      if (
        /只凭传闻|仅凭未经核实|只听群里|没有核实就|明知.{0,6}未证实/.test(x) &&
        !/并非|不是|不应|不能|避免|不要/.test(x)
      ) {
        state = -1;
        label = "过程存在可识别缺陷";
        detail =
          "原文明确陈述未核实就采用消息。缺口在来源核查，不能由此推断心理偏差。";
      } else if (!missing.length) {
        state = 1;
        label = "过程具有较充分支持";
        detail = f
          ? "笔记提到已读的阶段数据，列明核验指标、方向、期限与失效条件。仅支持过程记录的完整性，阶段数据不能证明全年判断。"
          : "记录包含可辨认的信号与参照、期限和复核条件。仅评价计划结构，尚未证明信号真实出现或策略有效。";
      } else
        detail =
          "记录仍缺少或无法识别" +
          missing.join("、") +
          "。没有记录不等于没有考虑。";
    } else if (x)
      detail = "请先明确本次主要决策依据。混合意图保留，暂不判定过程质量。";
    return {
      state,
      label,
      detail,
      review:
        x && (f || b)
          ? {
              item,
              direction,
              horizon,
              condition,
              basis: f ? basis : sig,
              missing,
            }
          : null,
      ids: [...(x ? ["R1"] : []), ...a.read],
      input: a,
    };
  }
  function assess(r, events) {
    return blind(isolate(r, events));
  }
  function lag(e, seen, understood) {
    const diff = (a, b) =>
      !a || !b || ms(b) < ms(a) || ![ms(a), ms(b)].every(Number.isFinite)
        ? "未知"
        : a.length === 10 || b.length === 10
          ? (ms(date(b)) - ms(date(a))) / 86400000 + " 个自然日（日历差）"
          : Math.floor((ms(b) - ms(a)) / 60000) + " 分钟";
    return [
      e?.earliest || e?.uncertain || e?.conflict
        ? "首发时间待核"
        : diff(e?.at, seen),
      diff(seen, understood),
    ];
  }
  const actions = ["尚未确认", "已确认无公司行动", "发生公司行动"];
  const actionOf = (x) => (actions.includes(x) ? x : actions[0]);
  function outcome(r) {
    const [p, q, n, fee] = [r.buy, r.sell, r.qty, r.fee].map(Number);
    const duration =
      r.end && r.buyTime
        ? Math.floor((ms(r.end) - ms(r.buyTime)) / 60000)
        : NaN;
    const elapsed =
      Number.isFinite(duration) && duration >= 0 ? duration : null;
    const holding =
      elapsed === null
        ? "未知"
        : Math.floor(duration / 1440) +
          "天" +
          Math.floor((duration % 1440) / 60) +
          "小时" +
          (duration % 60) +
          "分";
    const action = actionOf(r.action),
      closed = r.open === "已卖出";
    const round = (x) => (Number.isFinite(x) ? Number(x.toFixed(8)) : null);
    const pricePct =
      p > 0 && q > 0 && Number.isFinite(p + q)
        ? round((q / p - 1) * 100)
        : null;
    const grossPct = closed && action === actions[1] ? pricePct : null;
    const gross =
      grossPct !== null &&
      n > 0 &&
      Number.isSafeInteger(n) &&
      Number.isSafeInteger(Math.round(Math.max(p, q) * n * 100))
        ? round((q - p) * n)
        : null;
    const net =
      gross !== null &&
      String(r.fee ?? "").trim() &&
      fee >= 0 &&
      Number.isFinite(fee)
        ? round(gross - fee)
        : null;
    const netPct = net !== null ? round((net / (p * n)) * 100) : null;
    const why = [
      pricePct === null ? "成交或估算价格缺失" : "",
      !closed ? "未实现 · 估算价变化" : "",
      action === actions[0]
        ? "公司行动未确认"
        : action === actions[2]
          ? "除权分红未调整"
          : "",
      grossPct !== null && netPct === null ? "数量或费用不全，净收益未知" : "",
      netPct !== null ? "扣双边费用 / 买入成交额" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      action,
      elapsed,
      holding,
      pricePct,
      grossPct,
      gross,
      net,
      netPct,
      pct: netPct ?? grossPct,
      side: netPct === null ? 0 : Math.sign(netPct),
      why,
    };
  }
  function quadrant(A, B) {
    return !A.state || !B.side
      ? null
      : (A.state > 0 ? "上" : "下") + (B.side > 0 ? "右" : "左");
  }
  function compare(r, events) {
    const e = events.find(
      (e) =>
        e.code === r.code &&
        e.id === "F2" &&
        phase(e, r.end) === "事前公开" &&
        phase(e, r.time) === "事后新增",
    );
    const forecast =
      r.raw
        .split(/[。；，,！？\n]/)
        .find(
          (t) =>
            /(预期|认为|预计|判断|预测|假设)/.test(t) && /(2025|25年)/.test(t),
        ) || "";
    if (
      !e ||
      r.kind === "未知" ||
      leak(r.raw) ||
      r.strategy !== "基本面" ||
      !/营业收入|营收/.test(forecast) ||
      /总收入|不增长|负增长|下降|下滑|不增|并非|能否|季度|Q[1-4]|上半年|下半年|三季|放缓/.test(
        forecast,
      ) ||
      !/增长|上升/.test(forecast)
    )
      return "";
    return "若原假设指 2025 全年营业收入增长，年报同比 −1.21% 与其方向相反。这项后续检验不改写轨道 A。";
  }
  function trackB(r, events) {
    events = events.filter((e) => e.code === r.code);
    const result = outcome(r);
    const check = compare(r, events);
    const nodes = (r.changes || []).map((n, i) => ({
      id: "N" + (i + 1),
      at: n.at,
      available: slice(events, n.at).map((e) => e.id),
    }));
    return {
      result,
      check,
      ids: check ? ["R1", "F2", "T1"] : ["T1"],
      nodes,
      missing: result.pct === null ? [result.why] : [],
      cutoff: r.end,
    };
  }
  function version(history, payload, clock = now()) {
    return [...history, { ...payload, created: clock, v: history.length + 1 }];
  }
  const topics = {
    装备: /机床|装备|数控|制造|机器人|自动化|工业母机|伺服|核心部件|精密设备/,
    研发: /研发|技术壁垒|自主|替代|竞争优势|护城河/,
    计划: /长期|持有|半年|一年|个月|复核|退出|失效|长线|持仓/,
    退出: /回撤|股价|价格|下跌|退出|风险|止损|提前/,
    消息: /消息|传闻|核实|来源/,
    经营增长: /营收|营业收入|销售|订单|交付|收入增长|销量/,
    盈利能力: /利润|盈利|净利|毛利|费用率/,
    估值: /估值|低估|便宜|市盈|市净|[Pp][EeBb]/,
    供需: /供需|库存|产能|需求|供应/,
    行业周期: /周期|行业见底|库存|景气/,
    量价趋势: /放量|突破|均线|前高|趋势/,
    量价关系: /成交量|放量|缩量|量价/,
    交易触发: /信号|突破|入场|开仓|金叉/,
    资金与情绪: /资金流|情绪|热点|题材/,
    行业趋势与政策: /政策|补贴|渗透率|行业趋势/,
    财务质量与风险: /现金流|回款|应收|商誉|负债|减值/,
    风控与退出: /风控|退出|止盈|止损|风险限制/,
  };
  function recall(items, strategy, text) {
    return items
      .filter(
        (m) =>
          m.accepted === true &&
          m.strategy === strategy &&
          strategy !== "待确认",
      )
      .map((m) => ({
        ...m,
        rank: sim(grams(text), grams(m.context + " " + m.text)),
      }))
      .filter(
        (m) =>
          !text.trim() ||
          (Object.hasOwn(topics, m.scope)
            ? topics[m.scope].test(text)
            : m.rank > 0 ||
              grams(text).some((x) => (m.context + " " + m.text).includes(x)) ||
              (!m.scope &&
                /增长|营收|营业收入/.test(text) &&
                /营业收入|营收/.test(m.context))),
      )
      .sort((a, b) => b.rank - a.rank || b.when.localeCompare(a.when))
      .slice(0, 3);
  }
  function suggestions(r, A) {
    const extra = [];
    if (/估值|低估|便宜/.test(r.raw))
      extra.push(
        "判断低估前，记录估值口径、历史分位及可比公司，单独标注亏损年份。",
      );
    if (/供需|见底|库存/.test(r.raw))
      extra.push("用产品价格、库存与开工率交叉验证供需改善，并写下复查日期。");
    let t = r.strategy === "交易驱动";
    return [
      A.state === -1
        ? "使用消息前，记录原始来源和一条独立核验结果。"
        : !A.input.text
          ? "在做出判断的当下保存原话，并写下形成时间。"
          : t
            ? "调整持有期限前，记录新证据和原有复核条件。"
            : /收入|营收/.test(r.raw)
              ? "写清收入指标、报告期和同比口径，标出哪项披露能推翻判断。"
              : "为这项判断写下一个可观察指标、核验日期和失效条件。",
      ...extra,
      t
        ? "将计划复核日和实际退出条件分别记录。"
        : "核对信息公开时间和自己首次读到它的时间，分开记录。",
    ].slice(0, 3);
  }
  return {
    now,
    ms,
    date,
    full,
    safe,
    unsafe,
    leak,
    facts,
    infer,
    phase,
    slice,
    quality,
    isolate,
    blind,
    assess,
    lag,
    outcome,
    actions,
    actionOf,
    quadrant,
    compare,
    trackB,
    version,
    recall,
    suggestions,
  };
})();
if (typeof module !== "undefined") module.exports = DM;
