import type { BagBuilderProjectConfig } from "./bag-builder-settings";

type ReferenceModel = {
  id: string; label: string; description: string; sourceFile: string; image: string | null; imageKind?: "photograph"; referenceId: string | null;
  fabric: number; fabricBase: string; fabricEdge: string; fabricFlower: string; fabricLeaf: string;
  ribbon: { span: number; height: number; tails: readonly [number, number]; width: number; tilt: number; woodTie: number | null; knotTone: string | null } | null;
  /** Appearance matched to the supplied photograph, not a measured albedo. */
  woodTone: string | null;
  /** Upper arch centreline radius fitted to the photograph, in renderer units. */
  woodCrown: number | null;
  config: BagBuilderProjectConfig;
  collection?: "december";
  /** Maker-confirmed top closure, independent of the decorative flap. */
  mouthZip?: "top" | "under-flap";
};

export const ABAGS_PHONE_POUCH_PRESET = {
  family: "phone-pouch", color: "#65493D", stitch: "classic", flap: "leather-cream",
  handles: "none", strap: "crochet-braid", hardware: "gold", accent: "none",
} as const satisfies BagBuilderProjectConfig;

export const ABAGS_MUSTARD_CRESCENT_PRESET = {
  family: "crescent", color: "#E5A13A", stitch: "radial-braid", flap: "leather-cream",
  handles: "none", strap: "leather-cream", hardware: "gold", accent: "none",
} as const satisfies BagBuilderProjectConfig;

