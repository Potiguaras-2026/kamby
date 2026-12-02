import { router } from "expo-router";
import { AlarmClock, ArrowRight, Check, CircleAlert, Droplet, Flag, LogOut, MapPin, Navigation, PackageCheck, Route, UserX } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Celebracao } from "@/components/Celebracao";
import { Contador } from "@/components/Contador";
import { Esqueleto } from "@/components/Esqueleto";
import { Estado } from "@/components/Estado";
import { FaixaDemo } from "@/components/FaixaDemo";
import { Pressavel } from "@/components/Pressavel";
import { Mapa, estimativa, type Ponto } from "@/features/campo/Mapa";
import { BotaoEquipe, Cabecalho, Kpi, LoginEquipe, equipeCor } from "@/features/equipe/partes";
import { lerErro } from "@/lib/api";
import { ATIVAS, definirTokenEquipe, useAcaoEquipe, useRota, useTokenEquipe, type Parada } from "@/lib/equipe";
import { primeiroNome } from "@/lib/formato";
import { haptico } from "@/lib/haptico";
import { cores, familia, raio, sombra, tipo } from "@/lib/tema";

type Fase = "agenda" | "rota" | "chegada" | "confirmada" | "resumo";

const resolvida = (p: Parada) => p.status === "coletada" || p.status === "ausente";

function pontos(paradas: Parada[], atualId?: string): Ponto[] {
  return paradas.map((p) => ({
    id: p.id,
    estado: p.status === "coletada" ? "feita" : p.status === "ausente" ? "falha" : p.id === atualId ? "atual" : "pendente",
  }));
}

/** App de campo da equipe que faz a rota (bombeiros parceiros): agenda do dia, navegação, registro e fechamento. */
export default function TelaCampo() {
  if (!useTokenEquipe()) return <LoginEquipe area="Equipe de coleta" />;
  return <Campo />;
}

