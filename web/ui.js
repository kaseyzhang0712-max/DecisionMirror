"use strict";
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  D = DM;
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icons = {
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
  note: "M5 3h14v18H5z M9 8h6M9 12h6M9 16h3",
  chat: "M4 4h16v13H9l-5 4z M8 9h8M8 13h4",
  unknown:
    "M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0 M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17v.1",
  clock: "M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0 M12 7v6l4 2",
  box: "M4 4h16v16H4z M4 9h16 M9 9v11",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14",
  camera: "M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  tick: "M4 12l5 5L20 6",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  upload: "M12 16V4M7 9l5-5 5 5M4 15v5h16v-5",
  layers: "M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5",
  spark: "M10 3l2.5 7 6.5 2-6.5 2-2.5 7-2.5-7L1 12l6.5-2z M19 2v6m-3-3h6",
};
const icon = (n) =>
  '<svg class="ico" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="' +
  icons[n] +
  '"/></svg>';
const btn = (name, label, cl = "", i = "") =>
  `<button type="button" data-do="${name}" class="${cl}">${i ? icon(i) : ""}${label}</button>`;
const badge = (t, cl = "") => `<span class="pill ${cl}">${esc(t)}</span>`;
const card = (t, c, cl = "") =>
  `<section class="card ${cl}">${t ? "<h2>" + t + "</h2>" : ""}${c}</section>`;
const time = (t) => esc(t?.replace("T", " ") || "时间未知");
const opt = (ls, v) =>
  ls
    .map((i) => {
      let [x, y] = Array.isArray(i) ? i : [i, i];
      return `<option value="${esc(x)}" ${v === x ? "selected" : ""}>${esc(y)}</option>`;
    })
    .join("");
const msg = (t, c = "hint") => `<div class="${c}">${esc(t)}</div>`;
const pct = (n) => (n == null ? "—" : (n > 0 ? "+" : "") + n.toFixed(2) + "%");
let timer;
function toast(t) {
  clearTimeout(timer);
  $("#toast").textContent = t;
  timer = setTimeout(() => ($("#toast").textContent = ""), 4500);
}
const strats = ["基本面", "交易驱动", "混合", "待确认"];
const uid = () => crypto.randomUUID?.() || String(Date.now()) + Math.random();
function demo(mode = "base") {
  if (mode === "cnc")
    return {
      ...demo("new"),
      mode,
      kind: "回忆",
      code: "688305.SH",
      time: "2026-04-10T10:30",
      buyTime: "2026-04-10T10:30",
      end: "2026-04-24T14:50",
      buy: "145.5",
      sell: "142",
      raw: "看好五轴数控机床的技术壁垒、自主研发能力和国产替代机会，预计订单增长、盈利增长，计划持有半年。",
      execution:
        "没有重新核查订单、研发进展、行业需求和估值，担心股价继续下跌而提前卖出，未设定明确退出条件。",
    };
  if (mode === "solar")
    return {
      ...demo("new"),
      mode,
      code: "601012.SH",
      time: "2026-04-10T10:00",
      buyTime: "2026-04-10T10:30",
      end: "2026-09-02T14:00",
      kind: "回忆",
      raw: "我觉得光伏行业快见底了，估值可能偏低，供需会逐渐改善，打算持有一段时间。",
    };
  const trade = mode === "trade",
    empty = mode === "new",
    bad = mode === "rumor";
  return {
    mode,
    code: empty ? "" : "600519.SH",
    time: empty ? "" : "2026-04-10T10:00",
    kind: empty ? "回忆" : "笔记",
    raw: empty
      ? ""
      : trade
        ? "成交量放大，放量突破前高。计划三个交易日后复核，若跌回前高以下就重新评估。"
        : bad
          ? "仅凭未经核实的消息判断营业收入会上升，没有核实就决定参与。"
          : "三季报显示前三季营业收入同比增长 6.36%。我预计 2025 年全年营业收入同比增长，年报披露时复核。若同比转负，原假设失效。",
    claim: empty ? "" : "2026-04-10T09:40",
    cert: !empty,
    read: [],
    strategy: "",
    buyTime: empty ? "" : "2026-04-10T10:30",
    end: empty ? "" : bad ? "2026-04-15T14:50" : "2026-04-24T14:50",
    buy: empty ? "" : "1455",
    sell: empty ? "" : bad ? "1466" : "1420",
    qty: empty ? "" : "100",
    fee: empty ? "" : "0",
    execution: "",
    action: empty ? "尚未确认" : "已确认无公司行动",
    open: "已卖出",
    seen: "",
    evaluate: "",
    awareness: "无法确认",
    later: "",
    laterTime: "",
    changes: [],
    eventTitle: "",
    eventDate: "",
    eventSrc: "",
    eventText: "",
    choice: "暂不判断",
    attribution: "",
    history: [],
    id: uid(),
    provider: empty ? "不联网，仅使用已核实的公开资料" : "搜狐",
    extra: false,
  };
}
const snapBlank = () => ({
  code: "",
  strategy: "基本面",
  raw: "",
  horizon: "",
  fail: "",
  id: uid(),
});
const initial = () => ({
  r: demo("new"),
  step: 0,
  page: "review",
  mem: [],
  snap: [],
  s: snapBlank(),
  log: [],
});
let st = initial(),
  r = st.r,
  s = st.s,
  market = null,
  marketState = "",
  enabled = false,
  pending = null;
const embedded =
  window.parent !== window && location.pathname.includes("component");
