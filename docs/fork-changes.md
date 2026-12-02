# 本 fork 相对上游的改动清单

本文件由 `node scripts/fork-changes.mjs` 生成，请勿手工编辑；发布或对外分发源码前重跑一次。

用途：Apache-2.0 第 4(b) 条要求分发修改版时对被修改的文件给出显著说明。本 fork 不在上游源文件里逐个加“已修改”头注释（那会把同步冲突面扩大到每个 seam），改为集中提供本清单，配合 git 历史与 [上游同步规范](upstream-sync.md)、[品牌身份 seam](brand-identity.md) 一起构成修改声明。

- 生成时间：2026-12-02 08:23:26 UTC
- 比较基线：`a4b4445141`（merge-base HEAD upstream/main）
- 工作区状态：已跟踪改动 450 个文件，未跟踪新增 0 个文件

状态含义：`M` 修改、`A` 新增、`D` 删除、`R` 重命名、`?` 未跟踪（尚未提交）。

## (仓库根)（14）

- `M` .env.development
- `M` .env.example
- `A` .env.fusionfinlab.example
- `M` .env.production
- `M` .gitattributes
- `M` .gitignore
- `M` AGENTS.md
- `M` architecture-policy.yaml
- `M` mise.toml
- `M` NOTICE.md
- `M` package.json
- `M` pnpm-lock.yaml
- `M` README.en.md
- `M` README.md

## .agents/skills/repo-wiki/（1）

- `A` .agents/skills/repo-wiki/SKILL.md

## apps/dev-docs/（3）

- `M` apps/dev-docs/src/App.tsx
- `M` apps/dev-docs/src/data/protocolDocs.ts
- `M` apps/dev-docs/vite.config.ts

## apps/zcode-cli/（128）

