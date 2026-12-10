"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { productPath } from "../lib/product-url";
import { heroPhotoSlides, nextHeroSlide, type HeroSlide } from "../lib/storefront-hero-slides";
import { Icon } from "./storefront-icons";

type Props = {
  products: Parameters<typeof heroPhotoSlides>[0];
  cover: { imageUrl: string; alt: string; sizes?: string; srcSet?: string };
};
type Target = HeroSlide & { automatic: boolean };
const rotationDelay = 6000;

export default function StorefrontHeroCarousel({ products, cover }: Props) {
  const slides = useMemo(() => heroPhotoSlides(products), [products]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [failedManual, setFailedManual] = useState(false);
  const cursor = useRef<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const active = selectedId ? slides.find(slide => slide.id === selectedId) : undefined;
  const activeIndex = active ? slides.indexOf(active) : -1;
  const rotationOn = !reducedMotion && !userPaused && slides.length > 1;
  const autoAdvance = rotationOn && !hovering && inView && tabVisible;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReducedMotion(media.matches);
    const visibility = () => setTabVisible(document.visibilityState === "visible");
    motion();
    visibility();
    if (media.addEventListener) media.addEventListener("change", motion);
    else media.addListener(motion);
    document.addEventListener("visibilitychange", visibility);
    const observer = typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.3)), { threshold: 0.3 })
      : null;
    if (observer && root.current) observer.observe(root.current);
    // Without an intersection observer, keep useful manual controls without
    // starting downloads after the visitor has scrolled past the hero.
    return () => {
      observer?.disconnect();
      if (media.removeEventListener) media.removeEventListener("change", motion);
      else media.removeListener(motion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const step = useCallback((direction: 1 | -1, automatic = false) => {
    const candidate = nextHeroSlide(slides, cursor.current, direction);
    if (!candidate) return;
    if (!automatic) setUserPaused(true);
    setFailedManual(false);
    cursor.current = candidate.id;
    setTarget({ ...candidate, automatic });
  }, [slides]);

  useEffect(() => {
    if (!autoAdvance || target) return;
    const timeout = window.setTimeout(() => step(1, true), rotationDelay);
    return () => window.clearTimeout(timeout);
  }, [autoAdvance, target, step]);

  useEffect(() => {
    if (!target) return;
    const request = target;
    const image = new Image();
    function finish(ok: boolean) {
      window.clearTimeout(expiry);
      image.onload = null;
      image.onerror = null;
      if (ok) setSelectedId(request.id);
      else if (!request.automatic) setFailedManual(true);
      setTarget(null);
    }
    const expiry = window.setTimeout(() => finish(false), 12000);
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.fetchPriority = target.automatic ? "low" : "auto";
    image.src = target.imageUrl;
    return () => {
      window.clearTimeout(expiry);
      image.onload = null;
      image.onerror = null;
    };
  }, [target]);

  return (
    <div
      ref={root}
      className="hero-art ab-hero-art ab-hero-carousel"
      role={slides.length ? "region" : undefined}
      aria-roledescription={slides.length ? "karuzela" : undefined}
      aria-label={slides.length ? "Zdjęcia modeli z kolekcji" : undefined}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocusCapture={(event) => {
        if (event.target instanceof HTMLElement && !event.target.closest("[data-hero-rotation]") &&
            !event.currentTarget.contains(event.relatedTarget)) setUserPaused(true);
      }}
      onTouchStart={(event) => {
        const first = event.touches[0];
        touch.current = event.touches.length === 1 && first ? { x: first.clientX, y: first.clientY } : null;
      }}
      onTouchCancel={() => { touch.current = null; }}
      onTouchEnd={(event) => {
        const start = touch.current;
        touch.current = null;
        const end = event.changedTouches[0];
        if (!start || !end || slides.length < 2) return;
        const dx = end.clientX - start.x;
        const dy = end.clientY - start.y;
        if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
      }}
      onKeyDown={(event) => {
        if (slides.length < 2 || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        step(event.key === "ArrowRight" ? 1 : -1);
      }}
    >
      {active ? (
        <img key={active.id} className="hero-product-photo ab-hero-carousel-photo" src={active.imageUrl} alt={active.name} decoding="async" />
      ) : (
        <img className="hero-product-photo" sizes={cover.sizes} srcSet={cover.srcSet} src={cover.imageUrl} alt={cover.alt} fetchPriority="high" decoding="async" />
      )}
      <span className="ab-hero-mobile-edition"><Icon name="thread" size={14}/>Kolekcja Agaty</span>
      {!active && <div className="ab-hero-label"><span>Ręcznie. Oczko po oczku.</span><p>Małe dzieło,<br/><em>które zabierzesz ze sobą.</em></p></div>}
      {slides.length ? (
        <div className="ab-hero-carousel-bar">
          <progress className="ab-hero-mobile-progress" aria-hidden="true" max={slides.length} value={activeIndex + 1} />
          <div className="ab-hero-carousel-current" aria-live={autoAdvance ? "off" : "polite"} aria-atomic="true">
            <a href={active ? productPath(active.id) : "#kolekcja"}>{active?.name ?? "Zobacz kolekcję"}</a>
            <small>{active ? `${activeIndex + 1} / ${slides.length}` : `${slides.length} w kolekcji`}</small>
          </div>
          <div className="ab-hero-carousel-controls">
            {slides.length > 1 && <>
              {!reducedMotion && <button type="button" data-hero-rotation aria-label={userPaused ? "Wznów automatyczne przewijanie" : "Wstrzymaj automatyczne przewijanie"} onClick={() => {
                if (!userPaused && target?.automatic) setTarget(null);
                setUserPaused(paused => !paused);
              }}><span aria-hidden="true">{userPaused ? "▶" : "Ⅱ"}</span></button>}
              <button type="button" aria-label="Poprzedni model" onClick={() => step(-1)}><span aria-hidden="true">‹</span></button>
            </>}
            <button type="button" aria-label="Następny model" onClick={() => step(1)}><span aria-hidden="true">›</span></button>
          </div>
          {failedManual && <small className="ab-hero-carousel-error" role="status">Nie udało się wczytać zdjęcia. Wybierz inny model.</small>}
        </div>
      ) : (
        <a className="ab-hero-caption" href="#kolekcja"><span>Odkryj swój ulubiony model</span><Icon name="thread" size={28}/></a>
      )}
    </div>
  );
}
