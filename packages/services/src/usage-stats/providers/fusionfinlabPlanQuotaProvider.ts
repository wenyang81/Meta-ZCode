import type {
  ApiClient,
  CodingPlanModelData,
  CodingPlanModelSummary,
  CodingPlanUsageGranularity,
  CodingPlanUsageRange,
  CodingPlanUsageSnapshot,
  UsageEntitlementSnapshot,
  UsageEntitlementSubscriptionDetail,
  UsageQuotaLimit,
  UsageQuotaSnapshot,
  ZCodeJwtTokenResolver,
} from "@zcode/shared";
import {
  METAROUTER_PLAN_PROVIDER_ID,
  resolveOptionalZCodeAuthorization,
} from "@zcode/shared";
import {
  buildCodingPlanActivityHeatmap,
  type BigModelCreditUsageActivitySeriesPayload,
} from "./bigmodelUsageMonitorMapper.js";
import { buildZCodeApiUrlFromEnv } from "../../oauth/providers/configUtils.js";

/**
 * 融智坊自有套餐（MetaRouter 网关）的权益与用量 provider。
 *
 * 设计依据 docs/fusionfinlab-plan-usage.md（v2，消费现有接口，后端零新增）：
 * - 额度快照 = GET /api/v1/orders/my-subscriptions + GET /api/v1/orders/my/usage-summary
 *   （meta-funsionfinlab-api OrderController.java:161/175），客户端合并映射为
 *   UsageEntitlementSnapshot；
 * - 用量明细 = GET /api/v1/orders/credentials/{id}/usage-detail（OrderController.java:235，
 *   窗口封顶 31 天），逐凭证并发拉取后按日合并为 CodingPlanUsageSnapshot；
 * - 鉴权用融智坊 OAuth JWT（credentialService 的 zcodejwttoken，与 OAuth CLI 登录同一份），
 *   模型调用仍走 MetaRouter API Key，两条凭据链分离；
 * - 额度模型按 token 总量：无时间窗口、无重置时间，唯一额度卡 type=TOKENS_LIMIT/unit=0
 *   （unit 0 不与 3=五小时窗/6=每周/5+1=月度工具撞车）；
 * - 服务端包装 ServiceResponse{code,message,data}，code=0 成功、401 未认证；
 *   JWT 过期按 not_authenticated 静默降级，不得触发全局退出（authFailurePolicy=caller-handled）。
 */

/** 融智坊套餐在 UI 来源列表里的展示名（多个人来源并存的 tab 标签兜底）。 */
export const FUSIONFINLAB_PLAN_SOURCE_LABEL = "融智坊 - Coding Plan";

/** token_volume 额度行在共库 rt_api_key_billing 以「百万 token」计，展示层统一换算成 token。 */
const MILLION = 1_000_000;

/** 融智坊总量额度卡的 type/unit 约定；unit=0 表示无时间窗口的总量包。 */
const FUSIONFINLAB_TOTAL_LIMIT_TYPE = "TOKENS_LIMIT";
const FUSIONFINLAB_TOTAL_LIMIT_UNIT = 0;

/** usage-summary 请求失败不阻断（partial 语义），订阅行是权益判定的事实来源，失败按不可用处理。 */
const USAGE_SUMMARY_TIMEOUT_MS = 15_000;

interface ServiceEnvelope<T> {
  code?: number;
  msg?: unknown;
  message?: unknown;
  data?: T;
}

interface MySubscriptionRecord {
  credentialId?: unknown;
  productId?: unknown;
  productName?: unknown;
  skuName?: unknown;
  planLevel?: unknown;
  currentExpireTime?: unknown;
  finalExpireTime?: unknown;
  expireStatus?: unknown;
  executeStatus?: unknown;
  createdAt?: unknown;
}

interface MyUsageSummaryRecord {
  validKeyCount?: unknown;
  monthTokens?: unknown;
  partial?: unknown;
  keys?: unknown;
}

interface KeyUsageRecord {
  credentialId?: unknown;
  billingMode?: unknown;
  usedTokens?: unknown;
  quotaTokens?: unknown;
  quotaState?: unknown;
}

