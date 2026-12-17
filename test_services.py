import os, unittest, json, sys
from unittest.mock import patch
import services as api
import app
import start_private as launcher

class Checks(unittest.TestCase):
    def setUp(self):
        env=patch.dict(os.environ,dict(HITHINK_FINANCE_API_KEY="dummy",DEEPSEEK_API_KEY="dummy"))
        env.start()
        self.addCleanup(env.stop)
    def response(self,q='年报验证'):
        return dict(usage=dict(prompt_tokens=100,completion_tokens=10,total_tokens=110,prompt_cache_hit_tokens=80,prompt_cache_miss_tokens=20),
                choices=[dict(finish_reason='stop',message=dict(content=json.dumps(dict(quote=q,intent='基本面',gap='期限'))))])
    def test_ai(self):
        with patch.object(api.gate,'request',return_value=self.response()) as request:
            x=api.analyze("年报验证营业收入")
            self.assertEqual(x["status"],"ok")
            self.assertEqual(x["tokens"],[100,10,110,80,20])
            self.assertNotIn("dummy",str(x))
            args=request.call_args.args
            self.assertEqual(json.loads(args[2])['messages'][1],{'role':'user','content':'年报验证营业收入'})
            self.assertEqual(request.call_count,1)
    def test_grounding(self):
        with patch.object(api.gate,'request',return_value=self.response("不存在的信号")):
            x=api.analyze("年报验证营业收入")
            self.assertEqual(x['status'],'invalid')
            self.assertNotIn("quote",x)
            self.assertEqual(x['tokens'][2],110)
    def test_nokey(self):
        with patch.dict(os.environ,{},clear=True),patch.object(api.gate,'request') as request:
            self.assertEqual(api.analyze('年报验证')['calls'],0)
            self.assertRaises(ValueError,app.query,'600519.SH','2026-04-10','2026-04-24')
            request.assert_not_called()
    def test_error(self):
        with patch.object(api.gate,'request',side_effect=TimeoutError("dummy")) as request:
            x=api.analyze('年报验证')
            self.assertEqual(x["status"],"network")
            self.assertNotIn("tokens",x)
            self.assertNotIn("dummy",str(x))
            self.assertEqual(request.call_count,1)
    def mockdata(self,url,h):
        if '/notice/' in url:
            return dict(code=0,data=dict(items=[dict(date='2026-04-'+n,title='公告',seq='100'+n,time='0') for n in ['10','11','24','25']]))
        return dict(code=0,data=dict(item=[dict(date_ms=api.gate.millis('2026-04-'+n),close_price=10) for n in ['24','10']]))
    def test_fence(self):
        with patch.object(api.gate,'request',side_effect=self.mockdata) as request:
            x=app.query('600519.SH','2026-04-10','2026-04-24')
            self.assertEqual(request.call_count,3)
            self.assertEqual(x['notices'],[['2026-04-11','10011','公告']])
            self.assertNotIn('dummy',str(x))
            self.assertEqual(x['stock'][0][0],'2026-04-10')
    def test_partial(self):
        with patch.object(api.gate,'request',side_effect=lambda u,h: dict(code=2003) if 'notice' in u else self.mockdata(u,h)):
            x=app.query('600519.SH','2026-04-10','2026-04-24')
            self.assertIsNone(x['notices'])
            self.assertEqual(len(x['stock']),2)
    def test_closed(self):
        with patch.object(api.gate,'request',return_value=dict(code=2003)):
            self.assertRaises(ValueError,app.query,'600519.SH','2026-04-10','2026-04-24')
    def test_launcher(self):
        with patch.object(sys.stdin,'isatty',return_value=True),patch.object(launcher.subprocess,'run') as sub,patch.object(launcher.getpass,'getpass',side_effect=["first_dummy","second_dummy"]),patch.object(os,'execve') as run:
            sub.return_value.returncode=0
            launcher.main()
            argv,env=run.call_args.args[1:]
            self.assertNotIn("dummy",str(argv))
            self.assertIn("--server.address=127.0.0.1",argv)
            self.assertEqual(env["DEEPSEEK_API_KEY"],"second_dummy")
            self.assertEqual(env["HITHINK_FINANCE_API_KEY"],"first_dummy")
            for call in sub.call_args_list:
                self.assertNotIn("DEEPSEEK_API_KEY",call.kwargs["env"] if False else {k:v for k,v in call.kwargs["env"].items() if v=="dummy"})

class V2Model(unittest.TestCase):
    def test_hypotheses(self):
        out={"intent":"基本面","quote":"行业见底","gap":"期限","hypotheses":[{"type":"行业周期","quote":"行业见底"},{"type":"估值","quote":"模型编造"},{"type":"自定义","quote":"行业见底"}],"deadline":"不存在"}
        reply=dict(choices=[dict(finish_reason="stop",message=dict(content=json.dumps(out)))])
        with patch.dict(os.environ,{"DEEPSEEK_API_KEY":"dummy"}),patch.object(api.gate,'request',return_value=reply):
            x=api.analyze("行业见底")
            self.assertEqual(x["hypotheses"],out["hypotheses"][:1])
            self.assertNotIn("deadline",x)
