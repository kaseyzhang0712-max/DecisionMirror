const { test } = require("node:test"),
  eq = require("node:assert/strict");
const A = require("../web/agent"),
  D = require("../web/core"),
  M = require("../web/meter");
const cnc = {
  code: "688305.SH",
  kind: "回忆",
  time: "2026-04-10T10:30",
  buyTime: "2026-04-10T10:30",
  end: "2026-04-24T14:50",
  open: "已卖出",
  buy: "145.5",
  sell: "142",
  action: D.actions[1],
  strategy: "基本面",
  raw: "五轴机床技术壁垒，自主研发及国产替代，订单转化、盈利增长，计划持有半年",
  execution:
    "没有重新核查订单、研发进展、行业需求和估值，担心股价继续下跌而提前卖出，未设定明确退出条件。",
};
const hs = A.extract(cnc.raw),
  docs = A.filings;
cnc.A = D.assess(cnc, docs);
test("V3 制造业和光伏区分，误配与持有期限不触发混合", () => {
  const h = A.extract(cnc.raw, {
    hypotheses: [
      { type: "供需", quote: "技术壁垒" },
      { type: "经营增长", quote: "自主研发" },
    ],
  });
  eq.equal(A.strategy(h, "混合"), "基本面");
  eq.ok(
    h.every(
      (x) => cnc.raw.includes(x.quote) && !/组件报价/.test(A.metric(x, cnc)),
    ),
  );
  eq.ok(!h.some((x) => x.type === "供需"));
  eq.match(
    A.metric(
      h.find((x) => x.type.includes("壁垒")),
      cnc,
    ),
    /精度/,
  );
  eq.match(
    A.metric(
      h.find((x) => x.type.includes("替代")),
      cnc,
    ),
    /国产化率/,
  );
  eq.match(A.metric({ type: "供需" }, { code: "601012.SH" }), /组件报价/);
  eq.equal(A.strategy(A.extract("拿半年，持有半年"), "交易驱动"), "待确认");
  eq.deepEqual(A.plan(A.extract("技术壁垒"), "基本面"), ["notice"]);
});
test("V3 技术分支按触发条件及量价分流，显式双依据才混合", () => {
  const hs = A.extract("资金流入，放量突破前高，触发买入，若跌破止损");
  eq.equal(A.strategy(hs), "交易驱动");
  eq.deepEqual(A.plan(hs, "交易驱动"), ["bars"]);
  eq.ok(
    ["资金与情绪", "量价关系", "交易触发", "风控与退出"].every((k) =>
      hs.find((x) => x.type === k),
    ),
  );
  eq.equal(A.strategy(A.extract("盈利增长，放量突破前高")), "混合");
  eq.equal(A.strategy(A.extract("技术突破，研发能力强，设止损")), "基本面");
});
test("V3 构造公司行动、缺费、未实现、价格、平衡及费用反转", () => {
  for (const action of ["", null, "尚未确认", "发生公司行动", "未知"]) {
    const x = D.outcome({ ...cnc, action });
    eq.equal(x.pricePct.toFixed(2), "-2.41");
    eq.equal(x.net, null);
    eq.equal(x.grossPct, null);
    eq.equal(x.side, 0);
  }
  const gross = D.outcome({ ...cnc, qty: "100", fee: "" });
  eq.equal(gross.gross, -350);
  eq.equal(gross.net, null);
  eq.equal(gross.side, 0);
  for (const [fee, side] of [
    [0, 1],
    [10, 0],
    [20, -1],
  ])
    eq.equal(D.outcome({ ...cnc, sell: 145.6, fee, qty: 100 }).side, side);
  eq.equal(D.outcome({ ...cnc, open: "持有中", qty: 100, fee: 0 }).net, null);
  eq.equal(
    D.outcome({ ...cnc, open: "持有中", sell: "" }).holding,
    "14天4小时20分",
  );
});
test("V3 披露分期、重述、获知、任意后发变动、估值隔离", () => {
  eq.equal(cnc.A.state, 0);
  eq.equal(cnc.A.input.text, "");
  eq.deepEqual(cnc.A.input.read, []);
  eq.deepEqual(
    cnc.A.input.evidence.map((e) => e.id),
    ["K1", "K2", "K3", "K4"],
  );
  eq.deepEqual(
    cnc.A,
    D.assess(
      { ...cnc, execution: "改变了计划", sell: 103 },
      docs.filter((x) => x.id !== "K5"),
    ),
  );
  const result = A.verify(D, cnc, hs, docs);
  const pnl = result.find((x) => x.type === "盈利能力");
  eq.match(pnl.pre, /31.67/);
  eq.match(pnl.post, /31.79.*15.49/);
  eq.equal(pnl.status, "仍待验证");
  eq.equal(
    A.verify(D, { ...cnc, end: "2026-04-21T12:00" }, hs, docs).some((x) =>
      x.ids.includes("K5"),
    ),
    false,
  );
  eq.equal(A.verify(D, cnc, A.extract("估值低"), docs)[0].status, "仍待验证");
  const k = docs.find((x) => x.id === "K5");
  eq.deepEqual(D.lag(k, "", ""), ["首发时间待核", "未知"]);
  const mixed = [
    ...docs,
    { ...k, id: "C1", conflict: true, related: ["盈利能力"] },
  ];
  eq.equal(
    A.verify(D, cnc, hs, mixed).find((x) => x.type === "盈利能力").status,
    "证据冲突",
  );
});
test("V3 半年按日历换算，未复核仅按自述。拒绝后不推送偏离", () => {
  const b = A.behavior(D, cnc);
  eq.equal(b.target, "2026-10-10");
  eq.ok(b.gap && b.noExit && b.price && b.early);
  eq.equal(A.behavior(D, { ...cnc, open: "持有中" }).early, false);
  eq.equal(
    A.behavior(D, {
      ...cnc,
      raw: "计划持有一个月",
      buyTime: "2026-01-31T11:00",
    }).target,
    "2026-02-28",
  );
  eq.equal(A.behavior(D, { ...cnc, execution: "已复核" }).gap, false);
  const ts = A.lessons(D, cnc, hs, docs);
  eq.equal(ts.length, 3);
  eq.ok(ts[0].ids.includes("K5"));
  eq.match(ts[0].text, /客户/);
  eq.ok(
    !A.lessons(D, { ...cnc, choice: "拒绝这项推断" }, hs, docs).some((x) =>
      x.ids.includes("B1"),
    ),
  );
});
test("V3 构造四象限、同一事前输入、未确认交易不定位", () => {
  const r = {
    ...cnc,
    code: "600519.SH",
    kind: "笔记",
    cert: true,
    claim: "2026-04-10T10:00",
    qty: 100,
    fee: 0,
    raw: "三季报营业收入同比增长，我预计2025年全年营收增长，若年报下降则失效。",
    read: ["F1"],
  };
  const a = D.assess(r, D.facts);
  for (const [sell, col] of [
    [142, "左"],
    [156, "右"],
  ]) {
    eq.deepEqual(D.assess({ ...r, sell }, D.facts), a);
    const b = D.outcome({ ...r, sell });
    eq.equal(D.quadrant(a, b), "上" + col);
    eq.equal(
      D.quadrant(D.assess({ ...r, raw: "只凭传闻" }, D.facts), b),
      "下" + col,
    );
    eq.equal(D.quadrant(cnc.A, b), null);
  }
  eq.equal(D.quadrant(a, D.outcome({ ...r, action: "尚未确认" })), null);
  eq.equal(D.quadrant(a, D.outcome({ ...r, fee: "" })), null);
  eq.equal(D.assess({ ...r, kind: "回忆" }, D.facts).state, 0);
  eq.equal(D.assess({ ...r, claim: "2026-04-11T01:00" }, D.facts).state, 0);
});
test("V3 事后模型仅收有关证据，无成交表或截止后的年报", () => {
  const packet = A.packet(D, { ...cnc, end: "2026-04-15T12:20" }, hs, docs);
  eq.doesNotMatch(JSON.stringify(packet), /K5|145\.5|688305/);
  eq.match(JSON.stringify(packet), /K4|重述/);
});
test("V3 两次 usage 合并，缺少第二次回执不推定实扣", () => {
  const a = {
    status: "ok",
    calls: 1,
    tokens: [200, 40, 240, 100, 100],
    ms: 500,
  };
  const u = { ai: a, after: a, aiMs: 600, afterMs: 700, reportMs: 3000 };
  eq.match(M.report(u), /2 次/);
  eq.match(M.report(u), /480（输入 400/);
  eq.match(M.report(u), /0.00052400/);
  eq.match(M.report(u), /1700 ms/);
  eq.match(M.report({ ...u, after: { status: "unknown" } }), /Token　未知/);
});
test("V3 原件索引、代码、报告期与链接固定对应", () => {
  const o = require("../originals.json");
  for (const e of [...D.facts, ...docs]) {
    const f = o[e.id];
    eq.equal(f.code, e.code);
    eq.equal(f.url, e.url.split("#")[0]);
    eq.equal(f.at, e.at);
    eq.equal(f.period, e.period);
    eq.match(f.sha256, /^[a-f0-9]{64}$/);
  }
});

