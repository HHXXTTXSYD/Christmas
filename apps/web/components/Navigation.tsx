"use client";
import { Gift, ArrowRight, FolderHeart } from "lucide-react";

export function Header() {
  return (
    <header>
      <a href="/" className="brand">
        <Gift />
        GiftMoment
      </a>
      <nav>
        <a href="/#how">制作流程</a>
        <a href="/#themes">礼物模板</a>
        <a href="/#faq">常见问题</a>
      </nav>
      <a href="/mine" className="mine">
        <FolderHeart size={18} />
        我的礼物
      </a>
    </header>
  );
}
export function Start() {
  return (
    <a className="primary" href="/create">
      <Gift size={20} /> 免费制作 <ArrowRight size={18} />
    </a>
  );
}
