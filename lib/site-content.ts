import { getRuntimeBindings } from "./runtime-env";
import {
  defaultSiteContent,
  isCatalogAvailability,
  type BenefitItem,
  type CatalogAttributes,
  type SiteContent,
  type SiteContentPayload,
} from "./site-content-shared";

type StoredSiteContent = {
  content: SiteContent;
  heroImageKey: string | null;
  heroImageContentType: string | null;
  updatedAt: string;
};

const SITE_CONTENT_KEY = "site_content_v1";
const FALLBACK_HERO_IMAGE = "/images/limitowana-kolekcja.jpg";
const createSettingsSql = `
  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  )
`;

let readyPromise: Promise<void> | null = null;

function getDb() {
  const db = getRuntimeBindings().DB;
  if (!db) throw new Error("Brak połączenia z ustawieniami strony.");
  return db;
}

export function getSiteContentBucket() {
  const bucket = getRuntimeBindings().BUCKET;
  if (!bucket) throw new Error("Brak magazynu zdjęć strony.");
  return bucket;
}

async function ensureSettingsReady() {
  readyPromise ??= getDb().prepare(createSettingsSql).run().then(() => undefined);
  try {
    await readyPromise;
  } catch (error) {
    readyPromise = null;
    throw error;
  }
}

function readText(
  value: unknown,
  fallback: string,
  maxLength: number,
): string {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim();
  if (!normalized) return fallback;
  return normalized.slice(0, maxLength);
}

function readBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function readColor(value: unknown, fallback: string) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value)
    ? value.toLowerCase()
    : fallback;
}

