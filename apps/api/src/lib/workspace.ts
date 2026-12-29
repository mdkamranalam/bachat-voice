import type { Request } from "express";

const WORKSPACE_ID_PATTERN = /^[a-zA-Z0-9_-]{4,80}$/;

export function getWorkspaceId(req: Request): string {
  const raw = req.header("x-workspace-id")?.trim();
  if (raw && WORKSPACE_ID_PATTERN.test(raw)) {
    return raw;
  }
  return "default";
}
