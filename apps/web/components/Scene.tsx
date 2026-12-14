"use client";
import dynamic from "next/dynamic";
import { Component, useCallback, useState, useEffect, useRef } from "react";
import { Mail, Music2, Pause, Play, X, Rotate3D } from "lucide-react";
const Tree = dynamic(() => import("./Tree"), { ssr: false });
export type GiftData = {
  id: string;
  slug: string;
  sender: string;
  recipient: string;
  message: string;
  template_id: string;
  asset_ids: string[];
  revision: number;
  expires: string;
  status: string;
  locked: boolean;
};
export const sample = {
  recipient: "最特别的你",
  sender: "一直惦记你的人",
  message:
    "愿你在每一个飘雪的日子里，都有热茶、有拥抱、有说不完的快乐。\n\n圣诞快乐，明年也要一起看雪呀！",
  template_id: "pine",
  asset_ids: ["0", "1", "2"],
} as GiftData;
class Boundary extends Component<{
  children: React.ReactNode;
  backup: React.ReactNode;
}> {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  render() {
    return this.state.bad ? this.props.backup : this.props.children;
  }
}
function Music() {
  const [playing, set] = useState(false),
    audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!playing) return;
    const ctx = audio.current!;
    let i = 0;
    function tick() {
      const o = ctx.createOscillator(),
        v = ctx.createGain(),
        t = ctx.currentTime;
      o.frequency.value =
        440 *
        2 **
          ([0, 3, 7, 10, 7, 3, 5, 7, 0, 3, 12, 10, 7, 5, 3, -2][i++ % 16] / 12);
      o.connect(v);
      v.connect(ctx.destination);
      v.gain.setValueAtTime(0.07, t);
      v.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      o.start();
      o.stop(t + 2);
    }
    tick();
    const timer = setInterval(tick, 520);
    return () => {
      clearInterval(timer);
      void ctx.close();
    };
  }, [playing]);
  return (
    <button
      className={playing ? "active" : ""}
      aria-label={playing ? "暂停音乐" : "播放音乐"}
      onClick={() => {
        if (!playing) audio.current = new AudioContext();
        set(!playing);
      }}
    >
      <Music2 size={18} />
    </button>
  );
}
export function Scene({
  g = sample,
  base = "",
  home = false,
}: {
  g?: GiftData;
  base?: string;
  home?: boolean;
}) {
  const [selected, pick] = useState(-2),
    [bad, setBad] = useState(false),
    [motion, set] = useState(false);
  const fail = useCallback(() => setBad(true), []);
  useEffect(() => {
    set(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!document.createElement("canvas").getContext("webgl2")) fail();
  }, [fail]);
  const images = g.asset_ids.map((a) =>
    base ? base + "/assets/" + a + "?small=true" : "/" + a + ".svg",
  );
  const backup = (
    <div className="backup">
      <div>
        <img src="/pine.svg" alt="圣诞树" />
      </div>
      {images.map((s, i) => (
        <button className="snap" key={s} onClick={() => pick(i)}>
          <img src={s} alt={"回忆 " + (i + 1)} />
        </button>
      ))}
    </div>
  );
  return (
    <div className={"scene " + (motion ? "" : "paused")}>
      <div className="halo" />
      {bad ? (
        backup
      ) : (
        <Boundary backup={backup}>
          <Tree
            images={images}
            onPhoto={pick}
            motion={motion}
            fail={fail}
            snow={g.template_id === "snow"}
          />
        </Boundary>
      )}
      {!home && (
        <div className="tools">
          <Music />
          <button
            aria-label={motion ? "暂停动画" : "开启动画"}
            onClick={() => set(!motion)}
          >
            {motion ? <Pause size={16} /> : <Play size={16} />}
          </button>
        </div>
      )}
      {home ? (
        <div className="hint">
          {!bad && (
            <>
              <Rotate3D size={17} /> 拖动旋转 ·{" "}
            </>
          )}
          点击照片查看
        </div>
      ) : (
        <button className="letter primary" onClick={() => pick(-1)}>
          <Mail size={19} /> 打开祝福信
        </button>
      )}
      {selected !== -2 && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onClose={() => pick(-2)}
        >
          <button aria-label="关闭" onClick={() => pick(-2)}>
            <X />
          </button>
          {selected === -1 ? (
            <>
              <h2>致 {g.recipient || "最特别的你"}</h2>
              <p>{g.message || "在这里写下你的祝福"}</p>
              <p style={{ textAlign: "right" }}>{g.sender}</p>
            </>
          ) : (
            <img src={images[selected]?.split("?")[0]} alt="照片暂时无法加载" />
          )}
        </dialog>
      )}
    </div>
  );
}
