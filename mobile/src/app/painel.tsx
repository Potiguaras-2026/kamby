import { router } from "expo-router";
import { Baby, CalendarCheck, Droplets, FastForward, LogOut, Smartphone, Truck, UserCheck, UserSearch, type LucideIcon } from "lucide-react-native";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, LinearTransition } from "react-native-reanimated";

import { Esqueleto } from "@/components/Esqueleto";
import { Estado } from "@/components/Estado";
import { FaixaDemo } from "@/components/FaixaDemo";
import { NumeroAnimado } from "@/components/NumeroAnimado";
import { Pressavel } from "@/components/Pressavel";
import { Selo, type TomSelo } from "@/components/Selo";
import { Cabecalho, LoginEquipe, equipeCor } from "@/features/equipe/partes";
import { lerErro } from "@/lib/api";
import { ATIVAS, definirTokenEquipe, useAcaoEquipe, useResumoPainel, useTokenEquipe } from "@/lib/equipe";
import { litros } from "@/lib/formato";
import { cores, familia, raio, sombra, tipo } from "@/lib/tema";

type Resumo = NonNullable<ReturnType<typeof useResumoPainel>["data"]>;

const TOM: Record<string, TomSelo> = {
  agendada: "andamento", confirmada: "andamento", a_caminho: "andamento", coletada: "concluido", ausente: "atencao", cancelada: "cancelado",
};

/** Painel do banco de leite para o computador: números do banco, agenda e acompanhamento das coletas. */
export default function TelaPainel() {
  if (!useTokenEquipe()) return <LoginEquipe area="Painel do banco" />;
  return <Painel />;
}

function Painel() {
  const resumo = useResumoPainel();
  return (
    <View style={{ flex: 1, backgroundColor: equipeCor.fundo }}>
      <Cabecalho
        area="Painel do banco de leite"
        direita={
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <BotaoTopo icone={Truck} rotulo="App de campo" onPress={() => router.push("/campo")} />
            <BotaoTopo icone={LogOut} rotulo="Sair" onPress={() => definirTokenEquipe(null)} />
          </View>
        }
      />
      <FaixaDemo />
      <ScrollView contentContainerStyle={estilos.pagina}>
        {resumo.data ? (
          <Conteudo r={resumo.data} />
        ) : resumo.error ? (
          <Estado erro={resumo.error} tentarDeNovo={() => resumo.refetch()} />
        ) : (
          <Esqueleto altura={400} />
        )}
      </ScrollView>
    </View>
  );
}

function BotaoTopo({ icone: Icone, rotulo, onPress }: { icone: LucideIcon; rotulo: string; onPress: () => void }) {
  return (
    <Pressavel accessibilityRole="button" accessibilityLabel={rotulo} onPress={onPress} style={estilos.botaoTopo}>
      <Icone size={18} color={equipeCor.escura} />
      <Text style={{ fontFamily: familia.medio, fontSize: 13, color: equipeCor.escura }}>{rotulo}</Text>
    </Pressavel>
  );
}

