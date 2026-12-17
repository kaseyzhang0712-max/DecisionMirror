"""Optional Streamlit host. Never embed server keys in component HTML or props."""
import os
import sqlite3
import tempfile
import datetime as dt
from pathlib import Path
import re
import requests
from research import research
import originals
import time
from services import analyze, fuyao, review
import streamlit as st
from streamlit.components.v1 import declare_component
import check as gate

def query(code, start, end, provider='扶摇'):
    if not re.fullmatch(r'(6\d{5}\.SH|[03]\d{5}\.SZ)',code):
        raise ValueError()
    delta=(dt.date.fromisoformat(end)-dt.date.fromisoformat(start)).days
    if not 0<=delta<=730:
        raise ValueError()
    if provider=='搜狐':
        return sohu(code,start,end)
    if provider!='扶摇':
        raise ValueError()
    return fuyao(code,start,end)

def sohu(code,start,end):
    out={'source':'搜狐证券 · hq[][2] 收盘字段，未指定复权，历史版本未核','urls':[]}
    def daily(symbol):
        u=f"https://q.stock.sohu.com/hisHq?code={symbol}&start={start.replace('-','')}&end={end.replace('-','')}&stat=1&order=D&period=d&callback=historySearchHandler&rt=json"
        resp=requests.get(u,timeout=15,allow_redirects=False)
        resp.raise_for_status()
        data=resp.json()[0]
        if data.get('status')!=0 or data.get('code')!=symbol:
            raise ValueError()
        rows=data['hq']
        prices=[[x[0],float(x[2])] for x in reversed(rows)]
        if not rows or any(not (start<=d<=end and gate.number(v) and v>0) for d,v in prices):
            raise ValueError()
        return prices,u
    for label,symbol in [('stock','cn_'+code[:6]),('index','zs_000001')]:
        out[label],url=daily(symbol)
        out['urls'].append(url)
    return out

def reserve(kind, units, path=None):
    """Aggregate per-host quotas. Never store client identifiers, keys, prompts or data."""
    now=int(time.time())
    path=path or str(Path(tempfile.gettempdir())/"dm-usage.sqlite")
    with sqlite3.connect(path,timeout=2) as db:
        db.execute("CREATE TABLE IF NOT EXISTS limits (scope TEXT PRIMARY KEY, bucket INTEGER, used INTEGER)")
        db.execute("BEGIN IMMEDIATE")
        for scope,bucket,cap in [("minute",now//60,3 if kind=="ai" else 12),
                                 ("day",(now+28800)//86400,20 if kind=="ai" else 80)]:
            name=kind+scope
            previous=db.execute("SELECT bucket,used FROM limits WHERE scope=?",(name,)).fetchone()
            count=(previous[1] if previous and previous[0]==bucket else 0)+units
            if count>cap:
                db.rollback()
                return False
            db.execute("REPLACE INTO limits VALUES (?,?,?)",(name,bucket,count))
    return True

def main():
    st.set_page_config(page_title="决策镜 · DecisionMirror",layout="wide",initial_sidebar_state="collapsed")
    st.markdown('<style>header[data-testid="stHeader"]{display:none}.block-container{padding:0!important;max-width:none!important}</style>',unsafe_allow_html=True)
    component=declare_component('decisionmirror',path=str(Path(__file__).parent/'web'))
    local=os.getenv("DM_LOOPBACK")=="1"
    live=local or os.getenv("DM_LIVE")=="1"
    enabled=live and (local or os.getenv("DM_DATA_ALLOWED")=="1") and bool(os.getenv("HITHINK_FINANCE_API_KEY"))
    model=live and bool(os.getenv("DEEPSEEK_API_KEY"))
    req=component(enabled=enabled,aiEnabled=model,hosted=not local,reply=st.session_state.get('reply'),key='mirror',default=None)
    if isinstance(req,dict) and req.get('id') and req.get('id')!=(st.session_state.get('reply') or {}).get('id'):
        ret={'id':str(req['id'])[:64]}
        try:
            if req.get('kind')=='research':
                if not enabled: raise ValueError()
                k=(req['code'],req['when'],tuple(req['plan']))
                prev=st.session_state.get('recent')
                if prev and prev[0]==k and time.monotonic()-prev[1]<300:
                    ret['research']=dict(prev[2],cached=True)
                elif not local and not reserve("data",5):
                    ret['research']={"log":[],"stop":"服务端额度保护已触发"}
                else:
                    data=research(*k[:2],list(k[2]))
                    if data.get('bars') or data.get('income') or data.get('notices'):
                        st.session_state.recent=(k,time.monotonic(),data)
                    ret['research']=data
            elif req.get('kind')=='original':
                if not local and not reserve('original',1): raise ValueError()
                ret['original']=originals.verify(req.get('key'))
            elif req.get('kind') in ('reflection','intent'):
                after=req['kind']=='reflection'
                slot='reflection' if after else 'ai'
                if not model or (not local and not reserve("ai",1)):
                    ret[slot]=dict(status="http429" if model else "skipped",calls=0)
                else:
                    ret[slot]=review(req.get('rows')) if after else analyze(req.get('raw'))
            else:
                if not local and (not enabled or req.get("provider")!="扶摇" or not reserve("data",3)):
                    raise ValueError()
                ret['market']=query(req['code'],req['start'],req['end'],req.get('provider'))
        except Exception:
            ret['error']='市场查询失败，请检查权限、时段或网络。未自动切换来源。'
        st.session_state.reply=ret
        st.rerun()
if __name__=='__main__':
    main()
