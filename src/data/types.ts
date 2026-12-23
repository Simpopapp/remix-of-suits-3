export type CategoryId =
  | "conflict"
  | "office"
  | "legal"
  | "negotiation"
  | "ethics"
  | "action"
  | "catchphrases"
  | "legal-terms"
  | "business"
  | "idioms";

export type ItemKind = "word" | "expression" | "term";
export type Level = "A2" | "B1" | "B2" | "C1";
export type Register = "neutro" | "formal" | "informal" | "ofensivo";

export interface VocabularyItem {
  id: string;
  sourceOrder: number;
  term: string;
  translation: string;
  kind: ItemKind;
  category: CategoryId;
  level: Level;
  register: Register;
  example: string;
  examplePt: string;
  usage: string;
}

export interface Category {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  code: string;
}

export const categories: Category[] = [
  {
    id: "conflict",
    name: "Ênfase, conflito e linguagem forte",
    shortName: "Conflito",
    description: "Intensidade, frustração e confronto — com atenção ao registro.",
    code: "01",
  },
  {
    id: "office",
    name: "Escritório, hierarquia e poder",
    shortName: "Escritório",
    description: "Cargos, rotina e relações de poder no ambiente corporativo.",
    code: "02",
  },
  {
    id: "legal",
    name: "Direito, processo e tribunal",
    shortName: "Direito",
    description: "Vocabulário essencial de processos, provas e tribunal.",
    code: "03",
  },
  {
    id: "negotiation",
    name: "Negociação, finanças e estratégia",
    shortName: "Negociação",
    description: "Acordos, empresas, risco e movimentos estratégicos.",
    code: "04",
  },
  {
    id: "ethics",
    name: "Ética, segredos e relações",
    shortName: "Relações",
    description: "Confiança, responsabilidade, emoções e lealdade.",
    code: "05",
  },
  {
    id: "action",
    name: "Ação e diálogo",
    shortName: "Ação",
    description: "Verbos recorrentes para agir, reagir e resolver.",
    code: "06",
  },
  {
    id: "catchphrases",
    name: "Bordões e frases de confronto",
    shortName: "Confronto",
    description: "Frases completas para compreender ritmo, intenção e atitude.",
    code: "07",
  },
  {
    id: "legal-terms",
    name: "Inglês jurídico e processual",
    shortName: "Termos jurídicos",
    description: "Expressões consagradas do Legal English americano.",
    code: "08",
  },
  {
    id: "business",
    name: "Inglês corporativo",
    shortName: "Corporativo",
    description: "Termos de gestão, governança e negócios.",
    code: "09",
  },
  {
    id: "idioms",
    name: "Expressões idiomáticas",
    shortName: "Idiomas",
    description: "Sentidos figurados que não podem ser traduzidos palavra por palavra.",
    code: "10",
  },
];

export const categoryMap = Object.fromEntries(
  categories.map((category) => [category.id, category]),
) as Record<CategoryId, Category>;

export const levelLabels: Record<Level, string> = {
  A2: "A2 · básico",
  B1: "B1 · intermediário",
  B2: "B2 · independente",
  C1: "C1 · avançado",
};

export const kindLabels: Record<ItemKind, string> = {
  word: "Palavra",
  expression: "Expressão",
  term: "Termo",
};
