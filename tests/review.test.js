const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
const Usage = require("../web/meter"),
  MK = require("../web/market"),
  DM = require("../web/core");
const { spawnSync } = require("node:child_process");
function setup(live = false) {
  const elements = {},
    window = { scrollTo() {}, addEventListener() {} };
  window.parent = window;
  const document = {
    querySelector: (k) => (elements[k] ??= { innerHTML: "" }),
  };
  let hits = 0;
  const env = vm.createContext({
    window,
    document,
    DM,
    Agent: require("../web/agent"),
    MK,
    Usage,
    crypto,
    sessionStorage: { setItem() {}, getItem() {} },
    setTimeout() {},
    clearTimeout() {},
    AbortSignal,
    fetch: async (url, opt) => {
      if (url === "/capabilities")
        return Response.json({ demo: false, aiEnabled: !live, enabled: false });
      if (url === "/intent") {
        hits++;
        const body = JSON.parse(opt.body);
        assert.deepEqual(Object.keys(body), ["raw"]);
        return Response.json({
          status: "ok",
          calls: 1,
          tokens: [212, 40, 252, 128, 84],
          ms: 700,
          intent: "基本面",
          quote: "营业收入",
          gap: "期限",
        });
      }
      if (!live) throw Error("unexpected request");
      const p = spawnSync(
        process.env.PYTHON || "python3",
        [
          "-c",
          "import json;from app import query;print(json.dumps(query('600519.SH','2026-04-10','2026-04-24','搜狐')))",
        ],
        { encoding: "utf8", timeout: 40000 },
      );
      if (p.status !== 0) throw Error("market unavailable");
      const data = JSON.parse(p.stdout);
      assert.equal(data.stock.length, 11);
      assert.equal(data.index.length, 11);
      return Response.json(data);
    },
  });
  const run = (js) => vm.runInContext(js, env);
  run(fs.readFileSync("web/ui.js", "utf8"));
  run("newReview(demo('base'))");
  return { run, hits: () => hits };
}
const tick = () => new Promise((r) => setImmediate(r));
test("22 完整流程只请求一次，策略核对与经验联动", async () => {
  const { run, hits } = setup();
  await tick();
  run("command('confirm')");
  await run("command('askAI')");
  await run("command('askAI')");
  assert.equal(hits(), 1);
  assert.match(run("confirmView()"), /你当时打算在什么时间/);
  run("command('lock'); r.provider='模拟';command('finish')");
  const a = run("JSON.stringify(r.A)");
  assert.equal(run("r.A.state"), 1);
  run(
    "command('back2');r.sell='1457';command('finish');command('learn');r.tips[0].yes=true;command('saveLearning')",
  );
  assert.equal(run("JSON.stringify(r.A)"), a);
  assert.equal(hits(), 1);
  assert.equal(run("usage.reuse"), true);
  assert.match(run("matches()"), /来自已确认经验/);
  assert.match(run("Usage.report(usage)"), /252/);
  assert.doesNotMatch(run("Usage.report(usage)"), /600519|营业收入|1457/);
});
test("23 缓存、缺失、失败计费及账单隔离", () => {
  const ai = { calls: 1, status: "invalid", tokens: [200, 40, 240, 100, 100] };
  assert.equal(Usage.calc(ai).price, "¥0.00026200 至 ¥0.00052400");
  assert.match(Usage.report({ ai }), /待账单核实/);
  assert.match(Usage.report({ ai }, "0.000262"), /本人核账/);
  assert.equal(Usage.calc({ calls: 1 }).price, "未知");
  assert.equal(Usage.calc({ calls: 1, tokens: [1, 2, 4] }).tokens, "未知");
  assert.equal(Usage.calc(null).bill, "¥0");
});
test("24 未知原因、疑似事后内容不请求生成", async () => {
  const { run, hits } = setup();
  await tick();
  run("r.kind='未知';command('confirm');command('askAI')");
  run("r.kind='笔记';r.raw='最后亏了';command('confirm');command('askAI')");
  assert.equal(hits(), 0);
});
test(
  "真实搜狐日线和完整无模型回放",
  { skip: process.env.LIVE_REVIEW !== "1" },
  async () => {
    const { run, hits } = setup(true);
    await tick();
    run(
      "command('confirm');command('lock');r.provider='搜狐';command('finish')",
    );
    await tick();
    assert.equal(run("usage.market"), "ok");
    assert.equal(run("market.stock.length"), 10);
    assert.match(run("graph()"), /相对首日/);

    run("command('learn');r.tips[0].yes=true;command('saveLearning')");
    assert.match(run("matches()"), /来自已确认经验/);
    run(
      "s.code='600519';s.raw='年报核对收入';s.horizon='一季度';command('snapshot')",
    );
    assert.equal(run("st.snap.length"), 1);
    assert.equal(hits(), 0);
    console.log(run("Usage.report(usage)"));
    run("command('review');command('back2');r.sell='1457';command('finish')");
    assert.ok(run("usage.reuse"));
    assert.equal(run("usage.requests"), 1);
    console.log("已复用日线，同窗改价未重复联网");
  },
);
test("V2 策略回放与无成交降级", async () => {
  const { run } = setup();
  await tick();
  run(
    "newReview(demo('trade'));command('confirm');command('lock');r.provider='模拟';command('finish')",
  );
  assert.equal(run("r.strategy"), "交易驱动");
  assert.equal(run("r.A.state"), 1);
  assert.match(run("verification()"), /个共同收盘日/);
  run("command('back2');r.sell='';command('finish')");
  assert.equal(run("r.B.result.pct"), null);
  assert.match(run("graph()"), /个人收益仍未知/);
  assert.match(run("matrix()"), /暂不入象限/);
});
test("V2 记不清不补写理由，回忆可做假设验证", async () => {
  const { run } = setup();
  await tick();
  run(
    "r.kind='未知'; command('confirm');command('lock');r.provider='模拟';command('finish')",
  );
  assert.equal(run("r.A.state"), 0);
  assert.equal(run("r.hs.length"), 0);
  assert.match(run("verification()"), /市场还原/);
  run(
    "newReview(demo('base'));r.kind='回忆';command('confirm');command('lock');r.provider='模拟';command('finish')",
  );
  assert.equal(run("r.A.state"), 0);
  assert.match(run("verification()"), /回顾性分析/);
  assert.match(run("verification()"), /方向被反驳/);
});
test("V2 完整导出恢复后保留版本，主动确认与跨股跨策略", async () => {
  const { run } = setup();
  await tick();
  run(
    "globalThis.confirm=()=>true;command('confirm');command('lock');r.provider='模拟';command('finish');command('learn');command('saveLearning')",
  );
  assert.equal(run("st.mem.length"), 0);
  run(
    "r.tips[0].yes=true;command('saveLearning');s.code='601012';s.raw='供需与营业收入';s.horizon='半年'",
  );
  assert.match(run("matches()"), /已确认经验/);
  run("s.strategy='交易驱动'");
  assert.doesNotMatch(run("matches()"), /来自已确认经验/);
  run(
    "s.strategy='基本面';command('snapshot');command('rev:'+st.snap[0].id);s.raw='修订';command('snapshot')",
  );
  run("restore(JSON.stringify({format:'decisionmirror-1',data:st}))");
  assert.equal(run("st.snap[0].versions.length"), 2);
  assert.equal(run("st.snap[0].versions[0].raw"), "供需与营业收入");
  assert.equal(run("st.mem.length"), 1);
  run("command('use:'+st.snap[0].id+':0')");
  assert.equal(run("r.kind"), "笔记");
  assert.equal(run("r.trusted"), false);
});
test("V2 公开模式示例一可独立走通且拒绝假设会从验证表移除", async () => {
  const { run, hits } = setup();
  await tick();
  run(
    "publicMode=true;aiEnabled=false;command('confirm');command('yesH:0');command('noH:0')",
  );
  assert.equal(run("activeHyp().length"), 0);
  run("command('noH:0');command('lock');command('finish')");
  assert.equal(run("r.provider"), "模拟");
  assert.equal(run("D.quadrant(r.A,r.B.result)"), "上左");
  assert.match(run("graph()"), /F2/);
  assert.match(run("verification()"), /第四季度/);
  assert.equal(hits(), 0);
});
test("本机事前查询仅传受限任务与时点，带回的资料不进入 A", () => {
  const requests = [],
    parent = {
      postMessage(m) {
        requests.push(m);
      },
    },
    window = {
      parent,
      scrollTo() {},
      addEventListener(k, f) {
        this.receive = f;
      },
    },
    elements = {};
  const location = {
    origin: "http://127.0.0.1:8501",
    pathname: "/component/decisionmirror/index.html",
  };
  const env = vm.createContext({
    parent,
    window,
    location,
    document: { querySelector: (k) => (elements[k] ??= { innerHTML: "" }) },
    DM,
    MK,
    Usage,
    Agent: require("../web/agent"),
    ResizeObserver: class {
      observe() {}
    },
    crypto,
    sessionStorage: { setItem() {}, getItem() {} },
    setTimeout() {},
    clearTimeout() {},
  });
  const run = (js) => vm.runInContext(js, env);
  run(fs.readFileSync("web/ui.js", "utf8"));
  run("newReview(demo('base'))");
  const reply = (data) =>
    window.receive({
      source: parent,
      origin: location.origin,
      data: { type: "streamlit:render", args: { enabled: true, reply: data } },
    });
  reply(null);
  run("command('confirm')");
  const req = requests.at(-1).value;
  assert.deepEqual(Object.keys(req).sort(), [
    "code",
    "id",
    "kind",
    "plan",
    "when",
  ]);
  assert.equal(req.plan.join(","), "notice,income");
  reply({
    id: req.id,
    research: {
      log: [{ tool: "notice", status: "返回", ms: 1 }],
      notices: [["2026-04-05", "123", "未核标题", ""]],
    },
  });
  assert.match(run("confirmView()"), /未核标题/);
  run("command('lock')");
  assert.doesNotMatch(run("JSON.stringify(r.A)"), /未核标题/);
  assert.equal(run("r.provider"), "扶摇");
});
test("V3 公司行动仅触发 change、修价、跨页、导入后重评", async () => {
  const { run } = setup();
  await tick();
  run(
    "globalThis.confirm=()=>true;newReview(demo('cnc'));command('confirm');command('lock');root.onchange({target:{dataset:{field:'action'},value:'已确认无公司行动'}});command('finish')",
  );
  assert.equal(run("r.B.result.action"), "已确认无公司行动");
  assert.equal(run("r.B.result.pricePct.toFixed(2)"), "-2.41");
  assert.equal(run("r.B.result.holding"), "14天4小时20分");
  assert.equal(run("r.B.result.netPct"), null);
  run(
    "command('back2');r.sell='144';command('finish');restore(JSON.stringify({format:'decisionmirror-1',data:st}));command('confirm');command('lock');command('finish')",
  );
  assert.equal(run("r.B.result.action"), "已确认无公司行动");
  assert.equal(run("r.B.result.pricePct.toFixed(2)"), "-1.03");
  run(
    "command('back2');document.querySelector('select[data-field=\"action\"]').value='尚未确认';command('finish')",
  );
  assert.equal(run("r.B.result.grossPct"), null);
  assert.equal(run("r.B.result.side"), 0);
});
test("V3 构造科德复盘、修改经验、拒绝、跨股筛选、来源恢复", async () => {
  const { run } = setup();
  await tick();
  run(
    "globalThis.confirm=()=>true;newReview(demo('cnc'));command('confirm');command('lock');command('finish')",
  );
  assert.match(run("actionEvidence()"), /2026-10-10/);
  assert.match(run("verification()"), /15.49/);
  run(
    "command('learn');command('rejectTip:2');r.tips[0].text='高端制造核对客户验收';r.tips[0].yes=true;command('saveLearning')",
  );
  assert.equal(run("st.mem.length"), 1);
  run("s.code='600000';s.raw='看好银行低估值';s.horizon='一年'");
  assert.doesNotMatch(run("matches()"), /客户验收/);
  run("s.raw='看好高端制造机床技术壁垒'");
  assert.match(run("matches()"), /客户验收/);
  run(
    "command('snapshot');restore(JSON.stringify({format:'decisionmirror-1',data:st}))",
  );
  assert.equal(
    run("st.snap[0].versions[0].linked[0].review===st.mem[0].review"),
    true,
  );
  assert.equal(run("st.mem[0].accepted"), true);
});
test("V3 PDF 文件指纹不同后隔离，不能保留依赖它的旧判定", async () => {
  const { run } = setup();
  await tick();
  run(
    "command('confirm');command('lock');r.provider='模拟';command('finish');checking={key:'F1',id:'x',at:Date.now()};acceptPDF('x',{...D.facts[0],url:D.facts[0].url.split('#')[0],status:'different'})",
  );
  assert.equal(run("st.step"), 1);
  assert.equal(run("r.A"), undefined);
  run("command('lock')");
  assert.equal(run("r.A.state"), 0);
});

