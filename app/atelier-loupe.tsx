"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";
import { initialView, loupeHash, parseLoupeHash, photoGeometry, photoPoint, type LoupeView } from "../lib/atelier-loupe";
import "./atelier-loupe.css";

type Model = { id: string; name: string; price: number; detail: string; imageUrl?: string | null };
type Props = { products: Model[]; email: string; title?: string; introduction?: string; eyebrow?: string };
const price = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN", maximumFractionDigits: 2, minimumFractionDigits: 0 });

const subscribeOrigin = () => () => {};
const browserOrigin = () => window.location.origin;
const serverOrigin = () => "";

export default function AtelierLoupe({ products, email, title, introduction, eyebrow }: Props) {
  const models = products.filter(product => product.imageUrl);
  const [view, setView] = useState<LoupeView>(() => initialView(""));
  const [notice, setNotice] = useState("");
  const [manualLink, setManualLink] = useState("");
  const origin = useSyncExternalStore(subscribeOrigin, browserOrigin, serverOrigin);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });
  const [loaded, setLoaded] = useState({ url: "", ratio: 1, failed: false });
  const photograph = useRef<HTMLImageElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const model = models.find(product => product.id === view.id) ?? models[0];
  const modelIds = JSON.stringify(models.map(product => product.id));
  const imageUrl = model?.imageUrl ?? "";
  const ready = loaded.url === imageUrl && !loaded.failed && frameSize.width > 0;
  const failed = loaded.url === imageUrl && loaded.failed;
  const selectedView = { ...view, id: model?.id ?? "" };
  const geometry = photoGeometry(frameSize.width, frameSize.height, loaded.ratio, view);
  const link = origin && model ? origin + "/" + loupeHash(selectedView) : "";

  useEffect(() => {
    const ids = JSON.parse(modelIds) as string[];
    if (ids.length === 0) return;
    function navigate() {
      const hash = window.location.hash;
      if (hash !== "#detale" && hash !== "#sploty" && !hash.startsWith("#detale/")) return;
      const requested = parseLoupeHash(hash);
      if (requested && ids.includes(requested.id)) {
        setView(requested);
        setNotice("");
      } else if (hash.startsWith("#detale/")) {
        setView(initialView(ids[0]));
        setNotice("Ten widok jest niedostępny. Wybierz zdjęcie z aktualnej kolekcji.");
      }
      setManualLink("");
      requestAnimationFrame(() => {
        section.current?.scrollIntoView({ block: "start", behavior: "instant" });
        section.current?.focus({ preventScroll: true });
      });
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    window.addEventListener("abags:loupe-navigation", navigate);
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("abags:loupe-navigation", navigate);
    };
  }, [modelIds]);

  useEffect(() => {
    const img = photograph.current;
    if (img?.complete && img.naturalHeight > 0) {
      setLoaded({ url: imageUrl, ratio: img.naturalWidth / img.naturalHeight, failed: false });
    }
  }, [imageUrl]);

  const hasModels = models.length > 0;
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const measure = () => setFrameSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasModels]);

  if (!model) return null;

  function changeView(next: LoupeView) {
    setView(next);
    setNotice("");
    setManualLink("");
    if (window.location.hash.startsWith("#detale/")) {
      window.history.replaceState(window.history.state, "", loupeHash(next));
    }
  }

  function pointAt(event: PointerEvent<HTMLButtonElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    changeView({ id: model.id, zoom: view.zoom === 1 ? 2 : view.zoom,
      x: photoPoint((event.clientX - bounds.left) / bounds.width * 100),
      y: photoPoint((event.clientY - bounds.top) / bounds.height * 100) });
  }

  function movePoint(event: KeyboardEvent<HTMLButtonElement>) {
    const steps: Record<string, [number, number]> = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    changeView({ id: model.id, zoom: Math.max(2, view.zoom), x: photoPoint(view.x + step[0]), y: photoPoint(view.y + step[1]) });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice("Link do tego ujęcia został skopiowany.");
    } catch {
      setManualLink(link);
      setNotice("Zaznacz i skopiuj link do tego ujęcia.");
    }
  }

  const question = `Dzień dobry, interesuje mnie ${model.name}. Oglądam to ujęcie:\n${link}\n\nChciałabym zapytać o ten detal: `;
  return (
    <section className="ab-section craft-loupe" id="detale" aria-labelledby="craft-loupe-title" ref={section} tabIndex={-1}>
      <div className="craft-loupe-heading">
        <p className="ab-eyebrow">{eyebrow || "Z pracowni Agaty"}</p>
        <h2 id="craft-loupe-title">{title || <>Pod lupą <em>Agaty.</em></>}</h2>
        <p>{introduction || "Wybierz torebkę i przyjrzyj się z bliska każdemu oczku, uchwytom i wykończeniu."}</p>
      </div>
      <div className="craft-loupe-layout">
        <figure className="craft-loupe-plate">
          <div className="craft-loupe-frame" ref={frame}>
            {failed ? <p>Zdjęcie jest chwilowo niedostępne.</p> :
              <img key={imageUrl} ref={photograph} src={imageUrl} alt={`${model.name} — zdjęcie z pracowni Agaty`} loading="lazy" decoding="async"
                style={ready ? geometry : undefined}
                onLoad={event => { const img = event.currentTarget; setLoaded({ url: imageUrl, ratio: img.naturalWidth / img.naturalHeight, failed: false }); }}
                onError={() => setLoaded({ url: imageUrl, ratio: 1, failed: true })}/>}
          </div>
          <figcaption><span>{model.name}</span><span>{view.zoom}×</span></figcaption>
        </figure>
        <div className="craft-loupe-panel">
          <fieldset><legend>Wybierz model</legend>
            <div className="craft-loupe-models">{models.map(item => (
              <button type="button" key={item.id} title={item.name} aria-label={item.name} aria-pressed={model.id === item.id}
                onClick={() => changeView(initialView(item.id))}>
                <img src={item.imageUrl!} alt="" loading="lazy" decoding="async"/>
              </button>))}</div>
          </fieldset>
          <div className="craft-loupe-model-title" aria-live="polite"><h3>{model.name}</h3><span>{price.format(model.price)}</span></div>
          {model.detail && <p className="craft-loupe-description">{model.detail}</p>}
          {!failed && <div className="craft-loupe-inspector">
            <fieldset><legend>Powiększenie</legend><div className="craft-loupe-zoom">{[1, 2, 3].map(zoom =>
              <button type="button" key={zoom} aria-pressed={view.zoom === zoom} onClick={() => changeView(zoom === 1 ? initialView(model.id) : { ...selectedView, zoom })}>{zoom}×</button>
            )}</div></fieldset>
            <div className="craft-loupe-navigator">
              <button type="button" className="craft-loupe-map" aria-label="Wybierz fragment zdjęcia" aria-describedby="craft-loupe-hint"
                onPointerDown={event => { if (!event.isPrimary || event.button !== 0) return; event.currentTarget.setPointerCapture(event.pointerId); pointAt(event); }}
                onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) pointAt(event); }}
                onClick={event => { if (event.detail === 0) changeView({ ...selectedView, zoom: Math.max(2, view.zoom) }); }} onKeyDown={movePoint}>
                <img src={imageUrl} alt="" loading="lazy"/><i aria-hidden="true" style={{ left: view.x + "%", top: view.y + "%" }}/>
              </button>
              <p id="craft-loupe-hint">Wskaż detal na miniaturze. Możesz też przesuwać punkt strzałkami na klawiaturze.</p>
            </div>
          </div>}
          <div className="craft-loupe-actions">
            {email && link && <a className="ab-button" href={`mailto:${email}?subject=${encodeURIComponent("Pytanie o detal — " + model.name)}&body=${encodeURIComponent(question)}`}>Zapytaj Agatę o ten detal</a>}
            <button type="button" className="ab-text-button" disabled={!link} onClick={copyLink}>Kopiuj link do ujęcia</button>
          </div>
          {notice && <p className="craft-loupe-status" role="status">{notice}</p>}
          {manualLink && <input readOnly aria-label="Link do ujęcia" value={manualLink} onFocus={event => event.currentTarget.select()}/>}
        </div>
      </div>
    </section>
  );
}

export function openLoupe(id: string) {
  const hash = loupeHash(initialView(id));
  if (window.location.hash === hash) window.dispatchEvent(new Event("abags:loupe-navigation"));
  else window.location.hash = hash;
}
