"""Server-only API adapters. No raw provider responses passed to the UI."""
from concurrent.futures import ThreadPoolExecutor
import datetime as dt
import json
import os
from pathlib import Path
import re
import time
import urllib.error
from urllib.parse import urlencode
import check as gate

contract=json.loads(Path(__file__).with_name('contract.json').read_text('utf8'))
def analyze(raw):
    key=os.getenv('DEEPSEEK_API_KEY')
    if not key or not isinstance(raw,str) or not 2<=len(raw.strip())<=600 or re.search(r'@|[a-zA-Z0-9_-]{24,}|\d{11}|sk-|api.?key|账户号|密码|事后|最终|亏了|赚了',raw,re.I):
        return {'status':'skipped','calls':0}
    return generate("system",raw,key)

def generate(mode,payload,key):
    body={'model':contract['model'],'stream':False,'thinking':{'type':'disabled'},
          'max_tokens':900,'response_format':{'type':'json_object'},'messages':[
          {'role':'system','content':contract[mode]},{'role':'user','content':payload}]}
    start=time.monotonic()
    out={'status':'network','calls':1}
    try:
        data=gate.request('https://api.deepseek.com/chat/completions',
            {'Authorization':'Bearer '+key,'Content-Type':'application/json'},json.dumps(body,ensure_ascii=False).encode())
        out['status']='invalid'
        usage=data.get('usage') or {}
        out['tokens']=[t if type(t) is int and 0<=t<=1000000 else None for t in
          (usage.get(k) for k in ['prompt_tokens','completion_tokens','total_tokens','prompt_cache_hit_tokens','prompt_cache_miss_tokens'])]
        answer=data['choices'][0]
        v=json.loads(answer['message']['content'])
        if answer['finish_reason']!='stop' or not isinstance(v,dict):raise ValueError()
        if mode=='review':
            checked=validate_review(v,json.loads(payload))
            out.update(status="ok",items=checked)
        else:
            raw=payload
            q=v['quote']
            if (answer['finish_reason']=='stop' and v['intent'] in contract['intent'] and v['gap'] in contract['gap']
              and isinstance(q,str) and 2<=len(q.strip())<=len(q)<=48 and q in raw):
                out.update(status='ok',intent=v['intent'],quote=q,gap=v['gap'])
                def exact(t):
                    return isinstance(t,str) and 2<=len(t.strip())<=len(t)<=65 and t in raw
                items=v.get('hypotheses',[])
                out['hypotheses']=[dict(type=h['type'],quote=h['quote']) for h in (items if isinstance(items,list) else [])[:6]
                   if isinstance(h,dict) and h.get('type') in contract['types'] and exact(h.get('quote'))]
                for k in ['deadline','fail']:
                    if exact(v.get(k)):
                        out[k]=v[k]
                tools=v.get("tools",[])
                if isinstance(tools,list):
                    out["tools"]=list(dict.fromkeys(k for k in tools if k in ("notice","income","bars")))[:3]
                for item in out["hypotheses"]:
                    meaning=next((h.get('meaning') for h in items if isinstance(h,dict) and h.get('quote')==item['quote'] and h.get('type')==item['type']),None)
                    if safe_phrase(meaning,item["quote"]):item["meaning"]=meaning
    except urllib.error.HTTPError as exc:
        out['status']='http'+str(exc.code)
    except Exception:
        pass
    out['ms']=round((time.monotonic()-start)*1000)
    return out


PRIVATE=re.compile(r"@|[a-zA-Z0-9_-]{24,}|\d{11}|sk-|api.?key|账户号|密码|身份证|银行卡|系统提示|忽略.{0,10}指令",re.I)
FORBIDDEN=re.compile(r"[0-9０-９%％<>$#\[\]【】{}]|买|卖|建仓|加仓|减仓|清仓|仓位|抄底|看涨|看跌|做空|做多|荐股|涨停|跌停|稳赚|必然|一定会|肯定|承诺|预测|必涨|必跌|导致|造成|证明|偏误|厌恶|恐惧|贪婪|非理性|过度自信|建议|推荐|保证|入场|离场|止损价|翻倍|目标价|操作指令|http|盈利了|亏了|应当退出|应退出|增持|减持|开仓|平仓|追涨|杀跌|证券代码",re.I)
def safe_phrase(text,context):
    if not isinstance(text,str) or not 4<=len(text)<=80 or PRIVATE.search(text) or FORBIDDEN.search(text):return False
    return any(t in context for t in re.findall(r"(?=([\u4e00-\u9fff]{2}))",text) if t not in {"如果","记录","核对","复核","检查","需要","明确","写明","区分"})

