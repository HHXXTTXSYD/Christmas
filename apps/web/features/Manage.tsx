"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Copy } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { GiftData } from "../components/Scene";
import { api, track } from "../lib/api";

export function Manage({ g, success }: { g: GiftData; success: boolean }) {
  const router = useRouter();
  const link = location.origin + "/g/" + g.slug,
    [msg, set] = useState("");
  async function act(remove: boolean) {
    if (
      !confirm(
        remove ? "永久删除礼物和照片？" : "撤回后原链接将失效，确定继续？",
      )
    )
      return;
    try {
      await api(
        "/gifts/" + g.id + (remove ? "" : "/revoke"),
        remove ? "DELETE" : "POST",
      );
      router.push("/mine");
    } catch (e) {
      set((e as Error).message);
    }
  }
  return (
    <div className="panel">
      <h2>
        {success && g.slug ? "礼物发布成功" : "送给 " + (g.recipient || "…")}
      </h2>
      {g.slug && (
        <>
          <QRCodeSVG value={link} marginSize={3} />
          <p>
            {g.locked ? "请单独发送口令。" : "所有持链接的人都可以查看。"}
            {location.hostname === "localhost" ? "本地链接仅供本机测试。" : ""}
          </p>
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
          <button
            className="primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                track("share_copy", g.slug);
                set("已复制链接");
              } catch {
                set("请选中链接手动复制");
              }
            }}
          >
            <Copy size={16} />
            复制链接
          </button>
        </>
      )}
      <p>{msg}</p>
      <p>有效期至 {new Date(g.expires).toLocaleString()}</p>
      <div className="row">
        <a href={"/edit/" + g.id}>继续编辑</a>
        {g.slug && <button onClick={() => act(false)}>撤回</button>}
        <button onClick={() => act(true)}>删除礼物</button>
      </div>
    </div>
  );
}
