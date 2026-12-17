"""Bounded, read-only pre-decision research. Never returns post-cutoff entries."""
import datetime as dt
import os
import re
import time
from urllib.parse import urlencode,urlsplit
from urllib.error import HTTPError, URLError
import check as gate

DAY=dt.timedelta(days=1)
def link(url):
    if not isinstance(url,str) or len(url)>512:return ""
    try:
        v=urlsplit(url)
        if v.scheme in ('https','http') and v.netloc in ('news.10jqka.com.cn','stock.10jqka.com.cn','www.cninfo.com.cn','static.cninfo.com.cn','www.sse.com.cn') and not v.query and not v.fragment and re.fullmatch(r'[/A-Za-z0-9._-]+',v.path):
            return url
    except ValueError:
        pass
    return ""

def research(code,when,plan):
    key=os.getenv("HITHINK_FINANCE_API_KEY")
    if not key or not re.fullmatch(r'(6\d{5}\.SH|[03]\d{5}\.SZ)',code):raise ValueError()
    if not isinstance(plan,list) or not 1<=len(plan)<=3 or len(set(plan))!=len(plan) or not set(plan)<={"notice","income","bars"}:raise ValueError()
    if not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?',when):raise ValueError()
    t=dt.datetime.fromisoformat(when).replace(tzinfo=gate.TZ)
    if t>dt.datetime.now(gate.TZ):raise ValueError()
    day=t.date()
    end=day if t.time()>dt.time(15) else day-DAY
    log=[]
    started=time.monotonic()
    result=dict(log=log,notices=[],income=[],bars=[])
    class Stop(Exception):pass
    class Problem(Exception):pass
    def get(tool,path,**params):
        left=27-(time.monotonic()-started)
        if len(log)>=5 or left<1:raise Stop("本轮时间或次数已用完")
        e=dict(tool=tool,path=path,code=code,started=dt.datetime.now(gate.TZ).isoformat(timespec="seconds"),
               source="网络请求",http=None,business=None,rows=None,status="处理中")
        log.append(e)
        a=time.monotonic()
        try:
            d=gate.request("https://fuyao.aicubes.cn/api/"+path+"?"+urlencode(dict(thscode=code,**params)),{"X-api-key":key},timeout=min(left,8))
            c=d.get('code')
            e["http"]=d.get("_http")
            e["business"]=c if type(c) is int else None
            if e["http"] is not None and e["http"]!=200: raise Problem()
            if type(c)!=int or c!=0:
                e['status']={1002:"股票代码无效",2001:"鉴权失败",2003:"权限不足或密钥缺失",4001:"限流"}.get(c,"业务请求失败")
                if c in (2001,4001):raise Stop(e["status"])
                raise Problem()
            if not isinstance(d.get("data"),dict):raise ValueError()
            rows=d["data"].get("items" if tool=="notice" else "item")
            if not isinstance(rows,list): raise ValueError()
            e["rows"]=len(rows)
            e["status"]="返回" if rows else "空数据"
            return d["data"]
        except HTTPError as err:
            e["http"]=err.code
            e["status"]={401:"鉴权失败",402:"额度不足",429:"限流"}.get(err.code,"HTTP 错误")
            if err.code in (401,402,429):raise Stop(e['status'])
            raise Problem()
        except (TimeoutError,URLError,OSError):
            e["status"]="超时或连接失败"
            raise Problem()
        finally:
            e['ms']=round((time.monotonic()-a)*1000)
    def notices():
        cursor="0"
        used=set()
        found={}
        left=(day-365*DAY).isoformat()
        enddate=day.isoformat()
        result['window']=[left,enddate]
        for _ in range(3):
            used.add(cursor)
            d=get('notice','news/notice/list',ctime=cursor,limit=100,classify='all')
            rows=d["items"]
            if not isinstance(rows,list):raise ValueError()
            if not rows:
                log[-1]["status"]="空页";break
            for x in rows:
                if x.get("thscode",code)!=code:continue
                date=x.get("date","")
                if not isinstance(date,str) or not left<=date<enddate:continue
                if dt.date.fromisoformat(date).isoformat()!=date:continue
                seq=x.get("seq")
                title=x.get("title")
                if not isinstance(seq,str) or not re.fullmatch(r"[a-zA-Z0-9._~+=-]{1,80}",seq) or not isinstance(title,str) or not title.strip():continue
                found[seq]=[date,seq,title[:120],link(x.get('pc_url'))]
            cursor=d.get("next_ctime")
            if not isinstance(cursor,str) or not cursor or len(cursor)>150 or cursor in used:break
            if all(isinstance(x.get("date"),str) and x["date"]<left for x in rows):break
            if len(found)>=10 and any(re.search("季度报告|年度报告",x[2]) for x in found.values()):break
        return sorted(found.values(),reverse=True)[:20]
    def income():
        # Window refers to report PERIODS. Disclosure is a separate local cut.
        first=(day-1461*DAY).isoformat()
        bounds=dict(period="annual",start=gate.millis(first),end=gate.millis(day.isoformat())-1)
        d=get('income','a-share/financials/income-statements',**bounds)
        rows=d["item"]
        if not isinstance(rows,list):raise ValueError()
        result["incomeWindow"]=bounds
        out=[]
        for x in rows:
            try:
                if not isinstance(x,dict) or x.get("thscode")!=code:raise ValueError()
                at=gate.day_of(x["report_date_ms"])
                if at>=day.isoformat():continue
                period=gate.day_of(x["period_end_ms"])
                if not first<=period<day.isoformat():continue
                flags=[]
                if x.get("currency")!="CNY" or x.get("period")!="annual":flags.append("币种或频率不符")
                if not period.endswith("-12-31") or x['period_end_ms']!=gate.millis(period) or x.get('fiscal_year')!=int(period[:4]) or x.get('fiscal_period') not in ('FY','Q4'):
                    flags.append("财年或报告期待核")
                if at<=period:flags.append("披露时间异常")
                if int(at[:4])-int(period[:4])>1:flags.append("披露跨年异常，排查比较期或重述")
                if not gate.number(x.get("operating_income")):flags.append("营业收入缺失或无效")
                raw={k:x.get(k) for k in ("thscode","period","currency","fiscal_year","fiscal_period","period_end_ms","report_date_ms","operating_income","operating_costs","research_and_development_expenses","operating_profit","parent_holder_net_profit","basic_eps")}
                if any(not (v is None or gate.number(v) or (isinstance(v,str) and re.fullmatch(r"[A-Za-z0-9.]{1,15}",v))) for v in raw.values()):raise ValueError()
                out.append(dict(raw=raw,at=at,period=period,flags=flags,unit="原币元",version="未确认",source="扶摇 income-statements",fetched=dt.datetime.now(gate.TZ).isoformat(timespec="seconds")))
            except (KeyError,TypeError,ValueError,OverflowError,OSError):
                log[-1]["status"]="含错标的或字段异常，已隔离"
        out.sort(key=lambda x:(x['period'],x['at']),reverse=True)
        for row in out:
            if sum(y['at']==row['at'] for y in out)>1:
                row["comparison"]="多期同一接口日期，可能含比较期"
            if sum(y['period']==row['period'] for y in out)>1:row['flags'].append("同期多行，版本冲突")
        result["audit"]=out
        return [[x['period'],x['at'],x['raw']['operating_income']] for x in out if not x['flags']]
    def bars():
        first=(end-60*DAY).isoformat()
        d=get('bars','a-share/prices/historical',start=gate.millis(first),end=gate.millis(end.isoformat())+86399999,interval='1d',adjust='none')
        if d.get("adjust") not in ("none",None) or d.get("thscode",code)!=code:raise ValueError()
        if not isinstance(d["item"],list):raise ValueError()
        found={}
        for x in d["item"]:
            date=gate.day_of(x["date_ms"])
            if not first<=date<=end.isoformat():continue
            c=x.get('close_price')
            v=x.get('volume')
            if date in found or x.get('thscode',code)!=code or not gate.number(c) or c<=0:raise ValueError()
            found[date]=[date,c,v if gate.number(v) and v>=0 else None]
        return sorted(found.values())[-21:]
    for task in plan:
        try:
            rows={"notice":notices,"income":income,"bars":bars}[task]()
            result["notices" if task=="notice" else task]=rows
            if task=="income" and result.get("audit"):
                log[-1]["status"]="版本待核" if rows else "仅有待核行"
            if not rows and log[-1]['status']=="返回":log[-1]["status"]="无合格记录"
        except Stop as exc:
            result["stop"]=str(exc);break
        except Problem:
            continue
        except (KeyError,TypeError,ValueError,OverflowError,AttributeError):
            if log:log[-1]['status']="字段或日期异常"
    return result


if __name__=="__main__":
    import json,sys
    symbol=sys.argv[1].upper().strip() if len(sys.argv)>1 else ""
    if re.fullmatch(r"[036]\d{5}",symbol):
        symbol+=".SH" if symbol.startswith("6") else ".SZ"
    if not re.fullmatch(r"(6\d{5}\.SH|[03]\d{5}\.SZ)",symbol):
        sys.exit("请输入六位沪深股票代码")
    os.environ["HITHINK_FINANCE_API_KEY"]=gate.read_key("HITHINK_FINANCE_API_KEY")
    if not os.environ["HITHINK_FINANCE_API_KEY"]: sys.exit("未配置，未查询")
    when=sys.argv[2] if len(sys.argv)>2 else dt.datetime.now(gate.TZ).isoformat(timespec="minutes")[:16]
    result=research(symbol,when,["income"])
    print(json.dumps({"log":result["log"],"窗口":result.get("incomeWindow"),"仅本人核查":result.get("audit",[])},ensure_ascii=False,indent=2))