test("轻量版 · 空白新标的从一段回忆直接生成复盘，一键确认可见经验", () => {
  const {run,hits} = setup();
  run("newReview(initial().r)");
  assert.equal(run("r.code"),"");
  assert.equal(run("r.kind"),"回忆");
  assert.doesNotMatch(run("entry()"), /data-field="strategy"|data-do="lock"/);
  assert.throws(()=>run("command('reviewNow')"),/股票代码/);
  run(`Object.assign(r, {code:'000001',buyTime:'2026-04-10T10:30',end:'2026-04-24T14:50',
    raw:'看好订单增长，计划持有半年。没有重新核查订单，因担心下跌提前卖出。'});
    command('reviewNow')`);
  assert.equal(run("st.step"),3);
  assert.equal(run("r.A.input.text"),"");
  assert.equal(run("r.A.input.evidence.length"),0);
  assert.equal(run("r.B.result.netPct"), null);
  assert.equal(run("st.mem.length"),0);
  assert.match(run("root.innerHTML"),/在这之前卖出/);
  assert.ok(run("r.tips.length>0 && !r.tips.some(t=>t.yes)"));
  run("command('saveShown')");
  assert.equal(run("st.step"),4);
  assert.equal(run("st.mem.length"),run("r.tips.length"));
  assert.ok(run("st.mem.every(x=>x.accepted && x.code==='000001.SZ')"));
  assert.match(run("root.innerHTML"),/这笔复盘已保存/);
  assert.equal(hits(),0);
});
test("轻量版 · 卖价变化不影响已隔离的事前评价，未填写理由不入象限", () => {
  const {run} = setup();
  run("command('reviewNow')");
  assert.equal(run("D.quadrant(r.A,r.B.result)"),"上左");
  const before = run("JSON.stringify(r.A)");
  run("command('back0');r.sell='1457';command('reviewNow')");
  assert.equal(run("JSON.stringify(r.A)"),before);
  assert.equal(run("D.quadrant(r.A,r.B.result)"),"上右");
  run("command('back0');r.raw='';command('reviewNow')");
  assert.equal(run("r.kind"),"未知");
  assert.equal(run("D.quadrant(r.A,r.B.result)"),null);
});
test("轻量版 · 构造交易缺公司行动时展示价格变动，拒绝项不保存", () => {
  const {run} = setup();
  run("newReview(demo('cnc'));command('reviewNow')");
  assert.equal(run("r.B.result.side"),0);
  assert.match(run("takeaway()"),/-2.41%/);
  const removed = run("r.tips[0].text");
  run("command('learn');command('rejectTip:0');command('back3');command('saveShown')");
  assert.ok(run("st.mem.length"));
  assert.ok(!run("st.mem.map(x=>x.text)").includes(removed));
});
