import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { checkI18nLocales } from "../check-i18n-locales.mjs";

const LOCALES = ["zh-CN", "en-US"];

async function fixture(t, { locales, sources, baseline }) {
  const root = await mkdtemp(join(tmpdir(), "i18n-locales-check-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const localesDir = join(root, "packages/ui/src/i18n/locales");
  for (const [name, keys] of Object.entries(locales ?? {})) {
    const path = join(localesDir, `${name}.ts`);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(
      path,
      keys.map(([id, text]) => `  ${JSON.stringify(id)}: ${JSON.stringify(text)},`).join("\n"),
    );
  }
  for (const [path, content] of Object.entries(sources ?? {})) {
    const fullPath = join(root, path);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, content);
  }
  if (baseline) {
    const baselinePath = join(root, "scripts/i18n-locales-baseline.json");
    await mkdir(dirname(baselinePath), { recursive: true });
    await writeFile(baselinePath, JSON.stringify({ entries: baseline }, null, 2));
  }
  return root;
}

const completeLocales = {
  "zh-CN": [
    ["common.loading", "加载中..."],
    ["settings.provider.title", "标题"],
  ],
  "en-US": [
    ["common.loading", "Loading..."],
    ["settings.provider.title", "Title"],
  ],
};

test("两个语言包齐全时通过", async (t) => {
  const root = await fixture(t, {
    locales: completeLocales,
    sources: {
      "packages/ui/src/settings/Provider.tsx":
        'export const x = () => intl.formatMessage({ id: "settings.provider.title" });\n',
    },
  });
  assert.match(await checkI18nLocales(root), /i18n key 完整/);
});

test("静态 id 只缺一个语言包时失败并点名语言包", async (t) => {
  const root = await fixture(t, {
    locales: {
      "zh-CN": [
        ["common.loading", "加载中..."],
        ["settings.provider.title", "标题"],
      ],
      "en-US": [["common.loading", "Loading..."]],
    },
    sources: {
      "packages/ui/src/settings/Provider.tsx":
        'export const x = () => intl.formatMessage({ id: "settings.provider.title" });\n',
    },
  });
  await assert.rejects(
    checkI18nLocales(root),
    /settings\.provider\.title\s+缺少于: en-US（未登记基线）/,
  );
});

test("三元 id 的两个分支分别校验，条件操作数不误报", async (t) => {
  const root = await fixture(t, {
    locales: completeLocales,
    sources: {
      "packages/ui/src/settings/Provider.tsx": [
        "export const x = (mode: string) =>",
        '  intl.formatMessage({ id: mode === "WEEK" ? "settings.provider.title" : "common.loading" });',
      ].join("\n"),
    },
  });
  assert.match(await checkI18nLocales(root), /i18n key 完整/);
});

test("模板 id 按前缀校验，前缀缺 key 失败", async (t) => {
  const root = await fixture(t, {
    locales: {
      "zh-CN": [
        ["common.loading", "加载中..."],
        ["settings.provider.status.open", "开启"],
      ],
      "en-US": [
        ["common.loading", "Loading..."],
        ["settings.provider.status.open", "Open"],
      ],
    },
    sources: {
      "packages/ui/src/settings/Provider.tsx": [
        "export const x = (status: string) =>",
        "  intl.formatMessage({ id: `settings.provider.status.${status}` });",
      ].join("\n"),
    },
  });
  assert.match(await checkI18nLocales(root), /i18n key 完整/);

  const broken = await fixture(t, {
    locales: {
      "zh-CN": [["common.loading", "加载中..."]],
      "en-US": [["common.loading", "Loading..."]],
    },
    sources: {
      "packages/ui/src/settings/Provider.tsx": [
        "export const x = (status: string) =>",
        "  intl.formatMessage({ id: `settings.provider.status.${status}` });",
      ].join("\n"),
    },
  });
  await assert.rejects(checkI18nLocales(broken), /settings\.provider\.status\.\*\s+缺少于/);
});

test("登记基线后通过，基线补齐后要求删除条目", async (t) => {
  const laggingLocales = {
    "zh-CN": [
      ["common.loading", "加载中..."],
      ["settings.provider.title", "标题"],
    ],
    "en-US": [
      ["common.loading", "Loading..."],
      ["settings.provider.title", "Title"],
    ],
    "ja-JP": [["common.loading", "読み込み中..."]],
  };
  const sources = {
    "packages/ui/src/settings/Provider.tsx":
      'export const x = () => intl.formatMessage({ id: "settings.provider.title" });\n',
  };
  const baselined = await fixture(t, {
    locales: laggingLocales,
    sources,
    baseline: { "settings.provider.title": ["ja-JP"] },
  });
  assert.match(await checkI18nLocales(baselined), /i18n key 完整/);

  const fixed = await fixture(t, {
    locales: {
      ...laggingLocales,
      "ja-JP": [
        ["common.loading", "読み込み中..."],
        ["settings.provider.title", "タイトル"],
      ],
    },
    sources,
    baseline: { "settings.provider.title": ["ja-JP"] },
  });
  await assert.rejects(
    checkI18nLocales(fixed),
    /基线条目已补齐或引用已删除，请从 scripts\/i18n-locales-baseline\.json 删除/,
  );
});

test("三元条件里的枚举操作数不误报，分支值照常校验", async (t) => {
  const root = await fixture(t, {
    locales: completeLocales,
    sources: {
      "packages/ui/src/settings/Provider.tsx": [
        "export const label = (capability: string) =>",
        "  intl.formatMessage(",
        "    {",
        "      id:",
        '        capability === "grants.grant"',
        '          ? "settings.provider.title"',
        '          : capability === "grants.revoke"',
        '            ? "common.loading"',
        '            : "settings.provider.title",',
        "    },",
        "  );",
      ].join("\n"),
    },
  });
  assert.match(await checkI18nLocales(root), /i18n key 完整/);

  const missing = await fixture(t, {
    locales: {
      "zh-CN": [["common.loading", "加载中..."]],
      "en-US": [["common.loading", "Loading..."]],
    },
    sources: {
      "packages/ui/src/settings/Provider.tsx":
        'export const x = () => intl.formatMessage({ id: "fresh.namespace.title" });\n',
    },
  });
  await assert.rejects(checkI18nLocales(missing), /fresh\.namespace\.title\s+缺少于/);
});

test("两段式 key 的命名空间也能对上", async (t) => {
  const root = await fixture(t, {
    locales: {
      "zh-CN": [
        ["common.loading", "加载中..."],
        ["share.ttlLabel", "有效期"],
      ],
      "en-US": [["common.loading", "Loading..."]],
    },
    sources: {
      "packages/ui/src/settings/Provider.tsx":
        'export const x = () => intl.formatMessage({ id: "share.ttlLabel" });\n',
    },
  });
  await assert.rejects(checkI18nLocales(root), /share\.ttlLabel\s+缺少于: en-US/);
});

test("语言包目录自身的 key 字面量不算引用", async (t) => {
  const root = await fixture(t, {
    locales: {
      ...completeLocales,
      // 语言包里登记一个从未被引用的 key，不应被要求反向存在于其他语言包之外的东西。
      "zh-CN": [
        ["common.loading", "加载中..."],
        ["settings.provider.title", "标题"],
        ["settings.provider.unused", "未使用"],
      ],
      "en-US": [
        ["common.loading", "Loading..."],
        ["settings.provider.title", "Title"],
      ],
    },
    sources: {
      "packages/ui/src/settings/Provider.tsx":
        'export const x = () => intl.formatMessage({ id: "settings.provider.title" });\n',
    },
  });
  assert.match(await checkI18nLocales(root), /i18n key 完整/);
});

test("默认推送入口必经 i18n 检查", async () => {
  const pkg = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8"));
  assert.match(pkg.scripts["verify:pre-push"], /&& pnpm run i18n:check &&/);
  assert.equal(pkg.scripts["i18n:check"], "node scripts/check-i18n-locales.mjs");
});
