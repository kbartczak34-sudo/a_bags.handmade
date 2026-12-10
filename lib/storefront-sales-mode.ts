// Public showroom: keep product browsing and enquiries available until the
// owner explicitly authorizes launching online payments. Readiness alone
// must never turn checkout on.
export const storefrontSalesPaused = true;
export const storefrontSalesNotice = "Sprzedaż online wkrótce";
export const storefrontSalesPausedError = {
  error: "Sprzedaż online wkrótce. O dostępność i termin możesz zapytać pracownię.",
  code: "online_sales_paused",
} as const;
