# DecisionMirror 决策镜 V3

[打开公开演示](https://decisionmirror-v3-6c93.rarecivet64.chatgpt.site/) · [GitHub 源码](https://github.com/kaseyzhang0712-max/DecisionMirror) · [浏览只读仓库](https://decisionmirror-v3-6c93.rarecivet64.chatgpt.site/source)

个人投资者往往记得盈亏，却很难还原当时知道什么。决策镜通过一次单笔沪深 A 股复盘，使用户分别看见原计划的证据质量、持有期间发生的变化，以及下一次应核对的事项。仅用于复盘学习，不提供交易指令或收益承诺。

## 评审体验

1. 填写经历。默认空白，输入六位沪深股票代码、买入时间、卖出或截止时间，写下当时的想法和后来的行动。时间均为北京时间。默认以买入时间作为决策时点，可在选填项中提前。默认按事后回忆处理，有同期记录可单独填写来源。理由留空仅回顾过程。
2. 查看复盘。点“生成复盘报告”，直接查看计划、实际行动、证据和核查方向。过程评价先锁定，仅使用合格的决策前信息。展开“复盘详情”可看四象限、计算、数据来源和历史记录。选示例一可验证净收益方向变化不会改写过程评价。
3. 保存经验。点击“确认保存这 N 条经验”明确确认当前展示的未保存项，或先“挑选或修改”。保存后可查看学习记忆。投前快照是可选操作。数据仅保存在当前标签页，关闭前可导出备份。

## 两种运行方式

**公开站**默认使用浏览器规则和预置索引。请看首页服务提示及 /capabilities，enabled 与 aiEnabled 只代表配置开关，成功调用以报告回执为准。启用后，代码和日期可发往扶摇，用户勾选时匿名买入片段可发往 DeepSeek。只用构造数据。公开站未配置时不收取个人密钥。选择示例时交易为模拟。外部公告指纹复核另需手动点击。

**本机版**使用同一套界面，Streamlit 提供受限服务端调用。先核对本人额度与权限，不确定时请跳过密钥输入。Mac 安装 Python 3.12，解压后在终端输入 cd 加空格，拖入包含 app.py 的目录，回车后执行

```bash
python3 start_private.py
```

启动器创建 .venv 并安装依赖，再按顺序隐藏读取 [扶摇](https://fuyao.aicubes.cn/admin/) 和 [DeepSeek](https://platform.deepseek.com/) 密钥。粘贴后不显示字符，回车跳过。仅为进程设置 HITHINK_FINANCE_API_KEY 和 DEEPSEEK_API_KEY。退出按 Control+C。不要将凭据写入网页、仓库、截图、日志或聊天。可疑泄露立即在平台撤销。

单次连接诊断在解压目录执行 `python3 research.py 300308 2026-06-15T11:30`。终端隐藏读取扶摇密钥，仅发送一次年度利润表查询。检查 HTTP、业务码、原始行数、请求时间、耗时以及经过时点过滤的必要字段。输出含供应商数据，请勿公开，退出后不保留密钥。

## 线上配置与提交

1. 提交演示站、代码仓库、README、docs/AI_USAGE_LOG.md、docs/TEST_REPORT.md 和 docs/DATA.md。请注明页面实际运行模式。已核过的十份固定资料不代表自动读取任意公司公告。
2. 当前站点为托管 Worker。管理员通过平台服务端 Secrets 设置 DEEPSEEK_API_KEY、HITHINK_FINANCE_API_KEY，确认预算后设置 DM_LIVE 为字符串 1。另在拥有公开展示许可后才将 DM_DATA_ALLOWED 设为字符串 1。保留 DB 绑定及 drizzle 迁移，重新发布。密钥、公开授权或限额库缺失时相应调用不执行。切勿把密钥提交进 Git。此地址没有给访问者输入密钥的页面。
3. 可自行在线录入密钥的备选路径为 [Streamlit Community Cloud](https://share.streamlit.io/)。登录 GitHub 后点 Create app，选择从 GitHub 部署，选 kaseyzhang0712-max/DecisionMirror、main 和根目录 app.py，Advanced settings 中选 Python 3.12。仅在 Secrets 中填写下方配置，替换占位内容，未开通的服务删除对应密钥行。点 Save 再 Deploy。已有应用通过 Settings → Secrets 更新。生成的 streamlit.app 地址独立于原站。详见 [Streamlit Secrets](https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/secrets-management)。
4. 新开无痕窗口确认服务提示，输入未预置的沪深股票及收入增长理由。勾选允许模型，生成后展开“资料查询与分析方式”和“本次用量与耗时”。检查 HTTP 200、业务码 0、有效行、正文 D 编号、模型 Token，最后确认保存。失败时不应伪造结果。

```toml
DM_LIVE = "1"
DEEPSEEK_API_KEY = "仅在托管平台替换"
# 下两行仅在确认允许向评审展示时填写
# DM_DATA_ALLOWED = "1"
# HITHINK_FINANCE_API_KEY = "仅在托管平台替换"
```

**额度**　公开 Worker 全站共用计数，按北京时间每分钟 / 每日最多 3 / 20 次模型请求、12 / 80 次数据请求。单次意图最多 600 字、输出 520 Token。Streamlit 托管版按单机临时 SQLite 计数，重建或多实例可能重置，不要配置仅限本机启动器的 DM_LOOPBACK。事前与市场每轮保守预占 5、3 次，模型每次输出最多 900 Token。两种部署分别计数，无法跨平台保证人民币扣费上限。请在供应商端限额并关闭自动充值，额度耗尽可设 DM_LIVE 为 0 后重启。数据许可未核实前保持扶摇关闭。

手动启动无密钥演示可执行

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m streamlit run app.py --server.address=127.0.0.1
```

## Agent 工作机制

意图由 12 条原型短句的字符二元组及 TF-IDF 相似度辅助识别。规则拆解投资假设，每项保留连续原文。用户可确认、修改或拒绝。常规流程不要求逐项确认，补充和纠正放在详情中。只有本人点击才向 DeepSeek Flash 发送匿名理由或受限证据摘要，公开 Worker 仅支持一次意图辅助，Streamlit 还支持在挑选经验时追加一次受限解释，结构校验失败退回本地分析。模型建议不能改变历史笔记。

系统先分开买入、计划、退出和未核查行为。时长区间按自然日历换算，以区间下限判断是否提早。Streamlit 按意图选择公告、年度报表或历史量价，公开 Worker 的事前联网只开放年度报表，查询时仅发送代码、日期和固定接口参数。带扶摇密钥时，在识别前可勾选跳过检索。初次检索后修改策略不会自动增加调用。以原件版本和实际可知时间隔离资料。事前可得与本人已读分开记录。A 只接收隔离后的个人记录和公开资料，B 才分析成交、公告及后续行动。检查卡只召回本人的确认项，同策略内按场景词筛选，再按相似度排序，最多三条。

## 数据与限制

见 [需求矩阵](docs/TRACE.md)、[数据能力清单](docs/DATA.md)、[产品说明](docs/PRD.md)、[实现说明](docs/ARCHITECTURE.md)、[AI 使用记录](docs/AI_USAGE_LOG.md) 和 [测试结果](docs/TEST_REPORT.md)。

本版原件库覆盖三家公司十份披露。其他标的在配置有效时可查询接口线索，支持手动补录。没有全市场公告自动鉴真、历史一致预期、实时监控、组合、复杂除权、行业数据库或因果归因。后续优先验证更多行业叙述和可追溯的原始版本。3–5 分钟与 30 秒为设计目标。生成接口计量与盈利模式尚需更多实测。

## 仓库与复现

```bash
git clone https://decisionmirror-v3-6c93.rarecivet64.chatgpt.site/DecisionMirror.git
# 如客户端不支持静态 Git，可下载仓库页的 bundle 后使用下列命令
git clone DecisionMirror-V3.bundle DecisionMirror-local
```

公共仓库是筛选文件后重新生成的单次提交，独立于内部开发历史。无须访问原托管账号。默认解压版及仓库均可运行 Python 应用。Node 22+ 用于自动测试和托管构建。激活上述环境后在项目目录运行

```bash
python -m unittest discover -v
node --test tests/*.test.*
# 只在允许联网的环境显式运行
LIVE_REVIEW=1 PYTHON=python node --test tests/review.test.js
# 构建需要 Git、Python、Node，部署时另配托管项目身份
bash scripts/build.sh
node scripts/validate-artifact.mjs
```

## V3 验收补充

选择示例五看科德数控。决策前查 K4 业绩快报，结果页查 K5 年报，区分事前已知方向与后续金额变化。确认无公司行动后，可填 100 股、总费用 0 作为测试，未确认时只看成交价变化。因案例是回忆，均不正式入象限。确认技术商业化检查项，下一笔填写不同代码与“高端数控机床客户验证”，再改为“银行低估值”观察筛选。示例一的零费用及所有交易均为构造。

本机勾选允许 DeepSeek 辅助整理后才会在检索前调用；检索后再核对只辅助修订。事后在“挑选或修改”中可选“关联证据并提炼经验”。模型仅能引用程序提供的片段。在线复核可使用界面按钮或 python originals.py K4 K5。网络失败不替换原件或捏造事实。公开站与本机使用不同地址及浏览器存储，备份 JSON 可能含私人文本，只能个人保管。仓库不包含账户数据或供应商行情。
