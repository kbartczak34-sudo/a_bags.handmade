"use client";

import { fetchPublicSiteContent } from "./public-site-content-client";
import { fetchPublicProducts } from "./public-products-client";
import {
  type CSSProperties,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Script from "next/script";
import {Icon} from "./storefront-icons";
import {EditorialAtelier,EditorialHelp,openShopping} from "./storefront-editorial";
import AtelierLoupe from "./atelier-loupe";
import { productPath } from "../lib/product-url";
import { storefrontSalesNotice, storefrontSalesPaused } from "../lib/storefront-sales-mode";
import { getCatalogColor, normalizeCatalogSearch } from "../lib/storefront-catalog";
import { standardShippingAmount, type CatalogProduct } from "../lib/catalog";
import { productComplianceComplete } from "../lib/product-compliance";
import { buildCartInquiry, MAX_CART_MODELS, MAX_CART_QUANTITY, restoreCart, updateCartQuantity } from "../lib/storefront-cart";
import { whatsappHref } from "./public-contact";
import {
  defaultSiteContent,
} from "../lib/site-content-shared";

const defaultHeroImageUrl = "/images/limitowana-kolekcja.jpg";
const defaultHeroSrcSet = [480, 768, 1024, 1536]
  .map((width) => `/images/limitowana-kolekcja-${width}.webp ${width}w`)
  .join(", ");
// The square source fills the taller side of the crop on tablet/desktop.
const defaultHeroSizes = "(max-width: 600px) calc(100vw - 32px), (max-width: 800px) 520px, (max-width: 1120px) 560px, max(630px, min(calc(52vw - 28px), 908px))";

const priceFormatter = new Intl.NumberFormat("pl-PL", {
  style: "currency",
  currency: "PLN",
});

type StorefrontReview = {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
};

export default function Home() {
  const [siteContent, setSiteContent] = useState(defaultSiteContent);
  const [heroImageUrl, setHeroImageUrl] = useState(defaultHeroImageUrl);
  const usesDefaultHero = heroImageUrl === defaultHeroImageUrl;
  const cartName = storefrontSalesPaused ? "Moja lista" : siteContent.navigation.cart;
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogColor, setCatalogColor] = useState("");
  const [catalogMax, setCatalogMax] = useState("");
  const [catalogSort, setCatalogSort] = useState("default");
  const [comparedIds, setComparedIds] = useState<string[]>([]);
  const [catalogLimit, setCatalogLimit] = useState(6);
  const shopping = siteContent.shopping ?? defaultSiteContent.shopping;
  const attributes = shopping.attributes;
  const catalogColors = useMemo(() => Array.from(new Set(products.map((p) => getCatalogColor(p, attributes[p.id]?.color)).filter(Boolean))).sort((a, b) => a.localeCompare(b, "pl")), [products, attributes]);
  const visibleProducts = useMemo(() => {
    const query = normalizeCatalogSearch(catalogQuery);
    const result = products.filter((p) => {
      const a = attributes[p.id];
      const color = getCatalogColor(p, a?.color);
      return (!query || normalizeCatalogSearch([p.name, p.detail, p.stitchType, color, a?.shape, a?.handles, a?.flap].filter(Boolean).join(" ")).includes(query))
        && (!catalogColor || color === catalogColor)
        && (!catalogMax || p.price <= Number(catalogMax));
    });
    if (catalogSort === "price-asc") result.sort((a, b) => a.price - b.price);
    if (catalogSort === "price-desc") result.sort((a, b) => b.price - a.price);
    if (catalogSort === "name") result.sort((a, b) => a.name.localeCompare(b.name, "pl"));
    return result;
  }, [products, attributes, catalogQuery, catalogColor, catalogMax, catalogSort]);
  const comparedProducts = products.filter((p) => comparedIds.includes(p.id));
  useEffect(() => {
    const revealProduct = () => {
      setCatalogQuery("");
      setCatalogColor("");
      setCatalogMax("");
      setCatalogLimit(Number.MAX_SAFE_INTEGER);
    };
    window.addEventListener("abags:reveal-product", revealProduct);
    return () => window.removeEventListener("abags:reveal-product", revealProduct);
  }, []);
  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get("wybierz");
    if (!id || !products.some(item => item.id === id)) return;
    if (catalogLimit < products.length) {
      window.dispatchEvent(new Event("abags:reveal-product"));
      return;
    }
    const card = document.querySelector<HTMLElement>(`.product-card[data-abags-product-id="${CSS.escape(id)}"]`);
    if (!card) return;
    const open = () => {
      const button = card.querySelector<HTMLButtonElement>(".product-preview-trigger");
      if (!button) return;
      observer.disconnect();
      url.searchParams.delete("wybierz");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      button.click();
    };
    const observer = new MutationObserver(open);
    observer.observe(card, { childList: true, subtree: true });
    open();
    return () => observer.disconnect();
  }, [products, catalogLimit]);
  const [reviews, setReviews] = useState<StorefrontReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewPending, setReviewPending] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPending, setCheckoutPending] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutAvailability, setCheckoutAvailability] = useState<"loading" | "available" | "unavailable" | "unknown">("loading");
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0);
  const [paymentNotice, setPaymentNotice] = useState("");
  const cartRestored = useRef(false);
  const checkoutErrorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let active = true;
    fetchPublicSiteContent()
      .then((data) => {
        if (!active) return;
        setSiteContent(data.content);
        setHeroImageUrl(data.heroImageUrl);
      })
      .catch(() => {
        // Domyślne treści pozostają widoczne, gdy ustawienia są chwilowo niedostępne.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchPublicProducts()
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !Array.isArray(data.products)) {
          throw new Error(data.error ?? "Nie udało się wczytać produktów.");
        }
        return data.products as CatalogProduct[];
      })
      .then((items) => {
        if (!active) return;
        setProducts(items);
        setCatalogError("");
      })
      .catch(() => {
        if (active) {
          setCatalogError("Nie udało się odświeżyć produktów. Spróbuj ponownie za chwilę.");
        }
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, [catalogAttempt]);

  useEffect(() => {
    if (storefrontSalesPaused) return;
    const request = new AbortController();
    fetch("/api/legal-status", { cache: "no-store", signal: request.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Status sklepu niedostępny.");
        const status = await response.json();
        if (typeof status.onlineCheckoutAvailable !== "boolean") {
          throw new Error("Brak statusu płatności.");
        }
        if (!request.signal.aborted) {
          setCheckoutAvailability(status.onlineCheckoutAvailable ? "available" : "unavailable");
        }
      })
      .catch(() => {
        if (!request.signal.aborted) setCheckoutAvailability("unknown");
      });
    return () => request.abort();
  }, [availabilityAttempt]);

  useEffect(() => {
    let active = true;
    fetch("/api/reviews", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !Array.isArray(data.reviews)) {
          throw new Error(data.error ?? "Nie udało się wczytać opinii.");
        }
        return data.reviews as StorefrontReview[];
      })
      .then((items) => {
        if (active) setReviews(items);
      })
      .catch(() => {
        if (active) setReviewError("Nie udało się wczytać opinii.");
      })
      .finally(() => {
        if (active) setReviewsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let restoredCart: Record<string, number> = {};

    try {
      const savedCart = window.localStorage.getItem("abags-cart");
      if (savedCart) restoredCart = restoreCart(JSON.parse(savedCart));
    } catch {
      // The cart can still be used during this visit if storage is unavailable.
    }

    const url = new URL(window.location.href);
    const paymentCancelled = url.searchParams.get("platnosc") === "anulowana";
    if (paymentCancelled) {
      url.searchParams.delete("platnosc");
      window.history.replaceState({}, "", `${url.pathname}${url.hash}`);
    }

    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      cartRestored.current = true;
      setCart(restoredCart);
      if (paymentCancelled) {
        setPaymentNotice("Płatność została anulowana. Twój koszyk nadal na Ciebie czeka.");
        setCartOpen(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!cartRestored.current) return;
    try {
      window.localStorage.setItem("abags-cart", JSON.stringify(cart));
    } catch {
      // Storage can be disabled or full in an embedded browser.
    }
  }, [cart]);

  useEffect(() => {
    const modalOpen = cartOpen || checkoutOpen;
    document.body.classList.toggle("modal-open", modalOpen);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setCartOpen(false);
        setCheckoutOpen(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.classList.remove("modal-open");
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [cartOpen, checkoutOpen]);

  useEffect(() => {
    if (!checkoutError) return;
    checkoutErrorRef.current?.focus();
  }, [checkoutError]);

  useEffect(() => {
    const instagramWindow = window as typeof window & {
      instgrm?: { Embeds?: { process?: () => void } };
    };
    instagramWindow.instgrm?.Embeds?.process?.();
  }, [siteContent.instagram.profileUrl, siteContent.instagram.visible]);

  const cartItems = useMemo(
    () =>
      products
        .filter((product) => Object.hasOwn(cart, product.id))
        .map((product) => ({ ...product, quantity: cart[product.id] })),
    [cart, products],
  );

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const missingCartIds = !catalogLoading && !catalogError
    ? Object.keys(cart).filter((id) => !products.some((product) => product.id === id))
    : [];
  const cartPaymentAvailable = !storefrontSalesPaused && checkoutAvailability === "available" &&
    cartItems.length > 0 && cartItems.every(productComplianceComplete);
  const cartInquiry = buildCartInquiry(cartItems);
  const cartEmailHref = `mailto:${siteContent.contact.email}?subject=${encodeURIComponent("Zapytanie o torebki A-Bags")}&body=${encodeURIComponent(cartInquiry)}`;
  const cartWhatsAppHref = whatsappHref(siteContent.contact.whatsappNumber, cartInquiry);
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.unitAmount * item.quantity,
    0,
  ) / 100;
  const delivery = cartCount === 0 ? 0 : standardShippingAmount / 100;
  const total = subtotal + delivery;
  const themeStyle = {
    "--ink": siteContent.theme.ink,
    "--paper": siteContent.theme.paper,
    "--cream": siteContent.theme.cream,
    "--peach": siteContent.theme.accent,
    "--plum": siteContent.theme.accentDark,
    "--rose": siteContent.theme.accent,
    "--rose-deep": siteContent.theme.accentDark,
    "--rose-pale": siteContent.theme.accentLight,
  } as CSSProperties;
  const contactHref = `mailto:${siteContent.contact.email}?subject=${encodeURIComponent(
    "Zapytanie o torebkę a_bags.handmade",
  )}`;

  const closeMenu = () => setMenuOpen(false);

  const retryCatalog = () => {
    setCatalogError("");
    setCatalogLoading(true);
    setCatalogAttempt((attempt) => attempt + 1);
  };

  const addToCart = (productId: string) => {
    setCart((current) => updateCartQuantity(current, productId, 1));
    setCartOpen(true);
  };

  const changeQuantity = (productId: string, delta: number) => {
    setCart((current) => updateCartQuantity(current, productId, delta));
  };

  const openCheckout = () => {
    if (!cartPaymentAvailable) return;
    setCartOpen(false);
    setCheckoutError("");
    setCheckoutOpen(true);
  };

  const handleCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cartPaymentAvailable || checkoutPending) return;
    setCheckoutPending(true);
    setCheckoutError("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const termsAccepted = formData.get("termsAccepted") === "on";

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          termsAccepted,
          items: cartItems.map((item) => ({
            id: item.id,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string") {
        throw new Error(data.error ?? "Nie udało się rozpocząć płatności.");
      }

      window.location.assign(data.url);
    } catch (error) {
      setCheckoutError(
        error instanceof Error
          ? error.message
          : "Nie udało się rozpocząć płatności.",
      );
      setCheckoutPending(false);
    }
  };

  const handleReviewSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setReviewPending(true);
    setReviewMessage("");
    setReviewError("");

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: String(formData.get("authorName") ?? ""),
          content: String(formData.get("content") ?? ""),
          website: String(formData.get("website") ?? ""),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Nie udało się wysłać opinii.");
      }
      form.reset();
      setReviewMessage(
        data.message ?? "Dziękujemy! Opinia pojawi się po akceptacji.",
      );
    } catch (error) {
      setReviewError(
        error instanceof Error
          ? error.message
          : "Nie udało się wysłać opinii. Spróbuj ponownie.",
      );
    } finally {
      setReviewPending(false);
    }
  };

  return (
    <main className="storefront" data-design="preview" style={themeStyle}>
      {siteContent.announcement.visible && (
        <div className="announcement ab-announcement">
          <p>{siteContent.announcement.primary}</p>
          <span aria-hidden="true">·</span>
          <p>{siteContent.announcement.secondary}</p>
        </div>
      )}

      {paymentNotice && (
        <div className="payment-notice" role="status">
          <span>{paymentNotice}</span>
          <button
            type="button"
            onClick={() => setPaymentNotice("")}
            aria-label="Zamknij komunikat"
          >
            ×
          </button>
        </div>
      )}

      <header className="site-header ab-header">
        <a
          className="wordmark ab-wordmark"
          href="#top"
          aria-label={`${siteContent.brand.name}.${siteContent.brand.descriptor} — strona główna`}
          onClick={closeMenu}
        >
          <span>{siteContent.brand.name}</span>
          <small>{siteContent.brand.descriptor}</small>
        </a>

        <nav className="desktop-navigation ab-nav" aria-label="Główna nawigacja"><a href="#kolekcja">{siteContent.navigation.collection}</a>{shopping.visible&&<a href="#atelier">Twoja torebka</a>}{siteContent.story.visible&&<a href="#historia">{siteContent.navigation.story}</a>}{shopping.visible&&<a href="#poradnik">Pomoc w wyborze</a>}</nav>

        <div className="header-actions ab-header-actions"><button type="button" className="ab-icon-button abags-header-wishlist" aria-label="Otwórz ulubione produkty"><Icon name="heart"/><span className="abags-header-wishlist-count ab-counter">0</span></button>
          <button
            className={`menu-button${menuOpen ? " is-open" : ""}`}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? "Zamknij menu" : "Otwórz menu"}
            onClick={() => setMenuOpen((current) => !current)}
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
          <button
            className="cart-button ab-bag-button"
            type="button"
            aria-label={`Otwórz: ${cartName}. Liczba produktów: ${cartCount}`}
            onClick={() => {
              closeMenu();
              setCartOpen(true);
            }}
          >
            <Icon name="bag"/><span className="ab-bag-label">{cartName}</span><span className="ab-bag-count">{cartCount}</span>
          </button>
        </div>

        {menuOpen && (
          <nav
            className="mobile-navigation"
            id="mobile-navigation"
            aria-label="Nawigacja mobilna"
          >
            <a href="#kolekcja" onClick={closeMenu}>
              {siteContent.navigation.collection}
            </a>
      {siteContent.story.visible && (
              <a href="#historia" onClick={closeMenu}>
                {siteContent.navigation.story}
              </a>
            )}
            {siteContent.reviews.visible && (
              <a href="#opinie" onClick={closeMenu}>
                {siteContent.navigation.reviews}
              </a>
            )}
            <a href="#poradnik" onClick={closeMenu}>Pomoc w wyborze</a>
            <a href="#kontakt" onClick={closeMenu}>
              {siteContent.navigation.contact}
            </a>
          </nav>
        )}
      </header>

      <section className="hero ab-hero" id="top">
        <div className="hero-copy ab-hero-copy">
          <p className="ab-eyebrow"><Icon name="thread" size={24}/>Mała polska pracownia. Wielkie serce.</p>
          <h1>
            {siteContent.hero.title}<br/><em>{siteContent.hero.accent}</em>
          </h1>
          <p className="hero-lead ab-hero-lead">
            {siteContent.hero.lead}
          </p>
          <div className="hero-actions ab-hero-actions">
            <a className="primary-button ab-button" href="#kolekcja">
              {siteContent.hero.primaryCta}
            </a>
            <button type="button" className="ab-text-button" onClick={()=>openShopping("quiz")}><Icon name="sparkles" size={18}/>Pomóż mi wybrać</button>
          </div>
          <div className="ab-hero-signature"><span className="ab-signature">Z miłości do detali, Agata</span><span>Twórczyni A-Bags Handmade</span></div>
          <div className="hero-notes" aria-label="Najważniejsze informacje">
            <span>{siteContent.hero.noteOne}</span>
            <span>{siteContent.hero.noteTwo}</span>
            <span>{storefrontSalesPaused ? storefrontSalesNotice : siteContent.hero.noteThree}</span>
          </div>
        </div>

        <div className="hero-art ab-hero-art">
          <img
            className="hero-product-photo"
            sizes={usesDefaultHero ? defaultHeroSizes : undefined}
            srcSet={usesDefaultHero ? defaultHeroSrcSet : undefined}
            src={heroImageUrl}
            alt={siteContent.hero.imageAlt}
            fetchPriority="high"
            decoding="async"
          />
          <div className="ab-hero-label"><span>Ręcznie. Oczko po oczku.</span><p>Małe dzieło,<br/><em>które zabierzesz ze sobą.</em></p></div><a className="ab-hero-caption" href="#kolekcja"><span>Odkryj swój ulubiony model</span><Icon name="thread" size={28}/></a>
        </div>
      </section>

      <div className="ab-values"><span><Icon name="thread"/>Ręcznie szydełkowane</span><span><Icon name="heart"/>Tworzone przez Agatę</span><span><Icon name="sparkles"/>{products.some(product => product.imageUrl) ? <a className="craft-loupe-entry" href="#detale">Obejrzyj splot pod lupą</a> : "Kolor i detale po Twojemu"}</span><span><Icon name="truck"/>Dostawa w Polsce</span></div>
      <section className="collection ab-section ab-collection" id="kolekcja">
        {storefrontSalesPaused && <aside className="ab-catalog-open-note" aria-label="Informacja o sprzedaży">
          <div><strong>{storefrontSalesNotice}</strong><p>Już teraz możesz obejrzeć kolekcję, stworzyć swój projekt i zapytać Agatę o dostępność lub wycenę.</p></div>
          <a href="#atelier">Odkryj Atelier</a>
        </aside>}
        <div className="section-heading ab-section-top">
          <div>
            <p className="eyebrow">{siteContent.collection.eyebrow}</p>
            <h2>{siteContent.collection.title}</h2>
          </div>
          <p className="ab-section-intro">{siteContent.collection.noteText}</p>
        </div>

        {catalogError && (
          <div className="ab-catalog-feedback">
            <p className="catalog-error" role="status">{catalogError}</p>
            <button type="button" className="ab-button ab-button-outline" onClick={retryCatalog}>Wczytaj ponownie</button>
          </div>
        )}

        <div className="abags-catalog-controls ab-catalog-tools" aria-label="Wyszukiwanie i filtrowanie kolekcji"><label className="ab-search"><Icon name="search"/><input type="search" aria-label="Szukaj torebki" value={catalogQuery} onChange={(e)=>setCatalogQuery(e.target.value)} placeholder="Nazwa, kolor, fason…"/></label><label className="ab-select"><span>Budżet</span><select aria-label="Cena do (zł)" value={catalogMax} onChange={e=>setCatalogMax(e.target.value)}><option value="">Wszystkie ceny</option><option value="225">Do 225 zł</option><option value="275">Do 275 zł</option><option value="325">Do 325 zł</option></select><Icon name="chevron" size={16}/></label><label className="ab-select"><span>Sortowanie</span><select aria-label="Sortuj" value={catalogSort} onChange={e=>setCatalogSort(e.target.value)}><option value="default">Domyślnie</option><option value="price-asc">Cena rosnąco</option><option value="price-desc">Cena malejąco</option><option value="name">Nazwa A–Z</option></select><Icon name="chevron" size={16}/></label></div>
        <div className="ab-filter-row"><div className="ab-color-filters" role="group" aria-label="Kolor"><button type="button" className={!catalogColor?"is-active":""} aria-pressed={!catalogColor} onClick={()=>setCatalogColor("")}>Wszystkie</button>{catalogColors.map(color=><button type="button" key={color} className={catalogColor===color?"is-active":""} aria-pressed={catalogColor===color} onClick={()=>setCatalogColor(color)}>{color}</button>)}</div><button type="button" className="ab-favorites-filter" onClick={()=>openShopping("wishlist")}><Icon name="heart" size={17}/>Moje ulubione</button></div>
        <div className="ab-results-meta"><p className="abags-catalog-count" role="status">{catalogLoading ? "Wczytuję kolekcję…" : !catalogError && `Wyświetlono ${Math.min(visibleProducts.length, catalogLimit)} z ${visibleProducts.length} modeli.`} {comparedProducts.length > 0 && <a href="#porownanie">Porównanie ({comparedProducts.length})</a>}</p><button type="button" onClick={()=>{setCatalogQuery("");setCatalogColor("");setCatalogMax("");setCatalogSort("default");setCatalogLimit(6);}}>Wyczyść filtry<Icon name="close" size={14}/></button></div>
        <div className="product-grid ab-product-grid" aria-busy={catalogLoading}>
          {catalogLoading && [0, 1, 2].map((index) => <div key={index} className="ab-catalog-skeleton" aria-hidden="true" />)}
          {products.length === 0 && !catalogError && !catalogLoading && (
            <div className="empty-collection">
              <span aria-hidden="true">◇</span>
              <h3>{siteContent.collection.emptyTitle}</h3>
              <p>{siteContent.collection.emptyText}</p>
            </div>
          )}
          {products.length > 0 && visibleProducts.length === 0 && <p className="empty-collection">Nie znaleziono modeli pasujących do filtrów.</p>}
          {visibleProducts.map((product,index) => index < catalogLimit && (
            <article className="product-card ab-product-card" key={product.id} data-abags-product-id={product.id}>
              <div className={`product-visual ab-product-image ${product.tone}`}>
                <span className="product-number ab-sr-only">{product.number}</span><span className="ab-product-tag">{getCatalogColor(product,attributes[product.id]?.color)||"Handmade"}</span>
                {product.imageUrl ? (
                  <img
                    className="product-photo"
                    src={product.imageUrl}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="product-placeholder">
                    <span>Zdjęcie</span>
                    <small>wkrótce</small>
                  </div>
                )}
              </div>
              <div className="abags-catalog-card-actions ab-product-meta"><span>{attributes[product.id]?.shape||"Ręcznie szydełkowana"}</span><button type="button" aria-pressed={comparedIds.includes(product.id)} disabled={!comparedIds.includes(product.id) && comparedIds.length >= 3} onClick={()=>setComparedIds(ids=>ids.includes(product.id)?ids.filter(id=>id!==product.id):ids.length<3?[...ids,product.id]:ids)}><Icon name={comparedIds.includes(product.id)?"check":"compare"} size={16}/>{comparedIds.includes(product.id)?"Usuń z porównania":"Porównaj"}</button></div>
              <div className="product-info ab-product-name">
                <div>
                  <h3><a className="ab-product-title" href={productPath(product.id)}>{product.name}</a></h3>
                  <p>{product.detail}</p>
                </div>
                <strong>{priceFormatter.format(product.price)}</strong>
              </div>

              <button
                className="add-button ab-add-button"
                type="button"
                disabled={Object.hasOwn(cart, product.id)
                  ? cart[product.id] >= MAX_CART_QUANTITY
                  : Object.keys(cart).length >= MAX_CART_MODELS}
                onClick={() => addToCart(product.id)}
              >
                {storefrontSalesPaused ? "Dodaj do listy" : "Dodaj do koszyka"} <Icon name="plus" size={18}/>
              </button>
            </article>
          ))}
        </div>
        {visibleProducts.length>catalogLimit&&<div className="ab-load-more"><button type="button" className="ab-button ab-button-outline" onClick={()=>setCatalogLimit(visibleProducts.length)}>Pokaż pozostałe modele ({visibleProducts.length-catalogLimit})</button><span>Wybieraj spokojnie. Każdy detal ma znaczenie.</span></div>}
      </section>

      {comparedProducts.length > 0 && (
        <section className="abags-shopping-guide" id="porownanie" aria-labelledby="abags-compare-heading">
          <h2 id="abags-compare-heading">Porównaj wybrane modele</h2>
          <p>Możesz porównać maksymalnie trzy torebki. Brak danych oznacza, że pracownia nie podała danej cechy.</p>
          <div className="abags-compare-grid">{comparedProducts.map((p) => {
            const a = attributes[p.id];
            return <article key={p.id}><h3>{p.name}</h3><strong>{priceFormatter.format(p.price)}</strong><dl><dt>Opis</dt><dd>{p.detail || "Nie podano"}</dd><dt>Kolor</dt><dd>{getCatalogColor(p, a?.color) || "Nie podano"}</dd><dt>Fason</dt><dd>{a?.shape || "Nie podano"}</dd><dt>Splot</dt><dd>{p.stitchType || "Nie podano"}</dd><dt>Uchwyty</dt><dd>{a?.handles || "Nie podano"}</dd><dt>Klapa</dt><dd>{a?.flap || "Nie podano"}</dd></dl><button type="button" onClick={() => setComparedIds((ids) => ids.filter((id) => id !== p.id))}>Usuń</button></article>;
          })}</div>
          <button type="button" onClick={() => setComparedIds([])}>Wyczyść porównanie</button>
        </section>
      )}
      {shopping.visible && <EditorialAtelier products={products} content={siteContent}/>}
      <AtelierLoupe products={products} email={siteContent.contact.email}/>

      {siteContent.story.visible && (
        <section className="story ab-story" id="historia">
          <div className="ab-story-mark" aria-hidden="true"><Icon name="thread" size={94}/><span>a_bags.</span><small>handmade by Agata</small></div>
          <div className="ab-story-content"><div>
            <p className="eyebrow">{siteContent.story.eyebrow}</p>
            <h2>{siteContent.story.title === "Za każdą torebką stoją czyjeś ręce." ? <>Za każdą torebką<br/><em>stoją czyjeś ręce.</em></> : siteContent.story.title}</h2>
          </div>
          <div className="story-copy">
            <p>{siteContent.story.description}</p><p>Torebki tworzy Agata. Jej córka, Klaudia Weronika Bartczak, rozwija stronę i doświadczenie zakupowe A-Bags. Łączy nas uważność na szczegóły i radość z tworzenia.</p>
            <a className="ab-text-button" href={contactHref}>{siteContent.story.cta}</a>
          </div></div>
        </section>
      )}

      {siteContent.benefits.visible && (
        <section className="benefits ab-section ab-benefits" id="zalety">
          <div className="centered-heading">
            <p className="eyebrow">{siteContent.benefits.eyebrow}</p>
            <h2>{siteContent.benefits.title}</h2>
          </div>
          <div className="trust-strip ab-benefit-grid" aria-label={`Zalety ${siteContent.brand.name}.${siteContent.brand.descriptor}`}>
            {siteContent.benefits.items.map((item, index) => (
              <article key={`${item.title}-${index}`}>
                <Icon name={["thread","sparkles","gift"][index]||"heart"} size={32}/>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {shopping.visible && <EditorialHelp content={siteContent}/>}
      {siteContent.reviews.visible && (
        <section className="testimonials ab-section ab-reviews" id="opinie">
          <div className="centered-heading">
            <p className="eyebrow">{siteContent.reviews.eyebrow}</p>
            <h2>{siteContent.reviews.title}</h2>
          </div>
          <div className="testimonial-grid">
            {reviewsLoading ? (
              <article className="testimonial-empty-card">
                <span className="quote-mark" aria-hidden="true">“</span>
                <p>Wczytywanie opinii klientek…</p>
              </article>
            ) : reviews.length > 0 ? (
              reviews.map((review) => (
                <article key={review.id}>
                  <span className="quote-mark" aria-hidden="true">“</span>
                  <p>{review.content}</p>
                  <div>
                    <strong>{review.authorName}</strong>
                    <small>opinia klientki</small>
                  </div>
                </article>
              ))
            ) : (
              <article className="testimonial-empty-card">
                <span className="quote-mark" aria-hidden="true">“</span>
                <p>{siteContent.reviews.emptyText}</p>
                <div>
                  <strong>{siteContent.reviews.emptyBrand}</strong>
                  <small>{siteContent.reviews.emptyLabel}</small>
                </div>
              </article>
            )}
          </div>

          <details className="ab-review-disclosure"><summary>Napisz swoją opinię <Icon name="plus" size={18}/></summary><div className="review-form-shell">
            <div className="review-form-copy">
              <p className="eyebrow">{siteContent.reviews.formEyebrow}</p>
              <h3>{siteContent.reviews.formTitle}</h3>
              <p>{siteContent.reviews.formDescription}</p>
            </div>
            <form className="review-form" onSubmit={handleReviewSubmit}>
            <label>
              <span>Imię lub inicjały</span>
              <input
                type="text"
                name="authorName"
                autoComplete="name"
                minLength={2}
                maxLength={60}
                placeholder="np. Anna K."
                required
              />
            </label>
            <label>
              <span>Twoja opinia</span>
              <textarea
                name="content"
                minLength={20}
                maxLength={600}
                rows={6}
                placeholder="Napisz, co najbardziej podoba Ci się w torebce…"
                required
              />
              <small>Od 20 do 600 znaków</small>
            </label>
            <label className="review-honeypot" aria-hidden="true">
              <span>Strona internetowa</span>
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            <label className="review-consent">
              <input type="checkbox" required />
              <span>
                Zgadzam się na publikację podanego imienia lub inicjałów oraz
                treści opinii po jej akceptacji.
              </span>
            </label>
            {(reviewMessage || reviewError) && (
              <p
                className={`review-form-message ${reviewError ? "is-error" : "is-success"}`}
                role="status"
              >
                {reviewError || reviewMessage}
              </p>
            )}
            <button type="submit" disabled={reviewPending}>
              {reviewPending ? "Wysyłanie…" : "Wyślij opinię"}
              <span aria-hidden="true">→</span>
            </button>
            </form>
          </div></details>
        </section>
      )}

      {siteContent.instagram.visible && (
        <section className="instagram ab-instagram" id="instagram">
          <div className="instagram-heading">
            <div>
              <p className="eyebrow">{siteContent.instagram.eyebrow}</p>
              <h2>{siteContent.instagram.title}</h2>
            </div>
            <a href={siteContent.instagram.profileUrl} target="_blank" rel="noreferrer">
              {siteContent.instagram.handle} <span aria-hidden="true">↗</span>
            </a>
          </div>
          <p className="instagram-feed-note">
            {siteContent.instagram.feedNote}
          </p>
          <details className="ab-ig-details"><summary>Zobacz profil Instagram na stronie</summary><div className="instagram-embed-shell" aria-label={`Najnowsze posty z Instagrama ${siteContent.instagram.handle}`}>
            <blockquote
              className="instagram-media instagram-profile-embed"
              data-instgrm-permalink={siteContent.instagram.profileUrl}
              data-instgrm-version="14"
            >
              <a
                href={siteContent.instagram.profileUrl}
                target="_blank"
                rel="noreferrer"
              >
                Zobacz najnowsze posty {siteContent.instagram.handle} na Instagramie ↗
              </a>
            </blockquote>
          </div>
          </details><Script
            id="instagram-embed-script"
            src="https://www.instagram.com/embed.js"
            strategy="lazyOnload"
            onReady={() => {
              const instagramWindow = window as typeof window & {
                instgrm?: { Embeds?: { process?: () => void } };
              };
              instagramWindow.instgrm?.Embeds?.process?.();
            }}
          />
        </section>
      )}

      <footer className="ab-footer" id="kontakt">
        <div className="ab-footer-main"><div className="footer-brand">
          <p className="wordmark footer-wordmark ab-wordmark">
            <span>{siteContent.brand.name}</span>
            <small>{siteContent.brand.descriptor}</small>
          </p>
          <p>{siteContent.footer.tagline}</p>
        </div>
        <div className="footer-links">
          <div>
            <p>{siteContent.footer.shopLabel}</p>
            <a href="#kolekcja">{siteContent.footer.collectionLink}</a>
            {siteContent.story.visible && <a href="#historia">{siteContent.footer.storyLink}</a>}
            {siteContent.reviews.visible && <a href="#opinie">{siteContent.footer.reviewsLink}</a>}
          </div>
          <div>
            <p>{siteContent.footer.socialLabel}</p>
            <a href={siteContent.instagram.profileUrl} target="_blank" rel="noreferrer">{siteContent.footer.instagramLink}</a>
            <a href={contactHref}>{siteContent.footer.emailLink}</a>
          </div>
        </div>
        </div><div className="footer-bottom ab-footer-bottom">
          <span>{siteContent.footer.copyright}</span>
          <span>{siteContent.footer.statusText}</span>
        </div>
      </footer>

      <nav className="ab-mobile-dock" aria-label="Skróty mobilne"><a href="#kolekcja"><Icon name="search" size={21}/><span>Kolekcja</span></a><button type="button" onClick={()=>openShopping("quiz")}><Icon name="sparkles" size={21}/><span>Dobierz model</span></button><button type="button" onClick={()=>openShopping("wishlist")}><Icon name="heart" size={21}/><span>Ulubione</span></button><button type="button" onClick={()=>setCartOpen(true)}><Icon name="bag" size={21}/><span>{cartName} ({cartCount})</span></button></nav>
      {cartOpen && (
        <div className="modal-layer">
          <button
            className="modal-backdrop"
            type="button"
            aria-label={`Zamknij: ${cartName}`}
            onClick={() => setCartOpen(false)}
          />
          <aside className="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <div className="panel-header">
              <div>
                <p className="eyebrow">{storefrontSalesPaused ? "Modele do zapytania" : "Twoje zamówienie"}</p>
                <h2 id="cart-title">{cartName} <span>({cartCount})</span></h2>
              </div>
              <button type="button" onClick={() => setCartOpen(false)} aria-label={`Zamknij: ${cartName}`}>
                ×
              </button>
            </div>

            {storefrontSalesPaused && <p className="ab-cart-notice"><strong>{storefrontSalesNotice}.</strong> Lista służy do przygotowania zapytania, nie do składania zamówienia.</p>}

            {missingCartIds.length > 0 && (
              <div className="ab-cart-notice" role="status">
                <p>Niektórych modeli z zapisanego koszyka nie ma już w kolekcji.</p>
                <button type="button" className="ab-text-button" onClick={() => setCart((current) =>
                  Object.fromEntries(Object.entries(current).filter(([id]) => !missingCartIds.includes(id)))
                )}>Usuń niedostępne modele</button>
              </div>
            )}
            {catalogLoading ? (
              <p className="ab-cart-notice" role="status">Sprawdzam modele w koszyku…</p>
            ) : catalogError ? (
              <div className="ab-cart-notice">
                <p role="status">Nie udało się sprawdzić zawartości koszyka. Twoje wybory są nadal zapisane.</p>
                <button type="button" className="ab-text-button" onClick={retryCatalog}>Spróbuj ponownie</button>
              </div>
            ) : cartItems.length === 0 ? (
              <div className="empty-cart">
                <span aria-hidden="true">○</span>
                <h3>{storefrontSalesPaused ? "Twoja lista jest pusta" : "Twój koszyk jest pusty"}</h3>
                <p>Wybierz model, który najbardziej pasuje do Ciebie.</p>
                <button type="button" onClick={() => setCartOpen(false)}>
                  Wróć do kolekcji
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cartItems.map((item) => (
                    <article className="cart-item" key={item.id}>
                      <div className={`cart-thumb ${item.tone}`}>
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt="" />
                        ) : (
                          <span>{item.number}</span>
                        )}
                      </div>
                      <div className="cart-item-copy">
                        <h3>{item.name}</h3>
                        <p>{item.detail}</p>
                        <div className="quantity" aria-label={`Liczba sztuk: ${item.quantity}`}>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item.id, -1)}
                            aria-label={`Usuń jedną sztukę ${item.name}`}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item.id, 1)}
                            aria-label={`Dodaj jedną sztukę ${item.name}`}
                            disabled={item.quantity >= MAX_CART_QUANTITY}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <strong>{priceFormatter.format(item.price * item.quantity)}</strong>
                    </article>
                  ))}
                </div>

                <div className="cart-summary">
                  <div><span>{storefrontSalesPaused ? "Suma cen modeli" : "Produkty"}</span><span>{priceFormatter.format(subtotal)}</span></div>
                  {cartPaymentAvailable ? (
                    <>
                      <div><span>Dostawa</span><span>{priceFormatter.format(delivery)}</span></div>
                      <div className="summary-total"><span>Razem</span><strong>{priceFormatter.format(total)}</strong></div>
                      <button className="checkout-button" type="button" onClick={openCheckout}>Przejdź do płatności</button>
                      <small>Bezpieczna płatność Stripe: BLIK, karta lub obsługiwany portfel mobilny.</small>
                    </>
                  ) : (
                    <section className="ab-cart-inquiry" aria-labelledby="cart-inquiry-title">
                      <h3 id="cart-inquiry-title">Zapytaj pracownię o wybrane torebki</h3>
                      {!storefrontSalesPaused && <p role="status">
                        {checkoutAvailability === "loading" && "Sprawdzam dostępność płatności online…"}
                        {checkoutAvailability === "unknown" && "Nie udało się sprawdzić dostępności płatności online."}
                        {checkoutAvailability === "unavailable" && "Płatność online jest obecnie niedostępna."}
                        {checkoutAvailability === "available" && "Co najmniej jeden model w koszyku nie jest dostępny do zakupu online."}
                      </p>}
                      <p>Skontaktuj się z pracownią, aby potwierdzić dostępność, cenę i termin. Wiadomość jest zapytaniem o ofertę.</p>
                      <a className="ab-button" href={cartEmailHref}><Icon name="mail" size={18}/>{storefrontSalesPaused ? "Przygotuj zapytanie e-mail" : "Przygotuj e-mail z koszyka"}</a>
                      <a className="ab-button ab-button-outline" href={cartWhatsAppHref} target="_blank" rel="noopener noreferrer">Otwórz zapytanie w WhatsApp</a>
                      {!storefrontSalesPaused && checkoutAvailability === "unknown" && (
                        <button type="button" className="ab-text-button" onClick={() => {
                          setCheckoutAvailability("loading");
                          setAvailabilityAttempt((attempt) => attempt + 1);
                        }}>Sprawdź płatności ponownie</button>
                      )}
                    </section>
                  )}
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {!storefrontSalesPaused && checkoutOpen && (
        <div className="modal-layer checkout-layer">
          <button
            className="modal-backdrop"
            type="button"
            aria-label="Zamknij płatność"
            onClick={() => setCheckoutOpen(false)}
          />
          <section className="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
            <div className="checkout-topbar">
              <button
                type="button"
                onClick={() => {
                  setCheckoutOpen(false);
                  setCartOpen(true);
                }}
              >
                ← Wróć do koszyka
              </button>
              <p className="wordmark checkout-wordmark"><span>{siteContent.brand.name}</span><small>{siteContent.brand.descriptor}</small></p>
              <button type="button" onClick={() => setCheckoutOpen(false)} aria-label="Zamknij płatność">×</button>
            </div>

            <div className="checkout-content">
              <form onSubmit={handleCheckout} aria-busy={checkoutPending}>
                <p className="eyebrow">Bezpieczne zamówienie · Stripe Checkout</p>
                <h2 id="checkout-title">Przejdź do płatności</h2>

                <fieldset>
                  <legend>Dane kontaktowe</legend>
                  <label className="field field-wide">
                    <span>Adres e-mail</span>
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="twoj@email.pl"
                      aria-describedby="checkout-email-hint"
                      required
                    />
                    <small id="checkout-email-hint">Na ten adres wyślemy potwierdzenie zamówienia.</small>
                  </label>
                </fieldset>

                <div className="stripe-handoff">
                  <div>
                    <span>01</span>
                    <p><strong>Dostawa</strong>Adres i numer telefonu podasz bezpiecznie w Stripe.</p>
                  </div>
                  <div>
                    <span>02</span>
                    <p><strong>Płatność</strong>Wybierzesz BLIK lub kartę na szyfrowanej stronie.</p>
                  </div>
                  <div>
                    <span>03</span>
                    <p><strong>Potwierdzenie</strong>Po płatności wrócisz do sklepu z numerem zamówienia.</p>
                  </div>
                </div>

                <fieldset className="payment-fieldset">
                  <legend>Metoda płatności</legend>
                  <div className="payment-options" aria-label="Dostępne metody płatności">
                    <span className="payment-primary">BLIK</span>
                    <span>Karta</span>
                    <span>Portfel mobilny</span>
                  </div>
                  <p>Stripe pokaże metody dostępne dla urządzenia i przeglądarki klientki.</p>
                </fieldset>

                <label className="checkout-terms">
                  <input type="checkbox" name="termsAccepted" required />
                  <span>
                    Potwierdzam zapoznanie się z <a href="/regulamin" target="_blank" rel="noreferrer">Regulaminem sklepu</a> oraz informacjami o <a href="/zwroty-i-reklamacje" target="_blank" rel="noreferrer">odstąpieniu od umowy i reklamacjach</a>.
                  </span>
                </label>

                {checkoutError && (
                  <p
                    ref={checkoutErrorRef}
                    className="checkout-error"
                    role="alert"
                    aria-live="assertive"
                    aria-atomic="true"
                    tabIndex={-1}
                  >
                    {checkoutError}
                  </p>
                )}

                <button
                  className="pay-button"
                  type="submit"
                  disabled={checkoutPending || cartItems.length === 0}
                >
                  {checkoutPending ? "Łączenie ze Stripe…" : "Zapłać bezpiecznie ze Stripe"}
                </button>
                <p className="stripe-legal">Nie przechowujemy danych karty ani kodu BLIK. Płatność obsługuje Stripe.</p>
              </form>

              <aside className="checkout-summary" aria-label="Podsumowanie zamówienia">
                <p className="eyebrow">Podsumowanie</p>
                {cartItems.map((item) => (
                  <div className="checkout-item" key={item.id}>
                    <div className={`checkout-thumb ${item.tone}`}>
                      {item.imageUrl && <img src={item.imageUrl} alt="" />}
                      <span>{item.quantity}</span>
                    </div>
                    <div><strong>{item.name}</strong><small>{item.detail}</small></div>
                    <span>{priceFormatter.format(item.price * item.quantity)}</span>
                  </div>
                ))}
                <div className="checkout-totals">
                  <div><span>Produkty</span><span>{priceFormatter.format(subtotal)}</span></div>
                  <div><span>Dostawa</span><span>{priceFormatter.format(delivery)}</span></div>
                  <div><strong>Do zapłaty</strong><strong>{priceFormatter.format(total)}</strong></div>
                </div>
                <p className="secure-note">Kwoty są ponownie sprawdzane przez sklep przed utworzeniem płatności. Dane płatnicze trafiają bezpośrednio do Stripe.</p>
              </aside>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