function Conteudo({ r }: { r: Resumo }) {
  const { width } = useWindowDimensions();
  const largo = width >= 1000;
  const acao = useAcaoEquipe();
  const maior = Math.max(1, ...r.historico.map((m) => m.volume_ml));
  const totalStatus = Math.max(1, r.por_status.reduce((s, x) => s + x.total, 0));
  return (
    <>
      <Animated.View entering={FadeIn} style={{ gap: 2 }}>
        <Text style={[tipo.legenda, { color: equipeCor.escura }]}>{r.banco}</Text>
        <Text accessibilityRole="header" style={tipo.display}>
          Visão geral
        </Text>
      </Animated.View>

      <View style={estilos.kpis}>
        <Kpi icone={Droplets} rotulo="Leite coletado no mês" valor={r.volume_mes_ml} formatar={(n) => litros(Math.round(n))} />
        <Kpi icone={Baby} rotulo="Recém-nascidos por dia (total)" valor={r.recem_nascidos_dia} formatar={(n) => String(Math.round(n))} />
        <Kpi icone={UserCheck} rotulo="Doadoras aptas" valor={r.doadoras_aptas} formatar={(n) => String(Math.round(n))} />
        <Kpi icone={UserSearch} rotulo="Cadastros para avaliar" valor={r.doadoras_em_analise} formatar={(n) => String(Math.round(n))} alerta={r.doadoras_em_analise > 0} />
        <Kpi icone={CalendarCheck} rotulo="Coletas hoje" valor={r.coletas_hoje} formatar={(n) => String(Math.round(n))} />
        <Kpi icone={Truck} rotulo="Coletas em aberto" valor={r.coletas_ativas} formatar={(n) => String(Math.round(n))} />
      </View>

      <View style={[estilos.colunas, !largo && { flexDirection: "column" }]}>
        <View style={[estilos.cartao, { flex: 1 }]}>
          <Text style={estilos.cartaoTitulo}>Leite coletado por mês</Text>
          <View style={estilos.grafico} accessible accessibilityLabel={r.historico.map((m) => `${mesCurto(m.mes)}: ${litros(m.volume_ml)}`).join(", ")}>
            {r.historico.map((m, i) => (
              <View key={m.mes} style={estilos.barraColuna}>
                <Text style={tipo.legenda}>{m.volume_ml ? litros(m.volume_ml) : ""}</Text>
                <Animated.View
                  entering={FadeInDown.delay(i * 60)}
                  style={[estilos.barra, { height: `${Math.max(3, (m.volume_ml / maior) * 100)}%`, opacity: i === r.historico.length - 1 ? 1 : 0.55 }]}
                />
                <Text style={[tipo.legenda, { textTransform: "capitalize" }]}>{mesCurto(m.mes)}</Text>
              </View>
            ))}
          </View>
          <Text style={tipo.legenda}>Total histórico: {litros(r.volume_total_ml)} de leite humano doado.</Text>
        </View>

        <View style={[estilos.cartao, { flex: largo ? 0.7 : undefined }]}>
          <Text style={estilos.cartaoTitulo}>Coletas por situação</Text>
          {r.por_status.map((s) => (
            <View key={s.status} style={{ gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={tipo.corpo}>{s.rotulo}</Text>
                <Text style={tipo.corpoForte}>{s.total}</Text>
              </View>
              <View style={estilos.trilho}>
                <View style={[estilos.preenchido, { width: `${(s.total / totalStatus) * 100}%`, backgroundColor: s.status === "ausente" ? cores.erro : s.status === "cancelada" ? cores.bordaCampo : equipeCor.forte }]} />
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={estilos.cartao}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <Text style={estilos.cartaoTitulo}>Pedidos de coleta recentes</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Smartphone size={14} color={cores.textoSuave} />
            <Text style={tipo.legenda}>Atualiza sozinho: o que a mãe agenda no celular aparece aqui.</Text>
          </View>
        </View>
        {acao.error ? (
          <Text accessibilityRole="alert" style={[tipo.legenda, { color: cores.erro }]}>
            {lerErro(acao.error).mensagem}
          </Text>
        ) : null}
        {largo ? (
          <View style={[estilos.linhaTabela, { borderTopWidth: 0 }]}>
            {["Doadora", "Bairro", "Dia", "Horário", "Frascos", "Situação", ""].map((c, i) => (
              <Text key={i} style={[estilos.celula, i === 0 && { flex: 2 }, tipo.legenda, { fontFamily: familia.semi }]}>
                {c}
              </Text>
            ))}
          </View>
        ) : null}
        {r.coletas.map((c) => (
          <Animated.View key={c.id} layout={LinearTransition} entering={FadeIn} style={[estilos.linhaTabela, !largo && { flexWrap: "wrap", rowGap: 6 }]}>
            <Text style={[estilos.celula, { flex: 2 }, tipo.corpoForte]} numberOfLines={1}>
              {c.doadora}
            </Text>
            <Text style={[estilos.celula, tipo.corpo]} numberOfLines={1}>
              {c.bairro}
            </Text>
            <Text style={[estilos.celula, tipo.corpo]}>{c.data.split("-").reverse().slice(0, 2).join("/")}</Text>
            <Text style={[estilos.celula, tipo.corpo]}>{c.horario_rotulo}</Text>
            <Text style={[estilos.celula, tipo.corpo]}>{c.volume_ml ? `${c.quantidade_frascos} · ${c.volume_ml} ml` : c.quantidade_frascos}</Text>
            <View style={estilos.celula}>
              <Selo texto={c.status_rotulo} tom={TOM[c.status] ?? "andamento"} />
            </View>
            <View style={[estilos.celula, { alignItems: "flex-end" }]}>
              {ATIVAS.includes(c.status) ? (
                <Pressavel
                  accessibilityRole="button"
                  accessibilityLabel={`Avançar etapa da coleta de ${c.doadora}`}
                  onPress={() => acao.mutate({ tipo: "avancar", id: c.id })}
                  disabled={acao.isPending}
                  style={estilos.avancar}
                >
                  <FastForward size={14} color="#FFFFFF" />
                  <Text style={{ fontFamily: familia.semi, fontSize: 12, color: "#FFFFFF" }}>{PROXIMO[c.status]}</Text>
                </Pressavel>
              ) : null}
            </View>
          </Animated.View>
        ))}
      </View>
    </>
  );
}

const PROXIMO: Record<string, string> = { agendada: "Enviar equipe", confirmada: "Enviar equipe", a_caminho: "Coletado" };

function mesCurto(iso: string) {
  const [a, m] = iso.split("-").map(Number);
  return new Date(a, m - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
}

function Kpi({ icone: Icone, rotulo, valor, formatar, alerta }: { icone: LucideIcon; rotulo: string; valor: number; formatar: (n: number) => string; alerta?: boolean }) {
  return (
    <View style={[estilos.kpi, alerta && { borderColor: "#F2C46D", backgroundColor: cores.ambarSuave }]} accessible accessibilityLabel={`${rotulo}: ${formatar(valor)}`}>
      <View style={estilos.kpiIcone}>
        <Icone size={20} color={equipeCor.escura} />
      </View>
      <NumeroAnimado valor={valor} formatar={formatar} style={estilos.kpiValor} />
      <Text style={tipo.legenda}>{rotulo}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  pagina: { padding: 28, gap: 20, width: "100%", maxWidth: 1280, alignSelf: "center" },
  botaoTopo: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, height: 40, borderRadius: 20, backgroundColor: equipeCor.suave },
  kpis: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  kpi: { flexGrow: 1, flexBasis: 170, backgroundColor: cores.superficie, borderRadius: raio.g + 2, borderWidth: 1, borderColor: equipeCor.borda, padding: 16, gap: 6, ...sombra.suave },
  kpiIcone: { width: 38, height: 38, borderRadius: 19, backgroundColor: equipeCor.suave, alignItems: "center", justifyContent: "center" },
  kpiValor: { fontFamily: familia.semi, fontSize: 28, lineHeight: 34, color: cores.texto, fontVariant: ["tabular-nums"] },
  colunas: { flexDirection: "row", gap: 20 },
  cartao: { backgroundColor: cores.superficie, borderRadius: raio.g + 2, borderWidth: 1, borderColor: equipeCor.borda, padding: 20, gap: 14, ...sombra.suave },
  cartaoTitulo: { fontFamily: familia.semi, fontSize: 16, color: cores.texto },
  grafico: { flexDirection: "row", alignItems: "flex-end", height: 220, gap: 14 },
  barraColuna: { flex: 1, height: "100%", alignItems: "center", justifyContent: "flex-end", gap: 6 },
  barra: { width: "70%", maxWidth: 64, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: equipeCor.forte },
  trilho: { height: 8, borderRadius: 4, backgroundColor: equipeCor.suave, overflow: "hidden" },
  preenchido: { height: 8, borderRadius: 4 },
  linhaTabela: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderTopWidth: 1, borderColor: cores.linha },
  celula: { flex: 1, minWidth: 90 },
  avancar: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, height: 34, borderRadius: 17, backgroundColor: equipeCor.forte },
});
