"use client";

import { useEffect, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";

let runtimePromise: Promise<ComponentType> | null = null;
function loadRuntime() {
  runtimePromise ??= import("./exact-live-customizer")
    .then(module => module.default)
    .catch(error => { runtimePromise = null; throw error; });
  return runtimePromise;
}

export default function DeferredCustomizer() {
  const [Runtime, setRuntime] = useState<ComponentType | null>(null);
  const [dialog, setDialog] = useState<HTMLElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let started = false;
    let frame = 0;
    const attach = () => {
      const current = document.querySelector<HTMLElement>(".abags-vc-dialog");
      setDialog(previous => previous === current ? previous : current);
      if (!current || started) return;
      started = true;
      loadRuntime().then(Component => {
        if (!disposed) setRuntime(() => Component);
      }, () => {
        if (!disposed) setFailed(true);
      });
    };
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => { frame = 0; attach(); });
    };
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      disposed = true;
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  if (Runtime) return <Runtime />;
  if (!dialog) return null;
  return createPortal(
    <div role="status" aria-live="polite" style={{padding:"0.75rem",textAlign:"center"}}>
      {failed ? <>Nie udało się załadować kreatora. <button type="button" onClick={()=>window.location.reload()}>Odśwież stronę</button></> : "Ładowanie kreatora 3D…"}
    </div>, dialog
  );
}
