export type FidelityV4Family = "tote" | "round" | "bucket" | "mini" | "satchel" | "tall-tote" | "shoulder" | "crescent" | "phone-pouch";

/** Approximate measured width of the physical bag body for each current family.
 * Height/depth are intentionally NOT inferred from the renderer's arbitrary units.
 */
export const ABAGS_AGATA_NOMINAL_BODY_WIDTH_CM = 16 as const;
export const ABAGS_AGATA_REAL_BAG_MEASUREMENTS = {
  approximateBodyWidthCm: ABAGS_AGATA_NOMINAL_BODY_WIDTH_CM,
  bodyWidthIsApproximate: true,
  confirmedHeightCm: null,
  confirmedDepthCm: null,
  /** The knitted body looks the same from the back; applied to the 3D body shell. */
  equivalentCrochetFrontAndBack: true,
} as const;


export type FidelityV4FamilySpec = {
  /** Customer-facing A-Bags family represented by the technical renderer key. */
  label: string;
  /** Stable reference id for the real Agata bag used to calibrate this family. */
  reference: string;
  /** Half-width and half-height of the front silhouette in renderer units. */
  rx: number;
  ry: number;
  /** Superellipse exponent: higher values produce straighter handmade bag panels. */
  power: number;
  /** Positive = wider at top, negative = narrower at top. */
  taper: number;
  bodyY: number;
  /** Front-to-back body depth. */
  depth: number;
  bevel: number;
  topY: number;
  sideAnchor: number;
  /** Family-specific vertical anchor for side hardware. */
  ringY: number;
  handleScale: readonly [number, number];
  flapScale: readonly [number, number];
  /** Family-specific flap position; null means an optional flap uses the generic position. */
  flapY: number | null;
  /** Independent closure height for a flap with a hanging leather tongue. */
  lockY?: number;
  /** Renderer calibration factors for the soft handmade silhouette and hardware anchors. */
  softnessFactor: number;
  attachmentWidthFactor: number;
  attachmentYOffset: number;
  attachmentZFactor: number;
  handleSpanFactor: number;
  handleScaleFactor: number;
  handleYScaleFactor: number;
  chain: readonly [number, number, number, number, number];
};

/**
 * Fidelity V4 geometry contract — Agata reference locked.
 *
 * These proportions deliberately describe a BAG rather than a flat card:
 * deeper bodies, taller handmade silhouettes and softer corner transitions.
 * The renderer may recolour and combine explicitly supported accessories, but
 * the body silhouette, depth, handle/hardware anchors and construction ratios
 * stay calibrated to real A-Bags Handmade products. Technical keys remain
 * unchanged because they are persisted in saved customer projects and QA.
 */
