"use client";
import { useState, useEffect } from "react";
import { Gift, ArrowRight } from "lucide-react";
import { Scene, sample, GiftData } from "../components/Scene";
import { api, prefix, track } from "../lib/api";
import { Start, Header } from "../components/Navigation";
import { Home } from "./Home";
import { Editor } from "./Editor";
import { Publish } from "./Publish";
import { Manage } from "./Manage";
import { Info } from "./Info";

type SiteProps = {
  page: string;
  id: string;
  reportSlug: string;
  theme: "pine" | "snow";
};
function Route({ page, id, reportSlug, theme }: SiteProps) {
  const [g, set] = useState<GiftData | null>(null),
    [list, listing] = useState<GiftData[]>([]),
    [error, warn] = useState(""),
    [opened, open] = useState(false),
    [locked, lock] = useState(false);
  const path = "/public/gifts/" + id;
  useEffect(() => {
    let active = true;
    if (page === "demo") {
      track("demo_open");
      set({ ...sample, template_id: id || "pine" });
      return;
    }
    if (
      !["edit", "preview", "create", "manage", "success", "mine", "g"].includes(
        page,
      )
    )
      return;
    const timer = setTimeout(() => {
      api(
        page === "g"
          ? path
          : page === "create"
            ? "/gifts?template_id=" + theme
            : page === "mine"
              ? "/gifts"
              : "/gifts/" + id,
        page === "create" ? "POST" : "GET",
      )
        .then((v) => {
          if (!active) return;
          if (page === "mine") listing(v);
          else {
            if (page === "create")
              history.replaceState(null, "", "/edit/" + v.id);
            set(v);
          }
        })
        .catch((e) => {
          if (e.message === "请输入礼物口令") lock(true);
          else warn(e.message);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, id, path, theme]);
  if (locked)
    return (
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api(path + "/unlock", "POST", {
              passcode: new FormData(e.currentTarget).get("code"),
            });
            location.reload();
          } catch (e) {
            warn((e as Error).message);
          }
        }}
      >
        <label>
          请输入礼物口令
          <input name="code" type="password" inputMode="numeric" />
        </label>
        <button className="primary">解锁</button>
        {error}
      </form>
    );
  if (error)
    return (
      <div className="panel">
        {error}
        <p>
          <a href="/">返回首页</a>
        </p>
      </div>
    );
  if (!page) return <Home />;
  if (["privacy", "terms", "report"].includes(page))
    return <Info page={page} reportSlug={reportSlug} />;
  if (page === "mine")
    return (
      <div className="panel">
        <h2>我的礼物</h2>
        {list.map((v) => (
          <a className="item" key={v.id} href={"/manage/" + v.id}>
            {v.recipient || "未命名"} ·{" "}
            {v.slug ? "已发布" : v.status === "draft" ? "草稿" : "已撤回"}{" "}
            <ArrowRight size={17} />
          </a>
        ))}
        {!list.length && <p>当前浏览器还没有礼物</p>}
        <Start />
      </div>
    );
  if (!g)
    return (
      <div className="panel">
        {[
          "demo",
          "create",
          "edit",
          "manage",
          "g",
          "success",
          "preview",
        ].includes(page)
          ? "正在准备礼物…"
          : "页面不存在"}
      </div>
    );
  if (page === "g" || page === "demo")
    return (
      <div className="receive">
        {opened ? (
          <>
            <h2>致 {g.recipient}</h2>
            <Scene g={g} base={page === "demo" ? "" : prefix + path} />
            <a
              href={
                g.template_id === "snow" ? "/create?template=snow" : "/create"
              }
            >
              GiftMoment · 我也要制作
            </a>
            {page === "g" && <a href={"/report?slug=" + id}>举报</a>}
          </>
        ) : (
          <>
            <Gift size={100} strokeWidth={1} />
            <h1>送给最特别的你</h1>
            <button
              className="primary"
              onClick={() => {
                open(true);
                track("gift_revealed", page === "g" ? id : "");
              }}
            >
              拆开礼物
            </button>
          </>
        )}
      </div>
    );
  if (page === "preview") return <Publish g={g} />;
  if (page === "manage" || page === "success")
    return <Manage g={g} success={page === "success"} />;
  return <Editor initial={g} />;
}
export default function Site(p: SiteProps) {
  return (
    <main>
      <div className="sky" />
      {!["demo", "g"].includes(p.page) && <Header />}
      <Route key={p.page + p.id} {...p} />
    </main>
  );
}