function readInk(value: unknown) {
  const color = readColor(value, defaultSiteContent.theme.ink);
  const channels = [1, 3, 5].map(start => {
    const channel = parseInt(color.slice(start, start + 2), 16) / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  const luminance = .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
  // The storefront has light cards and uses this ink behind white story copy.
  // A light foreground would make both surfaces unreadable after hydration.
  return 1.05 / (luminance + .05) >= 4.5 ? color : defaultSiteContent.theme.ink;
}

function readEmail(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  const email = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 180
    ? email
    : fallback;
}

function readWhatsAppNumber(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  const digits = value.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : fallback;
}

function readSocialUrl(
  value: unknown,
  fallback: string,
  allowedHosts: readonly string[],
) {
  if (typeof value !== "string" || value.length > 300) return fallback;
  try {
    const url = new URL(value.trim());
    const hostname = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || !allowedHosts.includes(hostname)) {
      return fallback;
    }
    return url.toString();
  } catch {
    return fallback;
  }
}

function readBenefit(value: unknown, fallback: BenefitItem): BenefitItem {
  const item = value && typeof value === "object" ? value as Partial<BenefitItem> : {};
  return {
    title: readText(item.title, fallback.title, 90),
    description: readText(item.description, fallback.description, 260),
  };
}

export function normalizeSiteContent(value: unknown): SiteContent {
  const source = value && typeof value === "object" ? value as Partial<SiteContent> : {};
  const announcement = source.announcement ?? {} as SiteContent["announcement"];
  const brand = source.brand ?? {} as SiteContent["brand"];
  const navigation = source.navigation ?? {} as SiteContent["navigation"];
  const hero = source.hero ?? {} as SiteContent["hero"];
  const collection = source.collection ?? {} as SiteContent["collection"];
  const story = source.story ?? {} as SiteContent["story"];
  const benefits = source.benefits ?? {} as SiteContent["benefits"];
  const reviews = source.reviews ?? {} as SiteContent["reviews"];
  const instagram = source.instagram ?? {} as SiteContent["instagram"];
  const contact = source.contact ?? {} as SiteContent["contact"];
  const footer = source.footer ?? {} as SiteContent["footer"];
  const theme = source.theme ?? {} as SiteContent["theme"];
  const defaultBenefits = defaultSiteContent.benefits.items;
  const sourceBenefits = Array.isArray(benefits.items) ? benefits.items : [];

  const shopping = source.shopping ?? defaultSiteContent.shopping;
  const attributes: Record<string, CatalogAttributes> = {};
  if (shopping.attributes && typeof shopping.attributes === "object" && !Array.isArray(shopping.attributes)) {
    for (const [id, value] of Object.entries(shopping.attributes).slice(0, 150)) {
      if (!/^[a-zA-Z0-9-]{1,80}$/.test(id) || !value || typeof value !== "object") continue;
      const dimensions = readText(value.dimensions, "", 100);
      const availability = isCatalogAvailability(value.availability) ? value.availability : undefined;
      const leadTime = availability === "ready" || availability === "made_to_order"
        ? readText(value.leadTime, "", 120)
        : "";
      const item: CatalogAttributes = {
        ...(dimensions ? { dimensions } : {}),
        ...(availability ? { availability } : {}),
        ...(leadTime ? { leadTime } : {}),
        color: readText(value.color, "", 70),
        shape: readText(value.shape, "", 90),
        handles: readText(value.handles, "", 90),
        flap: readText(value.flap, "", 90),
      };
      if (Object.values(item).some(Boolean)) attributes[id] = item;
    }
  }

  const normalized: SiteContent = {
    shopping: {
      visible: readBoolean(shopping.visible, defaultSiteContent.shopping.visible),
      atelierTitle: readText(shopping.atelierTitle, defaultSiteContent.shopping.atelierTitle, 140),
      atelierDescription: readText(shopping.atelierDescription, defaultSiteContent.shopping.atelierDescription, 600),
      delivery: readText(shopping.delivery, defaultSiteContent.shopping.delivery, 800),
      care: readText(shopping.care, defaultSiteContent.shopping.care, 800),
      faqQuestion: readText(shopping.faqQuestion, defaultSiteContent.shopping.faqQuestion, 160),
      faqAnswer: readText(shopping.faqAnswer, defaultSiteContent.shopping.faqAnswer, 800),
      attributes,
    },
    announcement: {
      visible: readBoolean(announcement.visible, defaultSiteContent.announcement.visible),
      primary: readText(announcement.primary, defaultSiteContent.announcement.primary, 140),
      secondary: readText(announcement.secondary, defaultSiteContent.announcement.secondary, 140),
    },
    brand: {
      name: readText(brand.name, defaultSiteContent.brand.name, 40),
      descriptor: readText(brand.descriptor, defaultSiteContent.brand.descriptor, 40),
    },
    navigation: {
      collection: readText(navigation.collection, defaultSiteContent.navigation.collection, 40),
      story: readText(navigation.story, defaultSiteContent.navigation.story, 40),
      reviews: readText(navigation.reviews, defaultSiteContent.navigation.reviews, 40),
      contact: readText(navigation.contact, defaultSiteContent.navigation.contact, 40),
      cart: readText(navigation.cart, defaultSiteContent.navigation.cart, 40),
    },
    hero: {
      badge: readText(hero.badge, defaultSiteContent.hero.badge, 120),
      title: readText(hero.title, defaultSiteContent.hero.title, 110),
      accent: readText(hero.accent, defaultSiteContent.hero.accent, 110),
      lead: readText(hero.lead, defaultSiteContent.hero.lead, 500),
      primaryCta: readText(hero.primaryCta, defaultSiteContent.hero.primaryCta, 70),
      secondaryCta: readText(hero.secondaryCta, defaultSiteContent.hero.secondaryCta, 70),
      noteOne: readText(hero.noteOne, defaultSiteContent.hero.noteOne, 70),
      noteTwo: readText(hero.noteTwo, defaultSiteContent.hero.noteTwo, 70),
      noteThree: readText(hero.noteThree, defaultSiteContent.hero.noteThree, 70),
      imageAlt: readText(hero.imageAlt, defaultSiteContent.hero.imageAlt, 220),
      imageLabel: readText(hero.imageLabel, defaultSiteContent.hero.imageLabel, 70),
      imageSublabel: readText(hero.imageSublabel, defaultSiteContent.hero.imageSublabel, 70),
      imageCaption: readText(hero.imageCaption, defaultSiteContent.hero.imageCaption, 90),
    },
    collection: {
      eyebrow: readText(collection.eyebrow, defaultSiteContent.collection.eyebrow, 70),
      title: readText(collection.title, defaultSiteContent.collection.title, 140),
      noteLabel: readText(collection.noteLabel, defaultSiteContent.collection.noteLabel, 80),
      noteText: readText(collection.noteText, defaultSiteContent.collection.noteText, 360),
      emptyTitle: readText(collection.emptyTitle, defaultSiteContent.collection.emptyTitle, 120),
      emptyText: readText(collection.emptyText, defaultSiteContent.collection.emptyText, 260),
    },
    story: {
      visible: readBoolean(story.visible, defaultSiteContent.story.visible),
      eyebrow: readText(story.eyebrow, defaultSiteContent.story.eyebrow, 70),
      title: readText(story.title, defaultSiteContent.story.title, 140),
      description: readText(story.description, defaultSiteContent.story.description, 900),
      cta: readText(story.cta, defaultSiteContent.story.cta, 120),
    },
    benefits: {
      visible: readBoolean(benefits.visible, defaultSiteContent.benefits.visible),
      eyebrow: readText(benefits.eyebrow, defaultSiteContent.benefits.eyebrow, 70),
      title: readText(benefits.title, defaultSiteContent.benefits.title, 140),
      items: defaultBenefits.map((fallback, index) =>
        readBenefit(sourceBenefits[index], fallback),
      ),
    },
    reviews: {
      visible: readBoolean(reviews.visible, defaultSiteContent.reviews.visible),
      eyebrow: readText(reviews.eyebrow, defaultSiteContent.reviews.eyebrow, 70),
      title: readText(reviews.title, defaultSiteContent.reviews.title, 160),
      emptyText: readText(reviews.emptyText, defaultSiteContent.reviews.emptyText, 300),
      emptyBrand: readText(reviews.emptyBrand, defaultSiteContent.reviews.emptyBrand, 80),
      emptyLabel: readText(reviews.emptyLabel, defaultSiteContent.reviews.emptyLabel, 100),
      formEyebrow: readText(reviews.formEyebrow, defaultSiteContent.reviews.formEyebrow, 70),
      formTitle: readText(reviews.formTitle, defaultSiteContent.reviews.formTitle, 100),
      formDescription: readText(reviews.formDescription, defaultSiteContent.reviews.formDescription, 360),
    },
    instagram: {
      visible: readBoolean(instagram.visible, defaultSiteContent.instagram.visible),
      eyebrow: readText(instagram.eyebrow, defaultSiteContent.instagram.eyebrow, 70),
      title: readText(instagram.title, defaultSiteContent.instagram.title, 140),
      handle: readText(instagram.handle, defaultSiteContent.instagram.handle, 80),
      profileUrl: readSocialUrl(
        instagram.profileUrl,
        defaultSiteContent.instagram.profileUrl,
        ["instagram.com", "www.instagram.com"],
      ),
      feedNote: readText(instagram.feedNote, defaultSiteContent.instagram.feedNote, 240),
    },
    contact: {
      email: readEmail(contact.email, defaultSiteContent.contact.email),
      whatsappNumber: readWhatsAppNumber(
        contact.whatsappNumber,
        defaultSiteContent.contact.whatsappNumber,
      ),
      facebookUrl: readSocialUrl(
        contact.facebookUrl,
        defaultSiteContent.contact.facebookUrl,
        ["facebook.com", "www.facebook.com", "m.facebook.com"],
      ),
    },
    footer: {
      tagline: readText(footer.tagline, defaultSiteContent.footer.tagline, 260),
      shopLabel: readText(footer.shopLabel, defaultSiteContent.footer.shopLabel, 50),
      socialLabel: readText(footer.socialLabel, defaultSiteContent.footer.socialLabel, 50),
      collectionLink: readText(footer.collectionLink, defaultSiteContent.footer.collectionLink, 50),
      storyLink: readText(footer.storyLink, defaultSiteContent.footer.storyLink, 50),
      reviewsLink: readText(footer.reviewsLink, defaultSiteContent.footer.reviewsLink, 50),
      instagramLink: readText(footer.instagramLink, defaultSiteContent.footer.instagramLink, 50),
      emailLink: readText(footer.emailLink, defaultSiteContent.footer.emailLink, 50),
      copyright: readText(footer.copyright, defaultSiteContent.footer.copyright, 100),
      statusText: readText(footer.statusText, defaultSiteContent.footer.statusText, 160),
    },
    theme: {
      ink: readInk(theme.ink),
      paper: readColor(theme.paper, defaultSiteContent.theme.paper),
      cream: readColor(theme.cream, defaultSiteContent.theme.cream),
      accent: readColor(theme.accent, defaultSiteContent.theme.accent),
      accentDark: readColor(theme.accentDark, defaultSiteContent.theme.accentDark),
      accentLight: readColor(theme.accentLight, defaultSiteContent.theme.accentLight),
    },
  };

  // Zastępujemy wyłącznie wcześniejsze teksty szablonowe. Treści zmienione
  // przez właścicielkę w panelu pozostają zawsze bez zmian.
  if (normalized.hero.title === "Ręcznie plecione") {
    normalized.hero.title = defaultSiteContent.hero.title;
  }
  if (
    normalized.hero.imageAlt ===
    "Różowa ręcznie pleciona torebka a_bags.handmade z kwiatową kokardą"
  ) {
    normalized.hero.imageAlt = defaultSiteContent.hero.imageAlt;
  }
  if (normalized.hero.imageSublabel === "ręcznie pleciona") {
    normalized.hero.imageSublabel = defaultSiteContent.hero.imageSublabel;
  }
  if (
    normalized.collection.emptyText ===
    "Nowe ręcznie plecione modele pojawią się tutaj już wkrótce."
  ) {
    normalized.collection.emptyText = defaultSiteContent.collection.emptyText;
  }
  if (
    normalized.footer.tagline ===
    "Ręcznie plecione torebki, tworzone powoli i z uważnością."
  ) {
    normalized.footer.tagline = defaultSiteContent.footer.tagline;
  }
  if (normalized.collection.noteLabel === "Aktualna kolekcja") {
    normalized.collection.noteLabel = defaultSiteContent.collection.noteLabel;
  }
  if (
    normalized.collection.noteText ===
    "Produkty, ceny i zdjęcia możesz teraz zmieniać samodzielnie w prywatnym panelu właścicielki."
  ) {
    normalized.collection.noteText = defaultSiteContent.collection.noteText;
  }
  if (
    normalized.story.description ===
    "a_bags.handmade to mała marka Agaty, w której sznurek, kolor i detal spotykają się w niepowtarzalnych torebkach. Każdy egzemplarz powstaje ręcznie — dlatego nie ma dwóch idealnie takich samych."
  ) {
    normalized.story.description = defaultSiteContent.story.description;
  }
  if (
    normalized.benefits.items[0]?.description ===
    "Każde oczko powstaje ręcznie w pracowni Agaty."
  ) {
    normalized.benefits.items[0].description =
      defaultSiteContent.benefits.items[0].description;
  }
  if (normalized.instagram.eyebrow === "Instagram inspiration") {
    normalized.instagram.eyebrow = defaultSiteContent.instagram.eyebrow;
  }
  if (
    normalized.footer.copyright ===
    "2026 a_bags.handmade     all rights reserved"
  ) {
    normalized.footer.copyright = defaultSiteContent.footer.copyright;
  }
  if (
    normalized.footer.statusText === "design&code © Klaudia Weronika Bartczak"
  ) {
    normalized.footer.statusText = defaultSiteContent.footer.statusText;
  }
  if (
    normalized.footer.statusText === "Projekt w trakcie uzupełniania treści"
  ) {
    normalized.footer.statusText = defaultSiteContent.footer.statusText;
  }

  // Upgrade exact previous template values, preserving owner-authored copy.
  if (normalized.navigation.collection === "Bestsellery") normalized.navigation.collection = defaultSiteContent.navigation.collection;
  if (normalized.hero.title === "Ręcznie szydełkowane") normalized.hero.title = defaultSiteContent.hero.title;
  if (normalized.hero.accent === "torebki premium.") normalized.hero.accent = defaultSiteContent.hero.accent;
  if (normalized.hero.lead === "Tworzone z pasją dla kobiet, które kochają wyjątkowy styl, subtelność i jakość. Każdy model powstaje ręcznie, oczko po oczku.") normalized.hero.lead = defaultSiteContent.hero.lead;
  if (normalized.hero.primaryCta === "Zobacz bestsellery") normalized.hero.primaryCta = defaultSiteContent.hero.primaryCta;
  if (normalized.collection.eyebrow === "Bestsellery") normalized.collection.eyebrow = defaultSiteContent.collection.eyebrow;
  if (normalized.collection.title === "Najczęściej wybierane modele") normalized.collection.title = defaultSiteContent.collection.title;
  if (normalized.collection.noteText === "Każdy model powstaje ręcznie w ograniczonej liczbie egzemplarzy. Wybierz torebkę, która najlepiej pasuje do Ciebie.") normalized.collection.noteText = defaultSiteContent.collection.noteText;
  if (normalized.story.eyebrow === "O marce") normalized.story.eyebrow = defaultSiteContent.story.eyebrow;
  if (normalized.story.title === "Nie z taśmy. Z rąk i serca.") normalized.story.title = defaultSiteContent.story.title;
  if (normalized.story.cta === "Porozmawiajmy o Twojej nowej torebce →") normalized.story.cta = defaultSiteContent.story.cta;
  if (normalized.reviews.title === "Wasze słowa będą tu najpiękniejszą ozdobą.") normalized.reviews.title = defaultSiteContent.reviews.title;
  if (normalized.instagram.feedNote === "Najnowsze publikacje z profilu aktualizują się automatycznie.") normalized.instagram.feedNote = defaultSiteContent.instagram.feedNote;
  if (normalized.footer.collectionLink === "Bestsellery") normalized.footer.collectionLink = defaultSiteContent.footer.collectionLink;
  if (normalized.shopping.atelierDescription === "Odkryj możliwości personalizacji i wybierz fason, kolor oraz detale w kreatorze.") normalized.shopping.atelierDescription = defaultSiteContent.shopping.atelierDescription;

  return normalized;
}

function defaultRecord(): StoredSiteContent {
  return {
    content: defaultSiteContent,
    heroImageKey: null,
    heroImageContentType: null,
    updatedAt: "default",
  };
}

export class SiteContentConflictError extends Error {
  constructor() {
    super("Treść sklepu zmieniła się od czasu otwarcia panelu. Otwórz aktualne ustawienia i ponownie wprowadź swoje zmiany.");
    this.name = "SiteContentConflictError";
  }
}

async function readStoredSnapshot(): Promise<{ record: StoredSiteContent; raw: string | null }> {
  await ensureSettingsReady();
  const row = await getDb()
    .prepare("SELECT value FROM app_settings WHERE key = ? LIMIT 1")
    .bind(SITE_CONTENT_KEY)
    .first<{ value: string }>();
  if (!row) return { record: defaultRecord(), raw: null };

  try {
    const parsed = JSON.parse(row.value) as Partial<StoredSiteContent>;
    if (!parsed || typeof parsed.content !== "object" || parsed.content === null || Array.isArray(parsed.content)) {
      throw new Error("Invalid stored content");
    }
    return { raw: row.value, record: {
      content: normalizeSiteContent(parsed.content),
      heroImageKey:
        typeof parsed.heroImageKey === "string" ? parsed.heroImageKey : null,
      heroImageContentType:
        typeof parsed.heroImageContentType === "string"
          ? parsed.heroImageContentType
          : null,
      updatedAt:
        typeof parsed.updatedAt === "string" ? parsed.updatedAt : "stored",
    } };
  } catch {
    // A corrupted row must not be interpreted as permission to overwrite it.
    throw new Error("Nie udało się odczytać zapisanej treści sklepu.");
  }
}

async function readStoredContent(): Promise<StoredSiteContent> {
  return (await readStoredSnapshot()).record;
}

function toPayload(record: StoredSiteContent): SiteContentPayload {
  return {
    content: record.content,
    revision: record.updatedAt,
    heroImageUrl: record.heroImageKey
      ? `/api/site-image?v=${encodeURIComponent(record.updatedAt)}`
      : FALLBACK_HERO_IMAGE,
  };
}

export async function getSiteContentPayload() {
  return toPayload(await readStoredContent());
}

export async function getSiteImageRecord() {
  const record = await readStoredContent();
  return {
    key: record.heroImageKey,
    contentType: record.heroImageContentType,
  };
}

export async function saveSiteContent(
  value: unknown,
  heroImage:
    | { key: string; contentType: string }
    | null
    | undefined,
  expectedRevision: string,
) {
  const { record: current, raw } = await readStoredSnapshot();
  if (current.updatedAt !== expectedRevision) throw new SiteContentConflictError();
  const updatedAt = new Date().toISOString() + "-" + crypto.randomUUID();
  const next: StoredSiteContent = {
    content: normalizeSiteContent(value),
    heroImageKey:
      heroImage === undefined
        ? current.heroImageKey
        : heroImage?.key ?? null,
    heroImageContentType:
      heroImage === undefined
        ? current.heroImageContentType
        : heroImage?.contentType ?? null,
    updatedAt,
  };

  // Compare the exact stored row atomically, not only the revision observed
  // before the write. A second request cannot win after reading the same row.
  const written = raw === null
    ? await getDb().prepare("INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING RETURNING key")
        .bind(SITE_CONTENT_KEY, JSON.stringify(next)).first<{ key: string }>()
    : await getDb().prepare("UPDATE app_settings SET value = ? WHERE key = ? AND value = ? RETURNING key")
        .bind(JSON.stringify(next), SITE_CONTENT_KEY, raw).first<{ key: string }>();
  if (!written) throw new SiteContentConflictError();

  return {
    payload: toPayload(next),
    oldHeroImageKey: current.heroImageKey,
  };
}
