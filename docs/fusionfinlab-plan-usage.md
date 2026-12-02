# 融智坊自有套餐接入（FusionFinLab Plan Usage）

> 状态：spec 待评审（2026-11-30，v2 改为消费现有接口，后端零新增）。客户端代码在 spec 批准后实施。
> 关联：[MetaRouter 供应商](metarouter-provider.md)、[sidebar Coding Plan 用量](ui/sidebar-coding-plan-usage.md)、[BigModel Coding Plan 订阅](bigmodel-coding-plan-subscription.md)。

## 0. 背景与目标

客户端的「套餐权益」链路（登录凭据 → 权益快照 → 额度展示 → 用量统计 tab → 升级入口）当前硬编码只认 Z.ai / BigModel 两个内置 family；融智坊自有套餐（MetaRouter 网关）走纯 API Key 路径，不在这条链路里，导致：

- 使用统计页没有自有套餐的 tab，额度无从展示；
- 侧栏剩余额度、输入框 Usage 浮层只对 Z.ai/BigModel 套餐账号亮起。

**目标**：自有套餐成为客户端里的一等套餐——四个展示面全部点亮：

1. 使用统计页「个人套餐」tab（展示融智坊套餐额度与用量）；
2. 侧栏 footer 剩余额度入口；
3. 输入框 Usage 浮层；
4. 购买/升级入口（跳融智坊 portal）。

同时 **Z.ai / BigModel 的套餐入口全部隐藏**（代码与协议保留，不做删除，降低上游同步成本）。

**接口策略**：服务端已有多用户的套餐/用量查询接口（`OrderController` + `MyAssetService`），客户端直接消费，**后端零新增接口**；两处已知妥协见 §3.4。

## 1. 服务端现状（已核实的绑定关系）

- **用户↔套餐绑定**：无独立订阅表，落在订单域凭证当前态表 `o_token_credential`（`com.meta.order.entity.TokenCredential`）。一行一把 key，**1:N**（多席位批量购买=多行；同档续费/升级原地更新同一行）。关键字段：`userId`、`productId/skuId`、`planLevel`、`currentExpireTime`（当期到期）、`finalExpireTime`（续期累加总到期）、`expireStatus`（ACTIVE/EXPIRED/QUOTA_EXHAUSTED）、`executeStatus`、`upstreamKeyId`、`tenantId`。
- **额度事实**：上游路由共库 `rt_api_key_billing`（`billingMode=token_volume` 时 `quotaTokens`/`usedTokens`，**单位=百万 token**）。「剩余 = quota_tokens − used_tokens」。
- **用量事实**：`rt_spend_logs` 单请求流水（实时）；`rt_daily_spend` 按用户-key 日聚合（**T+1 派生，不含当天**）。
- **套餐模板**：`p_product_sku`（`saleMode=QUOTA` 额度包、`planLevel` 档位），token 总量规格在 `fulfillment_config` JSON（`MetaTokenPlanConfig`）。

## 2. 产品规则（谁看得到什么）

- 使用统计页是账号级视图，不跟随当前 workspace 的模型连接方式。
- 用户已在客户端登录融智坊账号（现有 OAuth device/CLI 流）且名下有生效套餐（`my-subscriptions` 存在 `expireStatus=ACTIVE` 且 `executeStatus=SUCCESS` 的凭证）时：
  - 使用统计页出现「融智坊套餐」tab，展示额度卡（token 总量剩余）与用量趋势；
  - 侧栏 footer 显示剩余额度百分比入口；
  - 输入框 Usage 浮层显示同一份剩余额度。
- 未登录或无生效套餐时：以上三处一律不显示，不显示空壳入口。
- 用户名下没有 Z.ai/BigModel 套餐是常态；即使有（历史登录残留），使用统计页与升级入口也不再展示 Z.ai/BigModel 来源。
- 套餐到期/额度用尽：额度卡显示 0%，入口保留（用户需要看到「用完了」才能产生续费行为）；`expireStatus=EXPIRED` 时 tab 保留、额度卡显示过期态。
- 额度模型按 token 总量：无时间窗口、无重置时间，只有「总量 / 已用 / 剩余」。
- `usage-summary` 返回 `partial=true`（部分 key 查询失败）：照常展示，额度卡带「数据不完整」角标，不算错误态。