/** Original customer photographs are references; the editable preview stays WebGL. */
export const ABAGS_REFERENCE_MODELS = [
  { id: "mustard-crescent-cream", label: "Musztardowy półksiężyc", description: "Łukowy przeplot, kremowa klapa i złote zapięcie obrotowe",
    sourceFile: "1000021564.png", image: "/images/configurator/models/mustard-crescent-cream.jpg", imageKind: "photograph", referenceId: null,
    fabric: 0, fabricBase: "#E8D3BB", fabricEdge: "#B38F6C", fabricFlower: "#E8D3BB", fabricLeaf: "#B38F6C",
    ribbon: null,
    woodTone: null, woodCrown: null,
    config: ABAGS_MUSTARD_CRESCENT_PRESET },
  { id: "chocolate-crossbody-bow", label: "Listonoszka czekoladowa", description: "Szydełkowy pasek, zamek i duża kokarda",
    sourceFile: "1000019763.jpg", image: "/images/configurator/models/chocolate-crossbody.png", referenceId: null,
    fabric: 1, fabricBase: "#EDE5DB", fabricEdge: "#65413F", fabricFlower: "#86717D", fabricLeaf: "#8B7A7E",
    ribbon: { span: .45, height: .235, tails: [1.16, 1.01], width: .155, tilt: -.10, woodTie: null, knotTone: null },
    woodTone: null, woodCrown: null,
    config: { family: "shoulder", color: "#65493D", stitch: "classic", flap: "none", handles: "none", strap: "crochet-braid", hardware: "gold", accent: "bow" } },
  { id: "forest-ocean-wood-bow", label: "Zieleń · turkus · niebieski", description: "Wysoki kuferek ombré z drewnianymi uchwytami",
    sourceFile: "1000019645.jpg", image: "/images/configurator/models/forest-ocean-tote.png", referenceId: null,
    fabric: 2, fabricBase: "#DAE8C5", fabricEdge: "#A99AAD", fabricFlower: "#B3DAD4", fabricLeaf: "#5B9C5E",
    ribbon: { span: .55, height: .26, tails: [1.20, 1.06], width: .145, tilt: -.08, woodTie: -.10, knotTone: null },
    woodTone: "#B98A51", woodCrown: .65,
    config: { family: "tall-tote", color: "#0E9AA7", stitch: "classic", flap: "none", handles: "wood-light", strap: "woven-striped", hardware: "gold", accent: "bow" } },
  { id: "navy-tall-wood-bow", label: "Granat z drewnem", description: "Wysoki kuferek, różowa kokarda i łańcuszek ze skórą",
    sourceFile: "1000019552.jpg", image: null, referenceId: "navy-wood-scarf-chain",
    fabric: 3, fabricBase: "#EBCFD5", fabricEdge: "#29324C", fabricFlower: "#B6B6D7", fabricLeaf: "#8A9363",
    ribbon: { span: .50, height: .24, tails: [1.55, 1.32], width: .152, tilt: .05, woodTie: .30, knotTone: null },
    woodTone: "#D7BC95", woodCrown: .60,
    config: { family: "tall-tote", color: "#24324D", stitch: "classic", flap: "none", handles: "wood-light", strap: "chain-leather", hardware: "gold", accent: "bow" } },
  { id: "cacao-cream-wood-bow", label: "Krem · brąz ombré", description: "Jasne drewno, kremowa góra i czekoladowy dół",
    sourceFile: "1000019407.png", image: null, referenceId: "brown-ombre-wood-scarf",
    fabric: 4, fabricBase: "#F2DFCF", fabricEdge: "#746243", fabricFlower: "#C68B3F", fabricLeaf: "#727653",
    ribbon: { span: .51, height: .25, tails: [1.18, .96], width: .162, tilt: .06, woodTie: .24, knotTone: "#746243" },
    woodTone: "#CDA46F", woodCrown: .59,
    config: { family: "tall-tote", color: "#88583F", stitch: "classic", flap: "none", handles: "wood-light", strap: "none", hardware: "gold", accent: "bow" } },
  { id: "pastel-striped-wood-bow", label: "Pastelowe pasy", description: "Krem, róż, błękit i fiolet w wyraźnych pasach",
    sourceFile: "1000019121.jpg", image: null, referenceId: "pastel-tote-wood-bow",
    fabric: 5, fabricBase: "#F1DBDE", fabricEdge: "#D66F94", fabricFlower: "#E66D98", fabricLeaf: "#72AA77",
    ribbon: { span: .40, height: .25, tails: [1.70, 1.53], width: .133, tilt: -.04, woodTie: .50, knotTone: null },
    woodTone: "#C28F59", woodCrown: .52,
    config: { family: "tall-tote", color: "#BA9ECF", stitch: "classic", flap: "none", handles: "wood-light", strap: "none", hardware: "gold", accent: "bow" } },
  { id: "rose-cream-dark-wood", label: "Fuksja · róż · krem", description: "Ciemne drewno, piwoniowa kokarda i kwiatowy pasek",
    sourceFile: "1000018863.jpg", image: null, referenceId: "pink-ombre-dark-wood",
    fabric: 6, fabricBase: "#F4E6DF", fabricEdge: "#A32C62", fabricFlower: "#CC568B", fabricLeaf: "#87A661",
    ribbon: { span: .52, height: .30, tails: [1.39, 1.13], width: .169, tilt: -.06, woodTie: .50, knotTone: "#8B2550" },
    woodTone: "#4A2416", woodCrown: .48,
    config: { family: "tall-tote", color: "#D58FAA", stitch: "classic", flap: "none", handles: "wood-dark", strap: "woven-floral", hardware: "gold", accent: "bow" } },
  { id: "caffe-dorato", label: "Caffè Dorato", collection: "december", description: "Kawowy brąz, przeszywana klapa i złote zapięcie",
    sourceFile: "1000023025.webp", image: "/images/configurator/models/caffe-dorato.webp", imageKind: "photograph", referenceId: null,
    fabric: 0, fabricBase: "#E8D3BB", fabricEdge: "#B38F6C", fabricFlower: "#E8D3BB", fabricLeaf: "#B38F6C",
    ribbon: null, woodTone: null, woodCrown: null,
    config: { family: "satchel", color: "#65493D", stitch: "herringbone", flap: "leather-cognac", handles: "none", strap: "leather", hardware: "gold", accent: "none" } },
  { id: "ambra-solare", label: "Ambra Solare", collection: "december", description: "Musztardowy korpus, dwukolorowa klapa, kremowy chwost i suwak pod klapą", mouthZip: "under-flap",
    sourceFile: "1000023028.webp", image: "/images/configurator/models/ambra-solare.webp", imageKind: "photograph", referenceId: null,
    fabric: 0, fabricBase: "#E9D1A5", fabricEdge: "#70523B", fabricFlower: "#E9D1A5", fabricLeaf: "#70523B",
    ribbon: null, woodTone: null, woodCrown: null,
    config: { family: "bucket", color: "#E5A13A", stitch: "classic", flap: "crochet", handles: "none", strap: "woven-striped", hardware: "gold", accent: "tassel" } },
  { id: "tramonto-fiorito", label: "Tramonto Fiorito", collection: "december", description: "Słoneczny gradient, drewniane uchwyty, kwiatowa kokarda i suwak", mouthZip: "top",
    sourceFile: "1000023036.webp", image: "/images/configurator/models/tramonto-fiorito.webp", imageKind: "photograph", referenceId: null,
    fabric: 5, fabricBase: "#F5E5B6", fabricEdge: "#D69643", fabricFlower: "#F49942", fabricLeaf: "#7A9B43",
    ribbon: { span: .55, height: .27, tails: [1.50, 1.23], width: .155, tilt: -.09, woodTie: .42, knotTone: null },
    woodTone: "#C87D33", woodCrown: .64,
    config: { family: "tall-tote", color: "#F29B36", stitch: "classic", flap: "none", handles: "wood-light", strap: "woven-striped", hardware: "gold", accent: "bow" } },
  { id: "chocolate-phone-pouch", label: "Etui na telefon", collection: "december", description: "Czekoladowy, wąski korpus, kremowa zapinka i pleciony pasek",
    sourceFile: "1000023026.png", image: "/api/product-image?id=6449ab68-fc10-4239-938a-d4ac64eeb31e", imageKind: "photograph", referenceId: null,
    fabric: 0, fabricBase: "#E6CFB0", fabricEdge: "#65493D", fabricFlower: "#A47054", fabricLeaf: "#65493D",
    ribbon: null, woodTone: null, woodCrown: null, config: ABAGS_PHONE_POUCH_PRESET },
] as const satisfies readonly ReferenceModel[];

