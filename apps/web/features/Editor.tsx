"use client";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowRight, ImagePlus } from "lucide-react";
import { Scene, sample, GiftData } from "../components/Scene";
import { api, prefix, upload } from "../lib/api";

export function Editor({ initial }: { initial: GiftData }) {
  const router = useRouter();
  const [g, set] = useState(initial),
    [step, go] = useState(0),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    [pct, progress] = useState(-1);
  const [retry, again] = useState<null | { file: File; i: number }>(null);
  const path = "/gifts/" + g.id;
  const rev = useRef(g.revision),
    dirty = useRef(false),
    pending = useRef(Promise.resolve(true));
  const [saving, savingState] = useState(false);
  const editNumber = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    document.querySelector("main")?.scrollTo(0, 0);
  }, [step]);
  const save = useCallback(
    (d: GiftData) => {
      const number = editNumber.current;
      savingState(true);
      const task = pending.current.then(async () => {
        try {
          const next = await api(path, "PATCH", {
            ...d,
            revision: rev.current,
          });
          rev.current = next.revision;
          if (task === pending.current && number === editNumber.current) {
            savingState(false);
            dirty.current = false;
            warn("");
          }
          return true;
        } catch (e) {
          savingState(false);
          warn((e as Error).message);
          return false;
        }
      });
      pending.current = task;
      return task;
    },
    [path],
  );
  useEffect(() => {
    if (!dirty.current) return;
    timer.current = setTimeout(() => void save(g), 550);
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("beforeunload", leave);
    };
  }, [g, save]);
  function change(
    v: Partial<GiftData> | ((current: GiftData) => Partial<GiftData>),
  ) {
    editNumber.current++;
    savingState(true);
    dirty.current = true;
    set((current) => ({
      ...current,
      ...(typeof v === "function" ? v(current) : v),
    }));
    warn("");
  }
  async function add(file: File, i: number) {
    lock(true);
    progress(0);
    again(null);
    try {
      if (
        file.size > 10485760 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw Error("请使用 10 MB 内的 JPG、PNG 或 WebP");
      const a = await upload(path, file, progress);
      change((current) => {
        const ids = [...current.asset_ids];
        ids[i] = a;
        return { asset_ids: ids };
      });
    } catch (e) {
      warn((e as Error).message);
      again({ file, i });
    } finally {
      lock(false);
      progress(-1);
    }
  }
  function picker(i: number) {
    return (
      <label className="picker">
        {i === g.asset_ids.length ? (
          <>
            <ImagePlus />
            添加照片
          </>
        ) : (
          "替换"
        )}
        <input
          disabled={busy}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void add(file, i);
            e.target.value = "";
          }}
        />
      </label>
    );
  }
  async function next() {
    if (!g.recipient.trim() || (step > 0 && !g.message.trim())) {
      warn("请填写" + (step ? "祝福" : "收礼人"));
      return;
    }
    lock(true);
    clearTimeout(timer.current);
    const ok = await save(g);
    lock(false);
    if (ok) {
      if (step === 2) router.push("/preview/" + g.id);
      else go(step + 1);
    }
  }
  return (
    <div className="editor">
      <div className="panel">
        <small>
          0{step + 1} / 04　 ·　
          {error
            ? "请检查输入"
            : busy
              ? "处理中…"
              : saving
                ? "正在保存…"
                : "草稿已保存"}
        </small>
        <h2>
          {["这份礼物送给谁？", "留下你们的回忆", "挑选圣诞树风格"][step]}
        </h2>
        {step === 0 ? (
          <>
            <label>
              收礼人
              <input
                maxLength={30}
                value={g.recipient}
                placeholder="对方的名字或昵称"
                onChange={(e) => change({ recipient: e.target.value })}
              />
            </label>
            <label>
              你的署名（选填）
              <input
                maxLength={30}
                value={g.sender}
                placeholder="写下你的名字"
                onChange={(e) => change({ sender: e.target.value })}
              />
            </label>
            <p>草稿保留 7 天，请使用当前浏览器继续制作。</p>
          </>
        ) : step === 1 ? (
          <>
            <label>
              祝福语 · {g.message.length}/500
              <textarea
                maxLength={500}
                value={g.message}
                onChange={(e) => change({ message: e.target.value })}
              />
            </label>
            <button onClick={() => change({ message: sample.message })}>
              填入示例祝福
            </button>
            <p>照片（可选）· 还可添加 {3 - g.asset_ids.length} 张</p>
            <div className="photos">
              {g.asset_ids.map((a, i) => (
                <div key={a}>
                  <img
                    src={prefix + path + "/assets/" + a + "?small=true"}
                    alt="正方形裁剪预览"
                  />
                  {picker(i)}
                  {i > 0 && (
                    <button
                      disabled={busy}
                      onClick={() => {
                        again(null);
                        const ids = [...g.asset_ids];
                        ids.splice(i, 1);
                        ids.splice(i - 1, 0, a);
                        change({ asset_ids: ids });
                      }}
                    >
                      前移
                    </button>
                  )}
                  <button
                    className="removePhoto"
                    disabled={busy}
                    onClick={() => {
                      if (!confirm("从草稿移除第 " + (i + 1) + " 张照片？"))
                        return;
                      again(null);
                      change({ asset_ids: g.asset_ids.filter((b) => a !== b) });
                    }}
                  >
                    删除
                  </button>
                </div>
              ))}
              {g.asset_ids.length < 3 && picker(g.asset_ids.length)}
            </div>
            {pct >= 0 && <p>上传中 {pct}%</p>}
            {retry && (
              <button onClick={() => add(retry.file, retry.i)}>重试上传</button>
            )}
            <p>
              仅上传有权使用的照片，涉及未成年人须获合法授权。单张 ≤ 10 MB。
            </p>
          </>
        ) : (
          <>
            {["pine", "snow"].map((t, i) => (
              <button
                key={t}
                className={g.template_id === t ? "primary" : "outline"}
                onClick={() => change({ template_id: t })}
              >
                {i ? "银雪星夜" : "松林暖金"}
              </button>
            ))}
          </>
        )}
        <p role="alert">{error}</p>
        <div className="actions">
          {step > 0 && (
            <button disabled={busy} onClick={() => go(step - 1)}>
              上一步
            </button>
          )}
          <button className="primary" disabled={busy} onClick={next}>
            {step === 2 ? "预览礼物" : "下一步"}
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
      <Scene g={g} base={prefix + path} />
    </div>
  );
}
