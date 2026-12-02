export const moduleDefinition = {
  id: "managed-worktree-shared",
  // layout.ts 的托管工作区家目录段复用 @zcode/shared 的数据目录叶子 owner（docs/data-dir-name.md）；
  // trust identity 复用 shared 的统一 identity 工具，两条都要求依赖 shared。
  requires: ["shared"],
  provides: ["managed-worktree-layout", "workspace-hook-trust-identity"],
} as const;
