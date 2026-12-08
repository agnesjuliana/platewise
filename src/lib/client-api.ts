"use client";

/** fetch JSON ke API sendiri. 401 → arahkan ke halaman masuk. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (res.status === 401) {
    window.location.href = `/masuk?next=${encodeURIComponent(window.location.pathname)}`;
    throw new Error("Sesi habis, silakan masuk lagi");
  }
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? `Permintaan gagal (${res.status})`);
  return body as T;
}

export const postJson = <T,>(path: string, data: unknown, method = "POST") =>
  api<T>(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
