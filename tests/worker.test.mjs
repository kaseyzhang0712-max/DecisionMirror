import { test } from "node:test";
import assert from "node:assert/strict";
import handler, { prices } from "../worker/handler.mjs";
test("19 限定市场请求与时间范围", async () => {
  for (const q of [
    "code=bad&start=2026-01-01&end=2026-02-01",
    "code=600519.SH&start=2020-01-01&end=2026-01-01",
  ])
    assert.equal(
      (await handler.fetch(new Request("https://demo.test/market?" + q)))
        .status,
      400,
    );
});
test("20 日线解析、顺序与代码一致性", async () => {
  const get = async () =>
    Response.json([
      {
        status: 0,
        code: "cn_600519",
        hq: [
          ["2026-04-11", "0", "22"],
          ["2026-04-10", "0", "21"],
        ],
      },
    ]);
  assert.deepEqual(
    (await prices("cn_600519", "2026-04-10", "2026-04-11", get)).rows,
    [
      ["2026-04-10", 21],
      ["2026-04-11", 22],
    ],
  );
  await assert.rejects(() =>
    prices("zs_000001", "2026-04-10", "2026-04-11", get),
  );
});

import { intent, fuyao } from "../worker/handler.mjs";
import { readFileSync } from "node:fs";
const spec = JSON.parse(readFileSync("contract.json", "utf8"));
test("25 私有接口要求访问身份，配置只返回开关", async () => {
  const env = { HITHINK_FINANCE_API_KEY: "dummy", DEEPSEEK_API_KEY: "dummy" };
  const res = await handler.fetch(
    new Request("https://demo.test/capabilities"),
    env,
  );
  assert.deepEqual(await res.json(), {
    enabled: false,
    aiEnabled: false,
    demo: true,
  });
  assert.equal(
    (
      await handler.fetch(
        new Request("https://demo.test/intent", { method: "POST" }),
        env,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await handler.fetch(
        new Request(
          "https://demo.test/market?provider=扶摇&code=600519.SH&start=2026-04-10&end=2026-04-24",
        ),
        env,
      )
    ).status,
    403,
  );
});
test("26 生成结构与原文核验，违例保留计量，禁止跳转", async () => {
  const reply = (q) => async (url, options) => {
    assert.equal(options.redirect, "error");
    assert.equal(JSON.parse(options.body).max_tokens, 520);
    return Response.json({
      choices: [
        {
          finish_reason: "stop",
          message: {
            content: JSON.stringify({
              intent: "交易驱动",
              quote: q,
              gap: "期限",
              extra: "ignored",
            }),
          },
        },
      ],
      usage: { prompt_tokens: 22, completion_tokens: 4, total_tokens: 26 },
    });
  };
  const a = await intent("放量突破", "dummy", spec, reply("放量"));
  assert.equal(a.status, "ok");
  assert.equal(a.extra, undefined);
  const b = await intent("放量突破", "dummy", spec, reply("杜撰"));
  assert.equal(b.status, "invalid");
  assert.equal(b.tokens[2], 26);
  assert.equal(b.quote, undefined);
});
test("27 扶摇持有期公告只取窗口内部，失败不影响日线", async () => {
  const load = async (notice) =>
    fuyao(
      "600519.SH",
      "2026-04-10",
      "2026-04-24",
      "dummy",
      async (url, opts) => {
        assert.equal(opts.redirect, "error");
        if (url.includes("notice")) return Response.json(notice);
        assert.equal(new URL(url).searchParams.get("start"), "1775750400000");
        return Response.json({
          code: 0,
          data: { item: [{ date_ms: 1775750400000, close_price: 5 }] },
        });
      },
    );
  const x = await load({
    code: 0,
    data: {
      items: ["10", "12", "24"].map((n) => ({
        date: "2026-04-" + n,
        title: "公告",
        seq: n,
        time: "9999",
      })),
    },
  });
  assert.deepEqual(x.notices, [["2026-04-12", "12", "公告"]]);
  assert.ok(!JSON.stringify(x).includes("dummy"));
  assert.equal((await load({ code: 2003 })).notices, null);
});
import { comparePDF } from "../worker/handler.mjs";
test("V3 固定原件指纹验证、防非 PDF 与超时", async () => {
  const data = "%PDF-1.7 fixture",
    sha256 = Buffer.from(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data)),
    ).toString("hex");
  const src = { url: "https://example.invalid", sha256 };
  for (const [text, status] of [
    [data, "match"],
    [data + "!", "different"],
    ["<html>", "unavailable"],
  ]) {
    assert.equal(
      (await comparePDF(src, async () => new Response(text))).status,
      status,
    );
  }
  assert.equal(
    (
      await comparePDF(src, async () => {
        throw new Error("timeout");
      })
    ).status,
    "timeout",
  );
});
import {annual} from "../worker/handler.mjs";
test("公开 Worker 年度接口区分 HTTP、业务错误、空响应及数据，严格检查窗口", async ()=>{
  const code="000002.SZ",when="2026-06-02T10:00";
  const call=(reply)=>annual(code,when,"dummy",async (url,opts)=>{
    const u=new URL(url);assert.equal(u.searchParams.get("thscode"),code);
    assert.ok(!u.searchParams.has("limit"));assert.equal(opts.headers["X-api-key"],"dummy");
    return Response.json(reply);
  });
  const bad=await call({code:1002,data:null});
  assert.equal(bad.log[0].http,200);assert.equal(bad.log[0].business,1002);
  assert.equal(bad.audit.length,0);assert.equal(bad.log[0].status,"业务失败");
  assert.equal((await call({code:0,data:{item:[]}})).log[0].status,"空数据");
  const row={thscode:code,period:"annual",fiscal_year:2025,fiscal_period:"FY",currency:"CNY",period_end_ms:Date.parse("2025-12-31T00:00+08:00"),report_date_ms:Date.parse("2026-04-01T00:00+08:00"),operating_income:123,extra:"omit"};
  const ok=await call({code:0,data:{item:[row,{...row,report_date_ms:Date.parse("2026-07-01T00:00+08:00")}] }});
  assert.equal(ok.audit.length,1);assert.equal(ok.audit[0].raw.operating_income,123);
  assert.doesNotMatch(JSON.stringify(ok),/omit|dummy/);
});
test("服务端密钥隔离、授权开关与预算拦截",async()=>{
  const env={DB:{prepare(){return {bind(){return {run:async()=>({meta:{changes:0}})}}}}},DM_LIVE:"1",HITHINK_FINANCE_API_KEY:"dummy",DEEPSEEK_API_KEY:"dummy"};
  const caps=async()=> (await handler.fetch(new Request("https://demo.test/capabilities"),env)).json();
  assert.deepEqual(await caps(),{enabled:false,aiEnabled:true,demo:false});
  env.DM_DATA_ALLOWED="1";
  assert.deepEqual(await caps(),{enabled:true,aiEnabled:true,demo:false});
  const body=JSON.stringify({raw:"研发增长"});
  const request=new Request("https://demo.test/intent",{method:"POST",body,headers:{"Origin":"https://demo.test","Content-Type":"application/json","Content-Length":String(Buffer.byteLength(body))}});
  assert.equal((await handler.fetch(request,env)).status,429);
});
