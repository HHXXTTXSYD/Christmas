# GiftMoment · 心意时刻 — 产品需求与开发规格

- 版本：v1.0 MVP
- 日期：2026-12-14
- 目标：面向移动端的个性化 3D 圣诞数字礼物生成网站
- 目标市场：暂定中国大陆中文个人用户；支付、部署地区及经营资质待确认
- 目标上线：2026-12-21（计划，非承诺）

## 1. 给代码生成 AI 的执行指令

你是资深全栈工程师和产品设计师。依据本文实现可运行、可测试、可部署的完整项目，而不是仅生成静态 UI 或伪代码。先输出实施计划、目录结构、依赖和数据模型，然后按阶段实现并执行测试。若已有仓库，先检查现有代码和约定，避免覆盖用户修改。不要擅自扩大范围、引入微服务或虚构第三方服务已接入。依赖版本以实际兼容的稳定版本为准并锁定；查询官方文档确认 API。对未配置的外部服务提供明确的开发环境适配器，不得在生产环境假装支付成功。每阶段报告实际完成、测试结果、剩余风险和启动命令。

## 2. 产品背景与目标

用户无需编程，通过上传照片、填写祝福、选择风格，生成一棵可互动的 3D 圣诞树，并以独立链接送给亲友。核心价值是情绪价值、个性化、仪式感与即时分享。第一版验证用户是否愿意创建、分享和购买；圣诞后可扩展跨年、生日、纪念日等模板。

目标用户：情侣、异地恋、朋友、家庭以及希望低成本制造惊喜的年轻用户。角色：创建者、礼物接收者、运营管理员。

非目标：社交社区、自由拖拽编辑器、原生 App、手势识别、多人实时协作、AI 视频、会员订阅、微服务。

## 3. 核心流程

创建者：首页看演示 → 免费开始制作 → 匿名草稿会话 → 填写收礼人/署名/祝福 → 上传照片 → 选择模板 → 预览 → 选择免费发布或付费升级 → 服务端确认权益 → 发布 → 复制链接/二维码 → 管理或撤回礼物。

接收者：打开链接 → 加载礼物封面 → 点击拆开礼物 → 圣诞树逐步点亮 → 拖动旋转、点击照片、阅读祝福 → 可选播放音乐 → 点击“我也要制作”。接收者无需登录。公开分享表示持有链接即可访问，不等同于身份验证；可选访问口令提供额外保护。

## 4. 功能优先级

| 编号 | 优先级 | 功能 | 验收概要 |
|---|---|---|---|
| F01 | P0 | 首页及真实模板演示 | 无需注册即可体验；CTA 可进入编辑器 |
| F02 | P0 | 匿名草稿及编辑权限 | 创建者持有独立安全凭证；其他用户不可编辑 |
| F03 | P0 | 表单和照片上传 | 校验、进度、重试、删除、排序、保存 |
| F04 | P0 | 3D 礼物渲染 | 旋转、点亮、照片查看、祝福弹层、降级 |
| F05 | P0 | 预览及发布 | 草稿与正式内容隔离；发布后可复制链接 |
| F06 | P0 | 礼物管理 | 撤回、删除、重新编辑、重新发布 |
| F07 | P0 | 安全及隐私 | 私有存储、限流、授权、内容举报、保留期限 |
| F08 | P0 | 基础统计及部署 | 创建、发布、分享、访问事件；生产配置可启动 |
| F09 | P1 | 付费模板与订单 | 仅真实支付确认后开通权益；未配置时关闭入口 |
| F10 | P1 | 访问口令 | 接收者验证口令后获得限时访问会话 |
| F11 | P1 | 二维码与背景音乐 | 二维码本地生成；音乐需用户点击播放 |
| F12 | P1 | 简单运营管理 | 礼物状态、举报处理、订单查询；独立管理员认证 |
| F13 | P2 | 更多节日模板、账号恢复、视频导出 | 后续版本，不阻塞 MVP |

P0 为首发必需；P1 视工期及真实支付能力开放；P2 不在当前开发范围。不要为收费拖延可用版本。

## 5. 页面需求与视觉规范

### 5.1 设计语言