## 3. 接口契约（消费现有接口，后端零新增）

所有接口在 `meta-funsionfinlab-api` 模块 `com.meta.cust.api.controller.OrderController`，base path `/api/v1/orders`，登录态 JWT（桌面端经 `/api/v1/oauth/cli/init|poll` 或 `/api/v1/oauth/device/*` 获取）。响应包装 `com.meta.common.entity.ServiceResponse<T>`：`{code, message, data}`，`code=0` 成功，401 未认证。

### 3.1 额度快照 = `GET /api/v1/orders/my/usage-summary` + `GET /api/v1/orders/my-subscriptions`

两次调用由客户端 provider 合并（都有现成 VO，无需改服务端）：

| 客户端字段 | 来源 |
| --- | --- |
| 总量/已用/剩余 token | `MyUsageSummaryVO.keys[]` 聚合：`sum(quotaTokens)`、`sum(usedTokens)`（**百万 token 单位，客户端 ×10⁶**；只聚合 `billingMode=token_volume` 的行） |
| 套餐名/档位 | `MySubscriptionVO.productName` + `skuName`（`planLevel`） |
| 有效期 | `MySubscriptionVO.currentExpireTime`（当期）/ `finalExpireTime`（总到期） |
| 无套餐判定 | subscriptions 为空，或无 `expireStatus=ACTIVE` 且 `executeStatus=SUCCESS` 行 → `no_plan` |
| 401 | `not_authenticated` |
| 数据不完整 | `MyUsageSummaryVO.partial=true` → 照常展示 + 「数据不完整」角标 |

凭证选取：客户端聚合展示全部有效凭证的合计（多席位=多份额度，相加是真实总量）；趋势图明细按 §3.2 逐凭证拉取后按日合并。

### 3.2 按日用量 = `GET /api/v1/orders/credentials/{credentialId}/usage-detail?dateFrom&dateTo`

- `dateFrom`/`dateTo` 格式 `yyyy-MM-dd`，**窗口封顶 31 天**（`7d`/`30d` range 直接覆盖；`today` 见 §3.4 妥协一）。
- 返回 `CredentialUsageDetailVO`：`days[]`（date/tokens/requests）→ 活跃度与趋势；`dailyModels[]`（date/model/promptTokens/completionTokens/requests/saleAmount）→ 输入/输出拆分与模型饼图；`models[]`（token 降序）→ 模型排行。
- 多凭证：客户端对每把有效凭证并发调用后按日合并（`days` 累加、`dailyModels` 按 date+model 累加）。
- credits、工具调用、decode 速度、缓存命中维度服务端没有对应数据，客户端 adapter 填空值，面板显示空态。
- 归属校验：服务端已做「凭证属于本人」（`MyUsageService.usageDetail`），客户端无需额外处理。

### 3.3 购买/升级入口

- 续费/购买落点复用 portal 现有购买视图（`GET /api/v1/orders/purchase-view`、`MySubscriptionVO.productId`）；客户端「升级」按钮跳 `{portalOrigin}` 购买页，origin 走 `DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN` 链与既有 webview 白名单（`codingPlanEmbeddedWebview.ts:82-104`）。

### 3.4 已知妥协（暂不新增接口）

1. **「今日」数据 T+1 缺口**：`rt_daily_spend` 不含当天，`today` range 的趋势图最晚到昨天；当天累计可用 `usage-summary` 的 `monthTokens`（实时直扫）在卡片上展示补位。若后续要在乎当天，服务端在 `usage-detail` 加一个「含当天实时」参数即可（同接口加参，不算新接口）。
2. **identityMasked 缺失**：现有接口不下发脱敏身份，第一版订阅卡不展示身份行；需要时走 `/api/v1/account/profile`。

