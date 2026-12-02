/**
 * Z.ai/BigModel 套餐入口可见性收口（融智坊二开）。
 *
 * 融智坊自有套餐（metarouter-plan，见 model-provider-types.ts）成为一等套餐后，
 * Z.ai/BigModel 的套餐类入口——使用统计 tab、侧栏剩余额度、输入框 Usage 浮层、
 * 套餐/购买卡、升级入口——统一隐藏。协议枚举与 provider 实现全部保留，
 * 需要恢复时只改这里，不散落硬编码（做法对齐 plugin-store-visibility.ts）。
 *
 * 注意：这是展示层可见性开关，不阻断 zai/bigmodel 的运行时能力（模型连接、
 * 已有凭据的额度查询服务层实现继续存在，避免上游同步时产生行为分叉）。
 */
export const ZAI_BIGMODEL_PLAN_ENTRIES_HIDDEN = true;

/** Z.ai/BigModel 套餐入口当前是否对用户可见。 */
export function isZaiBigModelPlanEntryVisible(): boolean {
  return !ZAI_BIGMODEL_PLAN_ENTRIES_HIDDEN;
}
