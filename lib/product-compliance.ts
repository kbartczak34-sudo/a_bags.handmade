const requiredFields = {
  productIdentifier: "identyfikator",
  materials: "materiały",
  careInstructions: "pielęgnacja",
  safetyInfo: "informacje o bezpieczeństwie",
} as const;

type ComplianceData = Record<keyof typeof requiredFields, string>;

export function missingProductCompliance(product: ComplianceData) {
  return (Object.keys(requiredFields) as Array<keyof ComplianceData>)
    .filter((field) => !product[field]?.trim())
    .map((field) => requiredFields[field]);
}

export function productComplianceComplete(product: ComplianceData) {
  return missingProductCompliance(product).length === 0;
}
