import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ArrowLeft, CheckCheck, Droplet } from "lucide-react-native";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FaixaDemo } from "@/components/FaixaDemo";
import { Pressavel } from "@/components/Pressavel";
import { useHorarios } from "@/features/coleta/DiaHorario";
import { api, chamar, lerErro } from "@/lib/api";
import { useColeta, useEu, useInicio } from "@/lib/consultas";
import { diaCurto, linhaEndereco, primeiroNome } from "@/lib/formato";
import { haptico } from "@/lib/haptico";
import { cores, familia, raio, sombra, tipo } from "@/lib/tema";

type Msg = { de: "banco" | "mae"; texto: string; hora: string };
type Opcao = { rotulo: string; acao: () => void };
type Passo = "frascos" | "dia" | "horario" | "confirmar" | "fim" | "nada";

const agora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** Agendamento em conversa, no jeito do WhatsApp: mesmas regras e mesmo pedido de "Agendar coleta". */
export default function TelaConversa() {
  const { top, bottom } = useSafeAreaInsets();
  const eu = useEu().data;
  const inicio = useInicio().data;
  const horarios = useHorarios().data;
  const dias = useQuery({ queryKey: ["dias-disponiveis"], queryFn: () => chamar(api.GET("/api/v1/coletas/dias-disponiveis")) }).data;
  const queryClient = useQueryClient();

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [digitando, setDigitando] = useState(false);
  const [passo, setPasso] = useState<Passo>("nada");
  const [escolha, setEscolha] = useState<{ frascos?: number; dia?: string; horario?: string }>({});
  const [coletaId, setColetaId] = useState<string | null>(null);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const comecou = useRef(false);

  const falar = (textos: string[], depois: Passo) => {
    setPasso("nada");
    setDigitando(true);
    let atraso = 0;
    textos.forEach((texto, i) => {
      atraso += 500 + Math.min(texto.length * 12, 1100);
      setTimeout(() => {
        setMsgs((m) => [...m, { de: "banco", texto, hora: agora() }]);
        haptico.selecao();
        if (i === textos.length - 1) {
          setDigitando(false);
          setPasso(depois);
        }
      }, atraso);
    });
  };

  const responder = (texto: string) => setMsgs((m) => [...m, { de: "mae", texto, hora: agora() }]);

  const primeiroKit = inicio?.proxima_acao === "pedir_kit";
  const agendar = useMutation({
    mutationFn: () =>
      chamar(
        api.POST("/api/v1/coletas", {
          body: { data: escolha.dia!, horario_id: escolha.horario!, quantidade_frascos: escolha.frascos!, com_kit: primeiroKit },
        }),
      ),
    onSuccess: async (coleta) => {
      haptico.sucesso();
      setColetaId(String(coleta.id));
      await queryClient.invalidateQueries({ queryKey: ["inicio"] });
      await queryClient.invalidateQueries({ queryKey: ["coletas"] });
      falar(
        [
          `Pronto, coleta agendada para ${diaCurto(coleta.data).extenso}, ${coleta.horario_rotulo}.`,
          "Vou te avisando por aqui: quando o banco confirmar, quando a equipe sair e quando seu leite chegar ao banco.",
        ],
        "fim",
      );
    },
    onError: (e) => falar([`Não consegui agendar: ${lerErro(e).mensagem}`, "Quer tentar outro dia?"], "dia"),
  });

  useEffect(() => {
    if (comecou.current || !eu || !inicio) return;
    comecou.current = true;
    const apta = ["pedir_kit", "aguardar_kit", "agendar_coleta"].includes(inicio.proxima_acao);
    if (!apta) {
      falar([`Oi, ${primeiroNome(eu.nome_completo)}! Aqui é o ${inicio.banco.nome}.`, "Assim que seu cadastro for aprovado, a gente agenda sua primeira coleta por aqui."], "nada");
      return;
    }
    falar(
      [
        `Oi, ${primeiroNome(eu.nome_completo)}! Aqui é o ${inicio.banco.nome}.`,
        "Vamos agendar a busca do seu leite? A equipe vai até a sua casa.",
        "Quantos frascos você tem prontos no congelador?",
      ],
      "frascos",
    );
  });

  useEffect(() => {
    const t = setTimeout(() => rolagem.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [msgs.length, digitando, passo]);

  const diaRotulo = (d: string) => {
    const { semana, dia } = diaCurto(d);
    return `${semana.charAt(0).toUpperCase() + semana.slice(1)}, ${dia}`;
  };

  let opcoes: Opcao[] = [];
  if (passo === "frascos")
    opcoes = [1, 2, 3, 4, 5, 6].map((n) => ({
      rotulo: `${n} ${n === 1 ? "frasco" : "frascos"}`,
      acao: () => {
        responder(`${n} ${n === 1 ? "frasco" : "frascos"}`);
        setEscolha((e) => ({ ...e, frascos: n }));
        falar(["Que maravilha, cada frasco faz diferença na UTI neonatal.", "Em qual dia a equipe pode passar?"], "dia");
      },
    }));
  else if (passo === "dia")
    opcoes = (dias ?? []).slice(0, 6).map((d) => ({
      rotulo: diaRotulo(d),
      acao: () => {
        responder(diaRotulo(d));
        setEscolha((e) => ({ ...e, dia: d }));
        falar(["E qual horário fica melhor?"], "horario");
      },
    }));
  else if (passo === "horario")
    opcoes = (horarios ?? []).map((h) => ({
      rotulo: h.rotulo,
      acao: () => {
        responder(h.rotulo);
        const comHorario = { ...escolha, horario: h.id };
        setEscolha(comHorario);
        const endereco = eu?.endereco_ativo ? linhaEndereco(eu.endereco_ativo) : "seu endereço cadastrado";
        falar(
          [
            `Confere pra mim: ${comHorario.frascos} ${comHorario.frascos === 1 ? "frasco" : "frascos"}, ${diaCurto(comHorario.dia!).extenso}, ${h.rotulo}.`,
            `Endereço: ${endereco}.${primeiroKit ? " Seu primeiro kit de frascos vai junto." : ""}`,
          ],
          "confirmar",
        );
      },
    }));
  else if (passo === "confirmar")
    opcoes = [
      {
        rotulo: "Confirmar agendamento",
        acao: () => {
          responder("Pode confirmar!");
          setPasso("nada");
          agendar.mutate();
        },
      },
      {
        rotulo: "Mudar",
        acao: () => {
          responder("Quero mudar");
          falar(["Sem problema. Quantos frascos você tem prontos?"], "frascos");
        },
      },
    ];
  else if (passo === "fim" && coletaId)
    opcoes = [{ rotulo: "Acompanhar coleta", acao: () => router.push({ pathname: "/coleta/[id]", params: { id: coletaId } }) }];

  return (
    <View style={estilos.raiz}>
      <View style={[estilos.topo, { paddingTop: top + 8 }]}>
        <Pressavel accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={estilos.voltar}>
          <ArrowLeft size={22} color="#FFFFFF" />
        </Pressavel>
        <View style={estilos.avatar}>
          <Droplet size={22} color={cores.rosa} fill={cores.rosa} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={estilos.nome} numberOfLines={1}>
            {inicio?.banco.nome ?? "Banco de Leite"}
          </Text>
          <Text style={estilos.status}>{digitando ? "digitando..." : "online"}</Text>
        </View>
      </View>
      <FaixaDemo />
      <ScrollView ref={rolagem} style={{ flex: 1 }} contentContainerStyle={estilos.lista}>
        <Text style={estilos.aviso}>As mensagens são automáticas. Para falar com uma pessoa, use o WhatsApp do banco na tela Início.</Text>
        {msgs.map((m, i) => (
          <Animated.View key={i} entering={FadeInUp.duration(220)} style={[estilos.balao, m.de === "mae" ? estilos.mae : estilos.banco]}>
            <Text style={tipo.corpo}>{m.texto}</Text>
            <View style={estilos.rodape}>
              <Text style={estilos.hora}>{m.hora}</Text>
              {m.de === "mae" ? <CheckCheck size={14} color="#34B7F1" /> : null}
            </View>
          </Animated.View>
        ))}
        {coletaId ? <Acompanhar id={coletaId} avisar={(t) => falar([t], "fim")} /> : null}
        {digitando ? (
          <Animated.View entering={FadeIn} style={[estilos.balao, estilos.banco, { paddingVertical: 12 }]} accessibilityLabel="O banco está digitando">
            <Text style={[tipo.corpoForte, { letterSpacing: 3, color: cores.textoSuave }]}>•••</Text>
          </Animated.View>
        ) : null}
      </ScrollView>
      <View style={[estilos.opcoes, { paddingBottom: bottom + 10 }]}>
        {agendar.isPending ? <Text style={tipo.legenda}>Agendando...</Text> : null}
        {opcoes.length ? (
          <View style={estilos.chips}>
            {opcoes.map((o) => (
              <Pressavel key={o.rotulo} accessibilityRole="button" accessibilityLabel={o.rotulo} onPress={o.acao} style={estilos.chip} escala={0.95}>
                <Text style={estilos.chipTexto}>{o.rotulo}</Text>
              </Pressavel>
            ))}
          </View>
        ) : (
          <View style={estilos.campo}>
            <Text style={[tipo.legenda, { color: cores.textoSuave }]}>{passo === "nada" && !digitando ? "Conversa encerrada" : "Aguarde a resposta..."}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const AVISOS: Record<string, string> = {
  confirmada: "O banco confirmou sua coleta. Deixe os frascos no congelador até a equipe chegar.",
  a_caminho: "A equipe saiu e está a caminho da sua casa agora.",
  coletada: "Leite coletado! Obrigada, sua doação vai ajudar bebês internados.",
  ausente: "A equipe passou e não encontrou ninguém. Quer remarcar? Toque em Acompanhar coleta.",
};

/** Cada mudança feita pela equipe (painel ou app de campo) chega na conversa. */
function Acompanhar({ id, avisar }: { id: string; avisar: (texto: string) => void }) {
  const status = useColeta(id).data?.status;
  const ultimo = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!status) return;
    if (ultimo.current && status !== ultimo.current && AVISOS[status]) avisar(AVISOS[status]);
    ultimo.current = status;
  }, [status, avisar]);
  return null;
}

const VERDE = "#0B6F6A";

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: "#EFE7DE" },
  topo: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 8, paddingBottom: 10, backgroundColor: VERDE, zIndex: 1 },
  voltar: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  nome: { fontFamily: familia.semi, fontSize: 15, color: "#FFFFFF" },
  status: { fontFamily: familia.regular, fontSize: 12, color: "rgba(255,255,255,0.85)" },
  lista: { padding: 12, gap: 6 },
  aviso: { alignSelf: "center", textAlign: "center", fontFamily: familia.regular, fontSize: 11, color: "#54656F", backgroundColor: "#FFF5C4", borderRadius: raio.m, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 8, maxWidth: 320 },
  balao: { maxWidth: "82%", borderRadius: raio.g, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 4, ...sombra.suave },
  banco: { alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderTopLeftRadius: 2 },
  mae: { alignSelf: "flex-end", backgroundColor: "#D9FDD3", borderTopRightRadius: 2 },
  rodape: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 4 },
  hora: { fontFamily: familia.regular, fontSize: 10, color: "#667781" },
  opcoes: { paddingHorizontal: 12, paddingTop: 10, backgroundColor: "#F7F3EE", gap: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "flex-end" },
  chip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 16, borderRadius: raio.pilula, backgroundColor: "#FFFFFF", borderWidth: 1.5, borderColor: VERDE },
  chipTexto: { fontFamily: familia.semi, fontSize: 14, color: VERDE },
  campo: { minHeight: 44, justifyContent: "center", paddingHorizontal: 16, borderRadius: raio.pilula, backgroundColor: "#FFFFFF" },
});
