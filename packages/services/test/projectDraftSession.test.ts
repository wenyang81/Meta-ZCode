// 草稿工作区目录复检（prepareSession reuseDraft）：目录被清理后「新建」不能永久失败。
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createProjectService } from "../src/project/index.js";

function createService(workspaceDirectory: string) {
  return createProjectService({
    repository: async () => {
      throw new Error("repository should not be reached for draft sessions");
    },
    workspaceDirectory,
  });
}

describe("prepareSession reuseDraft", () => {
  const draftId = randomUUID();

  it("草稿目录存在时复用原路径", async () => {
    const root = await mkdtemp(join(tmpdir(), "zcode-prepare-session-"));
    try {
      const service = createService(root);
      const target = await service.prepareSession({ draftId, reuseDraft: true });
      expect(target.workspacePath).toBe(join(root, `draft-${draftId}`));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("草稿目录被清理后静默重建，不再抛裸 ENOENT", async () => {
    const root = await mkdtemp(join(tmpdir(), "zcode-prepare-session-"));
    try {
      const service = createService(root);
      await service.prepareSession({ draftId, reuseDraft: true });
      // 模拟目录在两次点击之间被清理（手动/杀毒/换数据目录）。
      await rm(join(root, `draft-${draftId}`), { recursive: true });
      const target = await service.prepareSession({ draftId, reuseDraft: true });
      expect(target.workspacePath).toBe(join(root, `draft-${draftId}`));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("同路径被文件占据时报 project.directory-required，不做静默重建", async () => {
    const root = await mkdtemp(join(tmpdir(), "zcode-prepare-session-"));
    try {
      const service = createService(root);
      await writeFile(join(root, `draft-${draftId}`), "occupied");
      await expect(service.prepareSession({ draftId, reuseDraft: true })).rejects.toThrow(
        "project.directory-required",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("无 reuseDraft 的首次调用照常 mkdir", async () => {
    const root = await mkdtemp(join(tmpdir(), "zcode-prepare-session-"));
    try {
      const service = createService(root);
      const target = await service.prepareSession({ draftId });
      expect((await stat(target.workspacePath)).isDirectory()).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
