const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
const WORKSPACE_STORAGE_KEY = "bachat_voice_workspace_id";

function getWorkspaceId(): string {
  const existing = localStorage.getItem(WORKSPACE_STORAGE_KEY);
  if (existing) return existing;
  const created = crypto.randomUUID();
  localStorage.setItem(WORKSPACE_STORAGE_KEY, created);
  return created;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      "x-workspace-id": getWorkspaceId(),
      ...options.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      (data && typeof data === "object" && "error" in data && String(data.error)) ||
      `Request failed (${response.status})`;
    const details =
      data && typeof data === "object" && "details" in data
        ? data.details
        : undefined;
    throw new ApiError(response.status, message, details);
  }

  return data as T;
}

export function formatINR(value: string | number): string {
  const num = typeof value === "string" ? Number(value) : value;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}