- `M` apps/zcode-cli/docs/design/v2/auth-login.md
- `M` apps/zcode-cli/docs/usage/03-config.md
- `A` apps/zcode-cli/packages/adapters/.gitignore
- `M` apps/zcode-cli/packages/adapters/src/auth/cli-oauth.ts
- `M` apps/zcode-cli/packages/adapters/src/auth/shared-credentials.ts
- `M` apps/zcode-cli/packages/adapters/src/browser/storage-state.ts
- `M` apps/zcode-cli/packages/adapters/src/commands/roots.ts
- `M` apps/zcode-cli/packages/adapters/src/config/file-config.adapter.ts
- `M` apps/zcode-cli/packages/adapters/src/config/project-config.adapter.ts
- `M` apps/zcode-cli/packages/adapters/src/context/index.ts
- `M` apps/zcode-cli/packages/adapters/src/device/cli-device-mid.ts
- `M` apps/zcode-cli/packages/adapters/src/exec/execution-utils.ts
- `M` apps/zcode-cli/packages/adapters/src/logging/index.ts
- `M` apps/zcode-cli/packages/adapters/src/memory-diagnostics/index.ts
- `M` apps/zcode-cli/packages/adapters/src/model/runner-debug.ts
- `M` apps/zcode-cli/packages/adapters/src/skills/catalog.ts
- `M` apps/zcode-cli/packages/adapters/src/skills/roots.ts
- `M` apps/zcode-cli/packages/adapters/src/storage/session-store/paths.ts
- `M` apps/zcode-cli/packages/adapters/src/storage/workspace-hook-trust-store.ts
- `M` apps/zcode-cli/packages/adapters/src/workflow/index.ts
- `M` apps/zcode-cli/packages/adapters/tests/browser-storage-state.test.ts
- `M` apps/zcode-cli/packages/adapters/tests/workspace-hook-trust-phase1.test.ts
- `M` apps/zcode-cli/packages/bootstrap/src/app/create-app.ts
- `M` apps/zcode-cli/packages/bootstrap/src/app/dynamic-mcp-config.ts
- `M` apps/zcode-cli/packages/bootstrap/src/app/official-plugin-definitions.ts
- `M` apps/zcode-cli/packages/bootstrap/src/app/script-workflow-tool-port.ts
- `M` apps/zcode-cli/packages/bootstrap/src/app/script-workflow-utils.ts
- `M` apps/zcode-cli/packages/bootstrap/src/app/workspace-hook-review-mutation.ts
- `M` apps/zcode-cli/packages/bootstrap/src/auth-login.ts
- `M` apps/zcode-cli/packages/bootstrap/src/builtin-prompt-command.ts
- `M` apps/zcode-cli/packages/bootstrap/src/plugins.ts
- `M` apps/zcode-cli/packages/bootstrap/src/provider-endpoint-routing-source-headers.ts
- `M` apps/zcode-cli/packages/bootstrap/src/runtime-subagents/contract.example.ts
- `M` apps/zcode-cli/packages/bootstrap/src/subagents.ts
- `M` apps/zcode-cli/packages/bootstrap/src/zcode-protocol-entrypoint.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/auth-login.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/dynamic-mcp-config.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/legacy-cli-output-token-runtime.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/personal-config-default-integration.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/plugins.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/provider-endpoint-routing-source-headers.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/provider-endpoint-routing.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/session-control/standalone-process.e2e.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/session-control/standalone-tui-approval.e2e.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/workspace-hook-trust-reload.test.ts
- `M` apps/zcode-cli/packages/bootstrap/tests/workspace-mcp-trust.test.ts
- `M` apps/zcode-cli/packages/cli/package.json
- `M` apps/zcode-cli/packages/cli/scripts/build-sea.mjs
- `M` apps/zcode-cli/packages/cli/scripts/sea-targets.mjs
- `M` apps/zcode-cli/packages/cli/src/arguments.ts
- `M` apps/zcode-cli/packages/cli/src/clipboard-image.ts
- `A` apps/zcode-cli/packages/cli/src/codegraph-command.ts
- `M` apps/zcode-cli/packages/cli/src/commands-command.ts
- `M` apps/zcode-cli/packages/cli/src/login-command.ts
- `M` apps/zcode-cli/packages/cli/src/plugins-command.ts
- `M` apps/zcode-cli/packages/cli/src/process-name.ts
- `M` apps/zcode-cli/packages/cli/src/provider-runtime-env.ts
- `M` apps/zcode-cli/packages/cli/src/run.ts
- `M` apps/zcode-cli/packages/cli/src/sea-runtime-tools.ts
- `M` apps/zcode-cli/packages/cli/src/skills-command.ts
- `M` apps/zcode-cli/packages/cli/tests/browser-state-option.test.ts
- `M` apps/zcode-cli/packages/cli/tests/cli.unit.test.ts
- `A` apps/zcode-cli/packages/cli/tests/codegraph-command.test.ts
- `M` apps/zcode-cli/packages/cli/tests/hooks-trust-command.test.ts
- `M` apps/zcode-cli/packages/cli/tests/process-name.test.mjs
- `M` apps/zcode-cli/packages/cli/tests/provider-runtime-env.test.ts
- `M` apps/zcode-cli/packages/cli/tests/tui-login-polling.test.ts
- `M` apps/zcode-cli/packages/cli/tests/upload-sea-smb.test.mjs
- `M` apps/zcode-cli/packages/contracts/src/config/index.ts
- `M` apps/zcode-cli/packages/contracts/src/hooks/workspace-hook-trust.ts
- `A` apps/zcode-cli/packages/contracts/src/tools/codegraph-query.ts
- `M` apps/zcode-cli/packages/contracts/src/tools/index.ts
- `M` apps/zcode-cli/packages/contracts/src/tools/saved-workflow.ts
- `M` apps/zcode-cli/packages/core/package.json
- `M` apps/zcode-cli/packages/core/src/memory/memory-file-path.ts
- `M` apps/zcode-cli/packages/core/src/permission/service.ts
- `M` apps/zcode-cli/packages/core/src/runtime/helpers/plan-file-continuity.ts
- `M` apps/zcode-cli/packages/core/src/subagent/explore-tools.ts
- `M` apps/zcode-cli/packages/core/src/subagent/explore.ts
- `M` apps/zcode-cli/packages/core/src/subagent/persistent-memory.ts
- `M` apps/zcode-cli/packages/core/src/subagent/profile.ts
- `M` apps/zcode-cli/packages/core/src/tool/handlers/agent.ts
- `A` apps/zcode-cli/packages/core/src/tool/handlers/codegraph-query.ts
- `M` apps/zcode-cli/packages/core/src/tool/handlers/index.ts
- `M` apps/zcode-cli/packages/core/src/tool/handlers/list-saved-workflows.ts
- `M` apps/zcode-cli/packages/core/src/tool/provider-visible-order.ts
- `M` apps/zcode-cli/packages/core/src/tool/scheduler.ts
- `M` apps/zcode-cli/packages/core/tests/background-task-control.test.ts
- `M` apps/zcode-cli/packages/core/tests/bash-handler.test.ts
- `A` apps/zcode-cli/packages/core/tests/codegraph-query-tool-contract.test.ts
- `M` apps/zcode-cli/packages/core/tests/context-builder.test.ts
- `M` apps/zcode-cli/packages/core/tests/dynamic-workflow-run-start.test.ts
- `M` apps/zcode-cli/packages/core/tests/explore-tools.test.ts
- `M` apps/zcode-cli/packages/core/tests/get-workflow-run-tool.test.ts
- `M` apps/zcode-cli/packages/core/tests/main-tool-pool.test.ts
- `M` apps/zcode-cli/packages/core/tests/persistent-agent-memory.test.ts
- `M` apps/zcode-cli/packages/core/tests/plan-file-continuity.test.ts
- `M` apps/zcode-cli/packages/core/tests/plan-mode-tool.test.ts
- `M` apps/zcode-cli/packages/core/tests/post-compact-file-restore.test.ts
- `M` apps/zcode-cli/packages/core/tests/prompt-attachments.test.ts
- `M` apps/zcode-cli/packages/core/tests/runtime-compact.test.ts
- `M` apps/zcode-cli/packages/core/tests/runtime-tool-loop.test.ts
- `M` apps/zcode-cli/packages/core/tests/saved-workflow-tools.test.ts
- `M` apps/zcode-cli/packages/core/tests/saved-workflows-store.test.ts
- `M` apps/zcode-cli/packages/core/tests/subagent-explore.test.ts
- `M` apps/zcode-cli/packages/core/tests/subagent-profile.test.ts
- `M` apps/zcode-cli/packages/core/tests/subagent-prompt-assembly.test.ts
- `M` apps/zcode-cli/packages/core/tests/tool-contracts.test.ts
- `M` apps/zcode-cli/packages/core/tests/tool-search-builtins.test.ts
- `M` apps/zcode-cli/packages/core/tests/workflow-draft-path.test.ts
- `M` apps/zcode-cli/packages/core/tests/workflow-draft-permission.test.ts
- `M` apps/zcode-cli/packages/core/tests/workflow-drafts.test.ts
- `M` apps/zcode-cli/packages/core/tests/workflow-script-file-sources.test.ts
- `M` apps/zcode-cli/packages/debug/server/sources.ts
- `M` apps/zcode-cli/packages/dynamic-workflow-runtime/package.json
- `M` apps/zcode-cli/packages/dynamic-workflow-runtime/src/child-entry-file.ts
- `M` apps/zcode-cli/packages/dynamic-workflow-runtime/tests/child-entry-file.test.ts
- `M` apps/zcode-cli/packages/i18n/src/locales/en-US.ts
- `M` apps/zcode-cli/packages/i18n/src/locales/zh-CN.ts
- `M` apps/zcode-cli/packages/image-search-plugin/.mcp.json
- `M` apps/zcode-cli/packages/image-search-plugin/.zcode-plugin/plugin.json
- `M` apps/zcode-cli/packages/image-search-plugin/README_CN.md
- `M` apps/zcode-cli/packages/image-search-plugin/README.md
- `M` apps/zcode-cli/packages/office-runtime/module.ts
- `M` apps/zcode-cli/packages/office-runtime/package.json
- `M` apps/zcode-cli/packages/office-runtime/src/adapters/files.ts
- `M` apps/zcode-cli/packages/telemetry/package.json
- `M` apps/zcode-cli/packages/telemetry/src/bootstrap.ts