## 4. 客户端改动分档清单

### A 档：自有套餐接入（点亮四面板）

| # | 改动 | 落点 |
| --- | --- | --- |
| A1 | 新增 providerId 常量 `metarouter-plan`（不新增 family） | `packages/shared/src/model-provider-types.ts`（`BUILTIN_MODEL_PROVIDER_IDS` 旁） |
| A2 | 新增融智坊 quota provider：合并调 §3.1 两个现有接口（base URL 走融智坊 origin 链、Bearer OAuth JWT），映射为 `UsageEntitlementSnapshot`（百万 token 单位换算、ACTIVE 行聚合、no_plan/401/partial 映射） | 新文件 `packages/services/src/usage-stats/providers/fusionfinlabPlanQuotaProvider.ts`；路由注册 `usageStatsService.ts`（按 `preferredProviderId === metarouter-plan` 分发） |
| A3 | 新增融智坊 usage provider：§3.2 逐凭证并发拉取后按日合并，映射为 `CodingPlanUsageSnapshot`（tool/health/credits 空值） | 新文件 `packages/services/src/usage-stats/providers/fusionfinlabUsageMapper.ts`（同目录）；同一分发点 |
| A4 | 使用统计页个人来源白名单加融智坊分支（快照 active 时生成 source） | `packages/ui/src/SettingsPage.tsx:568-608`（`usagePersonalCodingPlanSources` 加第三分支） |
| A5 | 侧栏 footer 剩余额度与浮层：来源解析放行 `metarouter-plan` | `packages/ui/src/WorkspaceSidebarFooterUsageSummary.tsx`、`packages/ui/src/v4/composer/V4ComposerToolbar.tsx`、`packages/ui/src/lib/codingPlanUsageSources.ts` |
| A6 | 额度卡展示：总量卡（无时间窗口语义）渲染支持 + 「数据不完整」角标 | `packages/ui/src/lib/codingPlanQuotaPresentation.ts` + `CodingPlanUsagePanel.tsx` 剩余额度区 |
| A7 | 升级入口：`metarouter-plan` 的 purchaseUrl / webview provider 参数指向 portal 购买页（origin 走 `DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN` 链） | `packages/ui/src/settings/model-provider-section/constants.ts:83-97`、`codingPlanEmbeddedWebview.ts:82-104` |

### B 档：隐藏 Z.ai / BigModel 套餐入口（代码保留）

| # | 改动 | 落点 |
| --- | --- | --- |
| B1 | 使用统计页不再生成 zai/bigmodel 个人/团队来源 | `SettingsPage.tsx:568-639` 两处 useMemo 过滤 |
| B2 | 侧栏 footer 与浮层不再响应 zai/bigmodel 权益 | 同 A5 三个文件的来源判定 |
| B3 | 模型设置页套餐/购买卡与升级入口对 zai/bigmodel 隐藏（登录页选项已移除，见 metarouter-provider.md §6） | `settings/model-provider-section/StatusCards.tsx`、`providerFamilyConnectionVisibility.ts` |
| B4 | 隐藏清单集中一处，不散落硬编码 | 仿 `plugin-store-visibility.ts` 建独立可见性模块（与 A1 常量同文件收口） |

不删协议枚举（`zcode-protocol/index.ts` 的 family enum）、不删 zai/bigmodel provider 实现——上游同步时这些文件保持可合并状态。

## 5. 验收场景