test("先分离原计划、实际时长和退出语境，再筛选模型引用",()=>{
  const raw="看好云厂商资本开支和光模块需求，技术优势带动收入和利润增长。计划持有三到六个月，通过财报验证毛利率。但买入后担心错过机会，担心估值过高，于是持有一个月后卖出。卖出前未重新核查订单。";
  const hs=A.extract(raw,{hypotheses:[{type:"交易触发",quote:"担心错过机会"},{type:"估值",quote:"估值过高"},{type:"持有计划",quote:"持有一个月"}]});
  eq.equal(A.strategy(hs),"基本面");
  eq.ok(!hs.some(t=>/一个月|卖出|估值|未重新/.test(t.quote)));
  const r={...cnc,raw,execution:"",buyTime:"2026-02-28T10:00",end:"2026-03-28T15:00",code:"000002.SZ"};
  const b=A.behavior(D,r);
  eq.equal(b.target,"2026-05-28");eq.equal(b.latest,"2026-08-28");
  eq.ok(b.early && b.opportunity && b.gap && b.valuationExit);
  eq.equal(A.behavior(D,{...r,end:"2026-06-28T14:30"}).early,false);
  eq.equal(A.behavior(D,{...r,raw:"实际持有两周后卖出"}).target,"");
  eq.equal(D.assess(r,[]).state,0);
});
test("独立构造标的年度线索只进报告，排除冲突、季度、未来和错误分母",()=>{
  const r={code:"000002.SZ",time:"2026-06-02T10:05",kind:"回忆",raw:"收入增长、盈利和技术优势"};
  const hs=A.extract(r.raw);
  const make=(year,rev,cost,profit,at="2026-03-20")=>{
    const period=year+"-12-31";
    return {period,at,raw:{period:"annual",thscode:r.code,currency:"CNY",fiscal_year:year,fiscal_period:"FY",
      period_end_ms:D.ms(period),report_date_ms:D.ms(at),operating_income:rev,operating_costs:cost,
      parent_holder_net_profit:profit,research_and_development_expenses:1}};
  };
  const x=make(2025,125,75,5),y=make(2024,100,70,-3);
  const calc=(...audit)=>A.financials({audit},r,hs);
  const z=calc(x,y)[0];
  eq.equal(z.revenueYoY,25);eq.equal(z.change,10);eq.equal(z.intensity,0.8);
  eq.equal(z.profitYoY,null);eq.ok(z.compare);eq.match(z.links.经营增长.line,/25.00%/);
  eq.equal(calc(x,x).length,0);
  eq.equal(calc(make(2025,1,1,1,"2026-06-02")).length,0);
  eq.equal(calc(make(2024,0,null,2))[0].margin,null);
  eq.equal(calc({...x,raw:{...x.raw,fiscal_period:"Q4"}}).length,0);
  eq.equal(calc({...x,raw:{...x.raw,thscode:"600123.SH"}}).length,0);
  eq.equal(calc(x,make(2023,10,4,2))[0].revenueYoY,null);
});