interface UsageDetailRecord {
  credentialId?: unknown;
  dateFrom?: unknown;
  dateTo?: unknown;
  totalTokens?: unknown;
  days?: unknown;
  dailyModels?: unknown;
  models?: unknown;
}

interface DayRecord {
  date?: unknown;
  tokens?: unknown;
  requests?: unknown;
}

interface DailyModelRecord {
  date?: unknown;
  model?: unknown;
  tokens?: unknown;
  promptTokens?: unknown;
  completionTokens?: unknown;
  requests?: unknown;
}

export interface FusionFinLabPlanQuotaProviderOptions {
  apiClient: ApiClient;
  /** 融智坊 OAuth JWT（zcodejwttoken），与 OAuth CLI 登录同一份凭据。 */
  resolveZcodeJwtToken?: ZCodeJwtTokenResolver;
  env?: NodeJS.ProcessEnv;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function readArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** LocalDateTime 可能序列化为 "yyyy-MM-ddTHH:mm:ss" 或 "yyyy-MM-dd HH:mm:ss"，统一转展示串。 */
function normalizeDateTimeText(value: unknown): string | null {
  const text = readString(value);
  if (!text) return null;
  return text.replace("T", " ");
}

function dateKeyOf(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shiftDateKey(base: Date, offsetDays: number): string {
  return dateKeyOf(new Date(base.getTime() + offsetDays * 86_400_000));
}

function resolveRangeWindow(range: CodingPlanUsageRange): { startDate: string; endDate: string } {
  const now = new Date();
  switch (range) {
    case "today":
      return { startDate: dateKeyOf(now), endDate: dateKeyOf(now) };
    case "7d":
      return { startDate: shiftDateKey(now, -6), endDate: dateKeyOf(now) };
    case "30d":
      return { startDate: shiftDateKey(now, -29), endDate: dateKeyOf(now) };
    default:
      // custom 由 customStart/End 解析后传入，这里兜底为当天。
      return { startDate: dateKeyOf(now), endDate: dateKeyOf(now) };
  }
}

/** range 覆盖的自然日序列（含首尾），供 xTime 连续补齐，趋势图不缺列。 */
function enumerateDateKeys(startDate: string, endDate: string): string[] {
  const keys: string[] = [];
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const endMs = Date.parse(`${endDate}T00:00:00Z`);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return keys;
  }
  for (let ms = startMs; ms <= endMs && keys.length <= 62; ms += 86_400_000) {
    keys.push(new Date(ms).toISOString().slice(0, 10));
  }
  return keys;
}

export class FusionFinLabPlanQuotaProvider {
  private readonly apiClient: ApiClient;
  private readonly resolveZcodeJwtToken?: ZCodeJwtTokenResolver;
  private readonly env: NodeJS.ProcessEnv;

  constructor(options: FusionFinLabPlanQuotaProviderOptions) {
    this.apiClient = options.apiClient;
    this.resolveZcodeJwtToken = options.resolveZcodeJwtToken;
    this.env = options.env ?? process.env;
  }

  private buildUrl(path: string): string {
    return buildZCodeApiUrlFromEnv(this.env, path);
  }

  /**
   * 服务端 ServiceResponse 包装统一解包。HTTP 401 / code 401 → not_authenticated；
   * 其余非零 code 抛错，由上层快照归一成 unavailable。
   */
  private async fetchEnvelope<T>(path: string): Promise<T | null> {
    const authorization = await resolveOptionalZCodeAuthorization(this.resolveZcodeJwtToken);
    if (!authorization) {
      throw new FusionFinLabPlanAuthError("fusionfinlab_plan_not_authenticated");
    }
    const response = await this.apiClient.request(this.buildUrl(path), {
      method: "GET",
      headers: { Authorization: authorization },
      credentials: "omit",
      redirect: "error",
      // JWT 过期是正常状态（静默退回空态），绝不能触发全局退出。
      authFailurePolicy: "caller-handled",
      timeoutMs: USAGE_SUMMARY_TIMEOUT_MS,
    });
    if (response.status === 401) {
      throw new FusionFinLabPlanAuthError("fusionfinlab_plan_not_authenticated");
    }
    if (!response.ok) {
      throw new Error(`fusionfinlab_plan_http_${response.status}:${path}`);
    }
    const envelope = (await response.json()) as ServiceEnvelope<T>;
    if (envelope.code !== 0) {
      if (envelope.code === 401) {
        throw new FusionFinLabPlanAuthError("fusionfinlab_plan_not_authenticated");
      }
      throw new Error(`fusionfinlab_plan_code_${envelope.code}:${path}`);
    }
    return envelope.data ?? null;
  }

