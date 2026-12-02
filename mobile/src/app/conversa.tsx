import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { BadgeCheck, Camera, CheckCheck, ChevronLeft, List, Mic, Plus, Reply, Sticker } from "lucide-react-native";
import { Fragment, useEffect, useRef, useState, type ComponentRef } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInUp, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";

import { FaixaDemo } from "@/components/FaixaDemo";
import { LOGO_BRANCA } from "@/components/marcaSvg";
import { Pressavel } from "@/components/Pressavel";
import { useHorarios } from "@/features/coleta/DiaHorario";
import { api, chamar, lerErro } from "@/lib/api";
import { useColeta, useEu, useInicio } from "@/lib/consultas";
import { linhaEndereco } from "@/lib/formato";
import { haptico } from "@/lib/haptico";
import { familia } from "@/lib/tema";

type Opcao = { rotulo: string; acao: () => void; destaque?: boolean };
type Msg = { de: "banco" | "mae"; texto: string; hora: string; botoes?: Opcao[]; lista?: { titulo: string; opcoes: Opcao[] } };

const agora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

// "Segunda-feira, 16/11/26", como no WhatsApp do banco.
function diaLongo(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  const semana = d.toLocaleDateString("pt-BR", { weekday: "long" });
  return `${semana.charAt(0).toUpperCase() + semana.slice(1)}, ${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" })}`;
}
const dataCurta = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
// "09h30 - 11h00" vira "9h30 às 11h".
const horaFala = (rotulo: string) => rotulo.replace(/0(\d)h/g, "$1h").replace(/h00/g, "h").replace(" - ", " às ");