## config/provider/（2）

- `M` config/provider/zcode-builtin.json
- `M` config/provider/zcode-builtin.test.json

## docs/（21）

- `A` docs/address-config.md
- `A` docs/brand-identity.md
- `A` docs/codegraph-index.md
- `A` docs/data-dir-name.md
- `M` docs/desktop-bundle-size-architecture.md
- `M` docs/development-mise-runtime.md
- `M` docs/document-skills-plugin.md
- `A` docs/env-vars.md
- `M` docs/feedback-new-api-migration.md
- `A` docs/fusionfinlab-local-run.md
- `A` docs/fusionfinlab-packaging.md
- `A` docs/fusionfinlab-plan-usage.md
- `A` docs/metarouter-provider.md
- `M` docs/multimodal-tool-result-p0-cases.md
- `M` docs/plugin-eval-docker.md
- `A` docs/upstream-service-dependencies.md
- `A` docs/upstream-sync.md
- `M` docs/zai-oauth-environment-origin.md
- `M` docs/zcode-endpoint-device-mid-header.md
- `M` docs/zcode-endpoint-switching.md
- `M` docs/zcode-env-consolidation.md

## docs/architecture/（2）

- `M` docs/architecture/r2-server-cli-and-daemon.md
- `M` docs/architecture/r3-source-server-remote-architecture.md

