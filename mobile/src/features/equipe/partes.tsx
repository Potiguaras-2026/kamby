import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlaskConical, LockKeyhole, Phone, type LucideIcon } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Campo } from "@/components/Campo";
import { FaixaDemo } from "@/components/FaixaDemo";
import { Logo } from "@/components/Marca";
import { Pressavel } from "@/components/Pressavel";
import { api, chamar, lerErro } from "@/lib/api";
import { useDemo } from "@/lib/consultas";
import { definirTokenEquipe, useEntrarDemoEquipe } from "@/lib/equipe";
import { mascaraTelefone } from "@/lib/formato";
import { haptico } from "@/lib/haptico";
import { cores, familia, raio, sombra, tipo, toqueMinimo } from "@/lib/tema";

/** Cores da equipe: o turquesa da marca separa o lado do banco do lado das mães. */
export const equipeCor = { forte: "#0E7F79", escura: "#0B6F6A", suave: "#E6F8F7", borda: "#B9ECE9", fundo: "#F3FBFA" };

export function Cabecalho({ area, direita }: { area: string; direita?: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[estilos.cabecalho, { paddingTop: top + 10 }]}>
      <View style={estilos.marca}>
        <Logo largura={92} />
        <View style={estilos.divisor} />
        <Text style={estilos.area}>{area}</Text>
      </View>
      {direita}
    </View>
  );
}

export function BotaoEquipe({
  titulo, onPress, icone: Icone, contorno, carregando, desabilitado, style,
}: { titulo: string; onPress: () => void; icone?: LucideIcon; contorno?: boolean; carregando?: boolean; desabilitado?: boolean; style?: StyleProp<ViewStyle> }) {
  const cor = contorno ? equipeCor.escura : "#FFFFFF";
  return (
    <Pressavel
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: desabilitado || carregando, busy: carregando }}
      disabled={desabilitado || carregando}
      onPress={onPress}
      style={[estilos.botao, contorno ? estilos.contorno : [estilos.cheio, sombra.media], desabilitado && { opacity: 0.5 }, style]}
    >
      {carregando ? (
        <ActivityIndicator color={cor} />
      ) : (
        <>
          <Text style={[estilos.botaoTexto, { color: cor }]}>{titulo}</Text>
          {Icone ? (
            <View style={[estilos.botaoIcone, contorno && { backgroundColor: equipeCor.suave }]}>
              <Icone size={18} color={cor} strokeWidth={2.4} />
            </View>
          ) : null}
        </>
      )}
    </Pressavel>
  );
}

export function Kpi({ rotulo, valor, unidade, style }: { rotulo: string; valor: string | number; unidade?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[estilos.kpi, style]} accessible accessibilityLabel={`${rotulo}: ${valor}${unidade ? ` ${unidade}` : ""}`}>
      <Text style={estilos.kpiRotulo}>{rotulo}</Text>
      <Text style={estilos.kpiValor} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
        {unidade ? <Text style={estilos.kpiUnidade}>{unidade}</Text> : null}
      </Text>
    </View>
  );
}

/** Entrada da equipe (painel e app de campo). No modo demo dá para entrar sem senha, como a mãe. */
export function LoginEquipe({ area }: { area: string }) {
  const modoDemo = useDemo();
  const demo = useEntrarDemoEquipe();
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const tel = telefone || (modoDemo ? "(84) 90000-0000" : "");
  const entrar = useMutation({
    mutationFn: () => chamar(api.POST("/api/v1/auth/entrar", { body: { telefone: tel, senha } })),
    onSuccess: (t) => {
      haptico.sucesso();
      definirTokenEquipe(t.access);
    },
    onError: () => haptico.aviso(),
  });
  const erro = entrar.error ? lerErro(entrar.error) : demo.error ? lerErro(demo.error) : null;
  return (
    <View style={{ flex: 1, backgroundColor: equipeCor.fundo }}>
      <Cabecalho area={area} />
      <FaixaDemo />
      <View style={estilos.login}>
        <View style={{ gap: 4 }}>
          <Text accessibilityRole="header" style={tipo.display}>
            Acesso da equipe
          </Text>
          <Text style={[tipo.corpo, { color: cores.textoSuave }]}>Banco de Leite Humano · use o telefone e a senha da equipe.</Text>
        </View>
        {modoDemo ? (
          <>
            <BotaoEquipe titulo="Entrar sem senha (demonstração)" icone={FlaskConical} onPress={() => demo.mutate()} carregando={demo.isPending} />
            <Text style={[tipo.legenda, { textAlign: "center" }]}>ou entre com a senha da equipe</Text>
          </>
        ) : null}
        <Campo rotulo="Telefone" icone={Phone} value={tel} onChangeText={(v) => setTelefone(mascaraTelefone(v))} keyboardType="phone-pad" />
        <Campo
          rotulo="Senha"
          icone={LockKeyhole}
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          autoFocus={!modoDemo}
          returnKeyType="go"
          onSubmitEditing={() => senha && entrar.mutate()}
          erro={erro?.campos.senha?.[0]}
        />
        {erro && !Object.keys(erro.campos).length ? (
          <Text accessibilityRole="alert" style={[tipo.legenda, { color: cores.erro }]}>
            {erro.mensagem}
          </Text>
        ) : null}
        <BotaoEquipe titulo="Entrar" contorno={modoDemo} onPress={() => entrar.mutate()} carregando={entrar.isPending} desabilitado={!senha} />
        <Text accessibilityRole="link" onPress={() => router.replace("/")} style={[tipo.legenda, { textAlign: "center", color: equipeCor.escura }]}>
          Voltar para o app das mães
        </Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 22,
    paddingBottom: 10,
    backgroundColor: cores.superficie,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderBottomWidth: 1,
    borderColor: equipeCor.borda,
    zIndex: 1,
    ...sombra.suave,
  },
  marca: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: toqueMinimo },
  divisor: { width: 1, height: 20, backgroundColor: equipeCor.borda },
  area: { fontFamily: familia.regular, fontSize: 14, color: equipeCor.escura },
  botao: { minHeight: 56, borderRadius: raio.g + 4, paddingHorizontal: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  cheio: { backgroundColor: equipeCor.forte },
  contorno: { backgroundColor: cores.superficie, borderWidth: 1.5, borderColor: equipeCor.borda, justifyContent: "center" },
  botaoTexto: { fontFamily: familia.semi, fontSize: 15 },
  botaoIcone: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  kpi: { flex: 1, backgroundColor: equipeCor.suave, borderRadius: raio.g, paddingVertical: 14, paddingHorizontal: 10, alignItems: "center", gap: 2 },
  kpiRotulo: { fontFamily: familia.regular, fontSize: 12, color: cores.textoSuave },
  kpiValor: { fontFamily: familia.semi, fontSize: 24, lineHeight: 32, color: equipeCor.escura, fontVariant: ["tabular-nums"] },
  kpiUnidade: { fontFamily: familia.regular, fontSize: 15 },
  login: { padding: 24, gap: 16, maxWidth: 440, width: "100%", alignSelf: "center" },
});
