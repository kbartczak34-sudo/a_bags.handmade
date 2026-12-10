export type BenefitItem = {
  title: string;
  description: string;
};

export const catalogAvailabilityLabels = {
  ready: "Gotowa do wysyłki",
  made_to_order: "Na zamówienie",
  unavailable: "Obecnie niedostępna",
} as const;
export type CatalogAvailability = keyof typeof catalogAvailabilityLabels;
export function isCatalogAvailability(value: unknown): value is CatalogAvailability {
  return typeof value === "string" && Object.hasOwn(catalogAvailabilityLabels, value);
}
export type CatalogAttributes = {
  color: string;
  shape: string;
  handles: string;
  flap: string;
  dimensions?: string;
  availability?: CatalogAvailability;
  leadTime?: string;
};
export const emptyCatalogAttributes: CatalogAttributes = { color: "", shape: "", handles: "", flap: "" };

export type SiteContent = {
  shopping: {
    visible: boolean;
    atelierTitle: string;
    atelierDescription: string;
    delivery: string;
    care: string;
    faqQuestion: string;
    faqAnswer: string;
    attributes: Record<string, CatalogAttributes>;
  };
  announcement: { visible: boolean; primary: string; secondary: string };
  brand: { name: string; descriptor: string };
  navigation: { collection: string; story: string; reviews: string; contact: string; cart: string };
  hero: { badge: string; title: string; accent: string; lead: string; primaryCta: string; secondaryCta: string; noteOne: string; noteTwo: string; noteThree: string; imageAlt: string; imageLabel: string; imageSublabel: string; imageCaption: string };
  collection: { eyebrow: string; title: string; noteLabel: string; noteText: string; emptyTitle: string; emptyText: string };
  story: { visible: boolean; eyebrow: string; title: string; description: string; cta: string };
  benefits: { visible: boolean; eyebrow: string; title: string; items: BenefitItem[] };
  reviews: { visible: boolean; eyebrow: string; title: string; emptyText: string; emptyBrand: string; emptyLabel: string; formEyebrow: string; formTitle: string; formDescription: string };
  instagram: { visible: boolean; eyebrow: string; title: string; handle: string; profileUrl: string; feedNote: string };
  contact: { email: string; whatsappNumber: string; facebookUrl: string };
  footer: { tagline: string; shopLabel: string; socialLabel: string; collectionLink: string; storyLink: string; reviewsLink: string; instagramLink: string; emailLink: string; copyright: string; statusText: string };
  theme: { ink: string; paper: string; cream: string; accent: string; accentDark: string; accentLight: string };
};

export type SiteContentPayload = { content: SiteContent; heroImageUrl: string; revision?: string };

