# 地址配置说明（含打包期配置方法）

本文以「地址」为视角，汇总当前 fork（融智坊 / DLMetaWork）全部对外地址的默认值、
运行期改法、打包期改法，以及本机当前实际配置。**所有变量名与默认值均逐条核对过当前源码**，
每条附源码落点；核对基准见 §6。

相关文档：变量视角登记 [env-vars.md](env-vars.md)、A 档模板
[.env.fusionfinlab.example](../.env.fusionfinlab.example)、本地联调
[fusionfinlab-local-run.md](fusionfinlab-local-run.md)、打包工程
[fusionfinlab-packaging.md](fusionfinlab-packaging.md) §6、上游依赖收口
[upstream-service-dependencies.md](upstream-service-dependencies.md)。

## 0. 三档生效机制与总优先级

| 档位 | 生效方式 | 改了之后要做什么 |
| --- | --- | --- |
| **A 运行期 env** | 进程环境 / dotenv 文件，启动时读 | 重启 dev / 重启应用 |
| **B 构建期灼入** | 打包那一刻读一次，替换进编译产物（`__ZCODE_*__` define） | 重新打包；装好的包改 env 无效 |
| **C 硬编码** | 不认任何 env | 改代码 + 重新构建 |

「灼入」= 构建工具把源码占位符原地替换成字面字符串再编译，值从此写在包里的 JS 文件中，
用户机器无需任何环境变量。