参考此前生成的墨绿金色圣诞宣传概念图，但实际网站不是海报，不复制手机外壳和宣传文字。主色 #10291F、背景 #071710、金色 #E8C477、奶油白 #FFF4DC、辅助酒红 #8D3038。整体高级、温暖、浪漫；留白充分，避免满屏金边、玻璃卡片和过量动画。标题可用有授权的中文宋体风格，正文使用系统字体。移动端优先，360–430px 为主要适配范围，桌面布局居中。按钮最小触控区域 44px；支持键盘、可见焦点、表单标签、减少动态效果设置。

### 5.2 首页 `/`

首屏：品牌、标题“把心意，变成一份会发光的圣诞礼物”、副标题、真实可互动的树示例、主按钮“免费制作”、次按钮“体验示例”。后续区域：三步流程、模板卡片、价格说明、FAQ、隐私及服务条款链接。首屏轻量加载，3D 按需加载；不能出现虚构销量、评价或倒计时营销。

### 5.3 编辑器 `/create`、`/edit/[id]`

移动端分步表单：①收礼人及署名 ②照片及祝福 ③风格及预览 ④发布。桌面可左侧编辑、右侧实时预览；移动端使用底部固定操作栏。显示进度、保存状态、错误、剩余照片数量。返回时保留草稿。字段：收礼人 1–30 字，署名 0–30 字，祝福 1–500 字；照片 0–6 张，支持 JPEG/PNG/WebP，每张原始大小不超过 10 MB。允许纯文字礼物。提供示例祝福，不自动发送。图片可排序、替换、删除；预览中展示裁剪范围。客户端校验不能代替服务端校验。

### 5.4 预览 `/preview/[id]`

仅创建者可访问，展示与发布页相同的渲染组件；显示预览标识、返回编辑、发布按钮。草稿图片不能通过正式分享链接访问。

### 5.5 接收页 `/g/[slug]`

全屏沉浸式移动体验：封面写“送给最特别的你”，点击“拆开礼物”后树从暗到亮，金色粒子、星星、灯带与雪花出现。中央树由真实 3D 场景渲染，不使用静态海报冒充 3D。支持触摸拖动旋转、点击照片挂饰查看大图、点击信封展开祝福、音乐开关、动画开关；底部轻量制作入口。接收端不显示订单、编辑入口、创建者联系方式。过期、撤回、不存在返回友好提示。用户自定义内容不得直接作为 HTML 渲染。

### 5.6 发布成功 `/success/[id]` 与管理页 `/manage/[id]`

展示正式链接、复制按钮、二维码（P1）、访问方式说明、有效期、重新编辑、撤回、删除操作。危险操作二次确认。复制失败时允许手动选择链接。管理页必须验证创建者权限；分享链接绝不是编辑凭证。

### 5.7 订单 `/checkout/[id]`、`/order/[id]`（P1）

明确商品、金额、权益、有效期、退款规则。显示待支付、成功、失败、取消等状态；订单结果以服务端为准。不得因前端跳转成功就显示已购买。

### 5.8 其他页面

`/privacy`、`/terms`、`/report`：真实的数据用途、保留期限、删除方式、联系方式、举报入口。`/admin`（P1）：认证后查询、撤回违规礼物和查看订单，不默认展示私密照片。

## 6. 3D 场景技术规格

使用 Three.js + React Three Fiber + Drei（兼容版本）。仅在客户端动态加载，不阻塞服务端渲染。使用程序化锥形树冠、多层枝叶或轻量授权模型；InstancedMesh 绘制大量挂饰，Points/Shader 绘制金色粒子，星形几何体、灯带曲线、少量雪花，照片使用圆形或圆角平面贴图挂在树周围。不要把用户照片发给第三方 AI。默认摄像机正视略俯视，限制缩放/俯仰，拖动后停止自动旋转，点击照片与拖动需区分。

状态：loading → sealed → opening → revealed；媒体加载错误时展示占位；无 WebGL、上下文丢失或低性能时提供 2D 树及完整照片、祝福功能。尊重 prefers-reduced-motion；后台标签暂停动画；释放纹理、几何体及事件监听。音乐只在用户主动操作后播放，可暂停，默认静音，使用原创或商用授权音频。

性能预算（目标，需实测）：中端手机首屏可操作 ≤3 秒（良好 4G、冷启动测试条件）；3D 目标 30fps 以上；移动 DPR 上限 1.5；首屏不下载所有高清图片；使用缩略图、压缩纹理，按性能降低粒子数。不可保证所有设备达到上述目标，必须有降级体验。

