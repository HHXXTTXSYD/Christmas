"use client";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  Play,
  ImagePlus,
  Mail,
  Send,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import { Scene } from "../components/Scene";
import { api, track } from "../lib/api";
import { Start } from "../components/Navigation";

export function Home() {
  useEffect(() => track("landing_view"), []);
  return (
    <>
      <div className="hero">
        <div className="copy">
          <div className="script">✦　Merry Christmas　✦</div>
          <h1>
            把心意，变成一份
            <br />
            <em>会发光的</em>圣诞礼物
          </h1>
          <p>
            挂上难忘的照片，写下专属祝福。
            <br />
            亲手点亮一棵 3D 圣诞树，分享给你在乎的人。
          </p>
          <div className="row">
            <Start />
            <a className="outline" href="/demo">
              <Play size={16} fill="currentColor" />
              体验示例
            </a>
          </div>
        </div>
        <Scene home />
      </div>
      <div className="below">
        <section id="how">
          <h2>三步送出你的心意</h2>
          <div className="steps">
            {[
              ["写下祝福", "填上对方的名字和你的心里话"],
              ["装点圣诞树", "上传照片，挑选喜欢的灯光"],
              ["分享惊喜", "复制专属链接或分享二维码"],
            ].map(([title, body], i) => (
              <article key={title}>
                {[<Mail key="m" />, <ImagePlus key="i" />, <Send key="s" />][i]}
                <h3>{title}</h3>
                {body}
              </article>
            ))}
          </div>
        </section>
        <section id="themes">
          <h2>选择礼物模板</h2>
          <div className="steps">
            {["松林暖金", "银雪星夜"].map((name, i) => (
              <a key={name} href={i ? "/demo/snow" : "/demo"}>
                <Sparkles />
                {name} · 体验 <ArrowRight size={17} />
              </a>
            ))}
          </div>
          <p>免费制作 · 最多 3 张照片 · 发布后 30 天有效</p>
          <Interest />
        </section>
        <section id="faq">
          <h2>常见问题</h2>
          {[
            [
              "需要注册吗？",
              "不用。请保留当前浏览器的 Cookie，在「我的礼物」里继续编辑或撤回。",
            ],
            [
              "谁能看到我的礼物？",
              "默认拿到链接的人都可以查看。发布时可以增加口令，请单独发送给对方。",
            ],
            ["可以只送祝福吗？", "可以，不上传照片也能点亮圣诞树。"],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown size={16} />
              </summary>
              {a}
            </details>
          ))}
        </section>
        <footer>
          <a href="/privacy">隐私说明</a>
          <a href="/terms">服务条款</a>
          <a href="/report">内容举报</a>
        </footer>
      </div>
    </>
  );
}
function Interest() {
  const [done, set] = useState("");
  return (
    <button
      onClick={async () => {
        try {
          await api("/events", "POST", { kind: "premium_interest" });
          set("谢谢反馈，未产生订单");
        } catch {
          set("提交失败，点此重试");
        }
      }}
      disabled={done.startsWith("谢谢")}
    >
      {done || "我对 6 张照片的高级版感兴趣"}
    </button>
  );
}
