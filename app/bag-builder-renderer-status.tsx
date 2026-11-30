"use client";

import { useCallback, useSyncExternalStore } from "react";

export default function BagBuilderRendererStatus({ stage, onRetry }: {
  stage: HTMLElement;
  onRetry: () => void;
}) {
  const subscribe = useCallback((notify: () => void) => {
    const observer = new MutationObserver(notify);
    observer.observe(stage, {
      attributes: true,
      attributeFilter: ["data-abags-fidelity3d-error", "data-abags-final3d"],
    });
    return () => observer.disconnect();
  }, [stage]);
  const getSnapshot = useCallback(() => stage.dataset.abagsFidelity3dError
    || (stage.dataset.abagsFinal3d === "fallback" ? "unverified-frame" : ""), [stage]);
  const problem = useSyncExternalStore(subscribe, getSnapshot, () => "");

  if (!problem) return null;

  return <aside className="abags-renderer-status" aria-label="Stan podglądu torebki">
    <div role="status" aria-live="polite" aria-atomic="true">
      <strong>Podgląd uproszczony</strong>
      <p>{problem.includes("context-lost")
        ? "Widok 3D został przerwany. Wybrane opcje pozostają w projekcie; możesz je zmieniać i zapisać."
        : "Nie udało się wyświetlić widoku 3D. Wybrane opcje pozostają w projekcie; możesz je zmieniać i zapisać."}</p>
    </div>
    <button type="button" onClick={onRetry}>Spróbuj ponownie w 3D</button>
  </aside>;
}