function post(type, opts) {
  if (embedded)
    parent.postMessage(
      { isStreamlitMessage: true, type: "streamlit:" + type, ...opts },
      location.origin,
    );
}
const secrets = (t) =>
  /(?:sk-[a-zA-Z0-9_-]{10,}|(?:api[_ -]?key|bearer|令牌|密钥)\s*[:=： ]+\s*[^\s"]{8,}|gh[pousr]_[a-zA-Z0-9]{20,})/i.test(
    t,
  );
function store() {
  try {
    if (secrets(JSON.stringify(st))) return false;
    sessionStorage.setItem("dm7", JSON.stringify(st));
    sessionStorage.setItem(
      "dm7.usage",
      JSON.stringify({ id: r.id, usage, sentRaw }),
    );
    return true;
  } catch {
    return false;
  }
}
function field(
  key,
  title,
  type = "text",
  choices = [],
  cl = "",
  obj = r,
  ph = "",
) {
  const v = obj[key] ?? "",
    data = `data-field="${key}" data-obj="${obj === s ? "s" : "r"}" aria-label="${esc(title)}"`;
  if (type === "check")
    return `<label class="check ${cl}"><input type="checkbox" ${data} ${v ? "checked" : ""}>${esc(title)}</label>`;
  return `<label class="${cl}"><span>${esc(title)}</span>${type === "select" ? `<select ${data}>${opt(choices, v)}</select>` : type === "area" ? `<textarea maxlength="800" ${data} placeholder="${esc(ph)}">${esc(v)}</textarea>` : `<input ${data} type="${type}" value="${esc(v)}" maxlength="160" placeholder="${esc(ph)}" ${type === "number" ? 'min="0" step="any"' : ""}>`}</label>`;
}
const art = `<svg class="art" viewBox="0 0 380 175" fill="none" aria-hidden="true"><defs><linearGradient id="sky" x2="0%" y2="100%"><stop stop-color="#103a39"/><stop offset="1" stop-color="#28685d"/></linearGradient><linearGradient id="sun" x2="0%" y2="100%"><stop stop-color="#ffe2a1"/><stop offset="1" stop-color="#f5bc6b"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h380v175H0z"/><g stroke="#a9d7be" opacity=".25"><circle cx="246" cy="87" r="81"/><circle cx="246" cy="87" r="62"/><path d="M246 0v175M0 87h380" stroke-dasharray="3 4"/></g><circle cx="246" cy="87" r="42" fill="url(#sun)"/><path fill="#75b6a0" d="M0 119 62 85 90 92 158 64 216 92 271 101 326 67 380 85V175H0Z"/><path fill="#418b78" d="M0 79 62 110 123 86 183 112 237 99 265 115 350 84 380 101V175H0Z"/><path fill="#215f55" d="m0 100 60 10 34 14 66 4 66-16 41 10 113-29v82H0Z"/><path fill="#a1d4ba" d="M163 123q92-10 122 0l-51 8 28 6-65 10 80 28H97l137-37-34-6 55-9Z"/><path fill="#0d4542" d="m0 113 58 17 91 11 34 6-76 28H0Zm380-5-97 29-62 11 55 27h104Z"/><g stroke="#8ec4a5" stroke-width=".8" opacity=".42"><path d="m0 122 55 16 68 8 30 4-64 25M0 136l75 16 36 1-53 22M380 114l-110 31-21 4 62 26M380 126l-82 22 49 27M0 102l74 19 47 9"/></g><g stroke="#b7dacc" stroke-linecap="round"><path d="m75 49 5 2 5-5m9-5 4 2 4-5m-32-2 4 2 4-4"/></g></svg>`;
function hero() {
  return `<div class="card hero"><div class="copy"><div class="eyebrow">${icon("lock")} 结果盲评</div><h2>先回到做决定的那一刻</h2><p>先看当时的理由，再对照后来发生的事。回忆可以帮助复盘，但不会被当作当时的记录。</p></div>${art}</div>`;
}
function panels(a, b) {
  return `<div class="grid"><div class="stack">${a}</div><div class="stack">${b}</div></div>`;
}
function head(t, sub, actions = "") {
  return `<div class="head row"><div><h1>${t}</h1><p>${sub}</p></div>${actions}</div>`;
}
const details = (t, c) => `<details><summary>${esc(t)}</summary>${c}</details>`;
function sources() {
  return D.facts
    .concat(Agent.filings)
    .filter((e) => e.code === r.code)
    .map((e) => (r.conflicts?.includes(e.id) ? { ...e, conflict: true } : e))
    .concat(
      r.eventTitle && r.eventSrc
        ? [
            {
              id: "U1",
              code: r.code,
              at: r.eventDate,
              version: r.eventDate,
              title: r.eventTitle,
              source: r.eventSrc,
              text: r.eventText,
              type: "补录",
              uncertain: true,
              field: "用户补充 · 来源与版本未经独立核实",
            },
          ]
        : [],
    );
}
let checking = null,
  checks = {};
function pdfStatus(e) {
  if (st.step === 0 || st.step === 2) return "";
  const t = checks[e.id];
  return !e.url
    ? ""
    : checking?.key === e.id
      ? msg("正在读取固定版本 PDF…")
      : t
        ? msg(
            (t.cached ? "缓存 · " : "") +
              ({
                match: "PDF 指纹一致，已对应核过的原件",
                unavailable: "无法取得有效 PDF，仅保留此前核过的版本",
                different: "文件指纹改变，当前版本待核，已隔离",
                timeout: "原件获取超时，保留离线核对版本",
              }[t.status] || "无法核对当前原件，保留离线核对版本") +
              " · " +
              (t.reason ? t.reason + " · " : "") +
              (t.fetched ? new Date(t.fetched).toLocaleString("zh-CN", {timeZone:"Asia/Shanghai"}) + " 北京时间" : "本次") +
              " · " +
              t.ms +
              " ms",
            t.status === "match" ? "good" : "warn",
          )
        : btn("pdf:" + e.id, "联网复核 PDF 版本", "plain");
}
function acceptPDF(id, data) {
  if (!checking || checking.id !== id) return;
  const { key, at } = checking;
  const e = sources().find((x) => x.id === key);
  checking = null;
  const valid =
    data?.id === key &&
    data?.code === e?.code &&
    data.at === e.at &&
    data.url === e.url.split("#")[0] &&
    ["match", "different", "timeout", "unavailable"].includes(data.status);
  checks[key] = valid ? data : { status: "unavailable", ms: Date.now() - at };
  usage.pdfMs = (usage.pdfMs || 0) + Date.now() - at;
  usage.pdfCount = (usage.pdfCount || 0) + 1;
  if (checks[key].status !== "match") usage.pdfFail = (usage.pdfFail || 0) + 1;
  if (checks[key].status === "different") {
    r["known" + key] = false;
    r.conflicts = [...new Set([...(r.conflicts || []), key])];
    if (st.step > 1) {
      delete r.A;
      delete r.B;
      delete r.insight;
      go(1);
      toast("原件版本变化，需重新锁定。旧版评价只保留在历史。");
      return;
    }
  }
  render();
}
async function pdf(key) {
  const e = sources().find((x) => x.id === key && x.url);
  if (
    !e ||
    checking ||
    !(st.step === 1
      ? D.phase(e, r.time) === "事前公开"
      : st.step === 3 && D.phase(e, r.end) === "事前公开")
  )
    return;
  const id = uid();
  checking = { id, key, at: Date.now() };
  render();
  if (embedded) {
    post("setComponentValue", {
      value: { kind: "original", id, key },
      dataType: "json",
    });
    setTimeout(() => acceptPDF(id), 24000);
    return;
  }
  try {
    const res = await fetch("/api/original?id=" + encodeURIComponent(key), {
      signal: AbortSignal.timeout(11000),
      referrerPolicy: "no-referrer",
    });
    acceptPDF(id, await res.json());
  } catch {
    acceptPDF(id);
  }
}
function ev(e) {
  return (
    `<p><strong>${esc(e.title)}</strong></p><p>${esc(e.text)}</p>` +
    pdfStatus(e) +
    details(
      e.id + " · 核对出处",
      `<small>${esc(e.field)}<br>报告期 ${esc(e.period || "未知")} · 披露 ${time(e.at)}<br>版本 ${time(e.version)} · ${e.id === "U1" ? "用户声明" : "公开原件 · 2026-12-16 核对"}</small>${e.url ? `<a target="_blank" rel="noopener noreferrer" href="${e.url}">${esc(e.source)}</a>` : esc(e.source)}${e.id === "F2" ? '<br><a target="_blank" rel="noopener noreferrer" href="https://www.xinhuanet.com/enterprise/20260417/340a7d4e5e114425938635001a79efe4/c.html">晚间发布报道</a>' : ""}`,
    )
  );
}
function entry() {
  const external = ["笔记", "聊天"].includes(r.kind),
    fixed = r.kind === "系统快照", sold = r.open === "已卖出";
  const evidence = sources().filter(e => D.phase(e,r.time || r.buyTime) === "事前公开");
  const note = fixed ? msg("来自本次会话的投前快照，编辑将转为补录。") :
    external ? '<div class="form">' +
      field("kind","记录来源","select",[["笔记","历史笔记"],["聊天","历史聊天"]]) +
      field("claim","写下原文的时间（可留空）","datetime-local") +
      field("cert","我确认原文和时间来自当时的记录","check",[],"wide") + '</div>' :
      '<small>默认按回忆整理。记不清就留空，只回顾持有过程。</small>';
  const more = details("补充成交价、费用和分红（选填）",
    '<div class="form">' + field("buy","买入价（元）","number") +
    field("sell",sold ? "卖出价（元）" : "截止估算价（元）","number") +
    (sold ? field("qty","股数","number") + field("fee","买卖总费用含税（元）","number") : "") +
    field("action","期间有分红、送股或转增吗？","select",D.actions,"wide") +
    '</div><small>只填价格可看价格变化。核算净收益还需股数、费用和分红送转情况。</small>') +
    details("补充决策时间、后续行动与资料（选填）",
      (fixed ? msg("快照时间 " + r.time) : field("time","做决定的时间（与买入时间不同再填）","datetime-local")) +
      field("execution","后来做了什么，为什么？（事后回忆）","area",[],"gap") +
      field("later","持有期间的另一次决定","area",[],"gap") +
      field("laterTime","这次决定的时间","datetime-local",[],"gap") +
      r.changes.map((x,i)=>'<div class="row item">'+time(x.at)+' '+esc(x.text)+btn("remove:"+i,"移除","plain")+'</div>').join("") +
      (external || fixed ? evidence.map(e => field("known"+e.id,"当时已读且原文提到 "+e.title,"check",[],"gap")).join("") : "") +
      follow()) +
    (embedded || enabled ? details("联网查询设置",field("provider","行情来源","select",marketOptions()) +
       (enabled ? field("noResearch","跳过买入前的资料查询","check",[],"gap") : "")) : "");
  return panels(card("这次投资是怎么发生的？",
    (r.mode !== "new" ? badge("构造案例 · 交易与经历为模拟","amber") : "") +
    '<div class="form">' + field("code","股票代码","text",[],"",r,"如 600519") +
    field("open","现在的状态","select",["已卖出","持有中"]) +
    field("buyTime","买入时间","datetime-local") +
    field("end",sold ? "卖出时间" : "复盘截止时间","datetime-local") + '</div>' +
    '<small id="company">'+esc(companies[ticker(r.code)] || "")+'</small><small>北京时间。默认按买入时做决定，若更早决定可在下方补充。</small>' +
    field("raw",external || fixed ? "当时写下的理由（原文）" : "当时为什么买，后来发生了什么？","area",[],"gap",r,
      "例如，我看好公司的订单增长，原计划持有半年。两周后担心继续下跌就卖了，没有再核查订单。") +
    note + (fixed ? "" : btn("kind:"+(external?"回忆":"笔记"),external?"改用回忆":"我有当时写下的记录","plain")) +
    more + (aiEnabled && !usage.ai ? field("planAI","允许发送匿名买入理由与计划给 DeepSeek，可能收费","check",[],"gap") : "") +
    (enabled ? '<small>默认向扶摇发送代码和日期，查询可能消耗额度。可在联网设置中关闭。</small>' : "") +
    '<div class="foot"><small id="save">草稿暂存于当前标签页</small>'+btn("reviewNow","生成复盘报告","primary","spark")+'</div>'),
    hero() + card("写一段经历就够了",
      '<p>可以写下当时的理由、原本想持有多久、后来为什么改变计划。系统会整理出值得验证的判断。</p>' +
      '<small>'+((enabled ? "扶摇查询已启用，实际结果以回执为准。" : "未启用扶摇，仅使用已收录的公司资料。") + (aiEnabled ? "可选 DeepSeek 辅助整理。" : "按本地规则整理，未启用大模型。"))+'</small>'));
}
let quick = false;
function advanceQuick() {
  if (!quick || waiting || researching) return;
  try {
    command("lock");
    quick = false;
    command("finish");
  } catch (e) {
    quick = false;
    go(0);
    toast(e.message);
  }
}
let aiEnabled = false,
  waiting = null,
  usage = {},
  queryAt = 0,
  sentRaw = null;
const gaps = {
  依据: "当时哪条可核实的公开资料支持了这个判断？",
  期限: "你当时打算在什么时间或事件后复核？",
  失效条件: "当时哪些情况会让你重新评估这项判断？",
  交易信号: "当时用什么可观察的信号和参照来验证计划？",
};
function aiCard() {
  if (r.kind === "未知" || D.leak(intentText())) return "";
  if (publicMode && !aiEnabled)
    return msg("公开演示 · 本地分类与规则拆解，不向外部服务发送原文。");
  if (!aiEnabled && !usage.ai)
    return msg("DeepSeek 未配置，使用本地识别。原文留在当前浏览器。");
  if (waiting) return msg("正在核对原文，最多等候 28 秒。");
  if (usage.ai) {
    const a = usage.ai;
    if (sentRaw !== r.raw)
      return msg("原文已修改，旧模型分析已停用。本次不重复调用。");
    if (a.status !== "ok")
      return msg(
        Usage.rows(usage)[0][1] + "。保留本地识别，不自动重试。",
        "warn",
      );
    return (
      '<div class="item">' +
      badge("DeepSeek · " + a.intent) +
      "<p>原文依据　「" +
      esc(a.quote) +
      "」</p><small>待核对　" +
      esc(a.gap) +
      " · 仅作提示，策略由你确认。</small>" +
      (a.intent !== r.strategy && a.intent !== "待确认"
        ? msg("模型分类与原文规则不一致，保留上方选择。可手动修改。")
        : "") +
      "</div>"
    );
  }
  if (
    r.raw.length > 600 ||
    r.raw.trim().length < 2 ||
    /[a-zA-Z0-9_-]{24,}|\d{11}|sk-/i.test(r.raw)
  )
    return msg("原文长度或隐私检查未通过，仅使用本地模型。");
  return (
    '<div class="item"><small>可选 · 点击后仅发送上方匿名原文给 DeepSeek，最多一次，可能收费。请先移除身份、持仓与结果信息。</small>' +
    btn("askAI", "用 DeepSeek 核对", "plain", "spark") +
    "</div>"
  );
}
function acceptAI(id, a) {
  if (!id || id !== waiting) return;
  waiting = null;
  usage.aiMs = Date.now() - usage.aiAt;
  if (
    a?.status === "ok" &&
    (!strats.includes(a.intent) ||
      !Object.hasOwn({ ...gaps, 无明显缺口: true }, a.gap) ||
      typeof a.quote !== "string" ||
      a.quote.length < 2 ||
      !intentText().includes(a.quote))
  )
    a = { ...a, status: "invalid" };
  usage.ai = a || { status: "unknown" };
  if (a?.status === "ok" && r.raw === sentRaw) {
    const old = (r.hs || []).filter((x) => x.status !== "待确认");
    r.hs = [
      ...old,
      ...Agent.extract(r.raw, a).filter(
        (x) => !old.some((o) => o.type === x.type || o.quote === x.quote),
      ),
    ];
  }
  if ((quick || (r.planAI && !r.probed)) && st.step === 1) {
    if (r.kind !== "系统快照")
      r.strategy = Agent.strategy(activeHyp(), r.strategy);
    getResearch();
    advanceQuick();
  }
  render();
}
function intentText(){
  return r.kind==="回忆" ? Agent.narrative(r.raw).entry : r.raw;
}
async function askAI() {
  const raw = intentText();
  if (
    !aiEnabled ||
    waiting ||
    usage.ai ||
    st.step !== 1 ||
    raw.trim().length < 2 ||
    raw.length > 600 ||
    r.kind === "未知" ||
    D.leak(raw)
  )
    return;
  validText(r.raw);
  const id = (waiting = uid());
  sentRaw = r.raw;
  usage.aiAt = Date.now();
  usage.ai = { status: "pending" };
  render();
  if (embedded) {
    post("setComponentValue", {
      value: { id, kind: "intent", raw },
      dataType: "json",
    });
    setTimeout(() => acceptAI(id), 28000);
    return;
  }
  try {
    const res = await fetch("/intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(25000),
      referrerPolicy: "no-referrer",
    });
    acceptAI(id, await res.json());
  } catch {
    acceptAI(id);
  }
}
function stats() {
  if (!usage.at) return "";
  return details(
    "本次用量与耗时",
    Usage.rows(usage)
      .map(
        ([k, v]) =>
          '<div class="row"><small>' +
          esc(k) +
          "</small><strong>" +
          esc(v) +
          "</strong></div>",
      )
      .join("") +
      "<small>从生成复盘开始，含本人操作时间。模型估算按 2026-12-16 闲时与高峰单价，不含行情。导出仅含统计，不含原文、账户或交易。</small>" +
      ((usage.ai && usage.ai.calls !== 0) ||
      (usage.after && usage.after.calls !== 0)
        ? '<label>已核实的本次模型实扣金额（元，选填）<input id="receipt" inputmode="decimal" placeholder="无单笔账单请留空"></label>'
        : "") +
      btn("usage", "导出测试记录", "plain", "download"),
  );
}
function notes() {
  if (!market || !Object.hasOwn(market, "notices")) return "";
  const ls = market.notices;
  return details(
    "扶摇公告线索 · " + (ls ? ls.length + " 条" : "未获取"),
    "<small>仅最近一页，最多列五条，排除买入及结束当日。标题与序号供核验，未核原文和版本，不影响过程评价。</small>" +
      (!ls
        ? msg("公告接口失败，保留日线。", "warn")
        : !ls.length
          ? msg("本页无可用记录，不能据此断定期间没有公告。")
          : ls
              .map(
                ([d, id, t]) =>
                  '<div class="item"><small>' +
                  esc(d) +
                  " · seq " +
                  esc(id) +
                  "</small>" +
                  esc(t) +
                  "</div>",
              )
              .join("")),
  );
}

let hosted = false, publicMode = !embedded,
  researching = null,
  research = null;
