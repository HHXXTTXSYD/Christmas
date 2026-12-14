"use client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Scene, GiftData } from "../components/Scene";
import { api, prefix, track } from "../lib/api";

export function Publish({ g }: { g: GiftData }) {
  const router = useRouter();
  const [msg, set] = useState("");
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{ code: string }>();
  useEffect(() => track("preview_open"), []);
  return (
    <div className="editor">
      <form
        className="panel"
        onSubmit={handleSubmit(async ({ code }) => {
          if (
            !z
              .string()
              .regex(/^([0-9]{4,12})?$/)
              .safeParse(code).success
          )
            return set("请输入 4–12 位数字");
          try {
            await api("/gifts/" + g.id + "/publish", "POST", {
              revision: g.revision,
              passcode: code,
            });
            router.push("/success/" + g.id);
          } catch (e) {
            set((e as Error).message);
          }
        })}
      >
        <small>04 / 04 · 仅自己可见</small>
        <h2>礼物预览</h2>
        <p>
          免费发布，有效期 30 天。持链接者可查看和截图。清除 Cookie
          后可能失去管理权限。
        </p>
        <label>
          访问口令（选填）
          <input
            {...register("code", { onChange: () => set("") })}
            inputMode="numeric"
            placeholder="4–12 位数字，留空则公开"
          />
        </label>
        {g.locked && <p>重新发布请再次填写口令，留空会解除保护。</p>}
        <label>
          <input type="checkbox" required /> 我有权使用以上内容，并同意
          <a href="/terms" target="_blank">
            服务条款
          </a>
          与
          <a href="/privacy" target="_blank">
            隐私说明
          </a>
        </label>
        <p role="alert">{msg}</p>
        <div className="actions">
          <a href={"/edit/" + g.id}>
            <ArrowLeft size={16} />
            返回编辑
          </a>
          <button disabled={isSubmitting} className="primary">
            免费发布
          </button>
        </div>
      </form>
      <Scene g={g} base={prefix + "/gifts/" + g.id} />
    </div>
  );
}
