/** Sends a website enquiry to the team. Returns true when it was received. */
export async function sendEnquiry(body) {
  const response = await fetch("/api/v1/enquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    credentials: "omit",
  });
  if (response.ok) return { ok: true };
  const problemBody = await response.json().catch(() => ({}));
  return { ok: false, message: problemBody.detail || problemBody.title || "Your message could not be sent. Please try again or call us." };
}
