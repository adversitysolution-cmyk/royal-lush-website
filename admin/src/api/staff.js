export async function staffRequest(path, { body, method = "GET", signal } = {}) {
  const response = await fetch(`/api/v1${path}`, {
    method,
    signal,
    credentials: "same-origin",
    cache: "no-store",
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    // Problem details carry the reason to show staff, such as "Not enough places".
    const problem = await response.json().catch(() => ({}));
    throw Object.assign(new Error(problem.detail || problem.title || "Staff request failed"), {
      status: response.status,
      title: problem.title,
      detail: problem.detail,
    });
  }
  return response.status === 204 ? null : response.json();
}
