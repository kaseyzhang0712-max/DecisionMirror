"use strict";
const Usage = (() => {
  const num = (v) => Number.isSafeInteger(v) && v >= 0;
  const fmt = (v) => (num(v) ? v + " ms" : "待测");
  const status = {
    ok: "通过原文校验",
    invalid: "输出未通过校验",
    network: "连接异常，计费未知",
    skipped: "未发送至模型",
    pending: "等待响应",
    unknown: "未获回执，计费未知",
    http401: "鉴权失败",
    http402: "额度不足",
    http429: "请求受限",
  };
  function calc(ai) {
    if (!ai || ai.calls === 0) return { tokens: "0", price: "¥0", bill: "¥0" };
    const [p, c, t, h, m] = ai.tokens || [];
    if (![p, c, t].every(num) || p + c !== t)
      return { tokens: "未知", price: "未知" };
    const tokens = t + "（输入 " + p + "，输出 " + c + "）";
    if (!num(h) || !num(m) || h + m !== p)
      return { tokens, price: "缓存明细缺失，待核" };
    const low = (0.02 * h + m + 4 * c) / 1e6;
    return {
      tokens: tokens + " · 缓存命中 " + h + " / 未命中 " + m,
      price: "¥" + low.toFixed(8) + " 至 ¥" + (low * 2).toFixed(8),
    };
  }
  function rows(u, actual = "") {
    const list = [u.ai, u.after].filter(Boolean);
    const calls = list.filter((x) => x.calls !== 0);
    const sum = (arr, k) =>
      arr.every((x) => num(x[k])) ? arr.reduce((t, x) => t + x[k], 0) : null;
    const a = !list.length
      ? null
      : {
          calls: calls.some((x) => x.calls == null) ? undefined : calls.length,
          tokens: [0, 1, 2, 3, 4].map((k) =>
            sum(
              calls.map((x) => x.tokens || []),
              k,
            ),
          ),
          ms: sum(calls, "ms"),
        };
    const wall = u.doneMs ?? u.reportMs;
    const io =
      (u.marketMs || 0) +
      (u.preMs || 0) +
      (u.pdfMs || 0) +
      (u.aiMs || 0) +
      (u.afterMs || 0);
    const rest = num(wall) && wall >= io ? wall - io : null;
    const info = (x) =>
      Object.hasOwn(status, x.status) ? status[x.status] : "接口异常";
    const models = [
      u.ai && "意图 " + info(u.ai),
      u.after &&
        "复盘 " + (u.after.status === "ok" ? "引文校验通过" : info(u.after)),
    ].filter(Boolean);
    const s = calc(a),
      bill = /^(?:0|[1-9]\d{0,4})(?:\.\d{1,10})?$/.test(actual)
        ? "¥" + actual + "（本人核账）"
        : "待账单核实";
    return [
      [
        "模型",
        a
          ? "deepseek-flash · " + models.join(" / ")
          : "本地运行，未请求 DeepSeek",
      ],
      [
        "生成请求",
        !a || a.calls === 0
          ? "0 次"
          : a.calls != null
            ? a.calls + " 次"
            : "已发起 " + calls.length + " 次，服务端接收未知",
      ],
      [
        "事前检索",
        u.preAt
          ? num(u.preCount)
            ? u.preCount + " 次 · " + fmt(u.preMs)
            : "回执未知"
          : "仅本地索引",
      ],
      ...[["意图与工具排序",u.ai,u.aiMs],["证据解释",u.after,u.afterMs]].map(([name,x,time])=>
        [name,x ? (x.calls??"未知")+" 次 · "+calc(x).tokens+" Token · "+fmt(time) : "0 次 · 本地规则"]),
      ["独立检索规划","0 次模型调用 · 按假设选择工具，意图阶段可建议排序"],
      ["事前缓存",u.cached?"命中，原请求耗时另列":u.preAt?"未命中":"未查询"],
      ["Token", s.tokens],
      ["模型价目估算", s.price],
      ["模型实际扣费", s.bill || bill],
      ["模型接口耗时", a ? fmt(a.ms) : "未调用"],
      [
        "模型往返",
        a ? "意图 " + fmt(u.aiMs) + " / 复盘 " + fmt(u.afterMs) : "未调用",
      ],
      ["事前异常或空项", String(u.preFailures || 0)],
      [
        "原件版本复核",
        u.pdfCount
          ? u.pdfCount +
            " 次 · " +
            fmt(u.pdfMs) +
            " · 未匹配或失败 " +
            (u.pdfFail || 0) +
            " 次"
          : "未发起",
      ],
      ["系统等待 · 接口往返合计", fmt(io)],
      ["其余时间 · 含阅读、操作、停留与渲染", fmt(rest)],
      ["用户实际操作", "待人工计时"],
      [
        "市场数据",
        ["扶摇", "搜狐", "模拟"].includes(u.provider)
          ? u.provider +
            " · " +
            ({ ok: "日线已返回", failed: "失败", pending: "等待中" }[
              u.market
            ] || "未测")
          : "未联网",
      ],
      [
        "公告首屏",
        { ok: "已返回，未核原文", failed: "不可用" }[u.notice] || "未查询",
      ],
      [
        "市场查询累计",
        u.requests
          ? u.requests +
            " 轮 · " +
            fmt(u.marketMs) +
            " · 失败 " +
            (u.failures || 0) +
            " 轮" +
            (u.reuse ? " · 已复用" : "")
          : "无网络请求",
      ],
      ["至报告就绪", fmt(u.reportMs)],
      ["至经验确认页提交", fmt(u.doneMs)],
    ];
  }
  function report(u, bill) {
    return (
      "# DecisionMirror 单笔测试\n\n" +
      rows(u, bill)
        .map(([k, v]) => "- " + k + "　" + v)
        .join("\n") +
      "\n\n自点击识别起计，报告及经验提交耗时含操作和停留。模型往返包含组件通信。其余时间不能直接视为用户操作耗时。行情耗时按轮累计。未含金融数据与托管费用。模型估算采用 2026-12-16 DeepSeek Flash 人民币闲时与高峰价，实际以账单为准。无回执不推定免费。仅本次会话，不含独立预检。\n"
    );
  }
  return { calc, rows, report };
})();
if (typeof module !== "undefined") module.exports = Usage;
