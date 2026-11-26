export interface DefaultPluginMarketplace {
  id: string;
  source: string;
  name: string;
  description: string;
  pluginCount: number;
  lastUpdated?: string;
}

export const ZCODE_OFFICIAL_PLUGIN_MARKETPLACE_ID = "zcode-plugins-official";

// 构建期灼入的品牌市场源（scripts/build-time-config.mjs）；未灼入的 bundle 里该标识不存在，
// typeof 守卫回落上游 CDN，与 zcodeEndpoint.ts 的 __ZCODE_DEFAULT_ENDPOINT_ORIGIN__ 同模式。
declare const __ZCODE_PLUGIN_MARKETPLACE_URL__: string;

/**
 * Claude Code 官方市场（GitHub git 源）。它不是 ZCode 的强依赖：GitHub 不可达时刷新必然失败，
 * 该失败不应作为错误提示打扰用户，UI 侧按此 id 静默处理其刷新失败（任何原因）。
 */
export const CLAUDE_OFFICIAL_PLUGIN_MARKETPLACE_ID = "claude-plugins-official";

/** Settings 三类资源发现共用；Bootstrap 单测与官方 definition 的 defaultEnabled 机械对照。 */
export const DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS: ReadonlySet<string> = new Set([
  "browser-use@zcode-plugins-official",
  "image-search@zcode-plugins-official",
  "documents@zcode-plugins-official",
  "pdf@zcode-plugins-official",
  "presentations@zcode-plugins-official",
  "spreadsheets@zcode-plugins-official",
  // node_repl 宿主：不进市场、不对用户露出，也不贡献任何 skill/command/subagent，但必须
  // 始终可用 —— node_repl 的注册门禁是「Browser Use 或 Computer Use 任一启用」，宿主自己
  // 不参与那个判断。Browser Use 默认开着，宿主若默认关就等于它上来就没有宿主。
  "node-repl-host@zcode-plugins-official",
  "skill-creator@zcode-plugins-official",
  "plugin-creator@zcode-plugins-official",
  "zcode-guide@zcode-plugins-official",
  // zcode-site（ZCode Sites 云端托管）二开版默认关闭：部署目标绑上游 z.ai 云，
  // 对融智坊客户是噪音入口；定义条目保留，用户仍可在插件页手动启用。
  // 电脑控制和交互视图默认关闭，故 computer-use、visualize 不在此名单内。
  // 该集合必须与 official-plugin-definitions.ts 里标了 defaultEnabled 的插件逐一对应，
  // bootstrap 的「Settings 默认启用集合与 CLI 的官方插件声明一致」单测机械对照两者。
]);

export const DEFAULT_PLUGIN_MARKETPLACES: DefaultPluginMarketplace[] = [
  {
    // ZCode 官方唯一市场：本地 seed 分片与 CDN 分片在 Agent storage 内合并。
    // CDN manifest 的 name 必须与该 canonical id 一致。
    // 市场源走 B 档 define：品牌版构建期用 DLMETA_BUILD_PLUGIN_MARKETPLACE_URL 灼入融智坊
    // 管理端的完整 manifest URL（含路径），灼入由 scripts/build-time-config.mjs 完成；
    // 未灼入（dev/web/CLI/测试）回落上游官方 CDN，与 DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN 同口径。
    // marketplace id 保持 zcode-plugins-official 不改名：内置插件 id、默认启用名单、退役名单
    // 都以 `@zcode-plugins-official` 为后缀，改名是全仓爆炸半径，换源只需要换 source。
    id: ZCODE_OFFICIAL_PLUGIN_MARKETPLACE_ID,
    source:
      typeof __ZCODE_PLUGIN_MARKETPLACE_URL__ !== "undefined" &&
      __ZCODE_PLUGIN_MARKETPLACE_URL__.trim()
        ? __ZCODE_PLUGIN_MARKETPLACE_URL__.trim()
        : "https://cdn-zcode.z.ai/zcode/official-plugin/marketplace.json",
    name: ZCODE_OFFICIAL_PLUGIN_MARKETPLACE_ID,
    description: "Official ZCode plugins marketplace: built-in and community plugins for ZCode.",
    pluginCount: 0,
  },
  {
    id: CLAUDE_OFFICIAL_PLUGIN_MARKETPLACE_ID,
    source: "anthropics/claude-plugins-official",
    name: CLAUDE_OFFICIAL_PLUGIN_MARKETPLACE_ID,
    description:
      "Directory of popular Claude Code extensions including development tools, productivity plugins, and MCP integrations",
    // 只内置官方 catalog 来源，不把远端 manifest 快照打包进仓库；首次刷新前数量未知。
    pluginCount: 0,
  },
];

// 商店「公开」分段只有一个 ZCode 官方市场 id，内置与 CDN 不再拆分身份。
export const PUBLIC_STORE_MARKETPLACE_IDS = [ZCODE_OFFICIAL_PLUGIN_MARKETPLACE_ID] as const;

export function isPublicStoreMarketplaceId(id: string): boolean {
  return (PUBLIC_STORE_MARKETPLACE_IDS as readonly string[]).includes(id);
}