  private async fetchMySubscriptions(): Promise<MySubscriptionRecord[]> {
    const data = await this.fetchEnvelope<unknown>("/api/v1/orders/my-subscriptions");
    return readArray(data).filter(isRecord) as MySubscriptionRecord[];
  }

  private async fetchUsageSummary(): Promise<MyUsageSummaryRecord | null> {
    const data = await this.fetchEnvelope<unknown>("/api/v1/orders/my/usage-summary");
    return isRecord(data) ? (data as MyUsageSummaryRecord) : null;
  }

  private async fetchUsageDetail(
    credentialId: string,
    startDate: string,
    endDate: string,
  ): Promise<UsageDetailRecord | null> {
    const query = new URLSearchParams({ dateFrom: startDate, dateTo: endDate });
    const data = await this.fetchEnvelope<unknown>(
      `/api/v1/orders/credentials/${encodeURIComponent(credentialId)}/usage-detail?${query.toString()}`,
    );
    return isRecord(data) ? (data as UsageDetailRecord) : null;
  }

  private baseSnapshot(params: {
    authenticated: boolean;
    unavailableReason?: UsageEntitlementSnapshot["unavailableReason"];
  }): UsageEntitlementSnapshot {
    return {
      generatedAt: Date.now(),
      serverTime: Date.now(),
      authenticated: params.authenticated,
      ...(params.unavailableReason ? { unavailableReason: params.unavailableReason } : {}),
      provider: { id: METAROUTER_PLAN_PROVIDER_ID, name: "融智坊" },
      remaining: null,
      subscription: null,
      quota: null,
      mcpQuota: null,
    };
  }

  private isActiveSubscription(subscription: MySubscriptionRecord): boolean {
    return (
      readString(subscription.expireStatus) === "ACTIVE" &&
      readString(subscription.executeStatus) === "SUCCESS"
    );
  }