## docs/coding-plan/（2）

- `M` docs/coding-plan/zcode-official-server-mcp-client-phase-1-spec.md
- `M` docs/coding-plan/zcode-official-server-mcp-stdio-meta-phase-2-spec.md

## docs/desktop/（3）

- `M` docs/desktop/build-time-optional-capabilities.md
- `M` docs/desktop/configurable-data-directory.md
- `M` docs/desktop/windows-installer-overhaul-spec.md

## docs/monitoring/（1）

- `M` docs/monitoring/arms-browser-monitoring.md

## docs/testing/（4）

- `M` docs/testing/conversation-session-e2e-coverage-matrix.md
- `M` docs/testing/desktop-coding-plan-upgrade-availability-e2e.md
- `M` docs/testing/general-coding-mode-verification.md
- `M` docs/testing/pre-push-hook.md

## docs/ui/（1）

- `M` docs/ui/workspace-header-help-menu.md

## docs/web-remote-control/（1）

- `M` docs/web-remote-control/web-remote-control-architecture.md

## packages/biz-brand/（7）

- `A` packages/biz-brand/package.json
- `A` packages/biz-brand/src/contract.example.ts
- `A` packages/biz-brand/src/CONTRACT.md
- `A` packages/biz-brand/src/contract.ts
- `A` packages/biz-brand/src/index.ts
- `A` packages/biz-brand/src/module.ts
- `A` packages/biz-brand/tsconfig.json

## packages/biz-codegraph/（15）

- `A` packages/biz-codegraph/package.json
- `A` packages/biz-codegraph/smoke.mjs
- `A` packages/biz-codegraph/src/codegraph.ts
- `A` packages/biz-codegraph/src/contract.example.ts
- `A` packages/biz-codegraph/src/CONTRACT.md
- `A` packages/biz-codegraph/src/contract.ts
- `A` packages/biz-codegraph/src/extract.ts
- `A` packages/biz-codegraph/src/index.ts
- `A` packages/biz-codegraph/src/indexPath.ts
- `A` packages/biz-codegraph/src/module.ts
- `A` packages/biz-codegraph/src/store.ts
- `A` packages/biz-codegraph/src/wiki.ts
- `A` packages/biz-codegraph/tests/freshness.test.ts
- `A` packages/biz-codegraph/tests/structural.test.ts
- `A` packages/biz-codegraph/tsconfig.json

## packages/desktop/（89）