## 7. 商业化规则

免费：基础模板、最多 3 张照片、平台署名。高级：测试价 ¥9.9/份，最多 6 张照片、金色高级效果、可隐藏平台署名；初始价格与权益由服务端配置。建议不做订阅。有效期暂定发布后 30 天，明确告知用户，不能承诺永久保存。付费延长或改变有效期应明确列出，不在首发默认提供。支付是否开放取决于合法收款主体、支付渠道和退款流程是否准备完成；未准备时只启用免费发布和非交易的兴趣反馈。

金额统一用整数分（990），币种 CNY。价格由后端读取模板配置并保存订单快照；任何客户端价格、订单状态或权益参数均不可信。支付渠道抽象为 PaymentProvider，真实适配器必须基于确认的服务商官方文档。开发模拟支付仅允许在本地/测试环境，生产启动时强制拒绝模拟配置。回调验证签名、商户、订单号、金额、币种、支付状态，并对重复事件幂等处理。事务内更新订单和权益，不重复发放。退款后按真实服务规则撤销高级权益，未实现退款自动化时提供合法人工处理流程并记录。不得处理银行卡敏感数据。

## 8. 技术方案与工程结构

前端：Next.js App Router、TypeScript strict、Tailwind CSS、React Hook Form + Zod、Three.js/R3F/Drei、可选 TanStack Query。后端：Python 3.12+（锁定实际版本）、FastAPI、Pydantic v2/pydantic-settings、SQLAlchemy 2 async、asyncpg、Alembic、PostgreSQL、Pillow、Pytest/httpx。依赖管理 pnpm / uv。存储：生产私有 S3 兼容对象存储；本地使用安全文件适配器或 MinIO。Redis 首版非必需；限流须适合部署的进程模型，多实例时使用共享限流方案。部署 Docker Compose（web/api/db/反向代理，可选本地对象存储）；生产 HTTPS、数据库不公开、同域 `/api/v1` 反向代理，避免不必要 CORS。

```text
 giftmoment/
   apps/web/
     app/                 # 路由与布局
     components/          # UI、编辑器、3D 场景
     features/            # gifts, media, orders
     lib/                 # API client, utilities
     tests/
   apps/api/
     app/
       main.py
       core/              # 配置、安全、错误、日志
       db/                # engine, session, base
       models/            # ORM
       schemas/           # Pydantic
       api/v1/            # routers, dependencies
       services/          # 业务逻辑与事务
       repositories/      # 查询与持久化（避免无意义封装）
       integrations/      # storage, payment
     alembic/
     tests/
     pyproject.toml
   infra/
   compose.yaml
   .env.example
   README.md
   docs/PRD.md
```

路由只负责参数及 HTTP 语义；service 负责业务及事务；repository/ORM 负责查询；依赖注入提供每请求 AsyncSession 和身份。失败 rollback，业务成功后 commit；不要全局共享 Session。数据库迁移用 Alembic，不在生产启动时自动 create_all。前端 API 类型优先从 OpenAPI 生成。

## 9. 数据库设计

使用 UUID 主键、UTC timestamptz、外键、必要索引；状态值以 enum 或 CHECK 约束；JSONB 用于版本化模板配置，不把订单金额等核心字段塞进 JSON。以下为逻辑模型，允许合理实现调整。

| 表 | 核心字段与约束 |
|---|---|
| creator_sessions | id, token_hash UNIQUE, created_at, expires_at, revoked_at |
| templates | id, code UNIQUE, name, version, tier, price_minor, currency, config_json, active, created_at |
| gifts | id, creator_session_id FK, slug UNIQUE（随机不可预测）, template_id FK, status(draft/published/revoked/deleted), draft_json, published_json nullable, revision int, published_at, expires_at, access_mode(link/passcode), passcode_hash nullable, created_at, updated_at |
| assets | id, gift_id FK, storage_key UNIQUE, mime, bytes, width, height, status, created_at, deleted_at |
| gift_entitlements | id, gift_id FK, tier, order_id FK UNIQUE nullable, status(active/revoked), created_at |
| orders | id, gift_id FK, creator_session_id FK, template_id FK, amount_minor, currency, status, provider, provider_trade_id nullable, price_snapshot, idempotency_key, created_at, paid_at, refunded_at; UNIQUE(creator_session_id,idempotency_key) |
| payment_events | id, provider, provider_event_id, order_id FK, event_type, processed_at; UNIQUE(provider,provider_event_id) |
| analytics_events | id, event_type, gift_id nullable, anonymous_session_hash nullable, created_at; 不保存祝福或图片 |
| reports | id, gift_id FK, reason, status, created_at, resolved_at |

