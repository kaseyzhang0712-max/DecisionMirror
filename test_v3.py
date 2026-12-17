import json, unittest, os
from unittest.mock import patch
import services, originals, requests

class Analysis(unittest.TestCase):
    def setUp(self):
        env=patch.dict(os.environ,{"DEEPSEEK_API_KEY":"dummy"})
        env.start()
        self.addCleanup(env.stop)
        self.rows={"H1":{"quote":"我预计全年营业收入增长","type":"经营增长","status":"方向被反驳","metric":"营业收入同比","origin":"回忆","evidence":{"R1":"我预计全年营业收入增长","F2":"年报显示营业收入同比下降"}}}
        self.item=dict(h="H1",ref="F2",anchor="营业收入同比下降",why="若营业收入基数变化，仍需核对同口径增幅。",check="核对营业收入和销售数量的变化。")
    def mock(self,value):
        return {"usage":{"prompt_tokens":123,"completion_tokens":45,"total_tokens":168},"choices":[{"finish_reason":"stop","message":{"content":json.dumps(value)}}]}
    def test_good(self):
        with patch.object(services.gate,'request',return_value=self.mock(dict(items=[self.item]))) as call:
            x=services.review(self.rows)
            self.assertEqual(x['status'],'ok')
            self.assertEqual(x['tokens'][2],168)
            self.assertEqual(x['items'][0]['ref'],'F2')
            self.assertNotIn('dummy',str(x))
            self.assertEqual(call.call_count,1)
    def test_bad(self):
        for bad in [dict(ref="K1"),dict(anchor="营业收入同比提升"),dict(h="H6"),dict(check="记录营业收入后买入"),dict(why="若营业收入增长超过50%"),dict(why="若有心理偏误"),dict(check="外部链接"),dict(why=None)]:
            with self.subTest(bad=bad),patch.object(services.gate,"request",return_value=self.mock(dict(items=[{**self.item,**bad}]))):
                x=services.review(self.rows)
                self.assertEqual(x['status'],'invalid')
                self.assertEqual(x['tokens'][2],168)
                self.assertNotIn('items',x)
    def test_private(self):
        self.rows['H1']['quote']="这是我的账户号"
        with patch.object(services.gate,"request") as req:
            self.assertEqual(services.review(self.rows)['calls'],0)
            req.assert_not_called()
    def test_timeout(self):
        with patch.object(services.gate,'request',side_effect=TimeoutError()):
            self.assertEqual(services.review(self.rows)['status'],'network')
    def test_planning(self):
        v=dict(intent="基本面",quote="技术壁垒",gap="期限",tools=["notice","invalid","notice"],hypotheses=[dict(type="技术壁垒与竞争优势",quote="技术壁垒",meaning="核实技术壁垒")])
        with patch.object(services.gate,'request',return_value=self.mock(v)):
            x=services.analyze("技术壁垒")
            self.assertEqual(x['tools'],['notice'])
            self.assertEqual(x['hypotheses'][0]['meaning'],"核实技术壁垒")
    def test_originals(self):
        with patch.object(requests,'get',side_effect=requests.Timeout) as g:
            with self.assertRaises(ValueError):originals.verify("https://invalid.example")
            g.assert_not_called()
            self.assertEqual(originals.verify("K4")['status'],'timeout')
        with patch.object(requests,'get') as req:
            res=req.return_value.__enter__.return_value
            res.status_code=200
            res.iter_content.return_value=[b'%PDF-1.7 changed']
            self.assertEqual(originals.verify("K5")['status'],'different')
