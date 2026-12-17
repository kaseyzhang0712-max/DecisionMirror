"""Create a clean, single-commit, read-only source distribution from approved files."""
import base64,json,re,subprocess,tempfile
from pathlib import Path
paths="""drizzle/0001_budget.sql README.md originals.json originals.py test_v3.py tests/v3.test.js docs/TRACE.md docs/DECISION_LOG.md requirements.txt .gitignore .env.example app.py services.py start_private.py research.py contract.json check.py test_check.py test_research.py test_services.py
web/index.html web/agent.js web/core.js web/market.js web/meter.js web/ui.js web/ui.css
scripts/build.sh scripts/embed.mjs scripts/source.py scripts/validate-artifact.mjs
tests/acceptance.test.js tests/review.test.js tests/live_market.py tests/worker.test.mjs tests/agent.test.js
worker/handler.mjs docs/PRD.md docs/ARCHITECTURE.md docs/TEST_REPORT.md docs/AI_USAGE_LOG.md docs/DATA.md""".split()
output={}
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    def git(*args):
        return subprocess.check_output(["git",*args],cwd=root,stderr=subprocess.PIPE)
    git("init","-q","-b","main")
    for name in paths:
        path=Path(name)
        data=path.read_text(encoding="utf-8")
        if re.search(r'sk-[A-Za-z0-9_-]{14,}|gh[pousr]_[a-zA-Z0-9]{20,}|[-]{5}BEGIN .*PRIVATE KEY|Bearer [a-zA-Z0-9_=-]{16,}|appgprj_[a-z0-9]{18,}',data):
            raise ValueError("Review file "+name)
        if path.is_symlink():raise ValueError(name)
        dest=root/name
        dest.parent.mkdir(exist_ok=True,parents=True)
        dest.write_text(data,encoding="utf-8")
        output["/source/"+name]=data
    (root/"scripts/build.sh").chmod(0o755)
    git("add","-f","--",*paths)
    git("-c","user.name=DecisionMirror","-c","user.email=release@example.invalid","-c","commit.gpgSign=false","commit","-q","-m","DecisionMirror V3 | reproducible review release")
    git("fsck","--full")
    git("repack","-ad")
    git("update-server-info")
    git("bundle","create","repo.bundle","--all")
    git("bundle","verify","repo.bundle")
    git("archive","-o","release.zip","--prefix=DecisionMirror-V3/","HEAD")
    g=root/".git"
    files={"/DecisionMirror-V3.bundle":root/"repo.bundle","/DecisionMirror-V3.zip":root/"release.zip"}
    for rel in ["HEAD","info/refs","objects/info/packs","refs/heads/main"]:
        files["/DecisionMirror.git/"+rel]=g/rel
    for p in (g/"objects/pack").glob("pack-*"):
        if p.suffix in (".idx",".pack"):files["/DecisionMirror.git/objects/pack/"+p.name]=p
    Path("dist").mkdir(exist_ok=True)
    for url,path in files.items():
        output[url]=base64.b64encode(path.read_bytes()).decode()
        if url.startswith("/DecisionMirror-V3."): Path("dist/"+url[1:]).write_bytes(path.read_bytes())
    Path("dist/repo.json").write_text(json.dumps(output,ensure_ascii=False))
