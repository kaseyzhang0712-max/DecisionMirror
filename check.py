"""DecisionMirror 预检。默认离线。只使用 Python 3.10+ 标准库。"""
import argparse, datetime as dt, getpass, json, math, os, platform, shutil, sys, time
import urllib.error, urllib.parse, urllib.request, warnings

TZ = dt.timezone(dt.timedelta(hours=8))
def millis(day):
    return int(dt.datetime.fromisoformat(day).replace(tzinfo=TZ).timestamp()*1000)
def day_of(ms):
    if type(ms) not in (int,float) or ms < 1000000000000:
        raise ValueError("timestamp")
    return dt.datetime.fromtimestamp(ms/1000,TZ).date().isoformat()
window = dict(interval="1d", start=millis("2026-04-10"), end=millis("2026-04-25")-1)
checks = [
    ("交易日历","a-share/calendar/trading-days",dict(start_date="20260410",end_date="20260424")),
    ("个股日线","a-share/prices/historical",dict(thscode="600519.SH",adjust="none",**window)),
    ("指数日线","a-share-index/prices/historical",dict(thscode="000001.SH",**window)),
    ("年度利润表","a-share/financials/income-statements",dict(thscode="600519.SH",period="annual",limit=3))
]
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None
def request(url,headers,body=None,timeout=20):
    req=urllib.request.Request(url,headers=headers,data=body)
    with urllib.request.build_opener(NoRedirect).open(req,timeout=timeout) as response:
        data=json.loads(response.read(2000000))
        if not isinstance(data,dict):
            raise ValueError()
        data["_http"] = response.status
        return data
def number(v):
    return type(v) in (int,float) and math.isfinite(v)
def inspect_rows(label,resp):
    code=resp.get("code")
    if type(code) is not int or code!=0:
        return "失败 业务码 "+(str(code) if type(code) is int else "无法读取"),None
    data=resp.get("data")
    rows=data.get("item") if isinstance(data,dict) else None
    if not isinstance(rows,list) or not rows or not all(isinstance(x,dict) for x in rows):
        return "缺失 空表或结构异常",None
    if label=="年度利润表":
        hits=[x for x in rows if x.get("fiscal_year")==2025 and x.get("period")=="annual" and
              x.get("thscode")=="600519.SH" and x.get("currency")=="CNY"]
        if len(hits)!=1 or not number(hits[0].get("operating_income")):
            return "待核 年报缺失、重复或字段不符",None
        row=hits[0]
        period,disclose=day_of(row["period_end_ms"]),day_of(row["report_date_ms"])
        if period!="2025-12-31" or disclose not in ("2026-04-16","2026-04-17"):
            return "待核 报告期或披露日与参考窗口不符",None
        ref=168838102514.79
        if abs(row["operating_income"]-172054171890.91)<=.01:
            return "待核 数值匹配营业总收入，禁止自动映射为营业收入",None
        if abs(row["operating_income"]-ref)>.01:
            return "待核 与年报第6页营业收入不符，查单位和口径",None
        return "字段匹配 年度营业收入与年报一致，披露日 "+disclose+"，首发时刻和历史版本仍待核",None
    days=[day_of(x["date_ms"]) for x in rows]
    if len(days)!=len(set(days)) or min(days)<"2026-04-10" or max(days)>"2026-04-24":
        return "待核 日期重复或越界",None
    if label=="交易日历":
        if any(x.get("date")!=d.replace("-","") for x,d in zip(rows,days)):
            return "待核 日历两种日期字段冲突",None
    elif not all(number(x.get("close_price")) and x["close_price"]>0 for x in rows):
        return "缺失 收盘价缺失或异常",None
    elif label=="个股日线" and data.get("adjust") not in (None,"none"):
        return "待核 复权不符",None
    note="，响应未回显复权方式" if label=="个股日线" and not data.get("adjust") else ""
    if min(days)!="2026-04-10" or max(days)!="2026-04-24":
        return "待核 缺少窗口端点",None
    return f"字段可读 {len(rows)} 行，{min(days)} 至 {max(days)}"+note,set(days)
def validate_model(data):
    msg=data["choices"][0]
    content=msg["message"]["content"]
    if msg.get("finish_reason")!="stop" or not isinstance(content,str) or not content.strip():
        return "失败 内容为空或截断"
    obj=json.loads(content)
    return "样例通过 仅限本次结构与语义" if obj=={"intent":"交易","reason":"放量突破","exit_rule":None} else "待核 结构、分类、原文或空值不符"
def model(key):
    body={"model":"deepseek-flash","stream":False,"thinking":{"type":"disabled"},"max_tokens":180,
          "response_format":{"type":"json_object"},"messages":[
            {"role":"system","content":'输出单个 JSON。intent 仅可为基本面、交易或未知。reason 取原文中引号内的理由。exit_rule 未记录一律填 null。格式示例 {"intent":"基本面","reason":"收入增长","exit_rule":null}。'},
            {"role":"user","content":"构造案例。我做短线，入场理由是“放量突破”。没写退出条件。"}]}
    return validate_model(request("https://api.deepseek.com/chat/completions",
             {"Authorization":"Bearer "+key,"Content-Type":"application/json"},json.dumps(body).encode()))
def read_key(name):
    if os.environ.get(name):
        return os.environ[name].strip()
    if not sys.stdin.isatty():
        return ""
    with warnings.catch_warnings():
        warnings.simplefilter("error",getpass.GetPassWarning)
        try:
            return getpass.getpass(name+"（本机隐藏输入，回车跳过） ").strip()
        except (getpass.GetPassWarning,EOFError):
            return ""
def attempt(label,fn):
    t=time.monotonic()
    result=None
    try:
        ans=fn()
        if isinstance(ans,tuple):
            status,result=ans
        else:
            status=ans
    except urllib.error.HTTPError as exc:
        status=f"失败 HTTP {exc.code}"
    except (TimeoutError,urllib.error.URLError,OSError):
        status="失败 网络、超时或证书异常"
    except (ValueError,IndexError,KeyError,TypeError,OverflowError):
        status="失败 响应格式、字段或数值异常"
    print(label,status,f"{time.monotonic()-t:.2f}s")
    return result
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--fuyao",action="store_true",help="四次扶摇查询，可能消耗额度")
    p.add_argument("--deepseek",action="store_true",help="一次 DeepSeek 请求，可能计费")
    args=p.parse_args()
    print("Python",platform.python_version(),"Git", "可找到" if shutil.which("git") else "未找到")
    if not (args.fuyao or args.deepseek):
        print("离线检查结束。未请求任何接口。")
    if args.fuyao:
        key=read_key("HITHINK_FINANCE_API_KEY")
        if key:
            days=[]
            for label,path,params in checks:
                url="https://fuyao.aicubes.cn/api/"+path+"?"+urllib.parse.urlencode(params)
                days.append(attempt(label,lambda:inspect_rows(label,request(url,{"X-api-key":key}))))
            print("日期集合", "三者相同，仍需核对休市及停牌" if days[0] and days[0]==days[1]==days[2] else "无法对齐，暂停区间比较")
        else:
            print("跳过扶摇，未提供密钥")
    if args.deepseek:
        token=read_key("DEEPSEEK_API_KEY")
        print("跳过模型，未提供密钥") if not token else attempt("DeepSeek",lambda:model(token))
if __name__=="__main__":
    main()