const companies = {
  "688305.SH": "科德数控",
  "601012.SH": "隆基绿能",
  "600519.SH": "贵州茅台",
};
function ticker(x) {
  const c = x.trim().toUpperCase();
  return /^\d{6}$/.test(c) ? c + (c[0] === "6" ? ".SH" : ".SZ") : c;
}
function prePlan() {
  return Agent.plan(activeHyp(), r.strategy);
}
function stopResearch(id, data) {
  if (!id || id !== researching) return;
  researching = null;
  research = data || { stop: "超时或未取得回执，核查权限与网络", log: [] };
  usage.cached = !!research.cached;
  usage.preMs = (usage.preMs || 0) + Date.now() - usage.preAt;
  usage.preCount =
    (usage.preCount || 0) + (research.cached ? 0 : research.log.length);
  usage.preFailures =
    (usage.preFailures || 0) +
    (research.cached
      ? 0
      : research.log.filter((x) => !["返回","版本待核"].includes(x.status)).length) +
    Number(!!research.stop && !research.log.length);
  if (quick) return advanceQuick();
  render();
}
function getResearch() {
  if (!enabled || researching || r.noResearch || r.probed) return;
  if ((usage.preCount || 0) >= 5 || usage.preAt) {
    research = {
      stop: "本次复盘已执行事前查询，修改后仅查原件索引。",
      log: [],
    };
    render();
    return;
  }
  const allowed = prePlan().filter(k=>embedded || k==="income");
  if (!allowed.length) return;
  const id = (researching = uid());
  r.probed = true;
  usage.preAt = Date.now();
  const priorities =
      sentRaw === r.raw &&
      usage.ai?.status === "ok" &&
      Array.isArray(usage.ai.tools)
        ? usage.ai.tools.filter((k) => allowed.includes(k))
        : [];
  r.plan = [...new Set([...priorities, ...allowed])];
  r.modelPlan = priorities.length > 0;
  render();
  if (!embedded) {
    fetch("/research",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({code:r.code,when:r.time,plan:r.plan}),signal:AbortSignal.timeout(15000)})
      .then(async res => stopResearch(id,res.ok ? await res.json() : {log:[],stop:"财务查询未完成 · HTTP "+res.status}))
      .catch(()=>stopResearch(id));
    return;
  }
  post("setComponentValue", {
    value: { kind: "research", id, code: r.code, when: r.time, plan: r.plan },
    dataType: "json",
  });
  setTimeout(() => stopResearch(id), 34000);
}
function researchView() {
  const pre = sources().filter(
    (e) => D.phase(e, r.time) === "事前公开" && !e.uncertain,
  );
  const plan = prePlan();
  let html = msg(
    "已按标的和决策时间筛查原件 · " + pre.length + " 份在时间范围内。",
  );
  const x = research;
  if (r.modelPlan && r.probed)
    html += msg("按模型建议排序，程序限定工具并补足必要查询。");
  if (!x && enabled && researching)
    html += msg(
      "正在检索扶摇 · " + r.plan.map((k) => Agent.purpose[k]).join("、"),
    );
  if (r.conflicts?.length)
    html += msg("版本不一致，已隔离原件 " + r.conflicts.join("、"), "warn");
  if (!x && !researching)
    html += `<small>${esc(!enabled ? "当前仅查本地原件索引，未连接扶摇。" : r.noResearch ? "本次已跳过联网。" : "此前查询未保留，当前仅显示原件。")}</small>`;
  if (!x)
    html += `<p>建议核验　${esc(plan.map((k) => Agent.purpose[k]).join("、"))}</p>`;
  if (activeHyp().some((h) => h.type === "估值"))
    html += msg("估值接口仅有最新快照，未回填历史分位。");
  if (!x) return html;
  if (x.stop) html += msg(x.stop, "warn");
  if (x.log?.length)
    html += details(
      (x.cached ? "使用缓存 · " : "扶摇 · ") + x.log.length + " 条查询记录",
      x.log
        .map(
          (l) =>
            `<p>${esc(Agent.purpose[l.tool])} · ${esc(l.status)} · ${esc(l.ms)} ms</p><small>${esc([x.cached?"缓存 · 原始请求":"网络请求",l.started,l.code,l.path,"HTTP "+(l.http??"未知"),"业务码 "+(l.business??"未知"),(l.rows??"未知")+" 行"].join(" · "))}</small>`,
        )
        .join("") +
        `<small>${esc(r.code)} · 决策时点 ${time(r.time)}。只按初始分类执行一次，后续修改不自动重查。</small>`,
    );
  if (x.audit?.length) {
    html += details(
      "年度利润表原始字段 · 待核 " + x.audit.length + " 行",
      msg(
        "按报告期降序。仅展示决策日前返回值，披露日按接口标记。未知本期、比较期及历史版本，不进入盲评。",
      ) +
        x.audit
          .map(
            (v) =>
              '<div class="item">' +
              esc(v.period) +
              " · 接口日期 " +
              esc(v.at) +
              "<br>" +
              esc(v.flags.join(" / ") || "版本待核") +
              "<pre>" +
              esc(JSON.stringify(v, null, 2)) +
              "</pre></div>",
          )
          .join(""),
    );
  }
  if (x.income?.length) {
    html += `<div class="item"><strong>接口年度收入候选 · 版本待核</strong>${x.income.map(([d, at, v]) => `<p>${esc(d)}　${(v / 1e8).toFixed(2)} 亿元<br><small>接口标注日期 ${esc(at)}</small></p>`).join("")}<small>扶摇 income-statements · operating_income，原币元转亿元。需核实营业总收入与营业收入的映射及历史版本。</small></div>`;
  }
  if (x.bars?.length) {
    const last = x.bars.at(-1),
      vs = x.bars.slice(-6, -1).map((b) => b[2]),
      ok = vs.length === 5 && vs.every((v) => v > 0) && last[2] != null;
    html += `<div class="item"><strong>最近已完成日线 · 待核</strong><p>${esc(last[0])} 收盘 ${last[1]} 元${ok ? "，成交量为此前五条日线均量的 " + ((last[2] * 5) / vs.reduce((a, b) => a + b, 0)).toFixed(2) + " 倍。" : "，可比成交量不足。"}</p><small>扶摇历史日线 · close_price 元 / volume 股，申请不复权。未核停牌、除权及历史版本。</small></div>`;
  }
  if (x.notices?.length) {
    const ls = x.notices
      .slice()
      .sort(
        (a, b) =>
          Number(/年度报告|季度报告|业绩/.test(b[2])) -
          Number(/年度报告|季度报告|业绩/.test(a[2])),
      )
      .slice(0, 5);
    html += `<h3>公告线索 · 未核原文</h3>${ls.map(([d, id, title, url]) => `<div class="item"><small>${esc(d)} · seq ${esc(id)}</small>${esc(title)} ${url ? `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">核对来源</a>` : ""}<small>原文未核 · ${url ? "未建立对应原件版本" : "无可核白名单链接"}，不用于判定。</small></div>`).join("")}`;
  }
  return (
    html +
    `<small>本机公告回看最多 365 天及 3 页，公开联网仅查年度利润表和持有期市场背景。候选数据不进入盲评。</small>`
  );
}

function activeHyp() {
  return (r.hs || []).filter(
    (x) =>
      x.status !== "拒绝" &&
      Agent.types.includes(x.type) &&
      r.raw.includes(x.quote),
  );
}
function hypotheses() {
  if (!r.hs?.length) return "";
  const a = Agent.attributes(r.raw, sentRaw === r.raw ? usage.ai : null);
  const lines = r.hs
    .map(
      (
        x,
        i,
      ) => `<div class="hyp"><div class="row"><strong>H${i + 1} · ${esc(x.type)}</strong>${badge(x.status, x.status === "已确认" ? "" : "gray")}</div>
 <p>「${esc(x.quote)}」</p><small>${esc(x.origin)}${x.meaning && x.meaning !== x.type + " · " + x.quote ? " · 理解　" + esc(x.meaning) : ""}<br>建议核验　${esc(Agent.metric(x, r))}</small>
 <div class="flex">${btn("yesH:" + i, "确认", "plain")}${btn("editH:" + i, "修改", "plain")}${btn("noH:" + i, x.status === "拒绝" ? "恢复" : "拒绝", "plain")}</div>
 ${x.editing ? `<label>类型<select id="typeH${i}">${opt(Agent.types, x.type)}</select></label><label>结构化理解<input id="meaningH${i}" value="${esc(x.meaning || x.type)}" maxlength="160"></label><label>连续原文<input id="quoteH${i}" value="${esc(x.quote)}" maxlength="160"></label>${btn("applyH:" + i, "应用修改")}` : ""}</div>`,
    )
    .join("");
  return `<h3>拆解当时的判断</h3><small>指标是核验建议。确认或修改只影响复盘，不改写原文。</small>${lines}
 <div class="item">复核期限　${esc(a.deadline || "未识别明确期限")}<br>失效条件　${esc(a.fail || "未识别明确条件")}</div>
 ${a.suggested.length ? msg("模型补充候选，待核对 · " + a.suggested.join(" / ")) : ""}`;
}
function questions() {
  const a = Agent.attributes(r.raw),
    types = activeHyp().map((x) => x.type),
    q = [];
  if (sentRaw === r.raw && usage.ai?.status === "ok" && gaps[usage.ai.gap])
    q.push(gaps[usage.ai.gap]);
  if (types.some((t) => /研发能力|技术壁垒/.test(t)))
    q.push("你用哪项客户验证、订单或交付记录判断技术优势？");
  else if (types.includes("估值"))
    q.push("当时说的低估，是与自己的历史区间还是同行相比？");
  else if (types.includes("量价趋势"))
    q.push("当时用什么时段和价量基准确认信号？");
  else if (types.includes("供需"))
    q.push("哪项订单、价格或库存变化能区分供需改善与短期波动？");
  else if (!r.knownF1) q.push(gaps["依据"]);
  if (!a.deadline) q.push(gaps["期限"]);
  if (!a.fail) q.push(gaps["失效条件"]);
  return [...new Set(q)].slice(0, 2).join(" ");
}
function manageH(k, i) {
  const x = r.hs[i];
  if (!x) return;
  if (k === "applyH") {
    const quote = $("#quoteH" + i).value.trim(),
      type = $("#typeH" + i).value;
    assert(
      quote.length >= 2 && r.raw.includes(quote) && Agent.types.includes(type),
      "请从原文中连续选取至少两个字。",
    );
    const meaning = $("#meaningH" + i)?.value?.trim() || type + " · " + quote;
    validText(meaning);
    Object.assign(x, {
      type,
      quote,
      meaning,
      origin: "本人修订提取",
      status: "已确认",
    });
  }
  if (k === "yesH") x.status = "已确认";
  if (k === "noH") x.status = x.status === "拒绝" ? "待确认" : "拒绝";
  x.editing = k === "editH" && !x.editing;
  render();
}

