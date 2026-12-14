"use client";
import { useState, useEffect } from "react";
import { api } from "../lib/api";

export function Info({
  page,
  reportSlug,
}: {
  page: string;
  reportSlug: string;
}) {
  const [msg, set] = useState(""),
    [contact, save] = useState("");
  useEffect(() => {
    api("/templates")
      .then((v) => save(v.contact))
      .catch(() => {});
  }, []);
  return (
    <div className="panel">
      {page === "report" ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            const reason = String(d.get("reason") ?? "").trim();
            if (!reason) return set("请填写举报原因");
            try {
              await api("/reports", "POST", {
                slug: String(d.get("slug")).split("/").pop(),
                reason,
              });
              set("举报已收到");
            } catch (e) {
              set((e as Error).message);
            }
          }}
        >
          <h2>内容举报</h2>
          <label>
            礼物链接
            <input name="slug" required defaultValue={reportSlug} />
          </label>
          <label>
            举报原因
            <textarea
              name="reason"
              maxLength={500}
              required
              onChange={() => set("")}
            />
          </label>
          <button className="primary">提交举报</button>
          {msg}
        </form>
      ) : page === "terms" ? (
        <>
          <h2>服务条款</h2>
          <p>
            免费为亲友制作和分享圣诞礼物。请仅使用获得授权的文字和照片，涉及未成年人时应取得合法授权。禁止侵权、骚扰和违法内容。违规礼物可能被撤回。
          </p>
          <p>
            链接可被转发，收礼人可截图。请勿上传敏感内容。发布后 30
            天到期，请自行保留原件。
          </p>
        </>
      ) : (
        <>
          <h2>隐私说明</h2>
          <p>
            我们保存你填写的文字和重新编码的照片，用于展示礼物。不做人脸识别，不发送给
            AI。匿名 Cookie 用于管理（90 天）、访问口令验证（30 分钟）和统计（1
            天）。匿名行为记录保留 30 天。
          </p>
          <p>
            草稿创建后 7 天、礼物发布后 30
            天失效。可在「我的礼物」撤回或删除。删除后立即限制访问，每小时清理过期数据、关联举报和未引用超过一小时的照片。开发环境无自动备份。
          </p>
        </>
      )}
      <p>{contact || "本地演示环境 · 尚未配置运营邮箱"}</p>
      <a href="/report">内容举报</a>
    </div>
  );
}
