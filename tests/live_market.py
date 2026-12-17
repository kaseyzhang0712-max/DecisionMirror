"""Explicit smoke check. Does not save or publish market data."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from app import query
result=query('600519.SH','2026-04-10','2026-04-24','搜狐')
a,b=result['stock'],result['index']
assert [x[0] for x in a]==[x[0] for x in b]
assert len(a)==11 and a[0][0]=='2026-04-10' and a[-1][0]=='2026-04-24'
print('搜狐证券两个真实日线接口，日期与行数核对通过',len(a),len(b))