- `M` packages/desktop/build/icon_installer.ico
- `M` packages/desktop/build/icon_installer.png
- `M` packages/desktop/build/icon_windows.png
- `M` packages/desktop/build/icon.ico
- `M` packages/desktop/build/icon.png
- `M` packages/desktop/build/icons/1024x1024.png
- `M` packages/desktop/build/icons/128x128.png
- `M` packages/desktop/build/icons/16x16.png
- `M` packages/desktop/build/icons/24x24.png
- `M` packages/desktop/build/icons/256x256.png
- `M` packages/desktop/build/icons/32x32.png
- `M` packages/desktop/build/icons/48x48.png
- `M` packages/desktop/build/icons/512x512.png
- `M` packages/desktop/build/icons/64x64.png
- `M` packages/desktop/build/installer.nsh
- `M` packages/desktop/electron-builder.config.js
- `M` packages/desktop/package.json
- `M` packages/desktop/scripts/auto-update-ca-constraints-smoke.mjs
- `M` packages/desktop/scripts/cli-diagnostic-evidence-smoke.mjs
- `M` packages/desktop/scripts/desktop-product-identity.mjs
- `M` packages/desktop/scripts/ensure-e2e-desktop-build.mjs
- `M` packages/desktop/scripts/mcp-apps-host-fixture/agent.ts
- `M` packages/desktop/scripts/mcp-apps-host-fixture/model.ts
- `M` packages/desktop/scripts/promote-plugin-e2e.mjs
- `A` packages/desktop/scripts/render-brand-icons.mjs
- `M` packages/desktop/scripts/run-windows-e2e-shards.mjs
- `M` packages/desktop/src/host/index.ts
- `M` packages/desktop/src/host/remotePromptAttachments.ts
- `M` packages/desktop/src/host/sourceServerDirectory.ts
- `M` packages/desktop/src/main/about.ts
- `M` packages/desktop/src/main/aboutWindow.ts
- `M` packages/desktop/src/main/desktopApplicationLocaleBootstrap.ts
- `M` packages/desktop/src/main/desktopApplicationMenu.ts
- `M` packages/desktop/src/main/desktopChromiumHardwareAccelerationBootstrap.ts
- `M` packages/desktop/src/main/desktopCommandHandlers.ts
- `M` packages/desktop/src/main/desktopDataBaseDirBootstrap.ts
- `M` packages/desktop/src/main/desktopHostProcess.ts
- `M` packages/desktop/src/main/desktopProviderConfig.ts
- `M` packages/desktop/src/main/desktopRuntimeEnv.ts
- `M` packages/desktop/src/main/desktopTray.ts
- `M` packages/desktop/src/main/exportLogs.ts
- `M` packages/desktop/src/main/index.ts
- `M` packages/desktop/src/main/mcpUserDirectory/index.ts
- `M` packages/desktop/src/main/mcpUserDirectory/types.ts
- `M` packages/desktop/src/renderer/index.html
- `M` packages/desktop/test/codingPlanE2EMockEnv.test.ts
- `M` packages/desktop/test/desktopProductIdentity.test.ts
- `M` packages/desktop/test/e2e/auth-config/login/oauth-provisioning.test.ts
- `M` packages/desktop/test/e2e/conversation-session/projects/conversation-session-virtual-project.test.ts
- `M` packages/desktop/test/e2e/conversation-session/remote/configuration/manual-review/pending/conversation-session-ssh-remote-share-authority.test.ts
- `M` packages/desktop/test/e2e/conversation-session/remote/connection/conversation-session-remote-composer-plan-reselect.test.ts
- `M` packages/desktop/test/e2e/conversation-session/remote/connection/conversation-session-ssh-remote-local-download-proxy.test.ts
- `M` packages/desktop/test/e2e/conversation-session/remote/installation/conversation-session-r3-update-cancel.test.ts
- `M` packages/desktop/test/e2e/conversation-session/runtime/conversation-session-config-independent-startup.test.ts
- `M` packages/desktop/test/e2e/fixtures/credential-recovery/conditional-mutations.ts
- `M` packages/desktop/test/e2e/fixtures/credential-recovery/oauth-attribution.ts
- `M` packages/desktop/test/e2e/fixtures/credential-recovery/server-websocket.ts
- `M` packages/desktop/test/e2e/fixtures/oauth-provisioning/runtime.ts
- `M` packages/desktop/test/e2e/git/worktrees/manual-review/pending/git-managed-worktree.test.ts
- `M` packages/desktop/test/e2e/helpers/access-token-401-fixture.ts
- `M` packages/desktop/test/e2e/helpers/asr-mock-server.ts
- `M` packages/desktop/test/e2e/helpers/bot-worker-integration.ts
- `M` packages/desktop/test/e2e/helpers/client-scenes-mock-server.ts
- `M` packages/desktop/test/e2e/helpers/coding-plan-mock-env.ts
- `M` packages/desktop/test/e2e/helpers/coding-plan-upgrade-webview.ts
- `M` packages/desktop/test/e2e/helpers/desktop-app.ts
- `M` packages/desktop/test/e2e/helpers/dynamic-workflow-config-mock-server.ts
- `M` packages/desktop/test/e2e/helpers/dynamic-workflow-gray.ts
- `M` packages/desktop/test/e2e/helpers/e2e-provider-endpoint.ts
- `M` packages/desktop/test/e2e/helpers/e2e-runtime-paths.ts
- `M` packages/desktop/test/e2e/helpers/mcp-official-auth-routing-runtime.ts
- `M` packages/desktop/test/e2e/helpers/oauth-completion-race-fixture.ts
- `M` packages/desktop/test/e2e/helpers/official-plugin-cache-prewarm.ts
- `M` packages/desktop/test/e2e/helpers/provider-readiness-history-fixture.ts
- `M` packages/desktop/test/e2e/helpers/toolsearch-cli-process.ts
- `M` packages/desktop/test/e2e/helpers/web-remote-control-auth-gate-fixture.ts
- `M` packages/desktop/test/e2e/helpers/web-remote-control-session-events-fixture.ts
- `M` packages/desktop/test/e2e/helpers/worker-selection-integration.ts
- `M` packages/desktop/test/e2e/remote-control/authentication/web-remote-control-auth-gate.test.ts
- `M` packages/desktop/test/e2e/settings/providers/provider-opencode-go.test.ts
- `M` packages/desktop/test/e2eDesktopBuildCache.test.ts
- `M` packages/desktop/test/e2eProviderEndpoint.test.ts
- `M` packages/desktop/test/e2eRuntimePaths.test.ts
- `M` packages/desktop/test/powershell-command.test.ts
- `M` packages/desktop/test/telemetryFieldContract.test.ts
- `M` packages/desktop/test/viteRendererConfig.test.ts
- `M` packages/desktop/tsup.config.ts
- `M` packages/desktop/vite.config.ts
- `M` packages/desktop/wdio.conf.ts