  async getEntitlementSnapshot(): Promise<UsageEntitlementSnapshot> {
    let subscriptions: MySubscriptionRecord[];
    let usageSummary: MyUsageSummaryRecord | null;
    try {
      // 订阅与用量彼此独立，任一失败都不该吞掉另一份事实；订阅是权益判定来源，
      // summary 失败只损失额度行（partial 角标语义）。
      [subscriptions, usageSummary] = await Promise.all([
        this.fetchMySubscriptions(),
        this.fetchUsageSummary().catch(() => null),
      ]);
    } catch (error) {
      if (error instanceof FusionFinLabPlanAuthError) {
        return this.baseSnapshot({ authenticated: false, unavailableReason: "not_authenticated" });
      }
      return this.baseSnapshot({ authenticated: true, unavailableReason: "unavailable" });
    }

    const activeSubscriptions = subscriptions.filter((item) => this.isActiveSubscription(item));
    if (subscriptions.length === 0 || activeSubscriptions.length === 0) {
      return this.baseSnapshot({ authenticated: true, unavailableReason: "no_plan" });
    }

    // 多席位 = 多份额度，真实总量是全部有效凭证的合计；只聚合 token_volume 行，
    // prepaid/subscription 行的余额口径（元）不能混进 token 卡。
    let totalTokens = 0;
    let usedTokens = 0;
    let partial = readBoolean(usageSummary?.partial);
    for (const key of readArray(usageSummary?.keys)) {
      if (!isRecord(key)) continue;
      const row = key as KeyUsageRecord;
      if (readString(row.billingMode) !== "token_volume") continue;
      const quotaMillion = readNumber(row.quotaTokens);
      const usedMillion = readNumber(row.usedTokens);
      if (quotaMillion == null || usedMillion == null) {
        partial = true;
        continue;
      }
      totalTokens += quotaMillion * MILLION;
      usedTokens += usedMillion * MILLION;
    }
    if (totalTokens <= 0 && readNumber(usageSummary?.validKeyCount) === 0) {
      // 有订阅行但没有任何有效 key：履约未完成或已到期，按 no_plan 退回。
      return this.baseSnapshot({ authenticated: true, unavailableReason: "no_plan" });
    }

    const remainingTokens = Math.max(0, totalTokens - usedTokens);
    const usedPercentage = totalTokens > 0 ? (usedTokens / totalTokens) * 100 : 0;
    const totalLimit: UsageQuotaLimit = {
      type: FUSIONFINLAB_TOTAL_LIMIT_TYPE,
      unit: FUSIONFINLAB_TOTAL_LIMIT_UNIT,
      number: Math.round(totalTokens),
      usage: Math.round(usedTokens),
      remaining: Math.round(remainingTokens),
      // quota 口径 percentage = 已使用占比，UI 侧统一反转成剩余（codingPlanQuotaPresentation）。
      percentage: Math.min(100, Math.max(0, usedPercentage)),
      usageDetails: [],
    };
    const quota: UsageQuotaSnapshot = {
      level: readString(activeSubscriptions[0]?.planLevel),
      limits: [totalLimit],
    };

    const details: UsageEntitlementSubscriptionDetail[] = activeSubscriptions.map((item) => ({
      productId: readString(item.productId) ?? "",
      productName:
        [readString(item.productName), readString(item.skuName)].filter(Boolean).join(" · ") ||
        readString(item.productName) ||
        "融智坊套餐",
      purchaseTime: normalizeDateTimeText(item.createdAt),
      beginTime: null,
      expireTime: normalizeDateTimeText(item.finalExpireTime ?? item.currentExpireTime),
    }));

    return {
      ...this.baseSnapshot({ authenticated: true }),
      partial,
      context: {
        scope: "personal",
        displayName: details[0]?.productName ?? null,
        productId: readString(activeSubscriptions[0]?.productId),
      },
      remaining: {
        count: Math.round(remainingTokens),
        isShow: true,
        percentage: Math.min(100, Math.max(0, 100 - usedPercentage)),
        nextResetTime: null,
      },
      subscription: {
        identityType: "unknown",
        identityMasked: null,
        details,
      },
      quota,
      mcpQuota: null,
    };
  }

  async getCodingPlanUsageSnapshot(params: {
    range: CodingPlanUsageRange;
    customStartDate?: string | null;
    customEndDate?: string | null;
    timeZone?: string;
  }): Promise<CodingPlanUsageSnapshot> {
    const now = Date.now();
    const fallbackWindow = resolveRangeWindow(params.range);
    const startDate =
      params.range === "custom" && params.customStartDate
        ? params.customStartDate
        : fallbackWindow.startDate;
    const endDate =
      params.range === "custom" && params.customEndDate
        ? params.customEndDate
        : fallbackWindow.endDate;
    const range = params.range === "custom" ? "30d" : params.range;

    let subscriptions: MySubscriptionRecord[];
    try {
      subscriptions = await this.fetchMySubscriptions();
    } catch (error) {
      if (error instanceof FusionFinLabPlanAuthError) {
        throw error;
      }
      throw new Error(`fusionfinlab_usage_unavailable:${String(error)}`);
    }
    const credentialIds = subscriptions
      .filter((item) => this.isActiveSubscription(item))
      .map((item) => readString(item.credentialId))
      .filter((id): id is string => Boolean(id));

    const details = await Promise.all(
      // 服务端窗口封顶 31 天，30d range 天然覆盖；多席位并发合并。
      credentialIds.map((credentialId) =>
        this.fetchUsageDetail(credentialId, startDate, endDate).catch(() => null),
      ),
    );

    return buildFusionFinLabUsageSnapshot({
      range,
      startDate,
      endDate,
      generatedAt: now,
      details: details.filter((detail): detail is UsageDetailRecord => detail !== null),
    });
  }
}

class FusionFinLabPlanAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FusionFinLabPlanAuthError";
  }
}