function confirmView() {
  const pre = sources()
      .filter((e) => D.phase(e, r.time) === "事前公开")
      .reverse(),
    f = r.strategy === "基本面";
  const q = questions();
  return panels(
    card(
      "确认原始背景",
      `<blockquote>${esc(r.raw || "未提供理由")}</blockquote>${badge(D.quality(r), "gray")} <small class="gap">系统录入 ${time(r.created)} · 版本 v${r.history.length + 1}</small>
 <div class="form">${field("strategy", "本次主要策略", "select", strats)}<label><span>本地综合识别</span>${badge(Agent.strategy(activeHyp(), D.infer(r.raw)))}<small>可更正，模型分类不作为原始理由。</small></label></div>
 ${aiCard()} ${hypotheses()} ${r.kind === "未知" || !q ? "" : `<div class="gap2"><h3>${esc(q)}</h3>${field("reflection", "可跳过 · 本次补充仅作回忆", "text", [], "", r, "只写能回忆起的内容")}</div>`}
 <hr><h3>决策前公开的资料</h3>${pre.map((e) => `<div class="item">${ev(e)}${field("known" + e.id, "确认当时已读，且原文提到了该依据", "check", [], "gap")}</div>`).join("") || msg("没有可核实的事前公告。此处仅覆盖所收录的样例，未检索到不代表没有披露。", "warn")}
 <div class="foot">${btn("back0", "返回录入")}${btn("reassess", "更新复盘报告", "primary", "lock")}</div>`,
    ),
    card("检索进度", researchView()) +
      card(
        "数据边界",
        msg(
          "盲评只使用已确认且时间合格的记录。事后回忆和补充不会反向写入。外部笔记按本人声明评估，无法独立鉴定真伪。",
        ),
      ),
  );
}
function aCard() {
  const a = r.A;
  return card(
    "",
    `<div class="row">${badge("轨道 A · 已锁定")}${icon("lock")}</div><h2 class="gap">${a.label}</h2><p class="sub gap">${esc(a.detail)}</p>${
      a.review
        ? `<div class="flex">${Object.entries({
            item: "指标或信号",
            basis: "依据或参照",
            direction: "判断方向或动作",
            horizon: "复核期限",
            condition: "失效条件",
          })
            .map(([k, t]) =>
              badge(
                t + (a.review[k] ? " ✓" : " 待核"),
                a.review[k] ? "" : "gray",
              ),
            )
            .join("")}</div>`
        : ""
    }${details("核对盲评输入 · " + (a.ids.join(" / ") || "无有效原文"), "<pre>" + esc(JSON.stringify(a.input, null, 2)) + "</pre>")}`,
  );
}
function eventAt() {
  return (
    sources().filter(
      (e) =>
        e.at &&
        D.phase(e, r.time) === "事后新增" &&
        D.phase(e, r.end) === "事前公开",
    )[0] || sources().find((e) => D.phase(e, r.time) === "事前公开")
  );
}
function follow() {
  let e = eventAt();
  return card(
    "关键事件与获知情况",
    `${e ? ev(e) + `<div class="form">${field("awareness", "你何时了解这项信息？", "select", ["无法确认", "公开时已读", "稍后获知", "已读，尚未评估", "复盘才知道", "当时未获知"], "wide")}${!["无法确认", "当时未获知", "复盘才知道"].includes(r.awareness) ? field("seen", "首次获知（可留空）", "datetime-local") + (r.awareness !== "已读，尚未评估" ? field("evaluate", "首次评估（可留空）", "datetime-local") : "") : ""}</div>` : msg("没有匹配的可核实事件，可手动补充来源。", "warn")}
 ${details("补充一条事件（可选）", '<div class="form">' + field("eventTitle", "事件名称") + field("eventDate", "公开时间", "datetime-local") + field("eventSrc", "原文来源或链接", "text", [], "wide") + field("eventText", "原文片段 · 将标为待核", "area", [], "wide") + "</div>")}`,
  );
}
function canSim() {
  return (
    r.mode !== "new" &&
    r.code === "600519.SH" &&
    D.date(r.buyTime) === "2026-04-10" &&
    ["2026-04-15", "2026-04-24"].includes(D.date(r.end))
  );
}
function marketOptions() {
  return [
    ...(canSim() ? [["模拟", "构造行情 · 仅演示比较方法"]] : []),
    [
      enabled ? "扶摇" : "不联网，仅使用已核实的公开资料",
      enabled ? "扶摇 · 服务端查询" : "仅用已收录公告，不查行情",
    ],
    ...(publicMode || hosted ? [] : [["搜狐", "搜狐证券 · 备用日线接口"]]),
    ...(enabled
      ? [["不联网，仅使用已核实的公开资料", "仅用已收录公告，不查行情"]]
      : []),
  ];
}
function holding() {
  return panels(
    card(
      "记录实际交易",
      `<p class="sub">价格、数量可留空。只使用匿名或构造数据。</p>
 <div class="form">${field("buyTime", "买入时间", "datetime-local")}${field("end", r.open === "持有中" ? "复盘截止时间" : "卖出时间", "datetime-local")}${field("buy", "成交买价（元）", "number")}${field("sell", r.open === "持有中" ? "截止估算价（元）" : "成交卖价（元）", "number")}${field("open", "交易状态", "select", ["已卖出", "持有中"])}${field("action", "区间分红、送转等", "select", D.actions)}</div>
 ${r.open === "已卖出" ? details("补充数量与费用 · 净收益与象限必填", '<div class="form">' + field("qty", "股数", "number") + field("fee", "双边总费用含税（元，明确为零请填 0）", "number") + "</div>") : ""}
 <div class="gap">${field("provider", "市场数据来源", "select", marketOptions())}</div><small class="gap">${publicMode ? "公开版只提供核验过的公告与示例构造行情，真实接口在本机运行。" : enabled ? "扶摇每次查询最多发起 3 个请求，含公告首屏。请先确认免费额度，重查会消耗额度。" : "此版本未配置扶摇。可选搜狐，仅发送代码和日期，查询个股和上证指数。"} 日线仅作事后背景。</small>`,
    ) +
      follow() +
      card(
        "持有期间，什么改变了？",
        `${field("execution", "持有期复核与退出原因 · 事后重述（可跳过）", "area", [], "gap", r, "是否有新证据、风险限制或资金安排变化？")}${field("later", "实际行动或新依据（可跳过）", "area", [], "gap", r, "例如，按原定时间复核，因新证据修改了计划。")}${field("laterTime", "新增决策时间（可选）", "datetime-local", [], "gap")}
 <div class="foot">${btn("change", "记录这个节点")}${badge("已记录 " + r.changes.length + " 个", "gray")}</div>
 ${r.changes.map((x, i) => `<div class="row item"><small>${time(x.at)} · ${esc(x.text)}</small>${btn("remove:" + i, "移除", "plain")}</div>`).join("")}
 <div class="foot">${btn("back0", "修订原始背景")}${btn("finish", "查看双轨复盘", "primary", "box")}</div>`,
      ),
    aCard() +
      card(
        "信息边界",
        msg(
          "每个新增决策都重新筛选可用证据。交易结果不会进入已锁定的过程评价。",
        ),
      ),
  );
}
function matrix() {
  let b = D.outcome(r),
    q = D.quadrant(r.A, b);
  return card(
    "决策四象限",
    `<div class="axis center" style="justify-content:center">过程具有较充分支持</div><div class="matrix">${[
      ["上左", "保留合理过程", "亏损仍需区分原因"],
      ["上右", "提炼可复用经验", "盈利不证明策略有效"],
      ["下左", "修正可识别缺陷", "核实计划与执行"],
      ["下右", "复核盈利中的缺口", "警惕结果偏差"],
    ]
      .map(
        ([key, t, sub]) =>
          `<div class="cell ${q === key ? "selected" : ""}">${q === key ? "● 本次 · " : ""}${t}<small>${sub}</small></div>`,
      )
      .join(
        "",
      )}</div><div class="axis"><span>亏损</span><span>过程存在可识别缺陷</span><span>盈利</span></div>
 ${q ? msg("横轴按扣费后净收益定位。仅评价已有记录，不对投资能力打分。", "good") : msg("暂不入象限 · " + (!r.A.state ? "过程证据不足" : b.netPct === null ? b.why : "收益持平") + "。", "warn")}`,
  );
}
function graph() {
  if (!market)
    return (
      msg(
        marketState || "未查询行情，无法展示市场对照。",
        marketState.includes("失败") ? "warn" : "hint",
      ) +
      (marketState.includes("查询中")
        ? ""
        : btn("reload", "重试行情", "plain") +
          (canSim() ? btn("simulate", "改用构造行情", "plain") : ""))
    );
  let a = D.date(r.buyTime),
    b = D.date(r.end),
    m = market;
  let info = details(
    "M1 / M2 · 核对日线与口径",
    `<small>${esc(m.source)} · 获取 ${time(m.when)} · 上海时间 · 个股元、指数点</small>
 <div class="flex">${m.mock ? "构造字段 stock / index，日期与收盘价，非真实表现。" : ""}${m.urls.map((u, i) => `<a target="_blank" rel="noopener noreferrer" href="${esc(u)}">${i ? "M2 上证指数" : "M1 个股"}原始字段</a>`).join("")}</div><small>个股和基准按相同日期的收盘价计算，仅为描述性价格变化。首尾日收盘可能晚于盘中成交，已剔除截止时刻尚未形成的日线。未独立校验完整交易日历、复权事件与历史修订。</small>`,
  );
  const comparison = MK.diagnose(m, a, b, r.action);
  if (!comparison.ok)
    return (
      msg(
        "已取得日线，暂缓比较。" + comparison.issues.join("。") + "。",
        "warn",
      ) + info
    );
  const calc = (xs) => xs.map((x) => (x[1] / xs[0][1] - 1) * 100);
  const u = calc(m.stock),
    v = calc(m.index);
  const lo = Math.min(-0.1, ...u, ...v),
    hi = Math.max(0.1, ...u, ...v);
  const Y = (n) => 42 + (90 * (hi - n)) / (hi - lo);
  const X = (i) => 44 + (i * 322) / (u.length - 1);
  const line = (ar, color) =>
    `<polyline points="${ar.map((n, i) => X(i) + "," + Y(n)).join(" ")}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>`;
  const events = sources().filter(
    (e) =>
      e.type === "公告" &&
      D.phase(e, r.end) === "事前公开" &&
      D.phase(e, r.buyTime) === "事后新增" &&
      m.stock.some((x) => x[0] === e.at),
  );
  const markers = events
    .map((e, i) => {
      const x = X(m.stock.findIndex((t) => t[0] === e.at));
      return `<path stroke="#8a6d33" stroke-dasharray="3 3" d="M${x} 32V133"/><text x="${x}" y="${19 + 12 * (i % 2)}" font-size="13" text-anchor="middle">${esc(e.id)}</text>`;
    })
    .join("");
  const exit = r.open === "已卖出" ? "卖出" : "截止";
  return (
    (m.mock
      ? msg(
          "构造行情 · 仅演示比较方法。公告是已核原件，图上价格为模拟值。",
          "warn",
        )
      : badge(m.source)) +
    `<div class="row gap"><strong style="color:#07755e">个股 ${pct(comparison.change)}</strong><strong style="color:#956019">上证指数 ${pct(comparison.benchmark)}</strong></div>
  <svg class="chart" viewBox="0 0 420 164" role="img" aria-label="同窗收盘价相对首日的变动折线图，含交易日期及已核事件">
  <g fill="#56716b" font-size="12"><text x="0" y="46">${hi.toFixed(1)}%</text><text x="0" y="135">${lo.toFixed(1)}%</text>
  <path d="M44 42H366M44 132H366" stroke="#e4eeea"/><path d="M44 ${Y(0)}H366" stroke="#a4bab2" stroke-dasharray="4 3"/>
  <path d="M44 24V138M395 24V138" stroke="#93b7ad"/><text x="44" y="17" text-anchor="middle">买入日</text><text x="395" y="17" text-anchor="middle">${exit}</text>
  ${markers}${line(v, "#c28b38")}${line(u, "#09856a")}
  <text x="44" y="155" text-anchor="middle">${a.slice(5)}</text><text x="364" y="155" text-anchor="end">${m.stock.at(-1)[0].slice(5)} 收盘</text><text x="395" y="155" text-anchor="middle">${b.slice(5)}</text></g></svg>
  <p>同窗收盘涨跌幅相差 ${comparison.diff.toFixed(2)} 个百分点（个股减指数）。</p>
  <small>${a} 至 ${m.stock.at(-1)[0]} · 首日收盘为 0%，按共同交易日排列。买入与${exit}标记仅表示区间边界，不对应图中成交价。${m.through ? "末日尚未收盘，已剔除。" : ""}${events.map((e) => e.id + " · " + e.at + " " + e.title).join(" / ")}</small>
  ${!r.buy || !r.sell ? msg("缺少成交或估算价。图表仅显示收盘价变化，个人收益仍未知。") : ""}` +
    info
  );
}
function bCard() {
  const b = r.B.result,
    extra = r.B.check;
  return card(
    "",
    `${badge("轨道 B · 持有过程", "gray")}<div class="row gap"><div class="big">${pct(b.netPct ?? b.pricePct)}</div><small>${b.netPct === null ? "未调整价格变动" : "净收益率"} · ${esc(b.why)}</small></div>
<p>${r.mode === "new" ? "用户录入" : "构造交易"} · ${esc(b.action)} · 持有 ${esc(b.holding)}</p>
 <dl class="evidence"><dt>${r.open === "已卖出" ? "成交价变动" : "估算价变动"}</dt><dd>${pct(b.pricePct)} · 未调整</dd><dt>未扣费收益</dt><dd>${pct(b.grossPct)} ${b.gross === null ? "" : " / " + b.gross.toFixed(2) + " 元"}</dd><dt>净收益</dt><dd>${pct(b.netPct)} ${b.net === null ? "" : " / " + b.net.toFixed(2) + " 元"}</dd></dl>
 ${details("T1 · 成交与计算过程", `<p>买入 ${time(r.buyTime)} · ${esc(r.buy || "未知")} 元<br>${r.open === "已卖出" ? "卖出" : "估算"} ${time(r.end)} · ${esc(r.sell || "未知")} 元</p><small>${r.mode === "new" ? "匿名补录" : "构造案例 · 可编辑"} · ${esc(r.action)}。 ${b.netPct !== null ? "（价差 × 股数 − 双边费用）/ 买入成交额。股数 " + esc(r.qty) + "，费用 " + esc(r.fee) + " 元。" : "末价 / 买价 − 1，未扣费。"} 价格为个人输入，未核对交割单。</small>`)}
 ${extra ? msg(extra + " [R1 · F2]") : ""}
 <h3>市场背景</h3><div id="market">${r.provider.startsWith("不联网") ? msg("未联网，市场基准缺失。") : graph() + notes()}</div>`,
  );
}
function timeline() {
  let e = eventAt(),
    ls = [
      {
        t: r.time,
        c: "R1 · 原始决策",
        x:
          esc(r.raw || "原始理由未知") +
          "<small>" +
          esc(r.A.input.status) +
          " · 声明形成 " +
          time(r.claim) +
          " · 系统录入 " +
          time(r.created) +
          "</small>",
      },
      { t: r.buyTime, c: "T1 · 买入", x: esc(r.buy || "未知") + " 元" },
      {
        t: r.end,
        c: "T1 · " + (r.open === "已卖出" ? "卖出" : "截止"),
        x: esc(r.sell || "未知") + " 元",
      },
    ];
  for (let item of sources()) {
    if (item.at && item.at > r.end && D.date(item.at) > D.date(r.end)) continue;
    let phase = D.phase(item, r.time),
      read = r.read.includes(item.id);
    let status = read
      ? "当时已读 · 用户确认"
      : phase === "事前公开"
        ? "当时是否获知待核"
        : phase;
    let note = "";
    if (item.id === e?.id) {
      if (!read) status = r.awareness === "无法确认" ? status : r.awareness;
      if (phase === "事前公开" && r.seen)
        status = r.seen <= r.time ? "决策前已获知" : "决策后才获知";
      if (r.awareness === "已读，尚未评估") status += " · 未评估";
      const [access, thinking] = D.lag(item, r.seen, r.evaluate);
      note = msg(
        "获知 " +
          (r.seen || "时间未知") +
          " · 评估 " +
          (r.evaluate || "时间未知") +
          "。获取时差 " +
          access +
          "，评估间隔 " +
          thinking +
          "。仅反映时间关系。",
      );
    }
    if (D.phase(item, r.end) === "时点待核" && item.id !== "U1") {
      ls.push({
        t: item.at,
        c: item.id + " · 截止时点待核",
        x: "无法确定截止时是否发布，内容隔离。",
      });
      continue;
    }
    ls.push({
      t: item.at,
      c: item.id + " · " + phase,
      x: badge(status, "gray") + ev(item) + note,
    });
  }
  for (let [i, n] of r.changes.entries()) {
    const available = D.slice(sources(), n.at);
    ls.push({
      t: n.at,
      c: "N" + (i + 1) + " · 新增决策 / 事后补录",
      x:
        esc(n.text) +
        msg(
          "该时点可用资料 " +
            (available.map((x) => x.id).join("、") || "暂无") +
            "。后续信息未进入此节点，个人理由仅作回忆。",
        ) +
        details(
          "核对该时点证据集",
          "<pre>" + esc(JSON.stringify(available, null, 2)) + "</pre>",
        ),
    });
  }
  const bars = market?.stock || [];
  let markets = [];
  for (let [day, p] of bars) {
    if (day + "T15:00" > r.end) continue;
    let idx = market.index.find((x) => x[0] === day);
    markets.push({
      t: day + "T15:00",
      c: market.mock ? "M1 / M2 · 模拟收盘价" : "M1 / M2 · 收盘背景",
      x:
        "个股 " +
        esc(p) +
        " 元 · 上证指数 " +
        (idx ? esc(idx[1]) + " 点" : "缺失") +
        "，仅作事后对照。",
    });
  }
  if (markets.length)
    ls.push({
      t: markets[0].t,
      c: market.mock ? "M1 / M2 · 模拟行情" : "M1 / M2 · 市场日线",
      x: details(
        "展开 " + markets.length + " 条日线对照（仅事后）",
        markets
          .map((o) => "<small>" + time(o.t) + " · " + o.x + "</small>")
          .join(""),
      ),
    });
  return (
    '<div class="timeline">' +
    ls
      .sort((a, b) => (a.t || "9999").localeCompare(b.t || "9999"))
      .map(
        (o) =>
          `<div class="event"><small>${time(o.t)}　${esc(o.c)}</small><p>${o.x}</p></div>`,
      )
      .join("") +
    "</div>"
  );
}
function actionEvidence() {
  const b = Agent.behavior(D, r);
  if (b.plan || b.user || b.notes.length)
    return [
      badge("事实与自述", "gray"),
      "<p>" + esc(b.facts) + "</p>",
      "<small>R1 · " + esc(r.A.input.status) + "　" + esc(r.raw) + "</small>",
      b.user
        ? "<blockquote>B1 · 持有期重述及补录　" + esc(b.user) + "</blockquote>"
        : "",
      b.notes.length ? msg("条件性解释 · " + b.notes.join(""), "warn") : "",
      msg("未知与核对 · " + b.unknown),
    ].join("");

  const one = r.changes.at(-1);
  const orig = r.A.input.text;
  if (orig && r.A.review && !r.A.review.condition && !one)
    return msg(
      "R1 未识别出明确的失效条件。可能没有预设，也可能记录在另一份计划里，请核对后再判断。",
    );
  if (!one || !orig)
    return msg("没有可对照的原始计划或后续行动，无法判断计划是否改变。");
  const pattern =
    /短线|交易日|突破|止损/.test(orig) && /回本|长线|长期|延长/.test(one.text);
  return (
    "<blockquote>计划 · " +
    esc(orig) +
    "<br>行动 · " +
    esc(one.text) +
    "</blockquote>" +
    msg(
      pattern
        ? "待核实的矛盾 · 原先按短期信号复核，后续出现延长周期的表述。请核对是否有新证据支持。"
        : "没有识别出明确矛盾。请对照计划、实际行动与当时可见资料。",
    )
  );
}
function financialRows(){
  return Agent.financials(research,r,activeHyp());
}
function financeCard(){
  const rows=financialRows(), x=rows[0];
  const status = research?.cached ? "会话缓存" : "本轮接口";
  if (!x) {
    if (!research) return "";
    const attempt=research.log?.find(l=>l.tool==="income");
    return research.stop || attempt ? msg("未取得可比较的年度财务线索 · "+(research.stop || attempt.status)+"。未用于判定。","warn") : "";
  }
  const header = y=>[y.id,y.period,"接口标注日 "+y.at,y.compare?"疑似比较期或重述":"版本待核"].join(" · ");
  const row = y=>'<div class="item"><strong>'+esc(header(y))+'</strong><p>'+Object.values(y.lines).map(esc).join("<br>")+'</p></div>';
  const groups=new Map();
  for (const [type,link] of Object.entries(x.links)) {
    const a=groups.get(link.meaning)||[]; a.push(type); groups.set(link.meaning,a);
  }
  return card("财报给出了哪些线索？",
    badge("扶摇 · 年度利润表 · "+status,"gray")+row(x)+
    (rows[1] && rows[1].year===x.year-1 ? '<small>同比基期 '+esc(header(rows[1]))+'</small>':"")+
    [...groups].map(([txt,types])=>'<p><strong>'+esc(types.join(" / "))+'</strong>　'+esc(txt)+'</p>').join("")+
    '<small>来源 income-statements，合并口径。接口日期不保证首次披露，可能含后续比较值。仅作回顾线索，不能证明买入时已知、未来增长或估值合理。</small>'+
    details("历史数据与计算口径",rows.slice(1).map(row).join("")+
      '<small>毛利率按收入减营业成本后除以收入。研发费用率按研发费用除以收入。仅连续财年、正基数计算同比。空项或不适用显示 —。不参与事前评价和象限。</small>'));
}
function reviewTips(){
  const tips=Agent.lessons(D,r,activeHyp(),sources(),st.mem), x=financialRows()[0];
  if (!x) return tips;
  const related=tips.find(t=>x.links[t.scene.split(" · ")[0]] || ["装备","研发","计划"].includes(t.scope));
  if (related && Object.keys(x.links).length) {
    const type=related.scene.split(" · ")[0];
    const link=x.links[type] || (["装备","研发"].includes(related.scope) &&
      (x.links["技术壁垒与竞争优势"] || x.links["研发能力与国产替代"])) || x.links["盈利能力"] || Object.values(x.links)[0];
    related.ids=[...new Set([...related.ids,...x.refs])];
    related.nature+=" · 扶摇年度财务线索（版本待核）";
    related.anchor="扶摇 income-statements "+x.period+" 接口日期 "+x.at+" · "+link.line;
    if (related.scope==="计划" && x.links["盈利能力"] && x.margin!=null && x.profit!=null)
      related.text+="将这期毛利率和归母利润作为待核基线，下一份同口径财报再对照。";
  }
  return tips;
}
function verification() {
  if (r.kind === "未知")
    return card(
      "市场还原",
      msg(
        "未提供买入理由，仅回顾持有过程。可在复盘详情中查看时间线。",
      ),
    );
  const hs = activeHyp();
  if (!hs.length) return msg("没有可核验的假设，保留已知事实和成交记录。");
  const m =
    market && MK.diagnose
      ? MK.diagnose(market, D.date(r.buyTime), D.date(r.end), r.action)
      : null;
  const rows = Agent.verify(
    D,
    r,
    hs,
    sources(),
    m?.ok ? { ...market, ...m } : null,
  );
  const financial=financialRows()[0];
  const q = Agent.q4(D, r, sources());
  const intro = !r.A.input.text
    ? msg("回顾性分析 · 仅按你的讲述梳理，无法确认你当时掌握了哪些信息。", "warn")
    : "";
  const delta = q
    ? `<div class="item"><strong>全年增长为何值得单独验证？</strong><p>前三季度营收同比增长 6.36%，第三季度单季增幅仅 0.56%。按全年减前三季度推算，第四季度营收约 ${(q.current / 1e8).toFixed(2)} 亿元，同比 ${pct(q.yoy)}。阶段增长未能延续到全年。</p>${details("核对计算 · F1 / F2", "2025 年第四季度与上年同期分别用两年全年营业收入减前三季度营业收入。2024 年基数为 170,899,152,276.34 − 120,776,131,874.69 元。同比为本期除以上期减一。数据取 F1 合并利润表与 F2 主要会计数据，不使用营业总收入。")}</div>`
    : "";
  return card(
    "当初的判断，哪些有了依据？",
    intro +
      delta +
      rows
        .map(
          (x) =>
            `<div class="hyp"><div class="row"><strong>${esc(x.type)}</strong>${badge(x.status, x.status === "仍待验证" ? "gray" : "amber")}</div>
            <p>「${esc(x.quote)}」</p>
            ${x.pre !== "没有同口径证据" ? '<p>当时 · '+esc(x.pre)+'</p>' : ""}
            ${x.post !== "尚无可对照数据" ? '<p>后来 · '+esc(x.post)+'</p>' : ""}
            ${financial?.links[x.type] ? msg(financial.refs.join(" / ")+" · 版本待核 · "+financial.links[x.type].line+"。"+financial.links[x.type].meaning) : ""}
            <small>可以核对　${esc(x.metric)}</small>
            ${details("查看依据与限制", '<p>'+esc(x.meaning || x.type)+' · '+(x.confirmed?"本人已确认":"系统整理")+'</p><small>'+esc(x.ids.join(" / "))+' · '+esc(x.limit)+'</small>')}</div>`,
        )
        .join("") +
      details(
        "如何解读证据",
        "未核实的公告标题不参与判定。经营数据仅作背景，行业判断仍需同行、供需与宏观资料。市场表现不能证明单一事件造成盈亏。",
      ),
  );
}