1. **已购套餐 + 已登录**：使用统计页出现「融智坊套餐」tab，额度卡显示「剩余 xx%」（总量-已用，多席位合计），侧栏与浮层同源同值。
2. **未登录**：tab、侧栏入口、浮层三处全部不出现；应用用量 tab 不受影响。
3. **登录但无套餐**（subscriptions 空/全 EXPIRED）：同上，且不弹错误提示。
4. **JWT 过期**：`code=401`，三处静默退回空态；重新登录后恢复。
5. **额度用尽 / 到期**：额度卡 0% / 过期态、入口保留；升级按钮可达 portal 购买页。
6. **多席位（多把 key）**：额度合计展示；趋势图为多凭证按日合并结果。
7. **partial=true**：额度卡带「数据不完整」角标，不报错。
8. **Z.ai 残留账号**：曾登录过 Z.ai 套餐的客户端升级后，使用统计页不再出现 Z.ai/BigModel tab。
9. **上游同步**：`pnpm fork:changes` 清单可解释全部改动文件；协议 family enum 未动。

## 6. 落点对照表（本次逐条核实过）

**客户端（meta-zcode）**

| 结论 | 落点 |
| --- | --- |
| tab 来源只认 zai/bigmodel 个人 provider | `packages/ui/src/SettingsPage.tsx:568-608` |
| 无套餐时 tab 隐藏（no_plan 判定） | `packages/ui/src/SettingsPage.tsx:253-265` |
| tab 标签 i18n | `packages/ui/src/i18n/locales/zh-CN.ts:4856-4857` |
| quota `percentage` = 已使用占比，UI 反转 | `packages/ui/src/lib/codingPlanQuotaPresentation.ts:74-82` |
| token 类额度 type 集合 | `packages/ui/src/lib/codingPlanQuotaPresentation.ts:14`（`TOKENS_LIMIT`/`CREDIT_LIMIT`） |
| 额度快照协议形状 | `packages/shared/src/usage-stats.ts:78-152`、`packages/shared/src/usage-quota.ts:9-35` |
| 用量快照协议形状 | `packages/shared/src/usage-stats.ts:283-386` |
| 权益 hook 与缓存策略 | `packages/ui/src/hooks/useUsageEntitlement.ts:149` |
| BigModel quota 参考实现 | `packages/services/src/usage-stats/providers/bigmodelUsageQuotaProvider.ts` |
| 升级 webview origin 白名单 | `packages/ui/src/settings/model-provider-section/codingPlanEmbeddedWebview.ts:82-104` |
| 购买 URL 硬编码 z.ai/bigmodel | `packages/ui/src/settings/model-provider-section/constants.ts:83-97` |
| 隐藏来源先例 | `packages/ui/src/settings/usage-stats/CodingPlanUsagePanel.tsx:95` |

**服务端（meta-fusionfinlab-server，全部现成，零改动）**

| 能力 | 落点 |
| --- | --- |
| 我的订阅（凭证当前态） | `meta-funsionfinlab-api/.../OrderController.java:161` `GET /api/v1/orders/my-subscriptions` → `MySubscriptionVO` |
| 用量汇总（每 key 实时额度+当月 token） | `OrderController.java:175` `GET /api/v1/orders/my/usage-summary` → `MyUsageSummaryVO` |
| 按天趋势+按模型明细（31 天封顶） | `OrderController.java:235` `GET /api/v1/orders/credentials/{id}/usage-detail` → `CredentialUsageDetailVO` |
| 单请求流水分页（预留） | `OrderController.java:211` `GET /api/v1/orders/credentials/{id}/usage-logs` |
| 凭证实体/绑定关系 | `meta-funsionfinlab-order/.../entity/TokenCredential.java`（表 `o_token_credential`，1:N） |
| 额度/用量查询服务 | `meta-funsionfinlab-order/.../myasset/MyUsageService.java`、`MyAssetService.java`；共库 `rt_api_key_billing` / `rt_daily_spend` / `rt_spend_logs` |
| 鉴权与白名单 | `meta-funsionfinlab-api/.../security/JwtAuthenticationFilter.java`；`application.yml` `meta.security.permit-all`（现有订单接口均为登录态，**无白名单改动**） |
| 响应包装 | `com.meta.common.entity.ServiceResponse<T>`（`{code,message,data}`，成功 code=0） |