## packages/provider-node/（2）

- `M` packages/provider-node/src/runtime-paths.ts
- `M` packages/provider-node/src/zcode-builtin-release.ts

## packages/server/（7）

- `M` packages/server/src/remote/connect.ts
- `M` packages/server/src/remote/deployShared.ts
- `M` packages/server/src/remote/remoteAssetCdn.ts
- `M` packages/server/src/remote/zcodeAgentBundleWrapper.ts
- `M` packages/server/src/remote/zcodeAgentDevDeploy.ts
- `M` packages/server/src/source-server/sourceServerProbe.ts
- `M` packages/server/src/source-server/transportAdapter.ts

## packages/services/（41）

- `M` packages/services/src/commands/commandsService.ts
- `M` packages/services/src/conversation-share/conversationShareService.ts
- `M` packages/services/src/data-sync/commandDataSync.ts
- `M` packages/services/src/data-sync/hookDataSync.ts
- `M` packages/services/src/data-sync/skillDataSync.ts
- `M` packages/services/src/feedback/compactLogArchive.ts
- `M` packages/services/src/git/managed-worktree/gitWorktreeRepo.ts
- `M` packages/services/src/hooks/hooksService.ts
- `M` packages/services/src/mcp-sync/mcpSyncService.ts
- `M` packages/services/src/model-provider/providerFacadeServices.ts
- `A` packages/services/src/model-provider/providerGatewayModelSync.ts
- `M` packages/services/src/model-provider/providerRuntime.ts
- `M` packages/services/src/node.ts
- `M` packages/services/src/oauth/oauthService.ts
- `M` packages/services/src/onboarding/localUsageEvidence.ts
- `M` packages/services/src/paths.ts
- `M` packages/services/src/plugin-sync/pluginSyncService.ts
- `M` packages/services/src/project-storage/default-workspace/migration.ts
- `M` packages/services/src/project-storage/migrate-projects.ts
- `M` packages/services/src/project/index.ts
- `M` packages/services/src/runtime-tools/agentProxyEnv.ts
- `M` packages/services/src/runtime-tools/providerRuntimeResolver.ts
- `M` packages/services/src/session/claude-native/claudeNativeSessionImportRepo.ts
- `M` packages/services/src/session/sourceServerWorkspaceAliasRepo.ts
- `M` packages/services/src/setting/settingService.ts
- `M` packages/services/src/settings-sync/settingsSyncService.ts
- `M` packages/services/src/skill-sync/skillSyncService.ts
- `M` packages/services/src/skills/skillsService.ts
- `M` packages/services/src/storage/adapters/rootsResolver.ts
- `M` packages/services/src/subagents/subagentRuntimeConfig.ts
- `M` packages/services/src/subagents/subagentsService.ts
- `M` packages/services/src/subagents/subagentStorage.ts
- `M` packages/services/src/telemetry/telemetryCore.ts
- `M` packages/services/src/usage-stats/providers/bigmodelUsageMonitorMapper.ts
- `A` packages/services/src/usage-stats/providers/fusionfinlabPlanQuotaProvider.ts
- `M` packages/services/src/usage-stats/usageStatsService.ts
- `M` packages/services/src/zcode-agent/modelTrajectoryFileTail.ts
- `M` packages/services/src/zcode-agent/zcodeAgentService.ts
- `M` packages/services/src/zcode-agent/zcodeTaskServiceAdapter.ts
- `M` packages/services/test/helpers/conversationShareMockApiClient.ts
- `A` packages/services/test/projectDraftSession.test.ts