export const defaultSiteContent: SiteContent = {
  shopping: {
    visible: true,
    atelierTitle: "A-Bags Atelier — torebka po Twojemu",
    atelierDescription: "Podoba Ci się fason, ale marzysz o innym kolorze? A może szukasz kokardy, paska lub dodatku, który będzie naprawdę Twój?",
    delivery: "Koszt i dostępne opcje dostawy sprawdzisz przed złożeniem zamówienia. W przypadku pytań skontaktuj się z pracownią.",
    care: "W pierwszej kolejności stosuj instrukcję pielęgnacji przypisaną do konkretnego produktu. W razie wątpliwości zapytaj pracownię.",
    faqQuestion: "Czy mogę zamówić torebkę w innej wersji kolorystycznej?",
    faqAnswer: "Skorzystaj z kreatora lub skontaktuj się z pracownią, aby uzgodnić dostępne możliwości.",
    attributes: {},
  },
  announcement: {
    visible: false,
    primary: "Ręcznie tworzone w Polsce",
    secondary: "Każda torebka tworzona ręcznie",
  },
  brand: { name: "a_bags", descriptor: "handmade" },
  navigation: { collection: "Kolekcja", story: "O marce", reviews: "Opinie", contact: "Kontakt", cart: "Koszyk" },
  hero: {
    badge: "✦ Rękodzieło w kobiecym wydaniu",
    title: "Oczko po oczku.",
    accent: "Po Twojemu.",
    lead: "Ręcznie szydełkowane torebki z małej pracowni Agaty. Pełne koloru, pięknych splotów i detali, które czynią codzienność odrobinę bardziej Twoją.",
    primaryCta: "Odkryj kolekcję",
    secondaryCta: "Poznaj historię marki",
    noteOne: "Polskie rękodzieło",
    noteTwo: "Limitowane modele",
    noteThree: "Bezpieczna płatność",
    imageAlt: "Różowa ręcznie szydełkowana torebka a_bags.handmade z kwiatową kokardą",
    imageLabel: "Limitowana kolekcja",
    imageSublabel: "ręcznie szydełkowana",
    imageCaption: "handmade · made with care",
  },
  collection: {
    eyebrow: "Z pracowni do Twojej szafy",
    title: "Która opowie Twoją historię?",
    noteLabel: "Małe serie",
    noteText: "Wyraziste kolory, miękkie sploty i małe detale. Znajdź model, do którego będziesz wracać z przyjemnością.",
    emptyTitle: "Kolekcja jest w przygotowaniu",
    emptyText: "Nowe ręcznie szydełkowane modele pojawią się tutaj już wkrótce.",
  },
  story: {
    visible: true,
    eyebrow: "Mama tworzy. Córka daje marce cyfrowy dom.",
    title: "Za każdą torebką stoją czyjeś ręce.",
    description: "a_bags.handmade to mała polska marka, w której sznurek, kolor i detal spotykają się w niepowtarzalnych torebkach. Każdy egzemplarz powstaje ręcznie — dlatego nie ma dwóch idealnie takich samych.",
    cta: "Porozmawiajmy o Twojej nowej torebce",
  },
  benefits: {
    visible: true,
    eyebrow: "Dlaczego a_bags?",
    title: "Piękno, które czuć w detalach.",
    items: [
      { title: "100% handmade", description: "Każde oczko powstaje ręcznie w pracowni a_bags.handmade." },
      { title: "Limitowane serie", description: "Małe kolekcje sprawiają, że każda torebka jest wyjątkowa." },
      { title: "Pakowane z troską", description: "Starannie przygotowane — także jako prezent dla bliskiej osoby." },
    ],
  },
  reviews: {
    visible: true,
    eyebrow: "Opinie klientek",
    title: "Twoja historia z A-Bags.",
    emptyText: "Pierwsze prawdziwe opinie klientek pojawią się tutaj już wkrótce.",
    emptyBrand: "a_bags.handmade",
    emptyLabel: "miejsce na Wasze słowa",
    formEyebrow: "Twoje doświadczenie",
    formTitle: "Zostaw swoją opinię",
    formDescription: "Napisz kilka słów o swojej torebce. Po akceptacji opinia pojawi się w tej sekcji.",
  },
  instagram: {
    visible: true,
    eyebrow: "Z pracowni na Instagram",
    title: "Zajrzyj za kulisy pracowni.",
    handle: "@a_bags.handmade",
    profileUrl: "https://www.instagram.com/a_bags.handmade/",
    feedNote: "Najnowsze publikacje znajdziesz bezpośrednio na naszym profilu Instagram.",
  },
  contact: {
    email: "a_bags.handmade@outlook.com",
    whatsappNumber: "48504510200",
    facebookUrl: "https://www.facebook.com/share/1EjHy8cmKG/",
  },
  footer: {
    tagline: "Ręcznie szydełkowane torebki, tworzone powoli i z uważnością.",
    shopLabel: "Sklep",
    socialLabel: "Znajdź nas",
    collectionLink: "Kolekcja",
    storyLink: "O marce",
    reviewsLink: "Opinie",
    instagramLink: "Instagram",
    emailLink: "E-mail",
    copyright: "Copyright 2026 a_bags.handmade All rights reserved",
    statusText: "Full-Stack/all-in-one Developer: Klaudia Weronika Bartczak",
  },
  theme: { ink: "#5a4245", paper: "#fbf6f2", cream: "#fffaf8", accent: "#d6a3a7", accentDark: "#b87880", accentLight: "#f4dddf" },
};