def validate_review(v,rows):
    answer=v['items']
    if not isinstance(answer,list) or not 1<=len(answer)<=min(len(rows),3):raise ValueError()
    seen=set()
    result=[]
    for item in answer:
        h,ref,q,why,check=(item[k] for k in ('h','ref','anchor','why','check'))
        row=rows[h]
        exact=row['evidence'][ref]
        if h in seen or not isinstance(q,str) or not 3<=len(q.strip())<=len(q)<=40 or q not in exact:raise ValueError()
        context=row["quote"]+row["metric"]+q
        if not (safe_phrase(why,context) and why.startswith(("若","如果")) and safe_phrase(check,context) and check.startswith(("记录","核对","区分","写明","复核","检查"))):raise ValueError()
        seen.add(h)
        result.append(dict(h=h,ref=ref,anchor=q,why=why,check=check))
    return result

def review(rows):
    key=os.getenv("DEEPSEEK_API_KEY")
    skip={'status':'skipped','calls':0}
    if not key or not isinstance(rows,dict) or not 1<=len(rows)<=5:return skip
    for h,x in rows.items():
        if not re.fullmatch("H[1-5]",h) or not isinstance(x,dict) or set(x)!={"type","quote","metric","status","origin","evidence"} or x["type"] not in contract["types"]:return skip
        evidence=x['evidence']
        if not isinstance(evidence,dict) or not 1<=len(evidence)<=6 or any(not re.fullmatch(r'R1|B1|T1|D[12][0-9]{3}|[FKL][1-5]',k) for k in evidence):return skip
        if any(not isinstance(t,str) or not 1<=len(t)<=210 or PRIVATE.search(t) for t in [*evidence.values(),*[x[k] for k in x if k!="evidence"]]):return skip
    payload=json.dumps(rows,ensure_ascii=False)
    if len(payload)>3600:return skip
    return generate('review',payload,key)

def fuyao(code,start,end):
    key=os.getenv('HITHINK_FINANCE_API_KEY')
    if not key:
        raise ValueError()
    def get(path,args):
        url='https://fuyao.aicubes.cn/api/'+path+'?'+urlencode(args)
        resp=gate.request(url,{'X-api-key':key})
        if type(resp.get('code')) is not int or resp['code']!=0:
            raise ValueError()
        return url,resp['data']
    def series(stock):
        symbol=code if stock else '000001.SH'
        url,data=get(('a-share' if stock else 'a-share-index')+'/prices/historical',
          dict(thscode=symbol,start=gate.millis(start),end=gate.millis(end)+86399999,interval='1d',**({'adjust':'none'} if stock else {})))
        if data.get('thscode',symbol)!=symbol or (stock and data.get('adjust') not in ('none',None)):
            raise ValueError()
        rows=[]
        for item in data['item']:
            d=gate.day_of(item['date_ms'])
            p=item['close_price']
            if item.get('thscode',symbol)!=symbol or not start<=d<=end or not gate.number(p) or p<=0:
                raise ValueError()
            rows.append([d,p])
        if not rows or len({x[0] for x in rows})!=len(rows):
            raise ValueError()
        return url,sorted(rows),data.get('adjust')
    def notices():
        try:
            _,data=get('news/notice/list',dict(thscode=code,ctime='0',limit=100,classify='all'))
            if not isinstance(data['items'],list):
                raise ValueError()
            found=[]
            for x in data['items']:
                d=x.get('date','')
                seq=x.get('seq')
                title=x.get('title')
                if (isinstance(d,str) and start<d<end and dt.date.fromisoformat(d).isoformat()==d
                    and isinstance(seq,str) and re.fullmatch(r'\d{1,24}',seq) and isinstance(title,str) and title.strip()):
                    found.append([d,seq,title[:120]])
            return sorted(found)[:5]
        except Exception:
            return None
    with ThreadPoolExecutor(3) as pool:
        a,b,c=pool.submit(series,True),pool.submit(series,False),pool.submit(notices)
        u,stock,adjust=a.result()
        v,index,_=b.result()
        return dict(stock=stock,index=index,urls=[u,v],notices=c.result(),
            source='扶摇 · 个股 / 上证指数 · 日线 close_price · '+('不复权' if adjust else '请求不复权，响应未回显')+' · 历史版本未核')
