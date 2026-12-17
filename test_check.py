import unittest
import check as c
def pack(items):
    return {"code":0,"data":{"item":items}}
def llm(s):
    return {"choices":[{"finish_reason":"stop","message":{"content":s}}]}
class ProbeTests(unittest.TestCase):
    def test_permission(self):
        self.assertIn("2003",c.inspect_rows("个股日线",{"code":2003})[0])
    def test_empty(self):
        self.assertIsNone(c.inspect_rows("指数日线",pack([]))[1])
    def test_missing_close(self):
        self.assertIsNone(c.inspect_rows("个股日线",pack([dict(date_ms=c.window["start"],close_price=None)]))[1])
    def test_duplicate(self):
        self.assertIsNone(c.inspect_rows("个股日线",pack([dict(date_ms=c.window["start"],close_price=10)]*2))[1])
    def test_bad_adjust(self):
        p=pack([dict(date_ms=c.window["start"],close_price=10)])
        p["data"]["adjust"]="forward"
        self.assertIn("复权",c.inspect_rows("个股日线",p)[0])
    def test_date(self):
        self.assertEqual(c.day_of(c.window["end"]),"2026-04-24")
        self.assertEqual(c.day_of(c.window["start"]),"2026-04-10")
    def test_annual(self):
        r=dict(thscode="600519.SH",period="annual",fiscal_year=2025,currency="CNY",period_end_ms=c.millis("2025-12-31"),
               report_date_ms=c.millis("2026-04-17"),operating_income=168838102514.79)
        self.assertIn("匹配",c.inspect_rows("年度利润表",pack([r]))[0])
        r["operating_income"]=172054171890.91
        self.assertIn("总收入",c.inspect_rows("年度利润表",pack([r]))[0])
    def test_model_blank(self):
        self.assertIn("失败",c.validate_model(llm("  ")))
    def test_model_invents(self):
        self.assertIn("待核",c.validate_model(llm('{"intent":"交易","reason":"放量突破","exit_rule":"三天"}')))
    def test_model_good(self):
        self.assertIn("样例通过",c.validate_model(llm('{"intent":"交易","reason":"放量突破","exit_rule":null}')))
if __name__=="__main__":
    unittest.main()
