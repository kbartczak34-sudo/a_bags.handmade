"use client";

import { useEffect } from "react";
import { storefrontSalesPaused } from "../lib/storefront-sales-mode";
import "./bag-builder-reference-v4.css";
import "./bag-builder-reference-v4-final.css";
import "./bag-builder-reference-v4-product-stage.css";
import "./bag-builder-photo-true.css";
import "./bag-builder-photo-true-option-truth.css";
import "./bag-builder-mobile-shell-fix.css";
import "./bag-builder-customer-realtime.css";
import "./bag-builder-final3d-promotion.css";
import "./bag-builder-customer-cleanroom.css";
import "./bag-builder-fidelity3d-controls.css";
import "./bag-builder-customer-premium-polish.css";
import "./bag-builder-lifelike-surface.css";
import "./bag-builder-crochet-relief-overlay.css";
import "./bag-builder-agata-cord-webgl.css";
import "./bag-builder-physical-cord-geometry.css";
import "./bag-builder-basket-physical-cord-v2.css";
import "./bag-builder-agata-top-rim.css";
import "./bag-builder-flap-realism-tuning.css";
import "./bag-builder-crochet-flap-density.css";
import "./bag-builder-handmade-edge-finish.css";
import "./bag-builder-opening-depth.css";
import "./bag-builder-sidewall-crochet-depth.css";
import "./bag-builder-premium-mobile-final.css";
import "./bag-builder-real-reference.css";
// Must load after the legacy cleanroom/mobile rules that hid atelier inspirations.
import "./bag-builder-inspirations-visible.css";
import "./bag-builder-reference-models.css";
import BagBuilderAbagsFidelityContract from "./bag-builder-abags-fidelity-contract";
import BagBuilderAccessoryFidelityOverlay from "./bag-builder-accessory-fidelity-overlay";
import BagBuilderAccessoryMaterialFinish from "./bag-builder-accessory-material-finish";
import BagBuilderAutosave from "./bag-builder-autosave";
import BagBuilderBasketWeaveFinish from "./bag-builder-basket-weave-finish";
import BagBuilderCheckoutHandoff from "./bag-builder-checkout-handoff";
import BagBuilderCommerce from "./bag-builder-commerce";
import BagBuilderCrochetFlapDensity from "./bag-builder-crochet-flap-density";
import BagBuilderCrochetFlapRelief from "./bag-builder-crochet-flap-relief";
import BagBuilderCrochetReliefOverlay from "./bag-builder-crochet-relief-overlay";
import BagBuilderCrochetTerminologyGuard from "./bag-builder-crochet-terminology-guard";
import BagBuilderCustomerCloseIcon from "./bag-builder-customer-close-icon";
import BagBuilderCustomerLegacyChipRetirement from "./bag-builder-customer-legacy-chip-retirement";
import BagBuilderCustomerPremiumFit from "./bag-builder-customer-premium-fit";
import BagBuilderEngine from "./bag-builder-engine";
import BagBuilderFidelityOptions from "./bag-builder-fidelity-options";
import BagBuilderFidelity3DCompositorSync from "./bag-builder-fidelity3d-compositor-sync";
import BagBuilderFidelity3DControlNamespace from "./bag-builder-fidelity3d-control-namespace";
import BagBuilderFinal3DController from "./bag-builder-final3d-controller";
import BagBuilderFidelity3D from "./bag-builder-fidelity3d";
import BagBuilderFlapRealism from "./bag-builder-flap-realism";
import BagBuilderHandmadeEdgeFinish from "./bag-builder-handmade-edge-finish";
import BagBuilderLifelikeSurface from "./bag-builder-lifelike-surface";
import BagBuilderMaterialInfo from "./bag-builder-material-info";
import BagBuilderOpeningDepth from "./bag-builder-opening-depth";
import BagBuilderPhotoTrue from "./bag-builder-photo-true";
import BagBuilderPhotoTrueExactOnly from "./bag-builder-photo-true-exact-only";
import BagBuilderPhotoTrueFlowGuard from "./bag-builder-photo-true-flow-guard";
import BagBuilderPhotoTrueGate from "./bag-builder-photo-true-gate";
import BagBuilderPhotoTrueOptionTruth from "./bag-builder-photo-true-option-truth";
import BagBuilderPhysicalEvidenceStatus from "./bag-builder-physical-evidence-status";
import BagBuilderPremiumCompat from "./bag-builder-premium-compat";
import BagBuilderPro3DTouchRescue from "./bag-builder-pro3d-touch-rescue";
import BagBuilderProjectReview from "./bag-builder-project-review";
import BagBuilderReferenceExperience from "./bag-builder-reference-experience";
import BagBuilderReferenceHeaderGuard from "./bag-builder-reference-header-guard";
import BagBuilderReferenceLayoutV3 from "./bag-builder-reference-layout-v3";
import BagBuilderReferenceV4 from "./bag-builder-reference-v4";
import BagBuilderRendererFallback from "./bag-builder-renderer-fallback";
import BagBuilderRigidMaterialFinish from "./bag-builder-rigid-material-finish";
import BagBuilderShareLink from "./bag-builder-share-link";
import BagBuilderSidewallCrochetDepth from "./bag-builder-sidewall-crochet-depth";
import BagBuilderValidationGuard from "./bag-builder-validation-guard";
import BagBuilderViewSync from "./bag-builder-view-sync";

