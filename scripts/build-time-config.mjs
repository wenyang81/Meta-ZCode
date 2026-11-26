import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

/**
 * 桌面构建期可选能力的唯一解析入口：ARMS RUM 上报、事件上报、自动更新、默认控制面覆盖。
 * 优先级：构建进程环境变量 > config/private/build-defaults.json（仅内部仓库存在）> 关闭。
 * 规则见 docs/desktop/build-time-optional-capabilities.md。
 */
export const PRIVATE_BUILD_DEFAULTS_PATH = resolve(
  import.meta.dirname,
  "../config/private/build-defaults.json",
);

const ENABLED_VALUES = new Set(["1", "true", "yes"]);

async function readPrivateDefaults(path) {
  try {
    const parsed = JSON.parse(await readFile(path, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`构建期私有默认配置必须是 JSON 对象：${path}`);
    }
    return parsed;
  } catch (error) {
    if (error?.code === "ENOENT") return {};
    throw error;
  }
}

function pickValue(env, defaults, key) {
  // 环境变量显式设置（包括空字符串）时优先，空字符串表示关闭该项能力
  if (typeof env[key] === "string") return env[key].trim();
  const value = defaults[key];
  return typeof value === "string" ? value.trim() : "";
}

export async function resolveBuildTimeConfig(
  env = process.env,
  { defaultsPath = PRIVATE_BUILD_DEFAULTS_PATH } = {},
) {
  const defaults = await readPrivateDefaults(defaultsPath);
  return {
    // 2026-11-21 T1/T2 收口 DLMETA_ 命名空间：上游同名键不再读（与 DLMETA_BASE_URL 同口径）。
    armsRumEndpoint: pickValue(env, defaults, "DLMETA_ARMS_RUM_ENDPOINT"),
    // 2026-11-21 收口 DLMETA_ 命名空间：上游同名键不再读（与 DLMETA_BASE_URL 同口径）。
    telemetryReportEndpoint: pickValue(env, defaults, "DLMETA_TELEMETRY_REPORT_ENDPOINT"),
    autoUpdateEnabled: ENABLED_VALUES.has(
      pickValue(env, defaults, "DLMETA_AUTO_UPDATE").toLowerCase(),
    ),
    // 空 = 不灼入，源码回落上游默认控制面；验证包用它把默认 origin 烤成本机/内网地址。
    // 二开自有命名空间 DLMETA_*，与上游 ZCode 共存的机器互不影响（上游不读 DLMETA_ 前缀）。
    buildDefaultEndpointOrigin: pickValue(env, defaults, "DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN"),
    // 空 = 不灼入，插件市场源回落上游官方 CDN；灼入后品牌版默认市场指向融智坊管理端。
    // 值是完整 manifest URL（含路径），管理端自行决定服务路径。
    pluginMarketplaceUrl: pickValue(env, defaults, "DLMETA_BUILD_PLUGIN_MARKETPLACE_URL"),
  };
}

export function createBuildTimeConfigDefines(config) {
  return {
    __ZCODE_ARMS_RUM_ENDPOINT__: JSON.stringify(config.armsRumEndpoint),
    __ZCODE_TELEMETRY_REPORT_ENDPOINT__: JSON.stringify(config.telemetryReportEndpoint),
    __ZCODE_AUTO_UPDATE_ENABLED__: JSON.stringify(config.autoUpdateEnabled),
    __ZCODE_DEFAULT_ENDPOINT_ORIGIN__: JSON.stringify(config.buildDefaultEndpointOrigin),
    __ZCODE_PLUGIN_MARKETPLACE_URL__: JSON.stringify(config.pluginMarketplaceUrl),
  };
}
