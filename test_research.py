import unittest, os
from unittest.mock import patch
from urllib.error import HTTPError
import research as mod
from check import millis
class Research(unittest.TestCase):
    def run_api(self,tools,f):
        with patch.dict(os.environ,{"HITHINK_FINANCE_API_KEY":"dummy"}),patch.object(mod.gate,"request",side_effect=f) as g:
            result=mod.research("601012.SH","2026-04-10T14:55",tools)
            self.assertNotIn("dummy",str(result))
            self.assertLessEqual(g.call_count,5)
            return result
    def test_cursor(self):
        urls=[]
        def get(url,*args,**kwargs):
            urls.append(url)
            d="20" if len(urls)==1 else "09"
            return dict(code=0,data=dict(items=[dict(date="2026-04-"+d,title="一季报",seq="A-1",pc_url="javascript:test")],next_ctime="1.12E+7"))
        r=self.run_api(["notice"],get)
        self.assertEqual(len(urls),2)
        self.assertIn('ctime=1.12E%2B7',urls[1])
        self.assertEqual(r['notices'],[["2026-04-09","A-1","一季报",""]])
    def test_intraday(self):
        def get(url,*a,**kw):
            self.assertIn('end='+str(millis("2026-04-10")-1),url)
            return dict(code=0,data=dict(item=[dict(date_ms=millis("2026-04-"+n),volume=1,close_price=1) for n in ["10","11","09"]]))
        self.assertEqual(self.run_api(["bars"],get)["bars"],[["2026-04-09",1,1]])
    def test_income(self):
        def get(*a,**kw):
            return dict(code=0,data=dict(item=[dict(thscode="601012.SH",currency="CNY",period="annual",period_end_ms=millis("2025-12-31"),report_date_ms=millis("2026-04-"+d),operating_income=1) for d in ("10","11")]))
        self.assertEqual(self.run_api(['income'],get)['income'],[])
    def test_failure(self):
        for code in [401,402,429]:
            r=self.run_api(["notice","bars"],HTTPError("",code,"",{},None))
            self.assertTrue(r['stop'])
            self.assertEqual(len(r["log"]),1)
        self.assertEqual(self.run_api(["notice"],TimeoutError())["log"][0]["status"],"超时或连接失败")
        self.assertEqual(self.run_api(["bars"],lambda *a,**kw:dict(code=0,data={"item":[]}))["bars"],[])
    def test_cap(self):
        n=0
        def get(*a,**kw):
            nonlocal n
            n+=1
            return dict(code=0,data=dict(items=[dict(date="2026-10-01")],next_ctime=str(n),item=[]))
        self.assertEqual(len(self.run_api(["notice","bars","income"],get)["log"]),5)
    def test_report_versions(self):
        def row(year,date,**kw):
            r=dict(thscode="601012.SH",currency="CNY",period="annual",fiscal_year=year,fiscal_period="FY",period_end_ms=millis(f"{year}-12-31"),report_date_ms=millis(date),operating_income=123456789)
            return {**r,**kw}
        def get(url,*a,**kw):
            self.assertNotIn('limit=',url)
            return dict(code=0,data=dict(item=[row(2023,"2025-04-29"),row(2024,"2025-04-29"),row(2025,"2026-04-10"),row(2022,"2023-04-21",currency="USD"),row(2022,"2023-04-23",operating_income=None),row(2024,"2025-02-20",thscode="688305.SH")]))
        data=self.run_api(["income"],get)
        self.assertEqual(data['income'],[["2024-12-31","2025-04-29",123456789]])
        self.assertEqual(len(data['audit']),4)
        self.assertIn("比较期",str(data['audit'][1]['flags']))
        self.assertIn("冲突",str(data['audit'][-1]['flags']))
        self.assertIn("缺失",str(data['audit'][-2]['flags']))
        self.assertIn("币种",str(data['audit'][-1]['flags']))
        self.assertTrue(all(x['version']=='未确认' for x in data['audit']))
    def test_business_and_empty(self):
        failed=self.run_api(["income"],lambda *a,**kw:dict(_http=200,code=1002,data=None))
        entry=failed["log"][0]
        self.assertEqual((entry["http"],entry["business"],entry["status"]),(200,1002,"股票代码无效"))
        empty=self.run_api(["income"],lambda *a,**kw:dict(_http=200,code=0,data={"item":[]}))
        self.assertEqual(empty["log"][0]["rows"],0)
        self.assertEqual(empty["log"][0]["status"],"空数据")
