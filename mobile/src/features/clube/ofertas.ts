import { Baby, Leaf, Shirt, ShowerHead, Sparkles, type LucideIcon } from "lucide-react-native";

// Lei 11.265/2006 (NBCAL): não promover mamadeiras, bicos, chupetas, protetores de mamilo nem fórmulas e leites infantis.
// Parceiros e produtos são fictícios: nenhuma marca real.
// shortcut: lista fixa no app; mover para o admin (app conteudo) quando houver parceiros de verdade.

export type Categoria = "Fraldas" | "Higiene" | "Cuidados da mãe" | "Alimentação da mãe" | "Roupinhas";

export const CATEGORIAS: { nome: Categoria; icone: LucideIcon }[] = [
  { nome: "Fraldas", icone: Baby },
  { nome: "Higiene", icone: ShowerHead },
  { nome: "Cuidados da mãe", icone: Sparkles },
  { nome: "Alimentação da mãe", icone: Leaf },
  { nome: "Roupinhas", icone: Shirt },
];

export type Oferta = {
  id: string;
  titulo: string;
  parceiro: string;
  bairro: string;
  km: number;
  categoria: Categoria;
  de: number;
  por: number;
  descricao: string;
  curtidas: number;
  destaque?: boolean;
  cores: readonly [string, string];
};

export const OFERTAS: Oferta[] = [
  {
    id: "fralda-g", titulo: "Fralda descartável G, pacote com 72", parceiro: "Farmácia Potengi", bairro: "Lagoa Nova", km: 2.5, categoria: "Fraldas",
    de: 119.9, por: 95.9, curtidas: 89, destaque: true, cores: ["#E6F8F7", "#B9ECE9"],
    descricao: "Fralda com cobertura macia e fita reposicionável. Desconto exclusivo para doadoras cadastradas no Kamby.",
  },
  {
    id: "lencos", titulo: "Lenços umedecidos sem perfume, 3 pacotes", parceiro: "Mercadinho Ponta Negra", bairro: "Ponta Negra", km: 6.1, categoria: "Higiene",
    de: 45.9, por: 38.9, curtidas: 54, destaque: true, cores: ["#FDEEF6", "#F4B6DA"],
    descricao: "Lenços com água e aloe vera, sem álcool, para a pele sensível do bebê.",
  },
  {
    id: "body", titulo: "Kit 3 bodies de algodão orgânico", parceiro: "Ateliê Algodão do Sol", bairro: "Tirol", km: 3.2, categoria: "Roupinhas",
    de: 49.9, por: 24.9, curtidas: 112, destaque: true, cores: ["#FFF4E0", "#F7D9A6"],
    descricao: "Bodies costurados em Natal, com algodão orgânico e botões de pressão.",
  },
  {
    id: "sutia", titulo: "Sutiã de amamentação com abertura frontal", parceiro: "Ateliê Algodão do Sol", bairro: "Tirol", km: 3.2, categoria: "Cuidados da mãe",
    de: 79.9, por: 59.9, curtidas: 76, cores: ["#FDEEF6", "#F4B6DA"],
    descricao: "Conforto para amamentar e para a ordenha. Tamanhos do P ao GG.",
  },
  {
    id: "bolsa-termica", titulo: "Bolsa térmica para transportar leite congelado", parceiro: "Casa da Mãe Potiguar", bairro: "Alecrim", km: 4.4, categoria: "Cuidados da mãe",
    de: 69.9, por: 49.9, curtidas: 63, cores: ["#E6F8F7", "#B9ECE9"],
    descricao: "Mantém os frascos congelados até a equipe chegar. Cabe até 8 frascos de vidro.",
  },
  {
    id: "cesta", titulo: "Cesta de frutas e castanhas da semana", parceiro: "Feira Verde Natal", bairro: "Petrópolis", km: 1.8, categoria: "Alimentação da mãe",
    de: 59.9, por: 44.9, curtidas: 41, cores: ["#EAF4EC", "#BFE0C7"],
    descricao: "Frutas da estação, castanhas e aveia: lanches práticos para quem amamenta. Entrega em casa.",
  },
  {
    id: "sabonete", titulo: "Sabonete líquido de glicerina para bebê", parceiro: "Farmácia Potengi", bairro: "Lagoa Nova", km: 2.5, categoria: "Higiene",
    de: 32.9, por: 24.9, curtidas: 37, cores: ["#ECEFFB", "#C9D0F2"],
    descricao: "Fórmula suave, sem corantes. Para o banho desde o primeiro dia.",
  },
  {
    id: "fralda-pano", titulo: "Kit 5 fraldas de pano ecológicas", parceiro: "Ateliê Algodão do Sol", bairro: "Tirol", km: 3.2, categoria: "Fraldas",
    de: 129.9, por: 89.9, curtidas: 58, cores: ["#EAF4EC", "#BFE0C7"],
    descricao: "Fraldas reutilizáveis com absorventes de bambu. Menos lixo, mais economia.",
  },
  {
    id: "macacao", titulo: "Macacão de malha com pezinho", parceiro: "Casa da Mãe Potiguar", bairro: "Alecrim", km: 4.4, categoria: "Roupinhas",
    de: 39.9, por: 29.9, curtidas: 29, cores: ["#FFF4E0", "#F7D9A6"],
    descricao: "Malha leve para o calor de Natal. Do RN ao tamanho 6 meses.",
  },
];

export const iconeDe = (c: Categoria) => CATEGORIAS.find((x) => x.nome === c)!.icone;

export const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const cupom = (id: string) => `KAMBY-${id.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase()}${String(id.length * 7).padStart(2, "0")}`;

export const PARCEIROS = [...new Map(OFERTAS.map((o) => [o.parceiro, { nome: o.parceiro, bairro: o.bairro, km: o.km }])).values()];
