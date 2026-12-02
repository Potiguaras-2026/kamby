// Ilustrações e fotos exportadas do protótipo no Figma (página Protótipo).
export const IMAGENS = {
  maeBebe: require("../../../assets/imagens/mae-bebe.png"),
  kitLuva: require("../../../assets/imagens/kit-luva.png"),
  kitTouca: require("../../../assets/imagens/kit-touca.png"),
  kitPote: require("../../../assets/imagens/kit-pote.png"),
  // Montadas a partir das peças do kit, no mesmo traço: pote com leite e o kit agrupado.
  poteLeite: require("../../../assets/imagens/pote-leite.png"),
  kitGrupo: require("../../../assets/imagens/kit-grupo.png"),
  maos: require("../../../assets/imagens/maos.jpg"),
  congelador: require("../../../assets/imagens/congelador.jpg"),
  frascos: require("../../../assets/imagens/frascos.jpg"),
  // A foto antiga tinha mamadeira com bico, proibida pela NBCAL (Lei 11.265/2006); o nome segue valendo no admin.
  retirada: require("../../../assets/imagens/banco-frascos.jpg"),
  bancoFrascos: require("../../../assets/imagens/banco-frascos.jpg"),
  uti: require("../../../assets/imagens/uti.jpg"),
  // Uma foto por tópico de Dicas, em domínio público (origem em assets/imagens/CREDITOS.md).
  retiradaCalma: require("../../../assets/imagens/retirada-calma.jpg"),
  momentoCalmo: require("../../../assets/imagens/momento-calmo.jpg"),
  porta: require("../../../assets/imagens/porta.jpg"),
  aguaFrutas: require("../../../assets/imagens/agua-frutas.jpg"),
  incubadora: require("../../../assets/imagens/incubadora.jpg"),
  laboratorio: require("../../../assets/imagens/laboratorio.jpg"),
  pesBebe: require("../../../assets/imagens/pes-bebe.jpg"),
  remedios: require("../../../assets/imagens/remedios.jpg"),
  termometro: require("../../../assets/imagens/termometro.jpg"),
  trabalho: require("../../../assets/imagens/trabalho.jpg"),
  bercarioAntigo: require("../../../assets/imagens/bercario-antigo.jpg"),
  maosPes: require("../../../assets/imagens/maos-pes.jpg"),
  gestante: require("../../../assets/imagens/gestante.jpg"),
  celular: require("../../../assets/imagens/celular.jpg"),
  autocuidado: require("../../../assets/imagens/autocuidado.jpg"),
  calendario: require("../../../assets/imagens/calendario.jpg"),
  // Equipe Potiguaras (IFRN), que criou o Kamby.
  equipe: require("../../../assets/imagens/equipe.png"),
  potiguaras: require("../../../assets/imagens/potiguaras.png"),
};

/** O admin escolhe a imagem pelo nome; nome desconhecido vira "sem imagem" em vez de quebrar a tela. */
export const imagem = (nome?: string | null): number | undefined => (nome ? IMAGENS[nome as keyof typeof IMAGENS] : undefined);