## packages/shared/（19）

- `M` packages/shared/package.json
- `A` packages/shared/src/dataDirName.ts
- `M` packages/shared/src/desktopMenu.ts
- `M` packages/shared/src/index.ts
- `M` packages/shared/src/managed-worktree/layout.ts
- `M` packages/shared/src/managed-worktree/module.ts
- `M` packages/shared/src/managed-worktree/trust-identity.ts
- `A` packages/shared/src/model-provider-plan-visibility.ts
- `M` packages/shared/src/model-provider-types.ts
- `M` packages/shared/src/plugin-marketplaces.ts
- `M` packages/shared/src/protocol.ts
- `M` packages/shared/src/usage-stats.ts
- `M` packages/shared/src/workspace-hook-config.ts
- `M` packages/shared/src/workspace-hook-mutation.ts
- `M` packages/shared/src/zcode-agent-runtime.ts
- `M` packages/shared/src/zcode-slash-command-help.ts
- `M` packages/shared/src/zcodeEndpoint.ts
- `A` packages/shared/test/dataDirName.test.ts
- `A` packages/shared/test/zcodeEndpoint.test.ts

## packages/ui/（43）

- `M` packages/ui/package.json
- `M` packages/ui/src/App.tsx
- `D` packages/ui/src/assets/Z.svg
- `M` packages/ui/src/CodingPlanUsageRemainingPanel.tsx
- `M` packages/ui/src/components/mobile-ui/module.ts
- `M` packages/ui/src/components/mobile-ui/ZCodeAppLogo.tsx
- `M` packages/ui/src/components/ui/ZCodeAboutLogo.tsx
- `M` packages/ui/src/components/workflow-timeline/workflowRunSave.ts
- `M` packages/ui/src/highspeed/HighspeedShareNoticeCard.tsx
- `M` packages/ui/src/i18n/IntlProvider.tsx
- `M` packages/ui/src/i18n/locales/en-US.ts
- `M` packages/ui/src/i18n/locales/ja-JP.ts
- `M` packages/ui/src/i18n/locales/ko-KR.ts
- `M` packages/ui/src/i18n/locales/ru-RU.ts
- `M` packages/ui/src/i18n/locales/zh-CN.ts
- `M` packages/ui/src/lib/codingPlanUsageSources.ts
- `M` packages/ui/src/lib/productDocs.ts
- `M` packages/ui/src/lib/rendererZCodeEndpoint.ts
- `M` packages/ui/src/lib/sidebarUsageCodingPlanProviderPreference.ts
- `M` packages/ui/src/lib/skillSourceFilter.ts
- `M` packages/ui/src/login/LoginApiKeyForm.helpers.ts
- `M` packages/ui/src/login/LoginApiKeyForm.tsx
- `M` packages/ui/src/onboarding/OnboardingDialog.tsx
- `M` packages/ui/src/root/RootStartupLoading.tsx
- `M` packages/ui/src/settings/CodingPlanUpgradeDialogProvider.tsx
- `M` packages/ui/src/settings/commandsSettingsShared.ts
- `M` packages/ui/src/settings/model-provider-section/constants.ts
- `M` packages/ui/src/settings/model-provider-section/Detail.tsx
- `M` packages/ui/src/settings/model-provider-section/InlineEditableProviderCard.tsx
- `M` packages/ui/src/settings/model-provider-section/ProviderCardSections.tsx
- `M` packages/ui/src/settings/model-provider-section/ProviderLogo.tsx
- `M` packages/ui/src/settings/model-provider-section/ProviderTemplatePicker.tsx
- `M` packages/ui/src/settings/model-provider-section/useModelProviderNavigation.ts
- `M` packages/ui/src/settings/ModelProviderSection.tsx
- `M` packages/ui/src/settings/usage-stats/CodingPlanUsagePanel.tsx
- `M` packages/ui/src/SettingsPage.tsx
- `M` packages/ui/src/styles.css
- `M` packages/ui/src/v4/composer/V4ComposerToolbar.tsx
- `M` packages/ui/src/v4/ConversationDraftEmptyState.tsx
- `M` packages/ui/src/WelcomeScreen.tsx
- `M` packages/ui/src/WindowsTopLeftLogo.tsx
- `M` packages/ui/src/WorkspaceSidebarFooter.tsx
- `M` packages/ui/src/WorkspaceSidebarFooterUsageSummary.tsx