/** Agendamento em conversa, no visual do WhatsApp: mesmas regras e mesmo pedido de "Agendar coleta". */
export default function TelaConversa() {
  const { top, bottom } = useSafeAreaInsets();
  const eu = useEu().data;
  const inicio = useInicio().data;
  const horarios = useHorarios().data;
  const dias = useQuery({ queryKey: ["dias-disponiveis"], queryFn: () => chamar(api.GET("/api/v1/coletas/dias-disponiveis")) }).data;
  const queryClient = useQueryClient();

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [digitando, setDigitando] = useState(false);
  const [lista, setLista] = useState<Msg["lista"] | null>(null);
  const [coletaId, setColetaId] = useState<string | null>(null);
  const escolha = useRef<{ frascos?: number; dia?: string; horario?: { id: string; rotulo: string } }>({});
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const comecou = useRef(false);

  const endereco = eu?.endereco_ativo ? linhaEndereco(eu.endereco_ativo).replace(/, ([^,]+), Natal-RN$/, " – $1, Natal/RN") : "seu endereço cadastrado";
  const primeiroKit = inicio?.proxima_acao === "pedir_kit";

  const falar = (msg: Omit<Msg, "de" | "hora">, atraso = 900) => {
    setDigitando(true);
    setTimeout(() => {
      setDigitando(false);
      setMsgs((m) => [...m, { ...msg, de: "banco", hora: agora() }]);
      haptico.selecao();
    }, atraso);
  };
  const responder = (texto: string) => setMsgs((m) => [...m, { de: "mae", texto, hora: agora() }]);

  const agendar = useMutation({
    mutationFn: () => {
      const e = escolha.current;
      return chamar(api.POST("/api/v1/coletas", { body: { data: e.dia!, horario_id: e.horario!.id, quantidade_frascos: e.frascos!, com_kit: primeiroKit } }));
    },
    onSuccess: async (coleta) => {
      haptico.sucesso();
      setColetaId(String(coleta.id));
      await queryClient.invalidateQueries({ queryKey: ["inicio"] });
      await queryClient.invalidateQueries({ queryKey: ["coletas"] });
      const e = escolha.current;
      falar({
        texto:
          `**Coleta agendada!**\n\nData: **${dataCurta(coleta.data)}**\nHorário: **${horaFala(coleta.horario_rotulo)}**\nEndereço: **${endereco}**\nFrascos: **${e.frascos}**` +
          `${primeiroKit ? "\n\nSeu primeiro kit de frascos vai junto." : ""}\n\nEnviaremos um lembrete na véspera.`,
        botoes: [{ rotulo: "Acompanhar coleta", acao: () => router.push({ pathname: "/coleta/[id]", params: { id: String(coleta.id) } }) }],
      });
    },
    onError: (e) => falar({ texto: `Não consegui agendar: ${lerErro(e).mensagem}`, lista: listaDias() }),
  });

  const listaHorarios = () => ({
    titulo: "Horários",
    opcoes: (horarios ?? []).map((h) => ({
      rotulo: horaFala(h.rotulo),
      acao: () => {
        responder(horaFala(h.rotulo));
        escolha.current.horario = { id: h.id, rotulo: h.rotulo };
        setDigitando(true);
        agendar.mutate();
      },
    })),
  });

  const listaDias = () => ({
    titulo: "Dias disponíveis",
    opcoes: (dias ?? []).slice(0, 8).map((d) => ({
      rotulo: diaLongo(d),
      acao: () => {
        responder(diaLongo(d));
        escolha.current.dia = d;
        falar({ texto: "Ótimo! E qual horário fica melhor?", lista: listaHorarios() });
      },
    })),
  });

  const perguntarFrascos = () =>
    falar({
      texto: "Perfeito! Quantos frascos você tem prontos no congelador?",
      lista: {
        titulo: "Frascos",
        opcoes: [1, 2, 3, 4, 5, 6, 8, 10].map((n) => ({
          rotulo: `${n} ${n === 1 ? "frasco" : "frascos"}`,
          acao: () => {
            responder(`${n} ${n === 1 ? "frasco" : "frascos"}`);
            escolha.current.frascos = n;
            falar({ texto: "Qual dia é melhor para a coleta?", lista: listaDias() });
          },
        })),
      },
    });

  useEffect(() => {
    if (comecou.current || !eu || !inicio || !dias || !horarios) return;
    comecou.current = true;
    responder("Oi! Quero agendar a coleta do meu leite");
    if (!["pedir_kit", "aguardar_kit", "agendar_coleta"].includes(inicio.proxima_acao)) {
      falar({ texto: "Olá! Eu sou a assistente virtual do **Kamby**.\n\nAssim que o banco de leite aprovar seu cadastro, a gente agenda sua primeira coleta por aqui." });
      return;
    }
    falar(
      {
        texto: `Olá! Eu sou a assistente virtual do **Kamby**. Vou te ajudar a agendar a coleta domiciliar do seu leite.\n\nA coleta será feita neste endereço:\n**${endereco}**\nEstá correto?`,
        botoes: [
          {
            rotulo: "Sim, está correto",
            acao: () => {
              responder("Sim, está correto");
              perguntarFrascos();
            },
          },
          { rotulo: "Alterar endereço", destaque: true, acao: () => router.push("/enderecos") },
        ],
      },
      1200,
    );
  });

  useEffect(() => {
    const t = setTimeout(() => rolagem.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(t);
  }, [msgs.length, digitando]);

  const ultima = msgs.length - 1;

  return (
    <View style={estilos.raiz}>
      <View style={[estilos.topo, { paddingTop: top + 8 }]}>
        <Pressavel accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={estilos.voltar}>
          <ChevronLeft size={30} color="#111B21" strokeWidth={2} />
          <Text style={estilos.contador}>1</Text>
        </Pressavel>
        <View style={estilos.avatar}>
          <SvgXml xml={LOGO_BRANCA} width={34} height={30} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Text style={estilos.nome}>Kamby</Text>
            <BadgeCheck size={18} color="#FFFFFF" fill="#1DA1F2" />
          </View>
          <Text style={estilos.status} numberOfLines={1}>
            {digitando ? "digitando..." : "Conta comercial · Assistente virtual"}
          </Text>
        </View>
      </View>
      <FaixaDemo />

      <ScrollView ref={rolagem} style={{ flex: 1 }} contentContainerStyle={estilos.lista}>
        <Text style={estilos.aviso}>As mensagens e chamadas são protegidas. O Kamby usa um assistente virtual para agendar sua coleta.</Text>
        {msgs.map((m, i) => {
          const ativa = i === ultima && m.de === "banco";
          return (
            <Animated.View key={i} entering={FadeInUp.duration(200)} style={[estilos.balao, m.de === "mae" ? estilos.mae : estilos.banco]}>
              <View style={estilos.corpo}>
                <TextoRico texto={m.texto} />
                <View style={estilos.rodape}>
                  <Text style={estilos.hora}>{m.hora}</Text>
                  {m.de === "mae" ? <CheckCheck size={16} color="#53BDEB" /> : null}
                </View>
              </View>
              {m.botoes?.map((b) => (
                <Pressavel
                  key={b.rotulo}
                  accessibilityRole="button"
                  disabled={!ativa}
                  onPress={b.acao}
                  style={estilos.botao}
                  escala={0.98}
                >
                  <Reply size={18} color={b.destaque ? "#1FA855" : "#54656F"} />
                  <Text style={[estilos.botaoTexto, b.destaque && { color: "#1FA855" }]}>{b.rotulo}</Text>
                </Pressavel>
              ))}
              {m.lista ? (
                <Pressavel accessibilityRole="button" disabled={!ativa} onPress={() => setLista(m.lista)} style={estilos.botao} escala={0.98}>
                  <List size={18} color="#54656F" />
                  <Text style={estilos.botaoTexto}>Escolher</Text>
                </Pressavel>
              ) : null}
            </Animated.View>
          );
        })}
        {coletaId ? <Acompanhar id={coletaId} avisar={(texto) => falar({ texto })} /> : null}
        {digitando ? (
          <Animated.View entering={FadeIn} style={[estilos.balao, estilos.banco, estilos.corpo]} accessibilityLabel="Kamby está digitando">
            <Text style={{ fontSize: 18, letterSpacing: 3, color: "#8696A0" }}>•••</Text>
          </Animated.View>
        ) : null}
      </ScrollView>

      <View style={[estilos.barra, { paddingBottom: bottom + 10 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Plus size={28} color="#111B21" strokeWidth={1.6} />
        <View style={estilos.campo}>
          <View style={{ flex: 1 }} />
          <Sticker size={22} color="#111B21" strokeWidth={1.6} />
        </View>
        <Camera size={26} color="#111B21" strokeWidth={1.6} />
        <Mic size={26} color="#111B21" strokeWidth={1.6} />
      </View>

      <Modal transparent visible={!!lista} animationType="fade" onRequestClose={() => setLista(null)}>
        <Pressable style={estilos.fundoModal} onPress={() => setLista(null)} accessibilityRole="button" accessibilityLabel="Fechar" />
        {lista ? (
          <Animated.View entering={SlideInDown.duration(220)} style={[estilos.folha, { paddingBottom: bottom + 16 }]}>
            <View style={estilos.alca} />
            <Text style={estilos.folhaTitulo}>{lista.titulo}</Text>
            {lista.opcoes.map((o, i) => (
              <Fragment key={o.rotulo}>
                {i ? <View style={estilos.divisor} /> : null}
                <Pressavel
                  accessibilityRole="button"
                  onPress={() => {
                    setLista(null);
                    o.acao();
                  }}
                  style={estilos.opcao}
                >
                  <Text style={estilos.opcaoTexto}>{o.rotulo}</Text>
                  <View style={estilos.radio} />
                </Pressavel>
              </Fragment>
            ))}
          </Animated.View>
        ) : null}
      </Modal>
    </View>
  );
}

/** Negrito com **texto**, como no WhatsApp. */
function TextoRico({ texto }: { texto: string }) {
  return (
    <Text style={estilos.texto}>
      {texto.split("**").map((parte, i) => (
        <Text key={i} style={i % 2 ? { fontFamily: familia.semi } : null}>
          {parte}
        </Text>
      ))}
    </Text>
  );
}

const AVISOS: Record<string, string> = {
  confirmada: "O banco de leite **confirmou** sua coleta. Deixe os frascos no congelador até a equipe chegar.",
  a_caminho: "A equipe de coleta **saiu e está a caminho** da sua casa.",
  coletada: "**Leite coletado!** Obrigada, sua doação vai ajudar bebês internados.",
  ausente: "A equipe passou e não encontrou ninguém. Toque em **Acompanhar coleta** para remarcar.",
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

// Paleta do WhatsApp no iOS: a conversa parece o canal que as mães já usam.
const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: "#EFEAE2" },
  topo: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 6, paddingBottom: 10, backgroundColor: "#F6F5F3", borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#D1D7DB", zIndex: 1 },
  voltar: { flexDirection: "row", alignItems: "center", minWidth: 44, height: 44 },
  contador: { fontFamily: familia.regular, fontSize: 17, color: "#111B21" },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#D12B8E", alignItems: "center", justifyContent: "center" },
  nome: { fontFamily: familia.semi, fontSize: 17, color: "#111B21" },
  status: { fontFamily: familia.regular, fontSize: 12.5, color: "#667781" },
  lista: { paddingHorizontal: 10, paddingVertical: 12, gap: 8 },
  aviso: { alignSelf: "center", textAlign: "center", fontFamily: familia.regular, fontSize: 11.5, color: "#54656F", backgroundColor: "#FFEECD", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 6, maxWidth: 320 },
  balao: { maxWidth: "80%", borderRadius: 14, overflow: "hidden", shadowColor: "#0B141A", shadowOpacity: 0.08, shadowRadius: 1, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  banco: { alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderTopLeftRadius: 4 },
  mae: { alignSelf: "flex-end", backgroundColor: "#D9FDD3", borderTopRightRadius: 4 },
  corpo: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  texto: { fontFamily: familia.regular, fontSize: 15.5, lineHeight: 21, color: "#111B21" },
  rodape: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 3, marginTop: 2 },
  hora: { fontFamily: familia.regular, fontSize: 11, color: "#667781" },
  botao: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 46, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "#D1D7DB", marginHorizontal: 12 },
  botaoTexto: { fontFamily: familia.regular, fontSize: 15, color: "#54656F" },
  barra: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 12, paddingTop: 8, backgroundColor: "#F6F5F3" },
  campo: { flex: 1, flexDirection: "row", alignItems: "center", height: 40, borderRadius: 20, paddingHorizontal: 12, backgroundColor: "#FFFFFF", borderWidth: StyleSheet.hairlineWidth, borderColor: "#D1D7DB" },
  fundoModal: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(11,20,26,0.35)" },
  folha: { position: "absolute", left: 0, right: 0, bottom: 0, maxWidth: 440, alignSelf: "center", width: "100%", backgroundColor: "#FFFFFF", borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 20, paddingTop: 8 },
  alca: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: "#D1D7DB", marginBottom: 12 },
  folhaTitulo: { fontFamily: familia.semi, fontSize: 17, color: "#111B21", textAlign: "center", marginBottom: 8 },
  opcao: { flexDirection: "row", alignItems: "center", minHeight: 52 },
  opcaoTexto: { flex: 1, fontFamily: familia.regular, fontSize: 16, color: "#111B21" },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: "#8696A0" },
  divisor: { height: StyleSheet.hairlineWidth, backgroundColor: "#D1D7DB" },
});
