import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { createBuildTimeConfigDefines, resolveBuildTimeConfig } from "../build-time-config.mjs";

const dir = await mkdtemp(join(tmpdir(), "zcode-build-time-config-"));
after(() => rm(dir, { recursive: true, force: true }));

async function writeDefaults(name, content) {
  const path = join(dir, name);
  await writeFile(path, typeof content === "string" ? content : JSON.stringify(content));
  return path;
}

test("没有私有默认配置也没有环境变量时所有能力都关闭", async () => {
  const config = await resolveBuildTimeConfig({}, { defaultsPath: join(dir, "missing.json") });
  assert.deepEqual(config, {
    armsRumEndpoint: "",
    telemetryReportEndpoint: "",
    autoUpdateEnabled: false,
    buildDefaultEndpointOrigin: "",
    pluginMarketplaceUrl: "",
  });
});

test("私有默认配置启用全部能力", async () => {
  const defaultsPath = await writeDefaults("defaults.json", {
    DLMETA_ARMS_RUM_ENDPOINT: " https://rum.example.com/x ",
    DLMETA_TELEMETRY_REPORT_ENDPOINT: "https://report.example.com/event",
    DLMETA_AUTO_UPDATE: "1",
    DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN: " http://127.0.0.1:18091 ",
    DLMETA_BUILD_PLUGIN_MARKETPLACE_URL: " http://127.0.0.1:18091/api/v1/plugin-market/marketplace.json ",
  });
  assert.deepEqual(await resolveBuildTimeConfig({}, { defaultsPath }), {
    armsRumEndpoint: "https://rum.example.com/x",
    telemetryReportEndpoint: "https://report.example.com/event",
    autoUpdateEnabled: true,
    buildDefaultEndpointOrigin: "http://127.0.0.1:18091",
    pluginMarketplaceUrl: "http://127.0.0.1:18091/api/v1/plugin-market/marketplace.json",
  });
});

test("环境变量优先于私有默认配置，显式空字符串关闭单项能力", async () => {
  const defaultsPath = await writeDefaults("override.json", {
    DLMETA_ARMS_RUM_ENDPOINT: "https://rum.example.com/x",
    DLMETA_TELEMETRY_REPORT_ENDPOINT: "https://report.example.com/event",
    DLMETA_AUTO_UPDATE: "true",
    DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN: "http://127.0.0.1:18091",
    DLMETA_BUILD_PLUGIN_MARKETPLACE_URL: "http://127.0.0.1:18091/api/v1/plugin-market/marketplace.json",
  });
  const config = await resolveBuildTimeConfig(
    {
      DLMETA_ARMS_RUM_ENDPOINT: "",
      DLMETA_TELEMETRY_REPORT_ENDPOINT: "https://other.example.com/event",
      DLMETA_AUTO_UPDATE: "0",
      DLMETA_BUILD_DEFAULT_ENDPOINT_ORIGIN: "",
      DLMETA_BUILD_PLUGIN_MARKETPLACE_URL: "",
    },
    { defaultsPath },
  );
  assert.deepEqual(config, {
    armsRumEndpoint: "",
    telemetryReportEndpoint: "https://other.example.com/event",
    autoUpdateEnabled: false,
    buildDefaultEndpointOrigin: "",
    pluginMarketplaceUrl: "",
  });
});

test("私有默认配置格式错误时直接报错，不静默关闭", async () => {
  const defaultsPath = await writeDefaults("broken.json", "[1]");
  await assert.rejects(resolveBuildTimeConfig({}, { defaultsPath }), /必须是 JSON 对象/);
});

test("define 以 JSON 字面量注入", () => {
  assert.deepEqual(
    createBuildTimeConfigDefines({
      armsRumEndpoint: "https://rum.example.com/x",
      telemetryReportEndpoint: "",
      autoUpdateEnabled: true,
      buildDefaultEndpointOrigin: "http://127.0.0.1:18091",
      pluginMarketplaceUrl: "http://127.0.0.1:18091/api/v1/plugin-market/marketplace.json",
    }),
    {
      __ZCODE_ARMS_RUM_ENDPOINT__: '"https://rum.example.com/x"',
      __ZCODE_TELEMETRY_REPORT_ENDPOINT__: '""',
      __ZCODE_AUTO_UPDATE_ENABLED__: "true",
      __ZCODE_DEFAULT_ENDPOINT_ORIGIN__: '"http://127.0.0.1:18091"',
      __ZCODE_PLUGIN_MARKETPLACE_URL__:
        '"http://127.0.0.1:18091/api/v1/plugin-market/marketplace.json"',
    },
  );
});
