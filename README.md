# GiftMoment · 心意时刻

[产品总结](docs/产品总结.md) · [技术总结](docs/技术总结.md) · [正式需求](docs/PRD.md) · [API 契约](docs/openapi.json)

## 目录结构

```text
giftmoment/
├── apps/
│   ├── web/
│   │   ├── app/              # Next.js 路由、布局和全局样式
│   │   ├── components/       # 导航、礼物场景、3D 树
│   │   ├── features/         # 首页、编辑、发布、管理和收礼流程
│   │   ├── lib/              # HTTP 客户端、上传和事件工具
│   │   └── tests/            # Playwright
│   └── api/
│       ├── app/
│       │   ├── main.py       # FastAPI 应用入口
│       │   ├── api/          # v1 路由和依赖注入
│       │   ├── core/         # 配置、身份凭证和限流
│       │   ├── db/           # ORM 基类、异步连接和事务
│       │   ├── models/       # 数据表映射
│       │   ├── schemas/      # Pydantic 请求模型
│       │   ├── services/     # 礼物业务和到期清理
│       │   ├── repositories/ # 礼物及照片查询
│       │   ├── integrations/ # 本地文件、S3 和图片处理
│       │   └── ops.py        # 运维命令
│       ├── alembic/          # 迁移环境和 versions
│       ├── tests/            # Pytest
│       └── pyproject.toml
├── docs/
│   └── PRD.md
├── infra/
├── compose.yaml
├── .env.example
└── README.md
```

## 本机体验

Windows PowerShell、macOS 或 Linux 均在仓库根目录开两个终端。准备 Node.js 22、pnpm 9.15.9、uv，首次安装需联网。uv 按 .python-version 选择 Python 3.14.5。无需注册、云服务或支付凭据。

终端一

```sh
cd apps/api
uv sync --frozen
uv run alembic upgrade head
uv run uvicorn app.main:app --host 127.0.0.1 --port 18317 --no-access-log
```

终端二

```sh
cd apps/web
pnpm install --frozen-lockfile
pnpm dev -p 13137 -H 127.0.0.1
```

打开 [首页](http://localhost:13137)、[拆开示例礼物](http://localhost:13137/demo) 或 [免费制作](http://localhost:13137/create)。本机开发也支持 127.0.0.1:13137，两个主机名不共享 Cookie，请用创建礼物时的地址管理草稿。开发环境的后端根地址自动跳转到首页。[Swagger UI](http://127.0.0.1:18317/docs) 顶部也有体验链接，直接从文档端口提交写入会被拒绝。生产构建可用 `pnpm build` 后运行 `pnpm start -p 13137 -H 127.0.0.1`。

体验示例 → 拆开礼物 → 点击照片和祝福信。回首页免费制作，填昵称和祝福，选择照片与主题，预览后勾选授权并发布。复制链接到本机无痕窗口测试。返回原浏览器「我的礼物」撤回，再刷新无痕窗口。本机二维码不能在另一台手机上访问。

## 验证

在 apps/api 运行

```sh
uv run ruff check .
uv run mypy --ignore-missing-imports app
uv run pytest -q
uv run alembic check
```

pytest 默认用临时 SQLite。测试 PostgreSQL 时仅将 TEST_DB 指向专用空库，格式为 postgresql+asyncpg://用户名:密码@主机/库名。测试会迁移并写入该库。不要指向业务库。

在 apps/web 运行以下命令。先关闭占用上述端口的本项目进程。Windows 使用已安装的 Chrome，其他平台首次运行前执行 `pnpm exec playwright install chromium`。

```sh
pnpm lint
pnpm check
pnpm build
pnpm test
```

Playwright 自动启动和停止服务，使用 e2e.db。不要向测试环境提交真实照片。开发数据在 apps/api/giftmoment.db，图片在 apps/api/private，均不入库。

## 生产部署与维护

1. 为域名配置 DNS、80/443 入口，确认运营地区、资质和隐私披露。配置私有 S3 桶并关闭公开访问，凭据只授权该桶必需的读写、删除和就绪检查。复制 .env.example 为 .env，填写域名（不含协议）、联系邮箱、随机长字母数字数据库密码、桶、区域和凭据。兼容存储填 HTTPS 端点。禁止提交 .env。
2. 根目录执行 `docker compose config --quiet` 和 `docker compose up -d --build`。Caddy 终止 TLS 并直连 API。API 启动执行迁移。只运行一个 API 实例、一个 worker，限流在进程内。检查 /api/v1/health/live 和 /api/v1/health/ready，并在外网验证口令、撤回、照片访问。不要记录请求路径或正文。
3. 用 `docker compose exec api python -m app.ops stats` 查询事件次数和匿名标识数。将 stats 换成 reports 查看待处理举报，核实后用 dismiss 加举报 ID 驳回，或 remove 加举报 ID 禁用并安排删除，后者不可撤销。仅授权运维人员使用。clean 可手动触发每小时清理任务。关注 cleanup failed、桶容量和数据库增长。
4. 上线前制定备份期限并更新隐私页。备份时暂停写入，同一时间点备份私有桶及 PostgreSQL。用 `docker compose exec db pg_dump -U gift -Fc -f /tmp/gift.dump gift`，再用 `docker compose cp db:/tmp/gift.dump ./gift.dump`，转入受控加密存储并清除临时副本。独立恢复环境使用空数据库，复制 dump 到容器后执行 `pg_restore -U gift -d restore_test --no-owner /tmp/gift.dump`，恢复对应对象版本，核对资产、删除记录和过期状态，再演练切换。未配置自动备份。

## 素材

public 下的夜景、雪人、木屋、驯鹿和降级树 SVG，Three.js 场景以及 Web Audio 旋律均为本项目编写。示例无真人照片。使用系统字体。图标来自 lucide-react（ISC，含 Feather MIT 部分），二维码来自 qrcode.react（ISC），依赖许可证随安装包提供。用户上传内容需自行取得使用授权。

