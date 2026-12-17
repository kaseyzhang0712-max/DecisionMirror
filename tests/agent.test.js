const { test } = require("node:test"),
  eq = require("node:assert/strict"),
  A = require("../web/agent");
const raw =
  "光伏板块下跌后，估值或许偏低。我觉得行业可能见底，供需可能改善，打算持有一段时间。";
test("光伏原文四项，模糊持有不等于验证期限", () => {
  const hs = A.extract(raw);
  eq.deepEqual(
    hs.map((x) => x.type),
    ["行业周期", "估值", "供需", "持有计划"],
  );
  eq.ok(hs.every((x) => raw.includes(x.quote)));
  eq.equal(A.attributes(raw).deadline, "");
  eq.equal(A.strategy(hs, "待确认"), "基本面");
  eq.deepEqual(A.plan(hs, "基本面"), ["notice", "income"]);
});
test("模型虚构片段丢弃，技术与混合走不同计划", () => {
  const hs = A.extract("放量突破昨日高点", {
    hypotheses: [{ type: "供需", quote: "我看了库存" }],
  });
  eq.deepEqual(A.plan(hs, "交易驱动"), ["bars"]);
  eq.deepEqual(A.plan(hs, "混合"), ["notice", "income", "bars"]);
  eq.equal(A.strategy(A.extract("营收增长，价格放量突破"), "待确认"), "混合");
});
const D = require("../web/core");
test("回忆可以看到隆基供需反向线索，但无法认证过程", () => {
  const r = {
    kind: "回忆",
    code: "601012.SH",
    strategy: "基本面",
    time: "2026-03-09T10:30",
    end: "2026-09-01T10:00",
    buyTime: "2026-03-09T10:31",
    raw,
  };
  const rows = A.verify(D, r, A.extract(raw), A.filings);
  eq.equal(D.assess(r, A.filings).state, 0);
  eq.equal(rows.find((x) => x.type === "供需").status, "受到削弱");
  eq.equal(rows.find((x) => x.type === "估值").status, "仍待验证");
  eq.deepEqual(
    D.assess(r, A.filings).input.evidence.map((x) => x.id),
    ["L1"],
  );
  r.end = "2026-08-31T15:30";
  eq.equal(
    A.verify(D, r, A.extract(raw), A.filings).find((x) => x.type === "供需")
      .status,
    "仍待验证",
  );
});
test("年报前隔离推导值，同口径 Q4 只由两期原件推算", () => {
  const r = {
    code: "600519.SH",
    time: "2026-04-10T10:30",
    end: "2026-04-14T15:00",
  };
  eq.equal(A.q4(D, r, D.facts), null);
  r.end = "2026-04-24T11:15";
  eq.equal(A.q4(D, r, D.facts).current.toFixed(2), "40384394858.93");
});
const MK = require("../web/market");
test("行情降级逐项定位，个人成交价不是指数比较输入", () => {
  const m = MK.cutoff(MK.simulated(), "2026-04-24T14:59");
  const get = (a = "已确认无公司行动") =>
    MK.diagnose(m, "2026-04-10", "2026-04-24", a);
  eq.ok(get().ok);
  eq.match(get("尚未确认").issues.join(""), /分红/);
  eq.match(get("发生公司行动").issues.join(""), /调整因子/);
  m.stock.shift();
  eq.match(get().issues.join(""), /交易日不一致/);
  eq.match(get().issues.join(""), /买入日/);
});
test("拆解保留失效的触发前件，不用空泛结论代替条件", () => {
  eq.equal(
    A.attributes("年报披露后复核。若同比转负，原假设失效。").fail,
    "若同比转负，原假设失效",
  );
  eq.equal(A.attributes("原假设失效。").fail, "");
  eq.equal(A.attributes("若年报下降则失效。").deadline, "若年报下降则失效");
});
test("未来假设不拿早已结束的报告期作反证", () => {
  const r = {
    code: "601012.SH",
    time: "2026-07-14T13:00",
    end: "2026-09-02T11:00",
  };
  eq.equal(
    A.verify(D, r, A.extract("预计供需改善"), A.filings)[0].status,
    "仍待验证",
  );
});