export const ABAGS_FIDELITY_V4_FAMILY_SPECS: Readonly<Record<FidelityV4Family, FidelityV4FamilySpec>> = {
  crescent: {
    label: "Półksiężyc", reference: "mustard-crescent-cream",
    // Front photo: a straight rim above a rounded bowl, about 0.78 as tall as wide.
    rx: 1, ry: .77, power: 2.7, taper: 0, bodyY: -.10,
    depth: .55, bevel: .049, topY: .67, sideAnchor: .96, ringY: .57,
    handleScale: [.90, .72], flapScale: [1, 1], flapY: .32, lockY: -.02,
    softnessFactor: .85, attachmentWidthFactor: .98, attachmentYOffset: .01,
    attachmentZFactor: .74, handleSpanFactor: .84, handleScaleFactor: 1,
    handleYScaleFactor: 1, chain: [1.12, 1.66, 34, .043, .011],
  },
  "phone-pouch": {
    label: "Etui na telefon", reference: "chocolate-phone-pouch",
    // The front photograph establishes the narrow silhouette. Depth is a
    // visual approximation, not a quoted physical dimension or phone fit.
    rx: .65, ry: .92, power: 6.1, taper: .012, bodyY: -.10,
    depth: .23, bevel: .036, topY: .82, sideAnchor: .63, ringY: .66,
    handleScale: [.66, .55], flapScale: [.25, .48], flapY: .64, lockY: .48,
    softnessFactor: .72, attachmentWidthFactor: 1, attachmentYOffset: 0,
    attachmentZFactor: .76, handleSpanFactor: .7, handleScaleFactor: 1,
    handleYScaleFactor: 1, chain: [1.12, 1.48, 34, .035, .009],
  },
  "tall-tote": {
    label: "Wysoki kuferek", reference: "forest-ocean-wood-bow",
    // The photographed kuferki widen towards the opening and turn in at the base.
    rx: .91, ry: .99, power: 5.8, taper: .055, bodyY: -.14,
    depth: .48, bevel: .050, topY: .85, sideAnchor: .84, ringY: .65,
    handleScale: [.98, .90], flapScale: [.76, .58], flapY: .40,
    softnessFactor: .85, attachmentWidthFactor: .94, attachmentYOffset: -.20,
    attachmentZFactor: .74, handleSpanFactor: .84, handleScaleFactor: 1,
    handleYScaleFactor: 1, chain: [1.12, 1.72, 34, .043, .011],
  },
  shoulder: {
    label: "Listonoszka", reference: "chocolate-crossbody-bow",
    // Front silhouette matched to original 1000019763.jpg. These are visual
    // proportions in renderer units, not newly confirmed physical dimensions.
    rx: 1.04, ry: .83, power: 5.4, taper: .015, bodyY: -.10,
    depth: .44, bevel: .050, topY: .73, sideAnchor: .96, ringY: .53,
    handleScale: [.94, .72], flapScale: [.76, .58], flapY: .37,
    softnessFactor: .95, attachmentWidthFactor: .94, attachmentYOffset: -.20,
    attachmentZFactor: .74, handleSpanFactor: .84, handleScaleFactor: 1,
    handleYScaleFactor: 1, chain: [1.12, 1.72, 34, .043, .011],
  },
  tote: {
    label: "Kuferek / tote",
    reference: "pastel-tote-wood-bow",
    rx: 1.03,
    ry: 0.86,
    power: 5.6,
    taper: -0.045,
    bodyY: -0.1,
    depth: 0.48,
    bevel: 0.055,
    topY: 0.86,
    sideAnchor: 0.94,
    ringY: 0.55,
    handleScale: [0.94, 0.72],
    flapScale: [0.76, 0.58],
    flapY: 0.33,
    softnessFactor: 1,
    attachmentWidthFactor: 0.96,
    attachmentYOffset: -0.02,
    attachmentZFactor: 0.74,
    handleSpanFactor: 0.84,
    handleScaleFactor: 1,
    handleYScaleFactor: 1,
    chain: [1.12, 1.72, 34, 0.043, 0.011],
  },
  round: {
    label: "Okrągła",
    reference: "cream-round-taupe-flap",
    rx: 0.88,
    ry: 0.90,
    power: 2.15,
    taper: 0,
    bodyY: -0.1,
    depth: 0.46,
    bevel: 0.052,
    topY: 0.83,
    sideAnchor: 0.81,
    ringY: 0.49,
    handleScale: [0.82, 0.76],
    flapScale: [0.67, 0.52],
    flapY: 0.36,
    softnessFactor: 1.08,
    attachmentWidthFactor: 0.84,
    attachmentYOffset: -0.02,
    attachmentZFactor: 0.74,
    handleSpanFactor: 0.72,
    handleScaleFactor: 1,
    handleYScaleFactor: 1,
    chain: [1.08, 1.62, 32, 0.043, 0.011],
  },
  bucket: {
    label: "Z klapą",
    reference: "cream-burgundy-flap",
    rx: 0.92,
    ry: 0.87,
    power: 5.0,
    taper: 0.10,
    bodyY: -0.1,
    depth: 0.54,
    bevel: 0.056,
    topY: 0.86,
    sideAnchor: 0.84,
    ringY: 0.55,
    handleScale: [0.84, 0.72],
    flapScale: [0.76, 0.58],
    flapY: 0.34,
    lockY: 0.065,
    softnessFactor: 0.96,
    attachmentWidthFactor: 0.88,
    attachmentYOffset: -0.02,
    attachmentZFactor: 0.74,
    handleSpanFactor: 0.84,
    handleScaleFactor: 1,
    handleYScaleFactor: 1.08,
    chain: [1.08, 1.68, 34, 0.043, 0.011],
  },
  satchel: {
    label: "Kuferek koniakowy",
    reference: "cognac-ombre-braided-satchel",
    rx: 1.04, ry: .78, power: 5.3, taper: -.085, bodyY: -.10,
    depth: .58, bevel: .055, topY: .78, sideAnchor: .97, ringY: .57,
    handleScale: [.98, .65], flapScale: [.88, .66], flapY: .42, lockY: .02,
    softnessFactor: .90, attachmentWidthFactor: .94, attachmentYOffset: -.015,
    attachmentZFactor: .74, handleSpanFactor: .84, handleScaleFactor: 1,
    handleYScaleFactor: 1, chain: [1.12, 1.66, 34, .043, .011],
  },
  mini: {
    label: "Strukturalna / mini",
    reference: "small-multicolor-chain",
    rx: 0.79,
    ry: 0.67,
    power: 6.2,
    taper: -0.025,
    bodyY: -0.08,
    depth: 0.40,
    bevel: 0.045,
    topY: 0.65,
    sideAnchor: 0.72,
    ringY: 0.45,
    handleScale: [0.70, 0.58],
    flapScale: [0.76, 0.49],
    flapY: 0.30,
    lockY: 0.095,
    softnessFactor: 0.72,
    attachmentWidthFactor: 0.72,
    attachmentYOffset: -0.035,
    attachmentZFactor: 0.74,
    handleSpanFactor: 0.62,
    handleScaleFactor: 0.9,
    handleYScaleFactor: 1,
    chain: [0.98, 1.58, 28, 0.039, 0.010],
  },
};

export const ABAGS_FIDELITY_V4_RENDERER_VERSION = "abags-fidelity-v4-agata-1to1";
