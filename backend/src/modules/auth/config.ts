export function staffOriginPolicy(value: string, development: boolean) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("STAFF_ORIGIN must be a valid origin");
  }
  if (url.origin !== value || url.username || url.password) {
    throw new Error("STAFF_ORIGIN must be an exact origin with no path or credentials");
  }
  const secureCookie = url.protocol === "https:";
  const localHttp = development && url.protocol === "http:"
    && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
  if (!secureCookie && !localHttp) {
    throw new Error("STAFF_ORIGIN must use HTTPS outside explicit loopback development");
  }
  return { origin: url.origin, secureCookie };
}
