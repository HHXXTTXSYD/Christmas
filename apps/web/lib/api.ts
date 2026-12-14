export const prefix = "/api/v1";
export async function api(path: string, method = "GET", data?: unknown) {
  const r = await fetch(prefix + path, {
    method,
    body: data ? JSON.stringify(data) : undefined,
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });
  const v = await r.json().catch(() => null);
  if (!r.ok) throw Error(v?.error?.message || "连接失败，请重试");
  return v;
}
export function track(kind: string, slug = "") {
  void api("/events", "POST", { kind, slug }).catch(() => {});
}
export function upload(
  path: string,
  file: File,
  progress: (n: number) => void,
) {
  return new Promise<string>((ok, fail) => {
    const xhr = new XMLHttpRequest(),
      data = new FormData();
    data.append("file", file);
    xhr.open("POST", prefix + path + "/assets");
    xhr.upload.onprogress = (e) =>
      progress(Math.round((e.loaded / e.total) * 100));
    xhr.responseType = "json";
    xhr.onload = () =>
      xhr.response?.asset_id
        ? ok(xhr.response.asset_id)
        : fail(Error(xhr.response?.error?.message || "上传失败"));
    xhr.onerror = () => fail(Error("网络中断，请重试"));
    xhr.send(data);
  });
}
