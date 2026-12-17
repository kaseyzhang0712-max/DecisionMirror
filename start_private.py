"""Local launcher. No shell arguments, plaintext files or echoed keys."""
import getpass
import os
from pathlib import Path
import subprocess
import sys
import warnings

def main():
    if sys.version_info < (3,10):
        sys.exit("请安装 Python 3.12 后重新运行。")
    if not sys.stdin.isatty():
        sys.exit("请在本机终端运行，无法保证隐藏输入。")
    os.chdir(Path(__file__).resolve().parent)
    py = Path(".venv/bin/python").absolute()
    names = ["HITHINK_FINANCE_API_KEY","DEEPSEEK_API_KEY"]
    clean = {k:v for k,v in os.environ.items() if k not in names}
    if not py.exists():
        subprocess.run([sys.executable,"-m","venv",".venv"],env=clean,check=True)
    if subprocess.run([py,"-c","import streamlit,requests;assert streamlit.__version__=='1.58.0' and requests.__version__=='2.34.2'"],env=clean,stderr=subprocess.DEVNULL).returncode:
        subprocess.run([py,"-m","pip","install","-r","requirements.txt"],env=clean,check=True)
    clean=clean.copy()
    print("仅限本机。输入不会显示，直接回车跳过。请先确认扶摇剩余额度及超额计费规则。")
    with warnings.catch_warnings():
        warnings.simplefilter("error",getpass.GetPassWarning)
        for name,label in zip(names,["扶摇","DeepSeek"]):
            try:
                key=getpass.getpass(label+" API Key  ").strip()
            except (getpass.GetPassWarning,EOFError,KeyboardInterrupt):
                sys.exit("已取消。")
            if key:
                if not key.isascii() or not key.isprintable() or " " in key:
                    sys.exit("输入格式异常，请重新启动。")
                clean[name]=key
    clean["DM_LOOPBACK"]="1"
    os.execve(py,[str(py),"-m","streamlit","run","app.py","--server.address=127.0.0.1","--server.headless=false","--browser.serverAddress=127.0.0.1","--browser.gatherUsageStats=false","--server.fileWatcherType=none"],clean)
if __name__=="__main__":
    main()