function readBoolean(value: unknown): boolean {
  return value === true;
}

/**
 * 把逐凭证的 usage-detail 响应合并成 CodingPlanUsageSnapshot。
 *
 * 与 BigModel mapper 的差异：融智坊后端只有按天 token/请求数与按天×模型明细，
 * credits、工具调用、decode 速度、缓存命中一律空值，面板显示对应空态；
 * 输入/输出 token 从 dailyModels 聚合（Day 行只有总量）。
 */
export function buildFusionFinLabUsageSnapshot(params: {
  range: CodingPlanUsageRange;
  startDate: string;
  endDate: string;
  generatedAt: number;
  details: UsageDetailRecord[];
}): CodingPlanUsageSnapshot {
  const dateKeys = enumerateDateKeys(params.startDate, params.endDate);
  const xTimeSet = new Set(dateKeys);
  const tokensByDate = new Map<string, number>();
  const requestsByDate = new Map<string, number>();
  const modelTokensByDate = new Map<string, Map<string, number>>();
  const modelPromptByDate = new Map<string, Map<string, number>>();
  const modelCompletionByDate = new Map<string, Map<string, number>>();
  const modelRequestsByDate = new Map<string, Map<string, number>>();

  for (const detail of params.details) {
    for (const rawDay of readArray(detail.days)) {
      if (!isRecord(rawDay)) continue;
      const day = rawDay as DayRecord;
      const date = readString(day.date);
      if (!date) continue;
      const tokens = readNumber(day.tokens) ?? 0;
      const requests = readNumber(day.requests) ?? 0;
      tokensByDate.set(date, (tokensByDate.get(date) ?? 0) + tokens);
      requestsByDate.set(date, (requestsByDate.get(date) ?? 0) + requests);
    }
    for (const rawItem of readArray(detail.dailyModels)) {
      if (!isRecord(rawItem)) continue;
      const item = rawItem as DailyModelRecord;
      const date = readString(item.date);
      const model = readString(item.model);
      if (!date || !model) continue;
      if (!xTimeSet.has(date)) {
        // 服务端窗口外日期（时钟偏差等）不进 xTime，但保留在合计里避免丢数。
        xTimeSet.add(date);
        dateKeys.push(date);
      }
      const tokens = readNumber(item.tokens) ?? 0;
      const prompt = readNumber(item.promptTokens) ?? 0;
      const completion = readNumber(item.completionTokens) ?? 0;
      const requests = readNumber(item.requests) ?? 0;
      const forModel = (map: Map<string, Map<string, number>>): Map<string, number> => {
        let inner = map.get(model);
        if (!inner) {
          inner = new Map();
          map.set(model, inner);
        }
        return inner;
      };
      const tokensInner = forModel(modelTokensByDate);
      tokensInner.set(date, (tokensInner.get(date) ?? 0) + tokens);
      const promptInner = forModel(modelPromptByDate);
      promptInner.set(date, (promptInner.get(date) ?? 0) + prompt);
      const completionInner = forModel(modelCompletionByDate);
      completionInner.set(date, (completionInner.get(date) ?? 0) + completion);
      const requestsInner = forModel(modelRequestsByDate);
      requestsInner.set(date, (requestsInner.get(date) ?? 0) + requests);
    }
  }

  dateKeys.sort((left, right) => left.localeCompare(right));
  const xTime = dateKeys;
  const granularity: CodingPlanUsageGranularity = "day";

  // 按总量降序产出模型序列（与 BigModel modelSummaryList 的 sortOrder 语义一致）。
  const modelTotals = [...modelTokensByDate.keys()]
    .map((modelName) => ({
      modelName,
      totalTokens: [...(modelTokensByDate.get(modelName)?.values() ?? [])].reduce(
        (sum, value) => sum + value,
        0,
      ),
    }))
    .sort((left, right) => right.totalTokens - left.totalTokens);

  const modelDataList: CodingPlanModelData[] = modelTotals.map((entry, index) => {
    const tokens = modelTokensByDate.get(entry.modelName) ?? new Map<string, number>();
    const prompt = modelPromptByDate.get(entry.modelName) ?? new Map<string, number>();
    const completion = modelCompletionByDate.get(entry.modelName) ?? new Map<string, number>();
    return {
      modelName: entry.modelName,
      sortOrder: index,
      tokensUsage: xTime.map((date) => tokens.get(date) ?? 0),
      uncachedInputTokensUsage: xTime.map((date) => prompt.get(date) ?? 0),
      outputTokensUsage: xTime.map((date) => completion.get(date) ?? 0),
      cachedInputTokensUsage: xTime.map(() => 0),
      totalTokens: entry.totalTokens,
      // 请求数没有独立的按模型协议字段，无法拆出每日请求数列；总量已在 modelUsage.totalModelCallCount。
    };
  });

  const modelSummaryList: CodingPlanModelSummary[] = modelTotals.map((entry, index) => ({
    modelName: entry.modelName,
    totalTokens: entry.totalTokens,
    sortOrder: index,
  }));

  const totalTokens = xTime.reduce((sum, date) => sum + (tokensByDate.get(date) ?? 0), 0);
  const totalRequests = xTime.reduce((sum, date) => sum + (requestsByDate.get(date) ?? 0), 0);
  const peakDate = [...tokensByDate.entries()]
    .filter(([date]) => xTime.includes(date))
    .sort((left, right) => right[1] - left[1])[0];

  const heatmapSeries: BigModelCreditUsageActivitySeriesPayload[] = xTime.map((date) => ({
    date,
    totalTokens: tokensByDate.get(date) ?? 0,
    modelCallCount: requestsByDate.get(date) ?? 0,
    mcpCalls: 0,
  }));

  return {
    range: params.range,
    rangeStartDate: params.startDate,
    rangeEndDate: params.endDate,
    generatedAt: params.generatedAt,
    sourceProvider: { id: METAROUTER_PLAN_PROVIDER_ID, name: "融智坊" },
    quota: null,
    activity: {
      summary: {
        totalTokens,
        peakDailyTokens: peakDate?.[1] ?? 0,
        peakDailyTokensDate: peakDate?.[0] ?? null,
        totalUsageDurationMs: 0,
        currentStreakDays: computeStreakDays(xTime, tokensByDate, false),
        longestStreakDays: computeStreakDays(xTime, tokensByDate, true),
        favoriteModelName: modelTotals[0]?.modelName ?? null,
      },
      heatmap: buildCodingPlanActivityHeatmap(heatmapSeries),
    },
    // credits/工具/缓存维度融智坊后端无数据：0 + null 让面板走空态。
    detail: {
      model: {
        cacheHitRate: null,
        cacheHitRateTrend: null,
        totalCredits: 0,
        totalCreditsTrend: null,
        averageDailyCredits: 0,
        averageDailyCreditsTrend: null,
      },
      tool: {
        cacheHitRate: null,
        cacheHitRateTrend: null,
        totalCredits: 0,
        totalCreditsTrend: null,
        averageDailyCredits: 0,
        averageDailyCreditsTrend: null,
      },
    },
    modelUsage: {
      xTime,
      granularity,
      totalModelCallCount: totalRequests,
      totalTokensUsage: totalTokens,
      modelDataList,
      modelSummaryList,
    },
    toolUsage: {
      xTime,
      granularity,
      toolDataList: [],
      toolSummaryList: [],
    },
    health: {
      xTime,
      proMaxDecodeSpeed: [],
      liteDecodeSpeed: [],
    },
  };
}

/** 连续有用量天数；longest 取窗口内最长段，current 取从最后一天往前数。 */
function computeStreakDays(
  dateKeys: string[],
  tokensByDate: Map<string, number>,
  longest: boolean,
): number {
  let best = 0;
  let current = 0;
  for (const date of dateKeys) {
    if ((tokensByDate.get(date) ?? 0) > 0) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
  }
  if (!longest) {
    // current 语义：从最近一天倒着数连续活跃段。
    let streak = 0;
    for (let index = dateKeys.length - 1; index >= 0; index -= 1) {
      if ((tokensByDate.get(dateKeys[index]!) ?? 0) > 0) {
        streak += 1;
      } else {
        break;
      }
    }
    return streak;
  }
  return best;
}
