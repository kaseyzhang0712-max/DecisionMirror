"use strict";
const MK = (() => {
  const valid = (c) => /^(?:6\d{5}\.SH|[03]\d{5}\.SZ)$/.test(c);
  function validate(rows, start, end) {
    if (!rows.length) throw Error("没有日线");
    if (
      rows.some(
        ([d, p], i) =>
          !/^\d{4}-\d\d-\d\d$/.test(d) ||
          d < start ||
          d > end ||
          !Number.isFinite(p) ||
          p <= 0 ||
          (i && d <= rows[i - 1][0]),
      )
    )
      throw Error("日期或收盘价冲突");
    return rows;
  }
  async function load(code, start, end, fetcher = fetch, provider = "搜狐") {
    if (
      !valid(code) ||
      !/^\d{4}-\d\d-\d\d$/.test(start) ||
      !/^\d{4}-\d\d-\d\d$/.test(end) ||
      end < start ||
      Date.parse(end) - Date.parse(start) > 730 * 86400000
    )
      throw Error("代码或区间不支持，最多两年");
    const res = await fetcher.call(
      globalThis,
      "/market?" + new URLSearchParams({ code, start, end, provider }),
      {
        headers: { "X-Mirror": "1" },
        signal: AbortSignal.timeout(35000),
        referrerPolicy: "no-referrer",
      },
    );
    if (!res.ok) throw Error("HTTP " + res.status);
    const m = await res.json();
    if (
      !m.urls?.every((u) =>
        u.startsWith(
          provider === "扶摇"
            ? "https://fuyao.aicubes.cn/api/"
            : "https://q.stock.sohu.com/hisHq?",
        ),
      )
    )
      throw Error();
    for (const n of ["stock", "index"]) validate(m[n], start, end);
    return m;
  }
  function cutoff(m, until) {
    const select = (arr) => arr.filter(([d]) => d + "T15:00" <= until);
    const last = m.stock.at(-1)?.[0],
      lastIdx = m.index.at(-1)?.[0];
    return {
      ...m,
      stock: select(m.stock),
      index: select(m.index),
      through:
        last === lastIdx &&
        last === until.slice(0, 10) &&
        last + "T15:00" > until,
    };
  }
  function diagnose(m, start, end, action) {
    const issues = [];
    if (action === "尚未确认") issues.push("请先核实分红、送转及除权情况");
    else if (action !== "已确认无公司行动")
      issues.push("存在公司行动，缺少可靠调整因子");
    if (!m?.stock?.length || !m?.index?.length)
      issues.push("缺个股或指数有效日线");
    else {
      if (
        m.stock.length !== m.index.length ||
        m.stock.some(([d], i) => d !== m.index[i]?.[0])
      )
        issues.push("个股与指数交易日不一致，需检查停牌或遗漏");
      if (m.stock[0][0] !== start || m.index[0][0] !== start)
        issues.push("买入日缺收盘记录");
      if ([m.stock, m.index].some((xs) => xs.at(-1)[0] !== end) && !m.through)
        issues.push("截止日记录不完整或为非交易日");
      if (m.stock.length < 2 || m.index.length < 2)
        issues.push("至少需要两个已收盘的共同交易日");
    }
    if (issues.length) return { ok: false, issues };
    const change = (xs) => (xs.at(-1)[1] / xs[0][1] - 1) * 100;
    const a = change(m.stock),
      b = change(m.index);
    return { ok: true, change: a, benchmark: b, diff: a - b };
  }

  function aligned(m, start, end) {
    if (
      !m?.stock?.length ||
      m.stock.length !== m.index?.length ||
      m.stock.some(([d], i) => d !== m.index[i][0]) ||
      m.stock[0][0] !== start ||
      (m.stock.at(-1)[0] !== end && !m.through)
    )
      return false;
    return m.stock.length >= 2;
  }
  function simulated() {
    const dates = [
      "10",
      "13",
      "14",
      "15",
      "16",
      "17",
      "20",
      "21",
      "22",
      "23",
      "24",
    ];
    const make = (prices) => prices.map((p, i) => ["2026-04-" + dates[i], p]);
    return {
      source: "模拟行情 · 人工构造 · 仅演示比较方法",
      urls: [],
      stock: make([
        1450, 1441, 1455, 1460, 1445, 1412, 1420, 1426, 1408, 1415, 1420,
      ]),
      index: make([
        3990, 4005, 4009, 3988, 4032, 4020, 4055, 4049, 4063, 4058, 4067,
      ]),
      mock: true,
    };
  }
  return { diagnose, valid, validate, load, aligned, cutoff, simulated };
})();
if (typeof module !== "undefined") module.exports = MK;