## packages/web/（13）

- `M` packages/web/index.html
- `M` packages/web/package.json
- `M` packages/web/public/favicon.ico
- `M` packages/web/src/auth/module.ts
- `M` packages/web/src/auth/webAuthLocale.ts
- `M` packages/web/src/main.tsx
- `M` packages/web/src/share-manage/ConversationShareManagePage.tsx
- `M` packages/web/src/share-manage/module.ts
- `M` packages/web/src/share/ConversationShareLandingPage.tsx
- `M` packages/web/src/web-remote-control/domain/webRemoteControlScreenCopy.ts
- `M` packages/web/src/web-remote-control/module.ts
- `M` packages/web/src/web-remote-control/ui/webRemoteControlBrand.tsx
- `M` packages/web/test/viteConfigLoad.test.ts

## packages/zcode-server-cli/（6）

- `M` packages/zcode-server-cli/scripts/verify-proxy-stdio-docker.mjs
- `M` packages/zcode-server-cli/scripts/verify-remote-ssh.mjs
- `M` packages/zcode-server-cli/src/cli.ts
- `M` packages/zcode-server-cli/src/runtime/paths.ts
- `M` packages/zcode-server-cli/src/runtime/releaseManager.ts
- `M` packages/zcode-server-cli/src/runtime/updateHandoff.ts

## public/（1）

- `M` public/icon_512@2x.png

## public/logo/icons/（10）

- `M` public/logo/icons/1024x1024.png
- `M` public/logo/icons/128x128.png
- `M` public/logo/icons/16x16.png
- `M` public/logo/icons/24x24.png
- `M` public/logo/icons/256x256.png
- `M` public/logo/icons/32x32.png
- `M` public/logo/icons/48x48.png
- `M` public/logo/icons/512x512.png
- `M` public/logo/icons/64x64.png
- `M` public/logo/icons/icon.ico

## scripts/（11）

- `M` scripts/build-time-config.mjs
- `A` scripts/check-data-dir-literal.mjs
- `A` scripts/check-i18n-locales.mjs
- `M` scripts/create-workspace-hook-trust-uat-fixture.mjs
- `A` scripts/data-dir-literal-exceptions.json
- `M` scripts/engineering-test-files.json
- `A` scripts/fork-changes.mjs
- `A` scripts/i18n-locales-baseline.json
- `M` scripts/multimodal-tool-result-p0.mjs
- `M` scripts/test-web-app-gateway-reset.mjs
- `M` scripts/zcode-distribution-smoke.mjs

## scripts/test/（2）

- `M` scripts/test/build-time-config.test.mjs
- `A` scripts/test/check-i18n-locales.test.mjs

## scripts/zcode-distribution/（1）

- `M` scripts/zcode-distribution/installer.mjs