const ABAGS_CUSTOMIZER_RUNTIME_BUILD = "fidelity3d-2026-11-06-hinged-flaps-mobile";

export default function ExactLiveCustomizer() {
  useEffect(() => {
    document.documentElement.dataset.abagsCustomizerRuntimeBuild = ABAGS_CUSTOMIZER_RUNTIME_BUILD;
    // Reading viewport media state can flush pending style/layout. Keep that
    // work out of catalog hydration, cart updates and other storefront changes.
    let dialog: HTMLElement | null = null;
    const handsetViewport = window.matchMedia(
      "(max-width: 1100px) and (pointer: coarse), (max-width: 1100px) and (hover: none)",
    );
    const syncMobileViewport = () => {
      if (!dialog?.classList.contains("abags-vc-builder-active")) return;
      dialog.classList.toggle("abags-mobile-forced", handsetViewport.matches);
    };
    const dialogObserver = new MutationObserver(syncMobileViewport);
    const bindDialog = () => {
      const next = document.body.querySelector<HTMLElement>(
        ":scope > .abags-vc-layer-root > .abags-vc-dialog",
      );
      if (next === dialog) return;
      dialogObserver.disconnect();
      dialog?.classList.remove("abags-mobile-forced");
      dialog = next;
      if (!dialog) return;
      syncMobileViewport();
      dialogObserver.observe(dialog, { attributes: true, attributeFilter: ["class"] });
    };
    const portalObserver = new MutationObserver(bindDialog);
    // PersonalizationEntry portals the layer directly into body.
    portalObserver.observe(document.body, { childList: true });
    handsetViewport.addEventListener("change", syncMobileViewport);
    bindDialog();
    return () => {
      portalObserver.disconnect();
      dialogObserver.disconnect();
      handsetViewport.removeEventListener("change", syncMobileViewport);
      dialog?.classList.remove("abags-mobile-forced");
    };
  }, []);

  return <>
    <BagBuilderEngine />
    <BagBuilderFidelity3D />
    <BagBuilderFidelityOptions />
    <BagBuilderLifelikeSurface />
    <BagBuilderCrochetReliefOverlay />
    <BagBuilderBasketWeaveFinish />
    <BagBuilderHandmadeEdgeFinish />
    <BagBuilderOpeningDepth />
    <BagBuilderSidewallCrochetDepth />
    <BagBuilderAccessoryFidelityOverlay />
    <BagBuilderAccessoryMaterialFinish />
    <BagBuilderRigidMaterialFinish />
    <BagBuilderCrochetFlapDensity />
    <BagBuilderFlapRealism />
    <BagBuilderCrochetFlapRelief />
    <BagBuilderFidelity3DControlNamespace />
    <BagBuilderFidelity3DCompositorSync />
    <BagBuilderFinal3DController />
    <BagBuilderCustomerPremiumFit />
    <BagBuilderPro3DTouchRescue />
    <BagBuilderRendererFallback />
    <BagBuilderPremiumCompat />
    <BagBuilderViewSync />
    <BagBuilderCommerce />
    <BagBuilderReferenceExperience />
    <BagBuilderReferenceLayoutV3 />
    <BagBuilderReferenceHeaderGuard />
    <BagBuilderReferenceV4 />
    <BagBuilderCrochetTerminologyGuard />
    <BagBuilderCustomerCloseIcon />
    <BagBuilderCustomerLegacyChipRetirement />
    <BagBuilderAbagsFidelityContract />
    <BagBuilderPhotoTrueGate>
      <BagBuilderPhotoTrue />
      <BagBuilderPhotoTrueFlowGuard />
      <BagBuilderPhotoTrueOptionTruth />
      <BagBuilderPhotoTrueExactOnly />
    </BagBuilderPhotoTrueGate>
    <BagBuilderMaterialInfo />
    <BagBuilderValidationGuard />
    <BagBuilderPhysicalEvidenceStatus />
    <BagBuilderAutosave />
    <BagBuilderProjectReview />
    <BagBuilderShareLink />
    {!storefrontSalesPaused && <BagBuilderCheckoutHandoff />}
  </>;
}
