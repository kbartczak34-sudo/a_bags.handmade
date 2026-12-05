type QuizProduct = { id: string; name: string; detail: string; stitchType: string };

export const quizSteps = [
  { question: "Która paleta kolorów Cię przyciąga?", choices: [
    { label: "Róż, fiolet i pastele", pattern: /róż|fiolet|pastel|lila|violet|pink|blush/ },
    { label: "Krem, beż i brąz", pattern: /krem|beż|brąz|mokk|mocha|cream/ },
    { label: "Zieleń i turkus", pattern: /ziel|szmaragd|turkus|emerald|turquoise/ },
    { label: "Czerń i granat", pattern: /czarn|granat|black|navy/ },
    { label: "Czerwień i bordo", pattern: /czerw|bord|scarlet|burgundy/ },
  ]},
  { question: "Jak chcesz nosić torebkę?", choices: [
    { label: "W dłoni, za uchwyty", pattern: /uchwyt|rączk/ },
    { label: "Na pasku", pattern: /pasek|pask/ },
    { label: "Na łańcuszku", pattern: /łańc/ },
  ]},
  { question: "Który detal najbardziej Ci się podoba?", choices: [
    { label: "Apaszka lub kokarda", pattern: /apaszk|kokard/ },
    { label: "Klapa z zapięciem", pattern: /(?=.*klap)(?=.*zapię)/ },
    { label: "Chwost lub frędzle", pattern: /chwost|frędzl/ },
    { label: "Ozdobny motyw lub kamienie", pattern: /motyl|kamieni|kamień|kwiat/ },
    { label: "Przejścia kolorów", pattern: /ombr[eé]|gradient|przejści.{1,8}kolor/ },
  ]},
];

export function rankQuizProducts<T extends QuizProduct>(products: T[], answers: string[]) {
  const criteria = quizSteps.flatMap((step, index) => step.choices.filter(choice => choice.label === answers[index]));
  const unique = new Map(products.map(product => [product.id, product]));
  return [...unique.values()].map(product => {
    const text = [product.name, product.detail, product.stitchType].join(" ").toLocaleLowerCase("pl");
    const matches = criteria.filter(choice => choice.pattern.test(text)).map(choice => choice.label);
    return { product, matches, exact: criteria.length > 0 && matches.length === criteria.length };
  }).sort((a, b) => b.matches.length - a.matches.length);
}
