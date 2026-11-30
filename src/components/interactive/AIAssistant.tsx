"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MessageCircle, X, Send, ArrowRight, ArrowUpRight, Copy, Check, FolderOpen } from "lucide-react";
import { scrollToTarget } from "@/lib/scroll";
import { gsap } from "@/lib/gsap";
import { profile } from "@/data/profile";
import { askAssistant, welcome, type ChatAction, type ChatMessage } from "@/services/assistant";

/** Event the projects section listens for, so a chat button can open a case study. */
export const OPEN_PROJECT_EVENT = "portfolio:open-project";

const LINK = /(https?:\/\/[^\s]*[^\s.,;:!?)]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;
/** Turn e-mail addresses and URLs inside a reply into real links. */
function linkify(text: string): ReactNode {
  const parts = text.split(LINK);
  if (parts.length === 1) return text;
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const mail = !part.startsWith("http");
    return (
      <a key={i} href={mail ? `mailto:${part}` : part} {...(mail ? {} : { target: "_blank", rel: "noreferrer" })} className="chat-link">
        {mail ? part : part.replace(/^https?:\/\/(www\.)?/, "")}
      </a>
    );
  });
}

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const first = useRef(true);
  /** Tokens of the latest assistant reply and how many are revealed (fake streaming); `shown` is null when idle. */
  const [tokens, setTokens] = useState<string[]>([]);
  const [shown, setShown] = useState<number | null>(null);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => {
    gsap.set(panel.current, { autoAlpha: 0, y: 28, scale: 0.97, transformOrigin: "100% 100%" });
    gsap.set(backdrop.current, { autoAlpha: 0 });
  }, []);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (open) {
      gsap.to(backdrop.current, { autoAlpha: 1, duration: 0.35 });
      gsap.to(panel.current, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "power4.out", onComplete: () => input.current?.focus() });
      const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
    gsap.to(backdrop.current, { autoAlpha: 0, duration: 0.3 });
    gsap.to(panel.current, { autoAlpha: 0, y: 40, scale: 0.96, duration: 0.35, ease: "power3.in" });
    trigger.current?.focus();
  }, [open]);

  // Keep the newest text in view: glide (not jump) whenever the content grows taller.
  const lastH = useRef(0);
  useEffect(() => {
    const el = list.current;
    if (!el || el.scrollHeight === lastH.current) return;
    lastH.current = el.scrollHeight;
    gsap.to(el, { scrollTop: el.scrollHeight - el.clientHeight, duration: 0.6, ease: "power2.out", overwrite: true });
  }, [msgs, busy, shown]);

  /** Reveal a reply word by word at a steady, time-based pace (frame-rate independent), easing in at the start. */
  const stream = (full: string) =>
    new Promise<void>((done) => {
      const toks = full.match(/\s+|[^\s]+/g) ?? [];
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !toks.length) { setShown(null); return done(); }
      const ends: number[] = []; let acc = 0;
      for (const t of toks) ends.push(acc += t.length);
      const RATE = 85; // characters per second
      setTokens(toks); setShown(0);
      const t0 = performance.now();
      const frame = (now: number) => {
        const sec = (now - t0) / 1000;
        const chars = RATE * (sec < 0.4 ? sec * sec / 0.8 : sec - 0.2); // gentle ramp-up for the first 0.4s
        let n = 0; while (n < toks.length && ends[n] <= chars) n++;
        setShown((cur) => (cur === n ? cur : n));
        if (n >= toks.length) { setShown(null); return done(); }
        raf.current = requestAnimationFrame(frame);
      };
      raf.current = requestAnimationFrame(frame);
    });

  const send = async (q: string) => {
    const t = q.trim();
    if (!t || busy) return;
    setText("");
    const next: ChatMessage[] = [...msgs, { role: "user", text: t }];
    setMsgs(next);
    setBusy(true);
    const a = await askAssistant(t, next);
    setShown(0);
    setMsgs([...next, { role: "assistant", text: a.text, actions: a.actions }]);
    await stream(a.text);
    setBusy(false);
  };

  const [copied, setCopied] = useState<string | null>(null);
  const act = (a: ChatAction) => {
    if (a.kind === "copy") {
      navigator.clipboard?.writeText(a.value).then(() => { setCopied(a.value); setTimeout(() => setCopied(null), 1600); });
      return;
    }
    setOpen(false);
    // let the panel start closing before the page moves underneath it
    setTimeout(() => {
      if (a.kind === "section") scrollToTarget(`#${a.id}`);
      else if (a.kind === "project") window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: a.id }));
    }, 250);
  };
  const actionIcon = (a: ChatAction) =>
    a.kind === "copy" ? (copied === a.value ? <Check size={13} /> : <Copy size={13} />)
    : a.kind === "project" ? <FolderOpen size={13} />
    : a.kind === "link" ? <ArrowUpRight size={13} /> : <ArrowRight size={13} />;

  return (
    <>
      <div ref={backdrop} onClick={() => setOpen(false)} className="chat-backdrop" aria-hidden />
      <button ref={trigger} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} className="chat-fab" style={open ? { opacity: 0, pointerEvents: "none" } : undefined}>
        <MessageCircle size={16} /> <span>Ask AI</span>
      </button>

      <div ref={panel} role="dialog" aria-label={`${profile.displayName}'s assistant`} inert={!open} data-lenis-prevent className="chat-panel">
        <header className="chat-toolbar">
          <div className="chat-toolbar-title">
            <div className="chat-avatar">{profile.firstName[0]}.</div>
            <div><h2>{profile.firstName}&apos;s Assistant</h2><p>Projects, skills &amp; experience</p></div>
          </div>
          <button onClick={() => setOpen(false)} aria-label="Close assistant" className="chat-close"><X size={18} /></button>
        </header>

        <div ref={list} className="chat-messages" aria-live="polite" aria-busy={shown !== null}>
          {msgs.length === 0 && (
            <div className="chat-welcome">
              <h3>{welcome.title}</h3>
              <div className="chat-chips">{welcome.suggestions.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}</div>
            </div>
          )}
          {msgs.map((m, i) => {
            const live = shown !== null && i === msgs.length - 1 && m.role === "assistant";
            return (
              <div key={i} className={`chat-message ${m.role === "user" ? "is-user" : ""}`}>
                {m.role === "user" ? <div className="chat-user">{m.text}</div> : (
                  <div className="chat-assistant">
                    <span className="chat-speaker">{profile.firstName}&apos;s Assistant</span>
                    {live ? tokens.slice(0, shown!).map((t, k) => (/^\s+$/.test(t) ? t : <span key={k} className="chat-token">{linkify(t)}</span>)) : linkify(m.text)}
                    {live && <span className="chat-stream-caret" aria-hidden />}
                    {!live && !!m.actions?.length && (
                      <div className="chat-actions">
                        {m.actions.map((a) => a.kind === "link" ? (
                          <a key={a.label} href={a.href} {...(a.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>{a.label}{actionIcon(a)}</a>
                        ) : (
                          <button key={a.label} type="button" onClick={() => act(a)}>
                            {a.kind === "copy" && copied === a.value ? "Copied!" : a.label}{actionIcon(a)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {busy && shown === null && <p className="chat-thinking">Thinking<span className="chat-dots" aria-hidden><i /><i /><i /></span></p>}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="chat-form">
          <div className="chat-input-row">
            <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder={welcome.placeholder} aria-label="Message" className="chat-input" />
            <button type="submit" disabled={!text.trim() || busy} aria-label="Send message" className="chat-send"><Send size={16} /></button>
          </div>
          <p className="chat-input-note">Answers come from the content of this portfolio.</p>
        </form>
      </div>
    </>
  );
}