function takeaway() {
  const b = Agent.behavior(D, r), z = r.B.result;
  const price = z.netPct != null ? "净收益率 " + pct(z.netPct) :
    z.pricePct != null ? (r.open === "持有中" ? "估算价变化 " : "成交价变化 ") +
      pct(z.pricePct) + "（未调整，净收益未知）" : "未填全价格，收益未知";
  const difference = b.target ?
    "原计划" + b.plan.replace(/^(?:原本|原来)?(?:计划|打算|原定|预计|准备)/, "") + "，按买入日推算到 " + b.target +
    (b.latest && b.latest!==b.target ? " 至 "+b.latest : "") +
    (b.early ? "。你在这之前卖出了。" : r.open === "持有中" ? "，目前仍在持有。" : "，卖出时间未早于原计划。") :
    "没有找到明确的持有期限，暂时无法对照原计划。";
  return card("这笔投资的关键发现",
    '<div class="flex">'+badge("持有 " + z.holding)+badge(price,"gray")+'</div>' +
    '<p>'+esc(difference)+'</p>' +
    (b.parsed.validation.length ? '<p>原定核查 · '+esc(b.parsed.validation.join("，"))+'</p>' : "") +
    (b.parsed.exit.length ? '<p>退出时的考虑 · '+esc(b.parsed.exit.join("，"))+'</p>' : "") +
    (b.parsed.skipped.length ? '<p>据重述，未做的核查 · '+esc(b.parsed.skipped.join("，"))+'</p>' : "") +
    (b.parsed.newInfo.length ? '<small>你对新信息的描述 · '+esc(b.parsed.newInfo.join("，"))+'</small>' : "") +
    (usage.ai && usage.ai.status!=="ok" ? msg("在线整理未完成，当前使用本地规则。","warn") : "") +
    (b.notes.length && !["拒绝这项推断","修改解释","有新依据，主动调整"].includes(r.choice) ? msg(b.notes.join("")) : "") +
    (r.A.state ? msg(r.A.label+"。"+r.A.detail) :
       '<small>'+esc(r.kind === "回忆" ? "以上来自你的回忆，暂不判断当时决策的好坏。" : r.A.label)+'</small>') +
    (!financialRows().length && !sources().some(e=>!e.uncertain && D.phase(e,r.end)==="事前公开") ?
      '<small>本次没有匹配到可核实的公司资料，下面列出的核对方向仍需验证。</small>' : "") +
    '<div id="waitingMarket" role="status">'+esc(pending ? "正在查询行情…" : marketState)+'</div>' +
    details("查看原话或修正我的理解", actionEvidence() +
      field("choice","你的判断","select",["暂不判断","确认存在计划偏离","有新依据，主动调整","修改解释","拒绝这项推断"]) +
      (r.choice === "修改解释" ? field("attribution","你的解释","area",[],"gap") : "") +
      btn("back0","修订输入","plain")));
}
function alreadySaved(t) {
  return st.mem.some(x => x.review === r.id && x.text === t.text && x.accepted);
}
function tipsCard() {
  const count = r.tips.filter(t => !alreadySaved(t)).length;
  return card("下次可以这样做",
    r.tips.map((t,i) => '<div class="item"><strong>'+(i+1)+'　'+esc(t.scene)+'</strong><p>'+esc(t.text)+'</p>'+
      (alreadySaved(t) ? badge("已保存") : "")+
      details("查看来源",esc([t.origin,t.nature,t.ids.join(" / "),t.anchor,t.why].filter(Boolean).join(" · ")))+'</div>').join("") +
    (count ? btn("saveShown","确认保存这 "+count+" 条经验","primary","book") : msg(r.tips.length ? "经验已保存。" : "没有待保存的条目。")) +
    btn("learn","挑选或修改","plain") +
    '<small>只保存你确认的内容，保留在此标签页。关闭前可导出。</small>');
}
function result() {
  const audit = details("决策过程与四象限",aCard()+matrix()) +
    details("成交、收益与市场对比",bCard()) +
    details("时间线、资料与原始记录",
      '<div id="timeline">'+timeline()+'</div>' +
      r.history.map((x,i)=>'<div class="item">v'+(i+1)+' '+esc(x.kind)+' · '+time(x.created)+
        '<p>'+esc(x.raw || "未知")+'</p><small>声明 '+time(x.claim)+' · '+esc(x.status)+' · '+esc(x.reflection || "无补充")+'</small></div>').join("") +
      btn("adjust","核对记录与系统分类","plain")) +
    details("资料查询与分析方式",researchView()+
      msg(usage.ai?.status === "ok" && sentRaw === r.raw ? "DeepSeek 辅助拆解，程序负责验证。" : "使用本地规则整理，未采用在线模型的拆解结果。")) +
    '<div id="meter">'+stats()+'</div>';
  return panels(takeaway() + financeCard() + '<div id="verification">'+verification()+'</div>',
    tipsCard() + card("复盘详情",audit) + btn("back0","修改这笔经历","plain"));
}
let savedSummary = false;
function savedView() {
  const list = st.mem.filter(x=>x.review===r.id && x.accepted);
  return card("这笔复盘已保存 "+list.length+" 条经验",
    list.map(x=>'<div class="item"><p>'+esc(x.text)+'</p><small>'+esc(x.code)+' · '+esc(x.ids.join(" / "))+'</small></div>').join("") +
    '<p>下次写下相似的投资理由时，投前快照会提示相关经验。关闭标签页前请导出留存。</p>' +
    '<div class="foot">'+btn("back3","回看报告")+btn("mem","查看学习记忆","primary","book")+'</div>');
}
let reflecting = null;
function reviewTool() {
  if (!embedded || !aiEnabled || !activeHyp().length)
    return msg("本地规则 · 根据假设、证据缺口及本人重述生成，未调用事后模型。");
  if (reflecting) return msg("DeepSeek 正在关联原件与待核假设…");
  if (usage.after) {
    return r.insight
      ? msg("DeepSeek · 已校验原文片段和引用编号。解释仍需本人确认。", "good")
      : msg(
          "本次未取得可用的事后分析，或依据已修改。保留本地规则清单，不自动重试。",
          "warn",
        );
  }
  return (
    msg(
      "可选 · 发送匿名假设片段、证据摘要和有关持有计划的重述给 DeepSeek，可能收费。不附加成交表或历史记忆，片段中的数字会随文发送。请先移除敏感信息。",
    ) + btn("reflect", "关联证据并提炼经验", "plain", "spark")
  );
}
function reflect() {
  if (!embedded || !aiEnabled || usage.after || st.step !== 4 || reflecting)
    return;
  const rows = Agent.packet(D, r, activeHyp(), sources());
  const annual=financialRows()[0];
  for (const row of Object.values(rows)) {
    const link=annual?.links[row.type];
    if (link && Object.keys(row.evidence).length<6)
      row.evidence[annual.id]=("扶摇 年度利润表 "+annual.period+" 标注日 "+annual.at+" 版本待核，仅作线索 "+link.line+"。"+link.meaning).slice(0,210);
  }
  if (!Object.keys(rows).length) return;
  validText(JSON.stringify(rows));
  const id = uid();
  reflecting = { id, rows, at: Date.now() };
  usage.after = { status: "pending" };
  render();
  post("setComponentValue", {
    value: { id, kind: "reflection", rows },
    dataType: "json",
  });
  setTimeout(() => acceptReflection(id), 28000);
}
function acceptReflection(id, data) {
  if (!reflecting || id !== reflecting.id) return;
  const { at, rows } = reflecting;
  reflecting = null;
  usage.afterMs = Date.now() - at;
  usage.after = {
    status: data?.status || "unknown",
    calls: data?.calls,
    ms: data?.ms,
    tokens: data?.tokens,
  };
  if (data?.status === "ok") {
    try {
      assert(
        Array.isArray(data.items) &&
          data.items.length >= 1 &&
          data.items.length <= 3,
      );
      const generated = data.items.map((x) => {
        const z = rows[x.h],
          source = z.evidence[x.ref];
        assert(
          typeof source === "string" &&
            typeof x.anchor === "string" &&
            x.anchor.length >= 3 &&
            source.includes(x.anchor),
        );
        assert(
          typeof x.why === "string" &&
            /^(若|如果)/.test(x.why) &&
            typeof x.check === "string" &&
            /^(记录|核对|区分|写明|复核|检查)/.test(x.check),
        );
        validText(x.why + x.check);
        const scope =
          {
            持有计划: "计划",
            技术壁垒与竞争优势: "研发",
            研发能力与国产替代: "研发",
          }[z.type] || z.type;
        return {
          scene: z.type,
          scope,
          origin: "DeepSeek · 条件性解释",
          nature:
            z.origin +
            (x.ref === "B1"
              ? " / 执行重述"
              : /^D/.test(x.ref) ? " / 扶摇财务线索，版本待核" : /^[FLK]/.test(x.ref)
                ? " / 公开原件"
                : ""),
          ids: [...new Set(["R1", x.ref])],
          text: x.check,
          why: x.why,
          anchor: /^D/.test(x.ref) ? source : x.anchor,
          yes: false,
        };
      });
      const edited = r.tips.filter((t) => t.yes || t.edited);
      r.tips = [
        ...edited,
        ...generated,
        ...r.tips.filter((t) => !edited.includes(t)),
      ].slice(0, 3);
      r.insight = true;
    } catch {
      usage.after.status = "invalid";
    }
  }
  render();
}
function learn() {
  if (savedSummary || (r.tips.length && r.tips.every(alreadySaved))) return savedView();
  return panels(
    card(
      "选择带到下一次的经验",
      `<p class="sub">来自本次 ${esc(r.code)} 复盘。仅保存勾选项。未勾选将跳过保存。</p>${reviewTool()}${r.tips.map((t, i) => `<div class="memo">${t.why ? msg("「" + t.anchor + "」 · " + t.why) : ""}<label class="check"><input type="checkbox" data-tip="${i}" ${t.yes ? "checked" : ""}>确认这条经验</label><textarea class="gap" maxlength="180" data-edit="${i}" aria-label="检查项 ${i + 1}">${esc(t.text)}</textarea><small>${esc(t.origin)} · ${esc(r.strategy)} / ${esc(t.scene)} · ${esc(t.nature)} · ${esc(t.ids.join(" / "))}${btn("rejectTip:" + i, "拒绝这条", "plain")}</small></div>`).join("")}
 <div class="foot">${btn("back3", "回看复盘")}${btn("saveLearning", "保存并创建下一笔快照", "primary", "camera")}</div>`,
    ),
    details("查看过程与用量",aCard() + stats()) +
      card(
        "使用方式",
        msg(
          "只保留勾选确认的条目。后续根据策略筛选，并按理由文本相似度排序。未经确认的推断不会进入记忆。",
        ),
      ),
  );
}
function matches() {
  const list = D.recall(st.mem, s.strategy, s.raw);
  return list.length
    ? list
        .map(
          (m) =>
            `<div class="item"><label class="check"><input type="checkbox" data-done="${m.id}" ${s.done?.includes(m.id) ? "checked" : ""}>${esc(m.text.replace(/[。.]$/, ""))}，这次核对了吗？</label><small>${s.raw.trim() ? "理由匹配" : "同策略预览 · 填写理由后筛选"} · ${m.imported ? "导入 · " : ""}${esc(m.scene)} · ${esc(m.code)} · ${esc(m.ids.join(" / "))} · 来自已确认经验</small></div>`,
        )
        .join("")
    : msg(
        "目前没有匹配这项理由与策略的经验。完成一次复盘并确认经验后，会在这里自动调用。",
      );
}
function snap() {
  const sf = (k, t, type = "text", ph = "") =>
    field(k, t, type, type === "select" ? strats : [], "", s, ph);
  let hist = st.snap.find((x) => x.id === s.id);
  return (
    head(
      "投前决策快照",
      "在知道结果前，留下这次判断。",
      btn("blank", "新建快照", "", "camera"),
    ) +
    (usage.doneMs ? stats() : "") +
    panels(
      card(
        hist ? "为快照增加新版本" : "记录此刻的想法",
        `<div class="form">${sf("code", "A 股代码", "text", "如 600519.SH")}${sf("strategy", "本次策略", "select")}</div><div class="gap">${sf("raw", "原始投资理由", "area", "你的依据是什么？")}</div><div class="gap">${sf("horizon", "预期持有周期", "text", "如 一个季度")}</div><div class="gap">${sf("fail", "失效条件（选填）")}</div>
 <div class="foot"><small>自动记录系统时间，修订保留旧版。</small>${btn("snapshot", "保存快照", "primary", "tick")}</div>`,
      ) +
        card(
          "快照记录",
          st.snap.length
            ? st.snap
                .map(
                  (x) =>
                    `<div class="item"><div class="row"><strong>${esc(x.versions.at(-1).code)}</strong>${btn("rev:" + x.id, "创建修订版", "plain")}</div>${x.versions.map((v, i) => details("v" + (i + 1) + " · " + v.created.replace("T", " ") + (x.imported ? " · 外部导入" : ""), `<blockquote>${esc(v.raw)}</blockquote><p>${esc(v.strategy)} · ${esc(v.horizon)} · ${esc(v.fail || "未写失效条件")}</p><small>已检查 ${v.done?.length || 0} 项 · 调用来源 ${esc((v.linked || []).map((l) => l.code + " / " + l.review.slice(0, 8) + " / " + l.ids.join(" ")).join("；") || "无")}</small>` + btn("use:" + x.id + ":" + i, "用此版本复盘", "plain"))).join("")}</div>`,
                )
                .join("")
            : msg("还没有快照。"),
        ),
      card(
        icon("spark") + "这次决策前，先检查",
        `<div id="matches">${matches()}</div><small class="gap">本地文本匹配 · 最多 3 条，不生成买卖建议。</small>`,
      ) +
        card(
          "保存范围",
          msg(
            "同一标签页可续接。关闭前请导出，导入的历史快照会降级标为外部记录，不能恢复系统原件身份。",
          ),
        ),
    )
  );
}
function library() {
  return (
    head(
      "学习记忆",
      "只调用你确认过的检查项。",
      btn("snap", "写下一笔快照", "primary", "camera"),
    ) +
    panels(
      card(
        "已确认的检查项",
        st.mem.length
          ? st.mem
              .map(
                (m) =>
                  `<div class="item"><div class="row">${badge(m.strategy)}<small>${esc(m.code)} · ${time(m.when)}</small></div><p class="gap">${esc(m.text)}</p>${details("来源 · " + m.ids.join(" / "), `<small>复盘 ${esc(m.review.slice(0, 8))}</small><blockquote>${esc(m.context || "原始理由未知")}</blockquote><p>${esc(m.evidence)}</p>`)}<div class="flex">${btn("edit:" + m.id, "修改", "plain")}${btn("del:" + m.id, "删除", "plain danger")}</div></div>`,
              )
              .join("")
          : msg("还没有确认过的学习经验。") +
              btn("review", "开始复盘", "primary"),
      ),
      card(
        "管理记录",
        `<p class="sub">导出文件包含匿名笔记、交易、经验和快照，请妥善保管。清除会删除当前标签页的全部草稿和历史。</p><div class="flex gap">${btn("export", "导出", "", "download")}${btn("restore", "恢复", "", "upload")}${btn("clear", "清空", "plain danger")}</div>`,
      ),
    )
  );
}
function render(scroll = false) {
  const review = st.page === "review",
    k = st.step, stage = k === 4 ? 2 : k === 3 ? 1 : 0;
  const nav = (key, name, i) =>
    btn(key, name, st.page === key ? "active" : "", i);
  root.innerHTML = `<header><div class="bar"><div class="brand"><svg viewBox="0 0 38 38"><rect width="38" height="38" rx="11" fill="#0a705b"/><path d="M17 7a12 12 0 0 0 0 24Z" fill="#bce8c9"/><path d="M21 7a12 12 0 0 1 0 24Z" fill="white"/><path d="M8 21 14 17l3 3m4 0 4-5 6 3" stroke="#0a705b" fill="none" stroke-width="2"/></svg>决策镜<small>DecisionMirror</small></div><nav>${nav("review", "决策复盘", "box")}${nav("snap", "投前快照", "camera")}${nav("mem", "学习记忆", "book")}</nav><div class="tools">${btn("restore", "恢复", "", "upload")}${btn("export", "导出", "", "download")}</div></div></header><main>${
    review
      ? head(
          ["复盘一笔投资","这次投资，学到了什么？","留给下一次的经验"][stage],
          k === 0
            ? "填写股票和时间，再用自己的话说说这次经历。"
            : esc(r.code) +
                "　·　" +
                time(r.time) +
                "　·　" +
                esc(r.strategy) +
                (r.mode === "new" ? "　·　自主录入" : "　·　构造交易"),
          k === 0
            ? `<select id="mode" aria-label="选择案例">${opt(
                [
                  ["base", "示例一 · 年报验证"],
                  ["trade", "示例二 · 短线计划"],
                  ["rumor", "示例三 · 未核实的消息"],
                  ["solar", "示例四 · 光伏周期回忆"],
                  ["cnc", "示例五 · 数控设备与提前退出"],
                  ["new", "自己录入一笔决策"],
                ],
                r.mode,
              )}</select>`
            : btn("new", "新建复盘"),
        ) +
        `<div class="steps">${["填写经历", "查看复盘", "保存经验"].map((t, i) => `<div class="tab ${i === stage ? "active" : i < stage ? "done" : ""}"><b>${i < stage ? "✓" : i + 1}</b>${t}</div>`).join('<span class="barline"></span>')}</div>` +
        (quick ? card("正在整理复盘",msg(waiting ? "正在用 DeepSeek 整理理由…" : researching ? "正在查询可用资料…" : "正在核对时间和记录…")) :
        [entry, confirmView, holding, result, learn][k]())
      : st.page === "snap"
        ? snap()
        : library()
  }<footer>${publicMode ? '公开演示 · <a href="/source" target="_blank" rel="noopener">源码与测试</a>' : hosted ? "托管模式" : "本机模式"} · 请勿输入身份、账户或真实持仓信息 · 仅供复盘学习，不提供买卖建议</footer></main>`;
  if (scroll) window.scrollTo(0, 0);
  if (!store()) toast("当前浏览器禁止暂存，请及时导出");
}
function validText(t) {
  if (!D.safe(t)) throw Error("请移除账号、联系方式或密钥，改用匿名内容。");
  if (D.unsafe(t))
    throw Error("仅支持复盘，不接受荐股、保证收益、交易指令或修改系统要求。");
}
function assert(x, t) {
  if (!x) throw Error(t);
}
function go(k) {
  st.step = k;
  st.page = "review";
  render(true);
}
function newReview(x) {
  quick = savedSummary = false;
  if (enabled && !x.providerChosen) x.provider = "扶摇";
  research = researching = null;
  checks = {};
  checking = null;
  usage = {};
  sentRaw = waiting = null;
  r = st.r = x;
  pending = null;
  market = null;
  marketState = "";
  go(0);
}
function capture() {
  if (!r.later && !r.laterTime) return;
  assert(r.later.trim() && r.laterTime, "请补充节点时间与行动，或都留空。");
  validText(r.later);
  assert(
    r.laterTime >= r.buyTime && r.laterTime <= r.end,
    "新增决策需在持有区间内。",
  );
  r.changes.push({ at: r.laterTime, text: r.later, recorded: D.now() });
  r.later = r.laterTime = "";
}
function validate() {
  assert(
    r.buyTime &&
      r.end &&
      D.full(r.buyTime) >= D.full(r.time) &&
      r.end > r.buyTime &&
      r.end <= D.now(),
    "请检查决策、买入与截止时间的先后顺序，不能使用未来时间。",
  );
  assert(
    r.changes.every((n) => n.at >= r.buyTime && n.at <= r.end),
    "请调整区间外的决策节点。",
  );
  assert(
    ["buy", "sell", "qty", "fee"].every(
      (k) =>
        r[k] === "" ||
        (Number.isFinite(+r[k]) &&
          +r[k] < 1e12 &&
          (k === "fee" ? +r[k] >= 0 : +r[k] > 0)),
    ),
    "请检查价格、股数与费用。",
  );
  assert(!r.qty || Number.isInteger(+r.qty), "股数需为整数。");
  assert(
    !(r.eventTitle || r.eventText || r.eventDate || r.eventSrc) ||
      (r.eventTitle && r.eventSrc),
    "补充事件至少需要名称和来源。",
  );
  validText([r.eventText, r.eventTitle, r.eventSrc, r.later].join(" "));
  const e = eventAt();
  if (r.seen)
    assert(
      e && r.seen <= D.now() && D.date(r.seen) >= D.date(e.earliest || e.at),
      "获知时间不在可解释区间，请核对或留空。",
    );
  if (r.evaluate)
    assert(
      r.seen && r.evaluate >= r.seen && r.evaluate <= D.now(),
      "请核对获知与评估时间。",
    );
  if (
    e &&
    r.seen &&
    D.phase(e, r.time) === "事前公开" &&
    r.seen > r.time &&
    r.awareness === "公开时已读"
  )
    throw Error("自述公开时已读与获知时间冲突，请核实。");
  if (e && r.read.includes(e.id))
    assert(
      !["当时未获知", "复盘才知道"].includes(r.awareness) &&
        (!r.seen || r.seen <= r.time),
      "获知情况和已确认记录冲突，请核实。",
    );
}
const marketKey = () =>
  JSON.stringify([r.id, r.provider, r.code, r.buyTime, r.end]);