控制面 origin 总优先级（[zcodeEndpoint.ts:214-232](../packages/shared/src/zcodeEndpoint.ts#L214-L232)、
[desktopRuntimeEnv.ts:287-302](../packages/desktop/src/main/desktopRuntimeEnv.ts#L287-L302)）：

```
运行期 DLMETA_BASE_URL
  > 运行期 DLMETA_ENDPOINT_ORIGIN
  > 运行期 DLMETA_{TEST,PRODUCTION}_BASE_URL（按 ZCODE_ENV 选档）
  > 构建期灼入 DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN
  > 源码兜底 https://zcode.z.ai
```

dotenv 加载顺序（仅 dev，[desktopRuntimeEnv.ts](../packages/desktop/src/main/desktopRuntimeEnv.ts)）：
`.env → .env.local → .env.development → .env.development.local → packages/desktop/…`，
后加载覆盖先加载；真实进程 env 优先于所有文件。**打包不读 `.env.development.local`，
任何 `.env` 文件都不进安装包**（§3）。

### 0.1 改名对照：哪些已是 `DLMETA_`，哪些保留上游原名

fork 只把**与上游共存会串线**的变量改进了 `DLMETA_` 命名空间；其余仍读上游原名
（不是遗漏，是刻意保留，源码为证）：

| 旧名（已不读） | 现名 | 源码落点 |
| --- | --- | --- |
| `ZCODE_BASE_URL` | `DLMETA_BASE_URL` | [zcodeEndpoint.ts:227](../packages/shared/src/zcodeEndpoint.ts#L227)、[desktopRuntimeEnv.ts:294](../packages/desktop/src/main/desktopRuntimeEnv.ts#L294) |
| `ZCODE_BUILD_DEFAULT_ENDPOINT_ORIGIN` | `DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN` | [build-time-config.mjs:51](../scripts/build-time-config.mjs#L51) |
| `ZCODE_TELEMETRY_REPORT_ENDPOINT` | `DLMETA_TELEMETRY_REPORT_ENDPOINT` | [build-time-config.mjs:44-45](../scripts/build-time-config.mjs#L44-L45) |
| `ZCODE_ARMS_RUM_ENDPOINT` | `DLMETA_ARMS_RUM_ENDPOINT` | [build-time-config.mjs:42-43](../scripts/build-time-config.mjs#L42-L43) |
| `ZCODE_AUTO_UPDATE` | `DLMETA_AUTO_UPDATE` | [build-time-config.mjs:46-48](../scripts/build-time-config.mjs#L46-L48) |
| `ZCODE_WEB_REMOTE_CONTROL_RELAY_WS_URL` | `DLMETA_WEB_REMOTE_CONTROL_RELAY_WS_URL` | [main/index.ts:983](../packages/desktop/src/main/index.ts#L983) |
| `ZCODE_REMOTE_ASSET_CDN_BASE_URL` | `DLMETA_REMOTE_ASSET_CDN_BASE_URL` | [desktopRuntimeEnv.ts:274](../packages/desktop/src/main/desktopRuntimeEnv.ts#L274)、[remoteAssetCdn.ts](../packages/server/src/remote/remoteAssetCdn.ts) |
| `ZCODE_CONVERSATION_SHARE_WEB_URL` | `DLMETA_CONVERSATION_SHARE_WEB_URL` | [conversationShareService.ts:744](../packages/services/src/conversation-share/conversationShareService.ts#L744) |
| `ZCODE_ENDPOINT_ORIGIN` | `DLMETA_ENDPOINT_ORIGIN` | [zcodeEndpoint.ts:228](../packages/shared/src/zcodeEndpoint.ts#L228) |
| `ZCODE_{TEST,PRODUCTION}_BASE_URL` | `DLMETA_{TEST,PRODUCTION}_BASE_URL` | [zcodeEndpoint.ts:221-222](../packages/shared/src/zcodeEndpoint.ts#L221-L222)、[desktopRuntimeEnv.ts:291](../packages/desktop/src/main/desktopRuntimeEnv.ts#L291) |
| `ZCODE_BUILTIN_PROVIDER_CONFIG_FILE` / `ZCODE_PERSONAL_PROVIDER_CONFIG_FILE` | `DLMETA_BUILTIN_PROVIDER_CONFIG_FILE` / `DLMETA_PERSONAL_PROVIDER_CONFIG_FILE` | [runtime-paths.ts:1-4](../packages/provider-node/src/runtime-paths.ts#L1-L4) |
| `ZCODE_OAUTH_ALLOW_INSECURE_HTTP` | `DLMETA_OAUTH_ALLOW_INSECURE_HTTP` | [oauthService.ts:821](../packages/services/src/oauth/oauthService.ts#L821)、[auth-login.ts:265](../apps/zcode-cli/packages/bootstrap/src/auth-login.ts#L265) |
| `ZCODE_DATA_DIR_NAME` / `ZCODE_DATA_BASE_DIR` / `ZCODE_DESKTOP_USER_DATA_DIR` | `DLMETA_DATA_DIR_NAME` / `DLMETA_DATA_BASE_DIR` / `DLMETA_DESKTOP_USER_DATA_DIR` | [dataDirName.ts:17-24](../packages/shared/src/dataDirName.ts#L17-L24) |

**保留上游原名、当前源码仍在读**（写 `DLMETA_` 前缀反而无效）：

| 变量 | 源码落点 |
| --- | --- |
| `ZCODE_ENV` | [zcodeEndpoint.ts:211-212](../packages/shared/src/zcodeEndpoint.ts#L211-L212) |
| `ZAI_OAUTH_ORIGIN`、`ZAI_BUSINESS_BASE_URL`、`ZAI_OAUTH_CLIENT_ID`（+scoped） | [zcodeEndpoint.ts:291-339](../packages/shared/src/zcodeEndpoint.ts#L291-L339)、[desktopRuntimeEnv.ts:327-329](../packages/desktop/src/main/desktopRuntimeEnv.ts#L327-L329) |
| `ZAI_OAUTH_ENABLED` / `BIGMODEL_OAUTH_ENABLED` | [zaiProviderConfig.ts:34](../packages/services/src/oauth/providers/zaiProviderConfig.ts#L34)、[bigmodelProviderConfig.ts:30](../packages/services/src/oauth/providers/bigmodelProviderConfig.ts#L30) |
| `ZAI_OAUTH_{AUTHORIZE,TOKEN,USERINFO}_URL`、`ZAI_BUSINESS_LOGIN_URL` | [zaiProviderConfig.ts:36-53](../packages/services/src/oauth/providers/zaiProviderConfig.ts#L36-L53) |
| `BIGMODEL_API_BASE_URL`（+scoped） | [zcodeEndpoint.ts:262-273](../packages/shared/src/zcodeEndpoint.ts#L262-L273) |
| `BIGMODEL_OAUTH_{APP_ID,APP_SECRET,TOKEN_URL,AUTHORIZE_URL,USERINFO_URL}` | [bigmodelProviderConfig.ts:35-43](../packages/services/src/oauth/providers/bigmodelProviderConfig.ts#L35-L43) |

例外别名：`ZCODE_BASE_URL` 业务代码不读，但 host 仍向子进程 env 注入该别名
（值 = fork 解析后的 origin），供官方插件 manifest 模板 `${ZCODE_BASE_URL}` 解析
（[desktopRuntimeEnv.ts:323-326](../packages/desktop/src/main/desktopRuntimeEnv.ts#L323-L326)）。

---

## 1. 地址清单

### 1.1 控制面 origin（账号 / 登录 / 计费 / 分享 / 远控 / 埋点跟随）

- 默认：`https://zcode.z.ai`（TEST 与 DEFAULT 同域，[zcodeEndpoint.ts:9-14](../packages/shared/src/zcodeEndpoint.ts#L9-L14)）。
- 运行期：`DLMETA_BASE_URL`（推荐，一次覆盖两档）。
- 打包期：`DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN`（B 档，§2/§3）。
- origin 确定后自动派生（[buildZCodeEndpointUrls:373-396](../packages/shared/src/zcodeEndpoint.ts#L373-L396)）：

| 派生地址 | 路径 |
| --- | --- |
| API 根 | `{origin}/api/v1` |
| 手机远控页 | `{origin}/remote/v3` 或 `v4`（App 版本门槛 3.4.0） |
| 远控中继 WS | `ws(s)://{host}/api/v1/remote/ws2` |
| 分享回调 | `{origin}/cn/share/callback` |
| zcode-plan OpenAI 兼容 | `{origin}/api/v1/zcode-plan` |
| zcode-plan Anthropic 兼容 | `{origin}/api/v1/zcode-plan/anthropic` |
| 套餐当前 / 余额 | `{origin}/api/v1/zcode-plan/billing/current`、`/balance` |

- **跟随重写规则**（[rewriteZCodeEndpointUrl:398-421](../packages/shared/src/zcodeEndpoint.ts#L398-L421)）：
  只有 origin 恰好等于「灼入默认值」的 URL 才重写到运行期 origin；
  `cdn-zcode.z.ai`、`chat.z.ai`、`api.z.ai`、`bigmodel.cn` **不跟**，须各自显式给值。
- 后端须按同名 path 实现（`/api/v1/oauth/cli/init` 等），只换域名不改路径。
- 局域网 http 联调需 `DLMETA_OAUTH_ALLOW_INSECURE_HTTP=1`（仅 dev/test；生产包绝不带）。

### 1.2 套餐升级 Webview（菜单「升级」）

- 地址：`{origin}/coding-plan?provider=zai|bigmodel&embedded=app&lang=…&theme=…`
  （[codingPlanEmbeddedWebview.ts:106-138](../packages/ui/src/settings/model-provider-section/codingPlanEmbeddedWebview.ts#L106-L138)）。
- origin 优先级（[:82-104](../packages/ui/src/settings/model-provider-section/codingPlanEmbeddedWebview.ts#L82-L104)）：
  `VITE_CODING_PLAN_WEBVIEW_ORIGIN`（须过可信域校验）
  → dev 且 `ZCODE_ENV=test` 时 `http://localhost:3000`
  → renderer 端点链（`VITE_ZCODE_ENDPOINT_ORIGIN` / `VITE_ZCODE_BASE_URL`，
  [rendererZCodeEndpoint.ts:24-25](../packages/ui/src/lib/rendererZCodeEndpoint.ts#L24-L25)）
  → 灼入默认 origin。
- 可信域白名单（[isTrustedCodingPlanWebviewOrigin:165-186](../packages/shared/src/zcodeEndpoint.ts#L165-L186)）：
  灼入默认值、TEST 域、`localhost:3000`；loopback 仅 e2e bridge 开启时放行。
  **灼入自定义 origin 后它自动受信**。
- 购买/支付在官网页内完成，本仓库不含；App 只注入 OAuth token、接收
  `notifyPurchaseComplete` 回传后刷新权益。

### 1.3 业务埋点上报

- 变量：`DLMETA_TELEMETRY_REPORT_ENDPOINT`（**B 档，`DLMETA_` 命名空间**，完整 URL；
  2026-11-21 由上游名 `ZCODE_TELEMETRY_REPORT_ENDPOINT` 改名）。
- 约定路径：`{控制面}/api/v1/event/report`；本 fork 后端已实现 log-only 接收壳
  （meta-fusionfinlab api 模块 `ClientEventController`，白名单匿名可达）。
- 所填 URL 的 origin 等于灼入默认值时，运行期自动跟随 origin 重写（§1.1 规则）。
- 置空 = 整体 no-op。客户端只认 HTTP 2xx，5xx 重试两次
  （[telemetryCore.ts:379-416](../packages/services/src/telemetry/telemetryCore.ts#L379-L416)）。

### 1.4 ARMS RUM 前端监控

- 变量：`DLMETA_ARMS_RUM_ENDPOINT`（**B 档，`DLMETA_` 命名空间**，2026-11-21 由上游名改名）。阿里云 RUM 专有协议，
  需阿里云控制台开通拿地址；**指不到自建后端**。置空 = SDK `enable:false`
  （[armsRumShared.ts:39-41](../packages/desktop/src/shared/armsRumShared.ts#L39-L41)）。

### 1.5 自更新开关（同文件非地址项）

- `DLMETA_AUTO_UPDATE`（B 档，`1/true/yes` 才开；2026-11-21 由 `ZCODE_AUTO_UPDATE` 改名）；未设 = 关闭，只能手动装新包。

### 1.6 Z.ai OAuth / 业务（保留上游名，A 档）

| 变量（非 scoped 优先） | 默认 | 用途 / 源码 |
| --- | --- | --- |
| `ZAI_OAUTH_ORIGIN`（+`ZAI_{TEST,PRODUCTION}_OAUTH_ORIGIN`） | `https://chat.z.ai` | 授权页 + userinfo；[zcodeEndpoint.ts:291-305](../packages/shared/src/zcodeEndpoint.ts#L291-L305) |
| `ZAI_BUSINESS_BASE_URL`（+scoped） | `https://api.z.ai` | 业务登录、用量/配额；[:307-321](../packages/shared/src/zcodeEndpoint.ts#L307-L321) |
| `ZAI_OAUTH_CLIENT_ID`（+scoped） | `client_P8X5CMWmlaRO9gyO-KSqtg` | 公开应用标识，换自己的；[:323-340](../packages/shared/src/zcodeEndpoint.ts#L323-L340) |
| `ZAI_OAUTH_ENABLED` | 开 | `false` 登录页隐藏；[zaiProviderConfig.ts:34](../packages/services/src/oauth/providers/zaiProviderConfig.ts#L34) |
| `ZAI_OAUTH_TOKEN_URL` | `{DLMETA_BASE_URL}/api/v1/oauth/token` | 路径定制；[zaiProviderConfig.ts:39](../packages/services/src/oauth/providers/zaiProviderConfig.ts#L39) |
| `ZAI_OAUTH_AUTHORIZE_URL` / `ZAI_OAUTH_USERINFO_URL` | `{ZAI_OAUTH_ORIGIN}/api/oauth/authorize`、`/userinfo` | [:36-53](../packages/services/src/oauth/providers/zaiProviderConfig.ts#L36-L53) |
| `ZAI_BUSINESS_LOGIN_URL` | `{ZAI_BUSINESS_BASE_URL}/api/auth/z/login` | [:42](../packages/services/src/oauth/providers/zaiProviderConfig.ts#L42) |

### 1.7 BigModel（保留上游名，A 档）

| 变量 | 默认 | 用途 / 源码 |
| --- | --- | --- |
| `BIGMODEL_API_BASE_URL`（+`BIGMODEL_{TEST,PRODUCTION}_API_BASE_URL`） | `https://bigmodel.cn` | OAuth、用量配额；[zcodeEndpoint.ts:262-273](../packages/shared/src/zcodeEndpoint.ts#L262-L273) |
| `BIGMODEL_OAUTH_ENABLED` | 开 | [bigmodelProviderConfig.ts:30](../packages/services/src/oauth/providers/bigmodelProviderConfig.ts#L30) |
| `BIGMODEL_OAUTH_APP_ID` / `APP_SECRET` | 上游应用 / 无 | **SECRET 是真凭据：只放 `.env.*.local`，绝不提交**；[:38-43](../packages/services/src/oauth/providers/bigmodelProviderConfig.ts#L38-L43) |
| `BIGMODEL_OAUTH_{TOKEN,AUTHORIZE,USERINFO}_URL` | 按 origin 拼 | [:35](../packages/services/src/oauth/providers/bigmodelProviderConfig.ts#L35) |

套餐管理页跟随 origin：`{BIGMODEL origin}/coding-plan/personal/overview`、`/coding-plan/team/plans`
（[zcodeEndpoint.ts:281-289](../packages/shared/src/zcodeEndpoint.ts#L281-L289)）。

### 1.8 MetaRouter 推理网关（`DLMETA_` 自家命名空间，A 档）

| 变量 | 默认 | 拼接规则 / 源码 |
| --- | --- | --- |
| `DLMETA_METAROUTER_BASE_URL` | `https://www.fusionfinlab.com/token-plan/v1` | `/v1` 写进值里，程序只拼 `chat/completions`；去尾 `/`；[zcode-builtin-release.ts:44-51](../packages/provider-node/src/zcode-builtin-release.ts#L44-L51) |
| `DLMETA_METAROUTER_MODELS_URL` | `{BASE_URL}/models` | 设了 = 完整地址原样用；[providerGatewayModelSync.ts:42](../packages/services/src/model-provider/providerGatewayModelSync.ts#L42) |
| `DLMETA_METAROUTER_API_KEY_URL` | `https://www.fusionfinlab.com/` | 发卡页，原样用；[zcode-builtin-release.ts:46-47](../packages/provider-node/src/zcode-builtin-release.ts#L46-L47) |

内置清单 JSON 里是占位符，解码时被上述 env 替换；打包后不设 env 回落代码内置默认
（与上表相同），无缺口。

### 1.9 登录页协议链接（renderer 构建期注入）

- `VITE_ZCODE_TERMS_URL` / `VITE_ZCODE_PRIVACY_URL`，留空回落
  `https://zcode.z.ai/terms` / `/privacy`
  （[WelcomeScreen.tsx:133-147](../packages/ui/src/WelcomeScreen.tsx#L133-L147)）。改完重启 dev / 重新构建。

### 1.10 远控中继 WS 覆盖

- Desktop：`DLMETA_WEB_REMOTE_CONTROL_RELAY_WS_URL`（A 档）覆盖，否则按 §1.1 派生
  （[main/index.ts:983](../packages/desktop/src/main/index.ts#L983)）。
- Web：`VITE_ZCODE_WEB_REMOTE_CONTROL_RELAY_WS_URL`，否则 `window.location.origin` 派生
  （[web/main.tsx:825](../packages/web/src/main.tsx#L825)）。

### 1.11 CDN 与运行资产

| 地址 | 档位 | 配置 / 源码 |
| --- | --- | --- |
| 远程 runtime CDN 根 | B（tsup define `__ZCODE_REMOTE_CDN_RELEASE_ROOTS__`） | `CDN_DOMAIN` + `OSS_PATH_PREFIX`（打包 env 或 `.env.production`）；[tsup.config.ts:83-99,214](../packages/desktop/tsup.config.ts#L83-L99) |
| SSH 远端运行资产下载 | A | `DLMETA_REMOTE_ASSET_CDN_BASE_URL`；[desktopRuntimeEnv.ts:274](../packages/desktop/src/main/desktopRuntimeEnv.ts#L274) |
| 分享回链 base | A | `DLMETA_CONVERSATION_SHARE_WEB_URL`（自动跟随 origin）；[conversationShareService.ts:744](../packages/services/src/conversation-share/conversationShareService.ts#L744) |
| 插件市场清单/图标/zip | **C** | `cdn-zcode.z.ai`，改代码 |

### 1.12 C 档硬编码（写了 env 也没用）

插件市场 CDN、Claude 官方插件源 github clone 地址、内置推理地址
（`config/provider/zcode-builtin.json` 的 `open.bigmodel.cn` / `api.z.ai` ×6）、
超算套餐 URL 重写两条规则、分享落地页 CTA、反馈表单/Discord（`config/default.json`）、
Gen-UI iframe 白名单。文档链接已收口到 `packages/biz-brand/src/index.ts` 的
`brandIdentity.productDocsUrl`（改一行，现值 `https://www.fusionfinlab.com/docs`）。

---

## 2. 打包期配置：三个读取入口

打包时不同构建入口读不同的东西，**互不相通**：

| 入口 | 读什么 | 用于 |
| --- | --- | --- |
| [build-time-config.mjs:36-52](../scripts/build-time-config.mjs#L36-L52) | 打包进程 env > `config/private/build-defaults.json` > 空 | B 档 4 键（§1.1 灼入、§1.3–1.5） |
| [tsup.config.ts:30-70](../packages/desktop/tsup.config.ts#L30-L70) `loadEnvFiles` | production 只读 `.env` + `.env.production`；dev 才读 `.env.development(.local)` | `ZCODE_ENV`、CDN 根等少数 define；**`DLMETA_BASE_URL` 读了也不灼入** |
| [vite.config.ts:172](../packages/desktop/vite.config.ts#L172) `loadEnv(mode)` | production 读 `.env.production(.local)` | `VITE_*` renderer 注入（协议链接、webview origin 覆盖等） |

### 2.1 `config/private/build-defaults.json`（推荐的持久化方式）

只认 4 个键，**纯字面量，无占位符展开**（写 `${VAR}` 会被当地址本身灼进去）：

```json
{
  "DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN": "http://127.0.0.1:18091",
  "DLMETA_TELEMETRY_REPORT_ENDPOINT": "http://127.0.0.1:18091/api/v1/event/report",
  "DLMETA_ARMS_RUM_ENDPOINT": "",
  "DLMETA_AUTO_UPDATE": ""
}
```

- 优先级：打包终端 env > 本文件 > 空；env 显式空串 = 主动关闭该项。
- 文件已 gitignore（`config/private/`），机器相关，不入库。
- 灼入自定义 origin 后，套餐 webview 自动信任它（§1.2），埋点 URL 同 origin 自动跟随。

### 2.2 打包命令临时覆盖

```bash
DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN=http://192.168.2.11:18091 \
DLMETA_TELEMETRY_REPORT_ENDPOINT=http://192.168.2.11:18091/api/v1/event/report \
pnpm <打包命令>
```

### 2.3 验证灼入是否成功

解包后 grep 编译产物 chunk（**不只 index.js**，main/host/renderer 分 chunk）：
应能看到字面地址字符串；看不到 = 没灼入，包回落 `https://zcode.z.ai`。

---

## 3. 坑位清单

1. **旧变量名已失效**：`ZCODE_BUILD_DEFAULT_ENDPOINT_ORIGIN`、`ZCODE_TELEMETRY_REPORT_ENDPOINT`、
   `ZCODE_ARMS_RUM_ENDPOINT`、`ZCODE_AUTO_UPDATE`、`ZCODE_WEB_REMOTE_CONTROL_RELAY_WS_URL`、
   `ZCODE_REMOTE_ASSET_CDN_BASE_URL`、`ZCODE_CONVERSATION_SHARE_WEB_URL`、
   `ZCODE_ENDPOINT_ORIGIN`、`ZCODE_{TEST,PRODUCTION}_BASE_URL`、
   `ZCODE_BUILTIN_PROVIDER_CONFIG_FILE`、`ZCODE_PERSONAL_PROVIDER_CONFIG_FILE`、
   `ZCODE_BASE_URL`（业务读取）、`ZCODE_OAUTH_ALLOW_INSECURE_HTTP`、数据目录三旧名不再读取（§0.1）。旧脚本静默失效 → 灼入变空。
2. **反向坑：保留上游名的变量写 `DLMETA_` 前缀也无效**（§0.1 第二表），如
   `DLMETA_ZAI_OAUTH_ORIGIN`、`DLMETA_BIGMODEL_API_BASE_URL` 都不存在。
3. **`.env.development.local` 不进包**：打包 production 分支根本不读它；dev 专用。
4. **`.env.production` 里写 `DLMETA_BASE_URL` 也无效**：tsup 读但不灼入；控制面灼入只认 §2 入口。
5. **renderer 只认 `VITE_` 前缀**：非 `VITE_` 变量进不了 `import.meta.env`。
6. **json 无变量展开**：要按机器变地址用打包 env 层，别在 json 写占位符。
7. **出正式包不要设 `ZCODE_E2E_KEEP_BUILD_CACHE=1`**：旧 dev 产物会进 `app.asar`，泄露未压缩 JS 与 sourcemap。
8. **B 档运行期改 env 无效**：装好的包要换地址只能重新打包（A 档变量运行期仍可盖过灼入默认）。
9. **生产包不带 `DLMETA_OAUTH_ALLOW_INSECURE_HTTP`**；http 控制面灼入仅用于验证包。

---

## 4. 本机当前实际配置（2026-11-21 复核）

| 配置源 | 当前内容 | 影响范围 |
| --- | --- | --- |
| `config/private/build-defaults.json` | `DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN=http://127.0.0.1:18091`；`DLMETA_TELEMETRY_REPORT_ENDPOINT=http://127.0.0.1:18091/api/v1/event/report`；ARMS/自更新未设 = 关 | 本机所有打包 |
| `.env.development.local` | `DLMETA_BASE_URL=http://192.168.2.11:18091`；`DLMETA_OAUTH_ALLOW_INSECURE_HTTP=1`；`DLMETA_METAROUTER_BASE_URL=https://www.fusionfinlab.com/token-plan/v1` | 仅 dev 运行 |
| `.env.development` | `DLMETA_TEST_BASE_URL=https://zcode.z.ai` + `ZAI_TEST_*` 上游默认 | dev 兜底底座 |
| `.env.production` | `DLMETA_PRODUCTION_BASE_URL=https://zcode.z.ai` + `ZAI_PRODUCTION_*` 上游默认 | 打包兜底底座 |
| 进程 / 系统 / 用户级 env | 无 `DLMETA_*` / `ZCODE_*` 端点变量 | — |

即：**dev 连 192.168.2.11 内网后端（并豁免 http 校验），打包装出来连 127.0.0.1 本机后端**；
两层独立，互不影响。

## 5. 速查：改了 X 要做什么

| 改了什么 | 生效动作 |
| --- | --- |
| `DLMETA_BASE_URL` / `ZAI_*` / `BIGMODEL_*` / `DLMETA_METAROUTER_*` | 重启 dev / 重启应用 |
| `VITE_ZCODE_TERMS_URL` / `PRIVACY_URL` / `VITE_CODING_PLAN_WEBVIEW_ORIGIN` | 重启 dev / 重新构建 |
| build-defaults.json 或打包 env（B 档） | 重新打包 + grep chunk 验证 |
| C 档硬编码 | 改代码 + 重新构建 |

## 6. 核对基准

本文变量名/默认值/优先级的判定全部来自当前检出源码，主要落点：
[zcodeEndpoint.ts](../packages/shared/src/zcodeEndpoint.ts)（origin 链与派生）、
[desktopRuntimeEnv.ts](../packages/desktop/src/main/desktopRuntimeEnv.ts)（dev env 装配与别名）、
[build-time-config.mjs](../scripts/build-time-config.mjs)（B 档 4 键）、
[tsup.config.ts](../packages/desktop/tsup.config.ts) / [vite.config.ts](../packages/desktop/vite.config.ts)（构建读取入口）、
[zaiProviderConfig.ts](../packages/services/src/oauth/providers/zaiProviderConfig.ts) /
[bigmodelProviderConfig.ts](../packages/services/src/oauth/providers/bigmodelProviderConfig.ts)（OAuth 族）、
[zcode-builtin-release.ts](../packages/provider-node/src/zcode-builtin-release.ts) /
[providerGatewayModelSync.ts](../packages/services/src/model-provider/providerGatewayModelSync.ts)（MetaRouter）、
[WelcomeScreen.tsx](../packages/ui/src/WelcomeScreen.tsx) /
[rendererZCodeEndpoint.ts](../packages/ui/src/lib/rendererZCodeEndpoint.ts) /
[codingPlanEmbeddedWebview.ts](../packages/ui/src/settings/model-provider-section/codingPlanEmbeddedWebview.ts)（renderer 注入）。
上游同步或改名后若与本文冲突，**以源码为准**并回改本文。