function Campo() {
  const { bottom } = useSafeAreaInsets();
  const rota = useRota();
  const acao = useAcaoEquipe();
  const [fase, setFase] = useState<Fase>("agenda");
  const [frascos, setFrascos] = useState(1);
  const [ultima, setUltima] = useState<Parada | null>(null);

  const paradas = rota.data ?? [];
  const proxima = paradas.find((p) => ATIVAS.includes(p.status));
  const { km, minutos } = estimativa(paradas.length);
  const erro = acao.error ? lerErro(acao.error).mensagem : null;

  // A mãe vê "equipe a caminho" no celular dela assim que a parada vira a próxima da rota.
  const seguirPara = async (p: Parada | undefined) => {
    if (!p) return setFase("resumo");
    if (p.status !== "a_caminho") await acao.mutateAsync({ tipo: "avancar", id: p.id });
    setFrascos(p.quantidade_frascos);
    setFase("rota");
  };

  const registrar = async (tipo: "coletar" | "ausente") => {
    if (!proxima) return;
    const feita = await acao.mutateAsync(tipo === "coletar" ? { tipo, id: proxima.id, frascos } : { tipo, id: proxima.id });
    haptico[tipo === "coletar" ? "sucesso" : "aviso"]();
    setUltima(feita);
    if (tipo === "coletar") setFase("confirmada");
    else await seguirPara(paradas.find((p) => p.id !== proxima.id && ATIVAS.includes(p.status)));
  };

  let conteudo;
  if (rota.isPending) conteudo = <Esqueleto altura={320} />;
  else if (rota.error) conteudo = <Estado erro={rota.error} tentarDeNovo={() => rota.refetch()} />;
  else if (fase === "agenda") conteudo = <Agenda paradas={paradas} km={km} minutos={minutos} iniciar={() => seguirPara(proxima)} carregando={acao.isPending} />;
  else if ((fase === "rota" || fase === "chegada") && proxima)
    conteudo = (
      <EmRota
        parada={proxima}
        paradas={paradas}
        chegou={fase === "chegada"}
        frascos={frascos}
        mudarFrascos={setFrascos}
        chegar={() => {
          haptico.selecao();
          setFase("chegada");
        }}
        registrar={registrar}
        finalizar={() => setFase("resumo")}
        carregando={acao.isPending}
      />
    );
  else if (fase === "confirmada" && ultima)
    conteudo = <Confirmada parada={ultima} temProxima={!!proxima} proxima={() => seguirPara(proxima)} inicio={() => setFase("agenda")} carregando={acao.isPending} />;
  else conteudo = <Resumo paradas={paradas} km={km} voltar={() => setFase("agenda")} />;

  return (
    <View style={{ flex: 1, backgroundColor: equipeCor.fundo }}>
      <Cabecalho
        area="Equipe de coleta"
        direita={
          <Pressavel accessibilityRole="button" accessibilityLabel="Sair" onPress={() => definirTokenEquipe(null)} style={estilos.sair}>
            <LogOut size={20} color={equipeCor.escura} />
          </Pressavel>
        }
      />
      <FaixaDemo />
      <ScrollView contentContainerStyle={[estilos.conteudo, { paddingBottom: bottom + 32 }]}>
        {conteudo}
        {erro ? (
          <Text accessibilityRole="alert" style={[tipo.legenda, { color: cores.erro, textAlign: "center" }]}>
            {erro}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Agenda({ paradas, km, minutos, iniciar, carregando }: { paradas: Parada[]; km: number; minutos: number; iniciar: () => void; carregando: boolean }) {
  const pendentes = paradas.filter((p) => !resolvida(p));
  const hoje = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  return (
    <>
      <Animated.View entering={FadeIn} style={{ gap: 2 }}>
        <Text style={estilos.sobretitulo}>Agenda operacional · {hoje}</Text>
        <Text accessibilityRole="header" style={estilos.titulo}>
          Coletas do dia
        </Text>
      </Animated.View>
      <View style={estilos.kpis}>
        <Kpi rotulo="Coletas" valor={paradas.length} />
        <Kpi rotulo="Frascos" valor={paradas.reduce((s, p) => s + p.quantidade_frascos, 0)} />
        <Kpi rotulo="Distância" valor={km.toLocaleString("pt-BR")} unidade=" km" />
      </View>
      <View style={estilos.cartao}>
        <Text style={estilos.cartaoTitulo}>Rota otimizada do dia</Text>
        <Mapa rota pontos={pontos(paradas, pendentes[0]?.id)} rotulo={`Mapa da rota com ${paradas.length} paradas`} />
        <View style={estilos.tempo}>
          <AlarmClock size={22} color={equipeCor.escura} />
          <View>
            <Text style={[tipo.legenda, { color: equipeCor.escura }]}>Tempo estimado</Text>
            <Text style={estilos.tempoValor}>
              {Math.floor(minutos / 60)}h{String(minutos % 60).padStart(2, "0")}min
            </Text>
          </View>
        </View>
      </View>
      {paradas.length ? (
        <View style={{ gap: 8 }}>
          {paradas.map((p, i) => (
            <LinhaParada key={p.id} parada={p} ordem={i + 1} />
          ))}
        </View>
      ) : (
        <Text style={[tipo.corpo, { textAlign: "center", color: cores.textoSuave }]}>Nenhuma coleta marcada para hoje.</Text>
      )}
      {pendentes.length ? (
        <BotaoEquipe titulo={paradas.some(resolvida) ? "Continuar rota" : "Iniciar rota"} icone={Navigation} onPress={iniciar} carregando={carregando} />
      ) : paradas.length ? (
        <BotaoEquipe titulo="Ver resumo do dia" icone={Flag} onPress={iniciar} />
      ) : null}
    </>
  );
}

function LinhaParada({ parada: p, ordem }: { parada: Parada; ordem: number }) {
  const falhou = p.status === "ausente";
  const feita = p.status === "coletada";
  return (
    <View style={[estilos.linha, falhou && { opacity: 0.65 }]} accessible accessibilityLabel={`Parada ${ordem}: ${p.endereco}, ${p.horario_rotulo}, ${p.status_rotulo}`}>
      <View style={[estilos.bolinha, { backgroundColor: feita ? equipeCor.forte : falhou ? cores.desabilitado : equipeCor.suave }]}>
        {feita ? (
          <Droplet size={18} color="#FFFFFF" fill="#FFFFFF" />
        ) : falhou ? (
          <CircleAlert size={18} color={cores.textoSuave} />
        ) : (
          <Text style={{ fontFamily: familia.semi, color: equipeCor.escura }}>{ordem}</Text>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={tipo.corpoForte} numberOfLines={1}>
          {p.endereco.split(" (Ref.:")[0].split(", ").slice(0, 2).join(", ")}
        </Text>
        <Text style={[tipo.legenda, falhou && { color: cores.erro }]}>
          {p.horario_rotulo} · {p.bairro} · {feita ? "Concluído" : falhou ? "Não realizado" : primeiroNome(p.doadora)}
        </Text>
      </View>
      <Text style={estilos.numero}>{falhou ? "--" : p.quantidade_frascos}</Text>
    </View>
  );
}

type PropsRota = {
  parada: Parada;
  paradas: Parada[];
  chegou: boolean;
  frascos: number;
  mudarFrascos: (n: number) => void;
  chegar: () => void;
  registrar: (t: "coletar" | "ausente") => void;
  finalizar: () => void;
  carregando: boolean;
};

function EmRota({ parada, paradas, chegou, frascos, mudarFrascos, chegar, registrar, finalizar, carregando }: PropsRota) {
  const feitas = paradas.filter(resolvida);
  const trecho = estimativa(feitas.length + 1).km - estimativa(feitas.length).km;
  return (
    <>
      <View style={[estilos.cartao, { padding: 0 }]}>
        <Mapa rota altura={230} pontos={pontos(paradas, parada.id)} rotulo={`Rota até ${parada.endereco}`} />
        <Animated.View entering={FadeInUp} style={estilos.destino}>
          <View style={estilos.destinoIcone}>
            <Navigation size={20} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[tipo.legenda, { color: equipeCor.escura }]}>{chegou ? "Você chegou em" : "Seguindo em rota para"}</Text>
            <Text style={tipo.subtitulo} numberOfLines={2}>
              {parada.endereco.split(" (Ref.:")[0]}
            </Text>
            <Text style={tipo.legenda}>
              {Math.max(3, Math.round(trecho * 2.5))} min · {Math.max(0.4, Math.round(trecho * 10) / 10).toLocaleString("pt-BR")} km · {parada.horario_rotulo}
            </Text>
          </View>
        </Animated.View>
      </View>

      <View style={estilos.cartao}>
        <Text style={[tipo.legenda, { textTransform: "uppercase", letterSpacing: 0.5 }]}>Doadora</Text>
        <Text style={tipo.titulo}>{parada.doadora}</Text>
        <Text style={tipo.legenda}>
          {parada.quantidade_frascos} frascos esperados · parada {feitas.length + 1} de {paradas.length}
        </Text>
        {parada.endereco.includes("(Ref.:") ? <Text style={tipo.legenda}>Referência: {parada.endereco.split("(Ref.: ")[1]?.replace(")", "")}</Text> : null}
      </View>

      {chegou ? (
        <Animated.View entering={FadeIn} style={{ gap: 12 }}>
          <Contador rotulo="Frascos coletados" valor={frascos} min={1} max={20} onChange={mudarFrascos} />
          <BotaoEquipe titulo="Confirmar coleta" icone={Check} onPress={() => registrar("coletar")} carregando={carregando} />
          <BotaoEquipe titulo="Ninguém em casa" contorno onPress={() => registrar("ausente")} desabilitado={carregando} />
        </Animated.View>
      ) : (
        <>
          <BotaoEquipe titulo="Cheguei ao destino" icone={MapPin} onPress={chegar} />
          <BotaoEquipe titulo="Finalizar rota" contorno onPress={finalizar} />
        </>
      )}
    </>
  );
}

function Confirmada({ parada, temProxima, proxima, inicio, carregando }: { parada: Parada; temProxima: boolean; proxima: () => void; inicio: () => void; carregando: boolean }) {
  return (
    <View style={{ gap: 18, paddingTop: 12 }}>
      <Celebracao titulo="Coleta confirmada" texto="Registro salvo. A doadora já vê no app dela." />
      <View style={estilos.cartao}>
        <Text style={[tipo.legenda, { textTransform: "uppercase", letterSpacing: 0.5 }]}>Doadora</Text>
        <Text style={tipo.titulo}>{parada.doadora}</Text>
        <View style={estilos.separador} />
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <Text style={[tipo.legenda, { textTransform: "uppercase", letterSpacing: 0.5 }]}>Frascos coletados</Text>
            <Text style={estilos.grande}>
              {parada.quantidade_frascos} <Text style={{ fontSize: 18, fontFamily: familia.regular }}>frascos</Text>
            </Text>
            {parada.volume_ml ? <Text style={tipo.legenda}>Cerca de {parada.volume_ml} ml de leite humano</Text> : null}
          </View>
          <View style={[estilos.bolinha, { width: 48, height: 48, borderRadius: 24, backgroundColor: equipeCor.suave }]}>
            <PackageCheck size={22} color={equipeCor.escura} />
          </View>
        </View>
      </View>
      {temProxima ? <BotaoEquipe titulo="Próxima parada" icone={ArrowRight} onPress={proxima} carregando={carregando} /> : <BotaoEquipe titulo="Fechar o dia" icone={Flag} onPress={proxima} />}
      <BotaoEquipe titulo="Voltar ao início" contorno onPress={inicio} />
    </View>
  );
}

function Resumo({ paradas, km, voltar }: { paradas: Parada[]; km: number; voltar: () => void }) {
  const feitas = paradas.filter((p) => p.status === "coletada");
  const visitadas = paradas.filter(resolvida);
  return (
    <>
      <View style={{ alignItems: "center", gap: 2 }}>
        <Text style={estilos.sobretitulo}>Fim de expediente</Text>
        <Text accessibilityRole="header" style={estilos.titulo}>
          Rota finalizada
        </Text>
        <Text style={[tipo.corpo, { textAlign: "center" }]}>Confira o resumo antes de levar os frascos ao banco de leite.</Text>
      </View>
      <Kpi rotulo="Frascos coletados" valor={feitas.reduce((s, p) => s + p.quantidade_frascos, 0)} />
      <View style={estilos.kpis}>
        <Kpi rotulo="Coletas" valor={`${feitas.length}/${paradas.length}`} />
        <Kpi rotulo="Distância" valor={km.toLocaleString("pt-BR")} unidade=" km" />
      </View>
      <Text style={estilos.cartaoTitulo}>Locais visitados</Text>
      {visitadas.length ? (
        visitadas.map((p, i) => <LinhaParada key={p.id} parada={p} ordem={i + 1} />)
      ) : (
        <Text style={[tipo.corpo, { color: cores.textoSuave }]}>Nenhuma parada registrada ainda.</Text>
      )}
      {paradas.some((p) => !resolvida(p)) ? (
        <View style={[estilos.linha, { backgroundColor: cores.ambarSuave }]}>
          <UserX size={20} color={cores.texto} />
          <Text style={[tipo.legenda, { flex: 1, color: cores.texto }]}>
            {paradas.filter((p) => !resolvida(p)).length} parada(s) ficaram para depois e seguem na agenda do banco.
          </Text>
        </View>
      ) : null}
      <BotaoEquipe titulo="Voltar ao início" contorno onPress={voltar} />
      <Text accessibilityRole="link" onPress={() => router.push("/painel")} style={[tipo.legenda, { textAlign: "center", color: equipeCor.escura }]}>
        <Route size={12} color={equipeCor.escura} /> Abrir o painel do banco
      </Text>
    </>
  );
}

const estilos = StyleSheet.create({
  conteudo: { padding: 18, gap: 14 },
  sair: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  sobretitulo: { fontFamily: familia.regular, fontSize: 13, color: equipeCor.escura, textTransform: "capitalize" },
  titulo: { fontFamily: familia.semi, fontSize: 22, color: cores.texto, textTransform: "uppercase", letterSpacing: 0.2 },
  kpis: { flexDirection: "row", gap: 8 },
  cartao: { backgroundColor: cores.superficie, borderRadius: raio.g + 2, borderWidth: 1, borderColor: equipeCor.borda, padding: 14, gap: 10, overflow: "hidden", ...sombra.suave },
  cartaoTitulo: { fontFamily: familia.semi, fontSize: 15, color: cores.texto, textTransform: "uppercase", letterSpacing: 0.3 },
  tempo: { flexDirection: "row", alignItems: "center", gap: 10 },
  tempoValor: { fontFamily: familia.semi, fontSize: 20, color: cores.texto },
  linha: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: cores.superficie, borderRadius: raio.g, borderWidth: 1, borderColor: equipeCor.borda, padding: 12 },
  bolinha: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  numero: { fontFamily: familia.semi, fontSize: 18, color: equipeCor.escura, minWidth: 24, textAlign: "right" },
  destino: { flexDirection: "row", gap: 12, alignItems: "center", padding: 14 },
  destinoIcone: { width: 42, height: 42, borderRadius: 21, backgroundColor: equipeCor.forte, alignItems: "center", justifyContent: "center" },
  separador: { height: 1, backgroundColor: cores.linha },
  grande: { fontFamily: familia.semi, fontSize: 30, color: equipeCor.escura },
});