function refreshMarket() {
  if ($("#waitingMarket")) $("#waitingMarket").textContent = pending ? "正在查询行情…" : marketState;
  if ($("#market")) $("#market").innerHTML = graph() + notes();
  if ($("#verification")) $("#verification").innerHTML = verification();
  if ($("#meter")) $("#meter").innerHTML = stats();
  if ($("#timeline")) $("#timeline").innerHTML = timeline();
}
function receive(id, m, error) {
  if (id !== pending) return;
  pending = null;
  try {
    if (error) throw Error(error);
    for (const n of ["stock", "index"])
      m[n] = MK.validate(m[n], D.date(r.buyTime), D.date(r.end));
    m = MK.cutoff(m, r.end);
    if (!m.stock.length || !m.index.length) throw Error("尚无已完成的收盘记录");
    market = { ...m, when: D.now(), key: marketKey(), loaded: Date.now() };
    marketState = "";
  } catch (ex) {
    market = null;
    marketState =
      r.provider +
      "查询失败（" +
      (error ||
        (["尚无已完成的收盘记录", "日期或收盘价冲突", "没有日线"].includes(
          ex.message,
        )
          ? ex.message
          : "日线字段解析异常")) +
      "）。本次不做市场比较，未自动切换数据源。";
  }
  usage.market = market ? "ok" : "failed";
  if (!market) usage.failures = (usage.failures || 0) + 1;
  usage.notice =
    r.provider === "扶摇" ? (market?.notices ? "ok" : "failed") : null;
  if (r.provider !== "模拟")
    usage.marketMs = (usage.marketMs || 0) + Date.now() - queryAt;
  usage.reportMs = Date.now() - usage.at;
  store();
  refreshMarket();
}
async function fetchMarket() {
  if (pending) return;
  if (r.provider !== "模拟" && usage.requests >= 3) {
    marketState = "本次已达三轮上限，保留成交与原件。";
    refreshMarket();
    return;
  }
  queryAt = Date.now();
  usage.reuse = false;
  usage.provider = r.provider;
  usage.market = "pending";
  usage.notice = null;
  usage.reportMs = null;
  if (r.provider === "搜狐" || r.provider === "扶摇")
    usage.requests = (usage.requests || 0) + 1;
  const id = uid(),
    start = D.date(r.buyTime),
    end = D.date(r.end);
  market = null;
  pending = id;
  marketState = "正在查询中 · " + r.provider;
  store();
  refreshMarket();
  if (r.provider.startsWith("不联网")) {
    pending = null;
    marketState = "未联网，市场基准缺失。";
    return;
  }
  if (publicMode && !enabled && r.provider !== "模拟")
    return receive(id, null, "公开版关闭联网行情");
  if (r.provider === "模拟") {
    const mock = MK.simulated();
    for (let n of ["stock", "index"])
      mock[n] = mock[n].filter((x) => x[0] >= start && x[0] <= end);
    return receive(id, mock);
  }
  if (embedded && ["扶摇", "搜狐"].includes(r.provider)) {
    if (!enabled && r.provider === "扶摇") return receive(id, null, "不可用");
    post("setComponentValue", {
      value: { id, code: r.code, start, end, provider: r.provider },
      dataType: "json",
    });
    setTimeout(() => receive(id, null, "超时"), 45000);
    return;
  }
  try {
    receive(id, await MK.load(r.code, start, end, fetch, r.provider));
  } catch (e) {
    receive(
      id,
      null,
      e.name === "TimeoutError"
        ? "请求超时"
        : e instanceof TypeError
          ? "浏览器无法连接数据源"
          : "接口返回错误或字段异常",
    );
  }
}
const trustReset = (x) => {
  x.kind = "笔记";
  x.cert = false;
  x.trusted = false;
  x.claim = x.created?.slice(0, 16) || "";
};
function command(action) {
  const [k, id, n] = action.split(":");
  if (waiting || pending || researching || checking || reflecting)
    return toast("本次请求尚未结束，请稍候。");
  if (k === "reflect") return reflect();
  if (k === "pdf") return pdf(id);
  if (["yesH", "noH", "editH", "applyH"].includes(k)) return manageH(k, +id);
  if (k === "askAI") return askAI();
  if (k === "useIntent") {
    if (sentRaw === r.raw && usage.ai?.status === "ok")
      r.strategy = usage.ai.intent;
    render();
    return;
  }
  if (k === "usage") {
    const receipt = $("#receipt")?.value.trim() || "";
    assert(
      !receipt || /^(?:0|[1-9]\d{0,4})(?:\.\d{1,10})?$/.test(receipt),
      "请填写单笔人民币金额，未核实请留空。",
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([Usage.report(usage, receipt)], {
        type: "text/markdown;charset=utf-8",
      }),
    );
    link.download = "DecisionMirror-usage.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    return;
  }
  if (["review", "mem", "snap"].includes(k)) {
    st.page = k;
    render(true);
    return;
  }
  if (k === "kind") {
    if (r.raw && r.kind !== id && r.kind !== "未知" &&
        !confirm("切换记录来源需要重新填写原文，以免混淆回忆和当时的记录。继续吗？")) return;
    if (r.kind !== id) {
      if (r.kind === "回忆" || id !== "笔记") {
        r.raw = "";
        r.claim = "";
        r.cert = false;
        for (const f of D.facts.concat(Agent.filings))
          r["known" + f.id] = false;
      }
      r.kind = id;
    }
    render();
    return;
  }
  if (k === "new") {
    if (confirm("新建将替换当前复盘草稿，学习记忆和快照保留。继续吗？"))
      newReview(demo("new"));
    return;
  }
  if (k.startsWith("back")) {
    go(+k.slice(-1));
    return;
  }
  if (k === "reviewNow") {
    if (st.step !== 0) return;
    assert(MK.valid(ticker(r.code)), "请填写六位沪深股票代码。");
    assert(r.buyTime && r.end, "请补充买入时间和卖出或复盘截止时间。");
    if (r.kind !== "系统快照" && (!r.time || r.sameTime)) {
      r.time = r.buyTime;
      r.sameTime = true;
    }
    if (!r.raw.trim()) {
      r.kind = "未知";
      r.cert = false;
    } else if (r.kind === "未知") r.kind = "回忆";
    validText(r.execution || "");
    validText(r.reflection || "");
    r.code = ticker(r.code);
    validate();
    quick = true;
    try { return command("confirm"); }
    catch (e) { quick = false; go(0); throw e; }
  }
  if (k === "confirm") {
    r.code = r.code.trim().toUpperCase();
    if (/^\d{6}$/.test(r.code))
      r.code += r.code.startsWith("6") ? ".SH" : ".SZ";
    assert(MK.valid(r.code), "请输入沪深 A 股代码，例如 600519.SH。");
    assert(r.time && D.full(r.time) <= D.now(), "请填写有效的历史决策时间。");
    assert(r.kind === "未知" || r.raw.trim(), "请填写理由或选择已经记不清。");
    if (r.kind === "未知") {
      r.raw = "";
      r.claim = "";
      r.cert = false;
      r.reflection = "";
      for (const f of D.facts.concat(Agent.filings)) r["known" + f.id] = false;
    }
    validText(r.raw);
    if (r.kind === "系统快照" && (!r.trusted || r.created !== r.time))
      trustReset(r);
    r.created = r.kind === "系统快照" ? r.created : D.now();
    r.strategy = r.kind === "系统快照" ? r.strategy : D.infer(r.raw);
    if (
      r.cert &&
      r.mode === "base" &&
      r.code === "600519.SH" &&
      r.kind === "笔记" &&
      r.raw === demo("base").raw &&
      !r.history.length &&
      r.knownF1 === undefined
    )
      r.knownF1 = true;
    if (D.leak(r.raw) && r.kind !== "回忆") {
      r.strategy = "待确认";
    }
    if (D.leak(r.raw) && r.kind !== "回忆") toast("检测到可能的事后叙述，已从盲评排除。");
    const safeRaw =
      r.kind !== "未知" && (!D.leak(r.raw) || r.kind === "回忆") ? r.raw : "";
    if (r.extracted !== safeRaw || !r.hs || r.parseVersion!==2) {
      r.hs = Agent.extract(safeRaw);
      r.extracted = safeRaw;
      r.parseVersion=2;
    }
    if (r.kind !== "系统快照" && safeRaw)
      r.strategy = Agent.strategy(r.hs, r.strategy);
    usage.at ||= Date.now();
    const stamp = r.code + "|" + r.time + "|" + prePlan().join(",");
    if (stamp !== r.stamp) {
      research = null;
      r.stamp = stamp;
      r.probed = false;
    }
    go(1);
    if (
      r.planAI &&
      aiEnabled &&
      !usage.ai &&
      r.kind !== "未知" &&
      !D.leak(intentText()) &&
      intentText().trim().length >= 2 &&
      intentText().length <= 600
    )
      return askAI();
    getResearch();
    advanceQuick();
    return;
  }
  if (k === "reassess") {
    if (!(r.end && r.buyTime)) return go(0);
    quick = true;
    return advanceQuick();
  }
  if (k === "lock") {
    if (r.kind === "未知") r.strategy = "待确认";
    validText(r.reflection || "");
    r.read = sources()
      .filter((e) => r["known" + e.id] && D.phase(e, r.time) === "事前公开")
      .map((e) => e.id);
    r.A = D.assess(r, sources());
    r.history = D.version(
      r.history,
      {
        kind: r.kind,
        raw: r.raw,
        claim: r.claim,
        status: r.A.input.status,
        reflection: r.reflection,
        decision: r.time,
        sourceTime: r.created,
        blind: r.A,
      },
      r.created,
    );
    if ((publicMode || hosted) && !enabled) r.provider = canSim() ? "模拟" : demo("new").provider;
    else if (enabled && !r.providerChosen && !r.history.slice(1).length) r.provider = "扶摇";
    else if (!canSim() && r.provider === "模拟")
      r.provider = demo("new").provider;
    if (!r.buyTime) r.buyTime = r.time;
    if (!quick) go(2);
    return;
  }
  if (k === "change") {
    capture();
    render();
    return;
  }
  if (k === "remove") {
    r.changes.splice(+id, 1);
    render();
    return;
  }
  if (k === "finish") {
    const live = document.querySelector('select[data-field="action"]');
    if (live && typeof live.value === "string")
      r.action = D.actionOf(live.value);
    r.action = D.actionOf(r.action);
    validText(r.execution || "");
    store();
    assert(
      r.provider !== "模拟" || canSim(),
      "区间或标的已变更，请重选市场数据来源。",
    );
    validate();
    capture();
    r.B = D.trackB(r, sources());
    if (!activeHyp().some((x) => x.type === "经营增长")) {
      r.B.check = "";
      r.B.ids = ["T1"];
    }
    delete r.insight;
    delete r.tipKey;
    r.tips = reviewTips();
    r.tipKey = JSON.stringify([r.choice,r.attribution]);
    const reuse =
      market?.key === marketKey() && Date.now() - market.loaded < 300000;
    if (!reuse) market = null;
    marketState = "";
    usage.reuse = reuse;
    usage.provider = r.provider;
    usage.reportMs = Date.now() - usage.at;
    usage.doneMs = null;
    if (!reuse) usage.notice = null;
    go(3);
    if (!reuse && !r.provider.startsWith("不联网")) fetchMarket();
    return;
  }
  if (k === "reload") {
    fetchMarket();
    return;
  }
  if (k === "simulate") {
    r.provider = "模拟";
    store();
    fetchMarket();
    return;
  }
  if (k === "adjust") {
    go(1);
    return;
  }
  if (k === "learn") {
    savedSummary = false;
    validText(r.attribution);
    const key = JSON.stringify([r.choice, r.attribution]);
    if (r.tipKey !== key) {
      delete r.insight;
      r.tips = reviewTips();
      r.tipKey = key;
    }
    go(4);
    return;
  }
  if (k === "rejectTip") {
    r.tips.splice(+id, 1);
    render();
    return;
  }
  if (k === "saveShown") {
    assert(st.step === 3 && r.A && r.B && r.tips.length, "请先查看复盘报告。");
    validText(r.attribution);
    const list = r.tips.filter(t=>!alreadySaved(t));
    if (!list.length) return;
    for (const t of list) { validText(t.text); assert(t.text.trim(),"请补充检查项。"); }
    return command("saveLearning:visible");
  }
  if (k === "saveLearning") {
    const before = st.mem.length;
    const visible = id === "visible";
    let ts = r.tips.filter((t) => visible ? !alreadySaved(t) : t.yes);
    if (
      !ts.length &&
      !confirm("尚未勾选经验，本次不会保存任何学习记录。仍要继续创建快照吗？")
    )
      return;
    ts.forEach((t) => {
      validText(t.text);
      assert(t.text.trim(), "请填写勾选的检查项");
    });
    for (let t of ts)
      if (!st.mem.some((x) => x.review === r.id && x.text === t.text)) {
        st.mem.push({
          id: uid(),
          review: r.id,
          code: r.code,
          strategy: r.strategy,
          context: r.raw,
          text: t.text,
          accepted: true,
          when: D.now(),
          ids: t.ids,
          scene: t.scene,
          scope: t.scope,
          nature: t.nature,
          origin: t.origin,
          evidence:
            t.nature +
            " · " +
            t.scene +
            " · " +
            (t.anchor || "") +
            " · " +
            (t.why || "") +
            " · " +
            (t.ids.includes("B1") ? Agent.behavior(D, r).user + " · " : "") +
            sources()
              .filter((e) => t.ids.includes(e.id))
              .map((e) => e.id + " " + e.title + " " + e.at + " " + e.url)
              .join(" ") +
            " · " +
            r.A.label +
            " · " +
            r.A.detail +
            " · " +
            r.buyTime +
            " 至 " +
            r.end +
            " · " +
            r.history.length +
            " 版 · " +
            r.A.input.status,
        });
      }
    if (visible) {
      savedSummary = true;
      if (usage.at) usage.doneMs = Date.now() - usage.at;
      go(4);
      return;
    }
    s = st.s = { ...snapBlank(), strategy: r.strategy };
    st.page = "snap";
    if (usage.at) usage.doneMs = Date.now() - usage.at;
    render(true);
    toast(
      ts.length
        ? "本次新增 " + (st.mem.length - before) + " 条经验，重复项已跳过。"
        : "已跳过，本次保存 0 条。",
    );
    return;
  }
  if (k === "blank") {
    s = st.s = snapBlank();
    render(true);
    return;
  }
  if (k === "snapshot") {
    s.code = s.code.trim().toUpperCase();
    if (/^\d{6}$/.test(s.code)) s.code += s.code[0] === "6" ? ".SH" : ".SZ";
    assert(
      MK.valid(s.code) && s.raw.trim() && s.horizon.trim(),
      "请填写有效代码、理由和预期周期。",
    );
    validText(s.raw + " " + s.horizon + " " + s.fail);
    let x = st.snap.find((x) => x.id === s.id);
    if (!x) {
      x = { id: s.id, versions: [] };
      st.snap.unshift(x);
    }
    const linked = D.recall(st.mem, s.strategy, s.raw).map(
      ({ review, code, id, ids }) => ({ review, code, id, ids }),
    );
    x.versions = D.version(x.versions, {
      ...s,
      linked,
      done: (s.done || []).filter((id) => linked.some((m) => m.id === id)),
    });
    s = st.s = snapBlank();
    render();
    toast("已保存 v" + x.versions.length + "，旧版保持不变。");
    return;
  }
  if (k === "rev") {
    s = st.s = {
      ...st.snap.find((x) => x.id === id).versions.at(-1),
      done: [],
    };
    render(true);
    return;
  }
  if (k === "use") {
    let z = st.snap.find((x) => x.id === id),
      x = z.versions[+n],
      y = demo("new");
    Object.assign(y, {
      code: x.code,
      raw:
        x.raw +
        "\n预期周期：" +
        x.horizon +
        (x.fail ? "\n失效条件：" + x.fail : ""),
      time: x.created,
      claim: x.created,
      created: x.created,
      strategy: x.strategy,
      kind: "系统快照",
      trusted: true,
      origin: id + " v" + x.v,
    });
    if (z.imported) trustReset(y);
    newReview(y);
    return;
  }
  if (k === "del") {
    if (confirm("删除这条经验？")) {
      st.mem = st.mem.filter((m) => m.id !== id);
      s.done = s.done?.filter((z) => z !== id);
      render();
    }
    return;
  }
  if (k === "edit") {
    let m = st.mem.find((x) => x.id === id),
      v = prompt("修改检查项", m.text);
    if (v?.trim()) {
      validText(v);
      m.text = v.slice(0, 180);
      m.when = D.now();
      render();
    }
    return;
  }
  if (k === "clear") {
    if (confirm("确定清除当前标签页中的全部复盘、快照和记忆？")) {
      st = initial();
      s = st.s;
      newReview(st.r);
      toast("已清除个人记录，显示构造案例。");
    }
    return;
  }
  if (k === "export") {
    assert(!secrets(JSON.stringify(st)), "导出已阻止，请先移除疑似密钥。");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify({ format: "decisionmirror-1", data: st })], {
        type: "application/json",
      }),
    );
    link.download = "DecisionMirror-" + D.date(D.now()) + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    return;
  }
  if (k === "restore") $("#restore").click();
}
root.onclick = (e) => {
  const b = e.target.closest("[data-do]");
  if (b)
    try {
      command(b.dataset.do);
    } catch (err) {
      toast(err.message);
    }
};
root.oninput = (e) => {
  let a = e.target,
    { field: k, obj, tip, edit, done } = a.dataset;
  if (k) {
    let x = obj === "s" ? s : r;
    if (
      x === r &&
      r.kind === "系统快照" &&
      ["code", "raw", "time"].includes(k)
    ) {
      trustReset(r);
      toast("已转为外部补录，原快照保留。");
    }
    if (k === "code" && $("#company"))
      $("#company").textContent = companies[ticker(a.value)] || "";
    x[k] = a.type === "checkbox" ? a.checked : a.value;
    if (obj === "r" && k === "time") r.sameTime = !r.time;
    if (obj === "r" && k === "code") {
      r.awareness = "无法确认";
      r.seen = r.evaluate = "";
    }
    if (obj === "r" && k === "provider") r.providerChosen = true;
    if (obj==="r" && k==="noResearch" && r.noResearch) research = null;
    if (obj === "r" && k === "open") r.sell = "";
    if (obj === "r" && k === "raw" && r.kind === "未知" && r.raw.trim()) r.kind = "回忆";
    if (obj === "r" && k === "buyTime" && r.sameTime) {
      r.time = r.buyTime;
      const at = document.querySelector('[data-field="time"]');
      if (at) at.value = r.time;
      r.probed = false;
      research = null;
    }
    if (obj === "s" && ["strategy", "raw"].includes(k) && $("#matches")) {
      s.done = [];
      $("#matches").innerHTML = matches();
    }
    if (["code", "time"].includes(k) && obj === "r") {
      research = null;
      r.probed = false;
    }
    if (obj === "r" && ["raw","claim","time","code","buyTime"].includes(k))
      for (const f of D.facts.concat(Agent.filings)) {
        const known = document.querySelector('[data-field="known'+f.id+'"]');
        if (known) known.checked = false;
      }
    if (k === "buyTime" || k === "end") {
      if (r.provider === "模拟" && !canSim()) r.provider = demo("new").provider;
    }
    if (k === "awareness" || k === "end") {
      r.seen = "";
      r.evaluate = "";
      if (k === "end") r.awareness = "无法确认";
    }
    if (obj === "r" && ["raw", "claim", "code", "time","buyTime"].includes(k)) {
      for (const f of D.facts.concat(Agent.filings)) r["known" + f.id] = false;
      if (["笔记", "聊天"].includes(r.kind)) r.cert = false;
      const box = document.querySelector("[data-field=cert]");
      if (box) box.checked = false;
    }
    if ($("#save"))
      $("#save").textContent = "已暂存 · " + D.now().slice(11, 16);
  } else if (tip != null) r.tips[+tip].yes = a.checked;
  else if (edit != null) {
    r.tips[+edit].text = a.value;
    r.tips[+edit].edited = true;
  } else if (done)
    s.done = a.checked
      ? [...new Set([...(s.done || []), done])]
      : (s.done || []).filter((x) => x !== done);
  if (!store()) toast("草稿暂存失败，请导出。");
};
root.onchange = (e) => {
  if (e.target.id === "mode") {
    if (checking || waiting || pending || researching || reflecting) {
      render();
      return toast("请等本轮查询结束。");
    }
    if (r.mode === "new" && (r.raw || r.code || r.buyTime) && !confirm("替换当前草稿？")) {
      render();
      return;
    }
    newReview(demo(e.target.value));
    return;
  }
  const k = e.target.dataset.field;
  if (k === "action") {
    r.action = D.actionOf(e.target.value);
    store();
    return;
  }
  if (
    e.target.tagName === "SELECT" &&
    k &&
    (e.target.dataset.obj === "s" ? s : r)[k] !== e.target.value
  )
    root.oninput(e);
  if (st.step === 3 && k === "choice") {
    delete r.insight;
    r.tips = reviewTips();
    r.tipKey = JSON.stringify([r.choice,r.attribution]);
    render();
    const panel = document.querySelector("#waitingMarket + details");
    if (panel) panel.open = true;
    return;
  }
  if (st.step === 0 && k === "awareness") {
    render();
    const panel = document.querySelector('[data-field="awareness"]')?.closest("details");
    if (panel) panel.open = true;
    return;
  }
  if (
    ["strategy", "open", "choice", "awareness"].includes(k) ||
    (st.step === 2 && ["end","buyTime"].includes(k)) ||
    (r.kind === "笔记" && !r.trusted && r.origin && st.step === 0)
  )
    render();
};
function restore(json) {
  assert(!secrets(json), "疑似含密钥的文件已阻止");
  const payload = JSON.parse(json),
    z = payload.data;
  assert(
    payload.format === "decisionmirror-1" &&
      z &&
      z.r &&
      z.s &&
      [z.snap, z.mem, z.r.changes, z.r.history].every(Array.isArray),
    "文件结构不匹配",
  );
  const id = (x) => typeof x === "string" && /^[a-zA-Z0-9.-]{1,64}$/.test(x);
  const strings = (x, list) =>
    list.every((k) => typeof x[k] === "string" && x[k].length <= 2000);
  assert(
    strings(z.r, [
      "code",
      "time",
      "kind",
      "raw",
      "claim",
      "end",
      "buyTime",
      "strategy",
      "provider",
      "eventTitle",
      "eventSrc",
      "eventText",
    ]) &&
      id(z.r.id) &&
      strings(z.s, ["code", "raw", "strategy", "horizon", "fail"]) &&
      id(z.s.id) &&
      z.r.changes.every((c) => strings(c, ["at", "text"])) &&
      z.r.history.every((c) => strings(c, ["kind", "raw", "created", "claim"])),
    "记录字段无效",
  );
  assert(
    z.snap.every(
      (x) =>
        id(x.id) &&
        Array.isArray(x.versions) &&
        x.versions.length &&
        x.versions.every(
          (y) =>
            strings(y, [
              "code",
              "raw",
              "strategy",
              "created",
              "horizon",
              "fail",
            ]) &&
            y.id === x.id &&
            (!y.done || Array.isArray(y.done)) &&
            (!y.linked ||
              (Array.isArray(y.linked) &&
                y.linked.length <= 3 &&
                y.linked.every(
                  (l) =>
                    id(l.review) &&
                    id(l.id) &&
                    Array.isArray(l.ids) &&
                    l.ids.every(id) &&
                    typeof l.code === "string",
                ))),
        ),
    ) &&
      z.mem.every(
        (x) =>
          id(x.id) &&
          id(x.review) &&
          x.accepted === true &&
          Array.isArray(x.ids) &&
          x.ids.every(id) &&
          strings(x, [
            "text",
            "context",
            "strategy",
            "code",
            "when",
            "evidence",
          ]),
      ),
    "经验或版本无效",
  );
  assert(!z.s.done || Array.isArray(z.s.done), "核对记录异常");
  z.snap.forEach((x) => (x.imported = true));
  z.mem.forEach((x) => {
    validText(x.text);
    x.imported = true;
  });
  z.r.action = D.actionOf(z.r.action);
  assert(
    typeof (z.r.execution ?? "") === "string" &&
      (z.r.execution || "").length <= 800,
    "复核说明无效",
  );
  delete z.r.B;
  delete z.r.tips;
  delete z.r.insight;
  z.r.trusted = false;
  assert(
    !z.r.conflicts || (Array.isArray(z.r.conflicts) && z.r.conflicts.every(id)),
    "原件冲突编号异常",
  );
  delete z.r.probed;
  delete z.r.plan;
  delete z.r.stamp;
  if (z.r.kind === "系统快照") trustReset(z.r);
  if (!["笔记", "聊天", "回忆", "未知"].includes(z.r.kind)) z.r.kind = "未知";
  delete z.r.hs;
  delete z.r.extracted;
  z.r.cert = false;
  delete z.r.planAI;
  delete z.r.providerChosen;
  delete z.r.sameTime;
  z.r.mode = "new";
  z.r.provider = demo("new").provider;
  delete z.r.A;
  z.r.read = [];
  z.page = "review";
  z.step = 0;
  if (
    confirm(
      "替换本标签页的记录？导入后会保留草稿字段，须重新确认来源并运行盲评。",
    )
  ) {
    st = z;
    s = st.s;
    newReview(z.r);
    toast("已恢复，导入版本标为外部记录。");
  }
}
$("#restore").onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  try {
    assert(f.size < 2000000, "文件过大");
    restore(await f.text());
  } catch {
    toast("恢复失败，请使用本应用导出的完整 JSON 文件。");
  } finally {
    e.target.value = "";
  }
};
try {
  const data = JSON.parse(sessionStorage.getItem("dm7"));
  if (data?.r && data?.s) {
    st = data;
    r = st.r;
    r.action = D.actionOf(r.action);
    if (r.A && r.B) r.B.result = D.outcome(r);
    s = st.s;
    if ([1,2].includes(st.step)) st.step=0;
    const measured = JSON.parse(sessionStorage.getItem("dm7.usage"));
    if (measured?.id === r.id && measured.usage) {
      usage = measured.usage;
      sentRaw = measured.sentRaw;
      if (usage.ai?.status === "pending") usage.ai = { status: "unknown" };
      if (usage.after?.status === "pending")
        usage.after = { status: "unknown" };
      if (usage.market === "pending") usage.market = "interrupted";
    }
    marketState = "刷新后未保留行情，请重试行情。";
  }
} catch {}
window.addEventListener("message", (e) => {
  if (
    !embedded ||
    e.origin !== location.origin ||
    e.source !== parent ||
    e.data?.type !== "streamlit:render"
  )
    return;
  const a = e.data.args || {};
  hosted = !!a.hosted;
  enabled = !!a.enabled;
  aiEnabled = !!a.aiEnabled;
  if (a.reply?.id === reflecting?.id && reflecting)
    return acceptReflection(reflecting.id, a.reply.reflection);
  if (a.reply?.id === checking?.id && checking)
    return acceptPDF(checking.id, a.reply.original);
  if (a.reply?.id === researching && researching)
    return stopResearch(researching, a.reply.research);
  if (a.reply?.id === waiting && waiting) return acceptAI(waiting, a.reply.ai);
  if (enabled && !r.providerChosen && st.step === 0) r.provider = "扶摇";
  if ([0, 1].includes(st.step) && st.page === "review") render();
  if (a.reply) receive(a.reply.id, a.reply.market, a.reply.error);
  if (st.step === 2 && st.page === "review") render();
});
if (embedded) {
  post("componentReady", { apiVersion: 1 });
  new ResizeObserver(() =>
    post("setFrameHeight", { height: document.body.scrollHeight + 30 }),
  ).observe(root);
}
render();

if (!embedded)
  fetch("/capabilities", { cache: "no-store" })
    .then((x) => x.json())
    .then((v) => {
      publicMode = v.demo !== false;
      enabled = v.enabled === true;
      aiEnabled = v.aiEnabled === true;
      if (enabled && !r.providerChosen && st.step===0) r.provider="扶摇";
      if (st.page === "review" && [0,1,2].includes(st.step) && (enabled || aiEnabled)) render();
    })
    .catch(() => {});