发布快照保存渲染所需的文字、主题版本及有序 asset ID，绝不包含编辑凭证或内部存储密钥；编辑不会自动改变接收页，须重新发布。发布前验证所有图片属于该礼物且数量符合权益。撤回立即使分享不可访问；删除先禁用访问，再清理存储。历史发布快照引用的图片不得因草稿编辑而被提前清理。通过 revision 乐观锁防止多个标签页互相覆盖。

## 10. API 合同

统一前缀 `/api/v1`，JSON UTF-8；上传 multipart。创建者身份使用随机高熵 HttpOnly、Secure（生产）、SameSite=Lax cookie，数据库只保存令牌哈希；写操作校验 Origin/CSRF，匿名会话与礼物所有权绑定。Cookie 丢失意味着首版可能失去管理权限，发布前明确提示；跨设备恢复列为 P2。管理员采用独立认证，不能复用匿名身份。

| 方法与路径 | 权限 | 请求/行为 |
|---|---|---|
| GET /templates | 公开 | 返回启用模板、权益、价格、版本 |
| POST /gifts | 匿名会话 | 创建草稿，必要时设置 cookie；返回 id, revision |
| GET /gifts/{id} | 创建者 | 草稿、资产、状态、权益 |
| PATCH /gifts/{id} | 创建者 | recipient, sender, message, template_id, asset_ids, revision；返回新 revision |
| POST /gifts/{id}/assets | 创建者 | 单文件上传并校验，返回 asset_id、预览 URL |
| DELETE /gifts/{id}/assets/{asset_id} | 创建者 | 从草稿移除；保留正式快照仍引用的对象 |
| POST /gifts/{id}/publish | 创建者 | revision、access_mode、可选 passcode；返回 slug、share_url、expires_at |
| POST /gifts/{id}/revoke | 创建者 | 撤回分享 |
| DELETE /gifts/{id} | 创建者 | 禁止访问并安排清理 |
| GET /public/gifts/{slug} | 持链接者 | 发布快照、短时图片访问 URL；口令模式先验证 |
| POST /public/gifts/{slug}/unlock | 持链接者 | 验证口令、限流，设置绑定礼物的短时访问凭证 |
| POST /orders | 创建者 | gift_id, template_id；Idempotency-Key 请求头 |
| GET /orders/{id} | 创建者 | 返回订单状态及权益 |
| POST /payments/{provider}/webhook | 支付平台 | 校验原始请求、幂等、按渠道要求返回确认 |
| POST /events | 公开/会话 | 仅允许白名单事件、限流 |
| POST /reports | 公开 | slug, reason；限流 |
| GET /health/live | 公开 | 存活检查 |
| GET /health/ready | 内部或最小公开 | 数据库等必要依赖就绪状态，不泄露配置 |

示例：PATCH /gifts/{id}
```json
{"recipient":"最特别的你","sender":"爱你的人","message":"圣诞快乐！","template_id":"<uuid>","asset_ids":["<uuid>"],"revision":1}
```
成功响应使用直接 JSON 资源；失败统一 `{ "error": { "code": "VALIDATION_ERROR", "message": "输入有误", "details": [], "request_id": "..." } }`；400 参数错误、401 无会话、403 无权益或不满足访问条件、404 不存在或无所有权（避免枚举）、409 版本冲突/订单状态冲突、413 文件过大、422 字段校验、429 限流、500 通用错误。不要把数据库报错或密钥返回给前端。

## 11. 文件、安全与隐私

