export async function staffRequest(path, { body, method = "GET", signal } = {}) {
  const response = await fetch(`/api/v1${path}`, {
    method,
    signal,
    credentials: "same-origin",
    cache: "no-store",
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!response.ok) throw Object.assign(new Error("Staff request failed"), { status: response.status });
  return response.status === 204 ? null : response.json();
}
