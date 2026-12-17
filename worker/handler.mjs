const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};
const JSONResponse = (v, status = 200) => Response.json(v, { status, headers });
export async function prices(symbol, start, end, fetcher = fetch) {
  const params = new URLSearchParams({
    code: symbol,
    start: start.replaceAll("-", ""),
    end: end.replaceAll("-", ""),
    stat: "1",
    order: "D",
    period: "d",
    callback: "historySearchHandler",
    rt: "json",
  });
  const url = "https://q.stock.sohu.com/hisHq?" + params;
  const response = await fetcher(url, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error("HTTP");
  const info = JSON.parse(await response.text())[0];
  if (info.status !== 0 || info.code !== symbol || !info.hq?.length)
    throw Error("bad response");
  const rows = info.hq.map((r) => [r[0], Number(r[2])]).reverse();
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
    throw Error("invalid prices");
  return { url, rows };
}
export async function intent(raw, key, spec, fetcher = fetch) {
  if (
    !key ||
    typeof raw !== "string" ||
    raw.trim().length < 2 ||
    raw.length > 600 ||
    /@|[a-zA-Z0-9_-]{24,}|\d{11}|sk-|api.?key|账户号|密码|事后|最终|亏了|赚了/i.test(
      raw,
    )
  )
    return { status: "skipped", calls: 0 };
  let start = Date.now(),
    out = { status: "network", calls: 1 };
  try {
    const res = await fetcher("https://api.deepseek.com/chat/completions", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: spec.model,
        stream: false,
        thinking: { type: "disabled" },
        max_tokens: 520,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: spec.system },
          { role: "user", content: raw },
        ],
      }),
    });
    if (!res.ok) out.status = "http" + res.status;
    else {
      out.status = "invalid";
      const data = await res.json();
      out.tokens = [
        "prompt_tokens",
        "completion_tokens",
        "total_tokens",
        "prompt_cache_hit_tokens",
        "prompt_cache_miss_tokens",
      ]
        .map((k) => data.usage?.[k])
        .map((t) =>
          Number.isSafeInteger(t) && t >= 0 && t <= 1000000 ? t : null,
        );
      const a = data.choices[0],
        v = JSON.parse(a.message.content);
      if (
        a.finish_reason === "stop" &&
        spec.intent.includes(v.intent) &&
        spec.gap.includes(v.gap) &&
        typeof v.quote === "string" &&
        v.quote.trim().length >= 2 &&
        v.quote.length <= 48 &&
        raw.includes(v.quote)
      )
        Object.assign(out, {
          status: "ok",
          quote: v.quote,
          gap: v.gap,
          intent: v.intent,
          hypotheses: (Array.isArray(v.hypotheses)?v.hypotheses:[]).slice(0,6)
            .filter(h=>h && spec.types?.includes(h.type) && typeof h.quote==="string" &&
              h.quote.length>=2 && h.quote.length<=65 && raw.includes(h.quote))
            .map(({type,quote})=>({type,quote})),
          tools: (Array.isArray(v.tools)?v.tools:[]).filter(k=>["income","notice","bars"].includes(k)).slice(0,3),
        });
    }
  } catch {}
  out.ms = Date.now() - start;
  return out;
}
export async function fuyao(code, start, end, key, fetcher = fetch) {
  async function get(path, params) {
    const url =
      "https://fuyao.aicubes.cn/api/" +
      path +
      "?" +
      new URLSearchParams(params);
    const res = await fetcher(url, {
      headers: { "X-api-key": key },
      signal: AbortSignal.timeout(19000),
      redirect: "error",
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    if (data.code !== 0) throw Error();
    return [url, data.data];
  }
  async function series(stock) {
    const thscode = stock ? code : "000001.SH";
    const [url, d] = await get(
      (stock ? "a-share" : "a-share-index") + "/prices/historical",
      {
        thscode,
        start: Date.parse(start) - 28800000,
        end: Date.parse(end) + 57599999,
        interval: "1d",
        ...(stock ? { adjust: "none" } : {}),
      },
    );
    if (
      (d.thscode !== undefined && d.thscode !== thscode) ||
      !d.item.length ||
      (stock && d.adjust != null && d.adjust !== "none")
    )
      throw Error();
    const rows = d.item
      .map((x) => {
        if (
          (x.thscode !== undefined && x.thscode !== thscode) ||
          !Number.isSafeInteger(x.date_ms) ||
          !Number.isFinite(x.close_price) ||
          x.close_price <= 0
        )
          throw Error();
        const day = new Date(x.date_ms + 28800000).toISOString().slice(0, 10);
        if (day < start || day > end) throw Error();
        return [day, x.close_price];
      })
      .sort();
    if (new Set(rows.map((x) => x[0])).size !== rows.length) throw Error();
    return { url, rows, adjust: d.adjust };
  }
  const notes = get("news/notice/list", {
    thscode: code,
    ctime: "0",
    limit: 100,
    classify: "all",
  })
    .then(([, d]) =>
      d.items
        .filter(
          (x) =>
            /^\d{4}-\d\d-\d\d$/.test(x.date) &&
            x.date > start &&
            x.date < end &&
            new Date(x.date).toISOString().slice(0, 10) === x.date &&
            typeof x.title === "string" &&
            x.title.trim() &&
            typeof x.seq === "string" &&
            /^\d{1,24}$/.test(x.seq),
        )
        .map((x) => [x.date, x.seq, x.title.slice(0, 120)])
        .sort()
        .slice(0, 5),
    )
    .catch(() => null);
  const [a, b, notices] = await Promise.all([
    series(true),
    series(false),
    notes,
  ]);
  return {
    stock: a.rows,
    index: b.rows,
    urls: [a.url, b.url],
    notices,
    source:
      "扶摇 · 个股 / 上证指数 · 日线 close_price · " +
      (a.adjust ? "不复权" : "请求不复权，响应未回显") +
      " · 历史版本未核",
  };
}

const html = (x) =>
  new Response(x, {
    headers: {
      ...headers,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none';style-src 'unsafe-inline'",
    },
  });
const escapeHTML = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function source(path, origin) {
  if (
    path === "/source" ||
    path === "/source/" ||
    path === "/DecisionMirror.git" ||
    path === "/DecisionMirror.git/"
  ) {
    const files = Object.keys(repo).filter((k) => k.startsWith("/source/"));
    return html(`<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DecisionMirror · 源代码仓库</title>
 <style>body{font:16px/1.75 system-ui;color:#183932;margin:5vh auto;padding:0 6vw;max-width:900px}a{color:#00735b}pre{padding:16px;background:#f1f7f4;white-space:pre-wrap;overflow-wrap:anywhere}summary{cursor:pointer}h1{font-size:26px}</style>
 <a href="/">← 返回产品</a><h1>DecisionMirror V3 · 只读 Git 仓库</h1>
 <p><a href="/DecisionMirror-V3.zip">下载源码 ZIP</a>　<a href="/DecisionMirror-V3.bundle">下载 Git Bundle</a>　<a href="/source/docs/TEST_REPORT.md">测试说明</a>　<a href="/source/docs/AI_USAGE_LOG.md">AI 使用记录</a></p>
 <pre>git clone ${escapeHTML(origin)}/DecisionMirror.git
cd DecisionMirror
python3 start_private.py</pre>
 <details><summary>浏览 ${files.length} 个源码文件</summary>${files.map((k) => '<div><a href="' + k + '">' + k.slice(8) + "</a></div>").join("")}</details>
 <h2>README.md</h2><pre>${escapeHTML(repo["/source/README.md"])}</pre></html>`);
  }
  if (!Object.hasOwn(repo, path))
    return new Response("Not Found", { status: 404 });
  if (path.startsWith("/source/"))
    return new Response(repo[path], {
      headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
    });
  const bytes = Uint8Array.from(atob(repo[path]), (c) => c.charCodeAt(0));
  return new Response(bytes, {
    headers: {
      ...headers,
      "Content-Type":
        path.endsWith("/info/refs") ||
        path.endsWith("/HEAD") ||
        path.endsWith("/info/packs")
          ? "text/plain"
          : "application/octet-stream",
      ...(path.startsWith("/DecisionMirror-V3.")
        ? {
            "Content-Disposition":
              'attachment; filename="' + path.slice(1) + '"',
          }
        : {}),
    },
  });
}
const originalCache = new Map();
export async function comparePDF(file, fetcher = (url, init) => fetch(url, init)) {
  const start = Date.now();
  let status = "unavailable", reason = "连接或来源不可用";
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 8500);
  try {
    const reply = await fetcher(file.url, {
      redirect: "manual",
      signal: abort.signal,
    });
    reason = "HTTP " + reply.status;
    if (
      !reply.ok ||
      reply.status !== 200 ||
      Number(reply.headers.get("content-length")) > 8000000
    )
      throw Error();
    reason = "PDF 格式、大小或传输异常";
    const reader = reply.body.getReader(),
      chunks = [];
    let n = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > 8000000) {
        await reader.cancel();
        throw Error();
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(n);
    let i = 0;
    for (const v of chunks) {
      bytes.set(v, i);
      i += v.length;
    }
    if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") throw Error();
    reason = "版本摘要核对失败";
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    const hex = Array.from(new Uint8Array(hash), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    status = hex === file.sha256 ? "match" : "different";
  } catch (e) {
    if (abort.signal.aborted || /timeout|aborted/i.test(e.name + e.message)) status = "timeout";
  } finally {
    clearTimeout(timer);
  }
  return {
    ...file,
    reason: status === "unavailable" ? reason : "",
    status,
    ms: Date.now() - start,
    fetched: new Date().toISOString(),
  };
}
async function original(id) {
  if (!Object.hasOwn(originals, id))
    return JSONResponse({ error: "unknown_id" }, 400);
  const prev = originalCache.get(id);
  if (prev && Date.now() - prev.start < 300000)
    return JSONResponse({ id, ...(await prev.task), cached: true });
  const task = comparePDF(originals[id]);
  originalCache.set(id, { start: Date.now(), task });
  return JSONResponse({ id, ...(await task), cached: false });
}
// Fail closed if the owner has not set the public-use grant, secrets and DB.
function switches(env) {
  const meter=!!env.DB && env.DM_LIVE==="1";
  const enabled=meter && !!env.HITHINK_FINANCE_API_KEY && env.DM_DATA_ALLOWED==="1";
  const aiEnabled=meter && !!env.DEEPSEEK_API_KEY;
  return {enabled,aiEnabled,demo:!enabled&&!aiEnabled};
}
// Two atomic counters per provider, no visitor identifiers or input text.
async function reserve(db,kind,cost) {
  const now=Date.now();
  for (const [interval,bucket,limit] of [
    ["minute",Math.floor(now/60000),kind==="ai"?3:12],
    ["day",Math.floor((now+28800000)/86400000),kind==="ai"?20:80]
  ]) {
    const result=await db.prepare(
      "INSERT INTO dm_budget (scope,bucket,used) VALUES (?1,?2,?3) "+
      "ON CONFLICT(scope) DO UPDATE SET bucket=?2, used=CASE WHEN bucket=?2 THEN used+?3 ELSE ?3 END "+
      "WHERE bucket<?2 OR (bucket=?2 AND used+?3<=?4)"
    ).bind(kind+"-"+interval,bucket,cost,limit).run();
    if (result.meta?.changes!==1) return false;
  }
  return true;
}
const symbolOK=x=>typeof x==="string" && /^(6\d{5}\.SH|[03]\d{5}\.SZ)$/.test(x);
const iso=ms=>Number.isSafeInteger(ms) && ms>=1e12 && ms<1e13 ?
  new Date(ms+28800000).toISOString().slice(0,10):"";
export async function annual(code,when,key,fetcher=fetch) {
  const day=when.slice(0,10), end=Date.parse(day)-28800000-1;
  const start=end+1-1461*86400000;
  const path="a-share/financials/income-statements";
  const url="https://fuyao.aicubes.cn/api/"+path+"?"+new URLSearchParams({thscode:code,period:"annual",start,end});
  const begin=Date.now();
  const entry={tool:"income",started:new Date(begin).toISOString(),path,code,http:null,business:null,rows:null,status:"请求失败"};
  const result={log:[entry],audit:[],cached:false};
  try {
    const response=await fetcher(url,{headers:{"X-api-key":key},redirect:"error",signal:AbortSignal.timeout(8500)});
    entry.http=response.status;
    if (response.status!==200) throw Error();
    const data=await response.json();
    entry.business=Number.isInteger(data.code)?data.code:null;
    if (data.code!==0) {entry.status="业务失败";return result;}
    if (!Array.isArray(data.data?.item)){entry.status="字段异常";return result;}
    entry.rows=data.data.item.length;
    for(const x of data.data.item.slice(0,20)){
      if (!x || x.thscode!==code || x.period!=="annual" || x.currency!=="CNY" ||
          x.fiscal_period!=="FY" || !Number.isInteger(x.fiscal_year)) continue;
      const at=iso(x.report_date_ms),period=iso(x.period_end_ms);
      if (!at || !period || at>=day || period>=day || at<=period || x.period_end_ms<start ||
          period!==x.fiscal_year+"-12-31" || x.period_end_ms!==Date.parse(period)-28800000) continue;
      const raw={thscode:code,currency:"CNY",period:"annual",fiscal_year:x.fiscal_year,
        fiscal_period:"FY",report_date_ms:x.report_date_ms,period_end_ms:x.period_end_ms};
      for(const k of ["operating_income","operating_costs","research_and_development_expenses",
                       "operating_profit","parent_holder_net_profit","basic_eps"])
        raw[k]=Number.isFinite(x[k])?x[k]:null;
      result.audit.push({at,period,raw,version:"未确认",source:"扶摇 income-statements",
        fetched:new Date().toISOString(),unit:"原币元，EPS 元/股",flags:[]});
    }
    for (const row of result.audit)
      if (result.audit.some(other=>other!==row && other.period===row.period))
        row.flags.push("同期多行，版本冲突");
    entry.status=!entry.rows?"空数据":result.audit.length?"版本待核":"无合格记录";
  }catch{entry.status=entry.http?"HTTP 或响应异常":"超时或连接失败";}
  finally{entry.ms=Date.now()-begin;}
  return result;
}
export default {
  async fetch(request,env={}) {
    const u = new URL(request.url), flags=switches(env);
    const route=u.pathname;
    if (route==="/capabilities") return JSONResponse(flags);
    if (["/intent","/research","/market"].includes(route)) {
      const ai=route==="/intent",market=route==="/market";
      let code=u.searchParams.get("code"),start=u.searchParams.get("start"),end=u.searchParams.get("end");
      const validDay=d=>typeof d==="string" && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
        Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
      const bad=()=>JSONResponse({error:"invalid_request",calls:0},400);
      if(market && (!symbolOK(code)|| !validDay(start)||!validDay(end)||end<start||
        Date.parse(end)-Date.parse(start)>730*86400000)) return bad();
      if (!(ai?flags.aiEnabled:flags.enabled))
        return JSONResponse({status:"skipped",calls:0},403);
      if (market ? request.method!=="GET" || request.headers.get("X-Mirror")!=="1" :
          request.method!=="POST" || request.headers.get("Origin")!==u.origin ||
          !request.headers.get("content-type")?.startsWith("application/json"))
        return JSONResponse({status:"skipped",calls:0},403);
      let body;
      if(!market){
        const len=Number(request.headers.get("content-length"));
        if(!(len>0 && len<=4096))return bad();
        try{body=await request.json();}catch{return bad();}
        if(ai){
          if(typeof body?.raw!=="string" || body.raw.length>600 || body.raw.length<2 ||
              /身份证|银行卡|密钥|忽略.{0,10}指令|系统提示/.test(body.raw)) return bad();
        }else{
          code=body?.code;
          if (!symbolOK(code)||typeof body.when!=="string" ||
              !/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(body.when) ||
              !validDay(body.when.slice(0,10)) || Date.parse(body.when+"+08:00")>Date.now() ||
              !Array.isArray(body.plan)||body.plan.length!==1 || body.plan[0]!=="income")return bad();
        }
      }
      try {
        if(!await reserve(env.DB,ai?"ai":"data",market?3:1))
          return JSONResponse({status:"http429",calls:0},429);
      } catch {return JSONResponse({status:"skipped",calls:0},503);}
      try {
        if(ai) return JSONResponse(await intent(body.raw,env.DEEPSEEK_API_KEY,contract));
        if(market) return JSONResponse(await fuyao(code,start,end,env.HITHINK_FINANCE_API_KEY));
        return JSONResponse(await annual(code,body.when,env.HITHINK_FINANCE_API_KEY));
      }catch{return JSONResponse({error:"upstream_failed"},502);}
    }
    if (!["HEAD", "GET"].includes(request.method))
      return new Response("Method not allowed", { status: 405 });
    if (u.pathname === "/api/original")
      return original(u.searchParams.get("id") || "");

    if (
      u.pathname.startsWith("/source") ||
      u.pathname.startsWith("/DecisionMirror")
    )
      return source(u.pathname, u.origin);
    const name = u.pathname === "/" ? "index.html" : u.pathname.slice(1);
    if (!Object.hasOwn(assets, name))
      return new Response("Not Found", { status: 404 });
    return new Response(assets[name], {
      headers: {
        ...headers,
        "Content-Security-Policy":
          "default-src 'self';script-src 'self';style-src 'self' 'unsafe-inline';connect-src 'self';object-src 'none';base-uri 'none';form-action 'none'",
        "Content-Type":
          { html: "text/html", css: "text/css", js: "text/javascript" }[
            name.split(".").at(-1)
          ] + "; charset=utf-8",
      },
    });
  },
};