- 服务端检查 MIME、文件真实格式、像素上限（例如 2000 万像素），防压缩炸弹；解码后重新编码、移除 EXIF/GPS；禁止 SVG/可执行内容。压缩最长边至 1600px，生成约 400px 缩略图，保留合理画质。
- 存储默认私有；仅授权后签发短期 URL，口令礼物未解锁不得泄露图片和祝福；撤回后不再发新 URL，既有签名 URL 到期前可能仍有效（建议 60–300 秒），页面明确说明接收者可截图保存。
- slug 使用至少 128 位随机性；口令使用 Argon2id 等安全哈希，限速防暴力破解。禁止将 URL 口令、令牌、原始照片、完整祝福写进日志。分享页 noindex、Referrer-Policy: no-referrer，使用通用社交预览图避免暴露照片；私密响应 Cache-Control: private, no-store。
- 限制每草稿、会话、IP 的上传和请求频率及容量；限制总存储预算。匿名草稿默认 7 天清理，发布内容默认 30 天到期，定期任务清理过期记录和未引用资产；订单按适用法律保留必要数据。用户可主动删除；备份保留期限需披露。
- 用户确认有权使用上传照片和音乐；不默认采集人脸特征，不发送给 AI 服务。提供举报、删除及运营联系方式。涉及未成年人照片时应有合法授权。上线地区、经营资质、隐私条款、域名备案/支付要求必须在真实部署前确认，不以本文替代法律核查。

## 12. 埋点与验证指标

事件：landing_view、demo_open、create_start、draft_saved、asset_uploaded、preview_open、gift_published、share_copy、gift_opened、gift_revealed、checkout_start、payment_confirmed。支付成功以服务端事件为准；share_copy 不代表真实分享。按匿名会话去重衡量访客→开始制作→发布→付费漏斗；礼物访问量按礼物统计。禁止记录私密正文、照片和完整分享 URL。首轮验证目标（假设）：10 位真实体验者、至少 3 位完成发布、争取首个真实付费订单；不虚构用户数据或承诺收入。

## 13. 测试与验收

- 全流程：新访客创建草稿、上传、刷新恢复、预览、发布、另一浏览器匿名打开、交互、撤回、删除。
- 权限：不同会话无法读取/修改草稿或订单；猜测资产 ID 无法获得图片；口令未验证不返回快照；草稿不会通过分享路由泄露。
- 边界：空文字、超长文字、超限照片、伪造 MIME、大尺寸解码、网络中断重试、重复点击发布、版本冲突、过期链接。
- 付费（若启用）：服务端金额、重复下单幂等、假回调拒绝、重复真实回调只发一次权益、并发处理、退款撤销；生产环境模拟支付无法启动。
- 前端：iOS Safari、Android Chrome、微信内置浏览器实测或明确标记未测；窄屏无横向滚动；无 WebGL 时可读完整礼物；减少动画模式可用。
- 自动化：Pytest 单元和真实测试数据库集成测试；Playwright 核心 E2E；前端 lint/typecheck/build，后端 lint/typecheck/tests，迁移从空库执行成功。测试用假照片，不用真实私人照片。
- 发布验收：HTTPS、备份与恢复验证、迁移、日志脱敏、健康检查、清理任务、环境变量校验；未配置的 P1 功能不展示假入口。

## 14. 实施计划与交付物

阶段 A（12/14–16）：初始化 monorepo，完成首页、编辑器和可互动 3D 示例，先拿演示验证兴趣。
阶段 B（12/17–19）：数据库、迁移、匿名会话、上传、草稿、发布快照、分享与撤回，完成核心 E2E。
阶段 C（12/20–21）：性能降级、安全、部署、统计、隐私页面；支付资质已确认才接真实渠道，否则上线免费版。
阶段 D（12/22–25）：实际用户测试、修复与小规模运营。P1/P2 不影响首发。

交付：完整源码、锁文件、数据库迁移、种子模板、Dockerfile/Compose、.env.example（无密钥）、README（Windows/macOS/Linux 启动方法）、OpenAPI、测试、素材授权清单、部署/备份/清理说明。种子只使用虚构人物或授权素材。README 给出实际可执行命令及默认演示流程。CI 至少包含构建、类型检查及测试。

## 15. 待确认与默认决策

品牌名、人民币定价、中文市场、Next.js/FastAPI、匿名模式、30 天保留期、照片限制、目标上线日期均是初始产品决策，可按用户反馈调整。真实域名、服务器地区、支付商户资质、支付服务商、对象存储、商用音乐素材尚未确定；AI 不得自行声称已开通。先保证不依赖任何付费外部服务就可在本地跑通 P0。首发只做一个树场景及基础/高级配置，不提前实现通用拖拽模板引擎。
