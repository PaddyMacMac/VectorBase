export async function request<T>(
  url: string,
  method = "GET",
  value?: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api/" + url, {
      method,
      headers: value !== undefined ? { "Content-Type": "application/json" } : {},
      body: JSON.stringify(value),
      signal: AbortSignal.timeout(100000),
    });
  } catch {
    throw Error(
      "The request failed or timed out. Check the backend and try again.",
    );
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw Error(
      (typeof payload?.detail === "string" ? payload.detail : undefined) ||
        (url === "ai/settings/key"
          ? response.status >= 500
            ? "Could not store the key. Check Windows PowerShell and your profile."
            : "Check your key, Google API access and network connection."
          : undefined) ||
        "Check that the Spring Boot backend is running on port 8080.",
    );
  }
  if (response.status === 204) return undefined as T;
  try {
    return await response.json() as T;
  } catch {
    throw new Error("The backend returned an invalid JSON response.");
  }
}