export function getAbagsReferenceModel(config: { family: string; color: string }) {
  if (!config || typeof config.color !== "string") return undefined;
  return ABAGS_REFERENCE_MODELS.find(model => model.config.family === config.family &&
    (model.config.family === "crescent" || model.config.family === "phone-pouch" || model.config.color === config.color.toUpperCase()));
}

export function createAbagsReferenceModelConfig(id: string): BagBuilderProjectConfig | null {
  const model = ABAGS_REFERENCE_MODELS.find(model => model.id === id);
  return model ? { ...model.config } : null;
}

export function getAbagsWoodHandleTone(config: {family: string; color: string; handles: string}): string | null {
  const model = getAbagsReferenceModel(config);
  if (model?.woodTone && config.handles === model.config.handles) return model.woodTone;
  return config.handles === "wood-light" ? "#b98a55" : config.handles === "wood-dark" ? "#573622" : null;
}

/** Rose and pastel photographs have a straight lower rail; the other rings are round. */
export function getAbagsWoodHandleShape(config: {family: string; color: string; handles: string}): "round" | "flat-base" {
  const id = getAbagsReferenceModel(config)?.id;
  return config.handles.startsWith("wood") && (id === "rose-cream-dark-wood" || id === "pastel-striped-wood-bow")
    ? "flat-base" : "round";
}

/** Confirmed by Agata's owner: the mustard round has a black crocheted flap. */
export function getAbagsCrochetFlapTone(config: {family?: string; color?: string; flap?: string}): string | null {
  return config.family === "round" && config.color?.toUpperCase() === "#C7962F" && config.flap === "crochet" ? "#222124" : null;
}
