import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Heart, Map, Search, Store } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Entrada } from "@/components/Entrada";
import { Pressavel } from "@/components/Pressavel";
import { Tela } from "@/components/Tela";
import { CATEGORIAS, OFERTAS, iconeDe, reais, type Categoria, type Oferta } from "@/features/clube/ofertas";
import { useEu } from "@/lib/consultas";
import { cores, familia, raio, sombra, tipo, toqueMinimo } from "@/lib/tema";

export default function TelaClube() {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const apta = useEu().data?.status === "apta";
  const termo = busca.trim().toLowerCase();
  const filtradas = OFERTAS.filter(
    (o) => (!categoria || o.categoria === categoria) && (!termo || `${o.titulo} ${o.parceiro} ${o.categoria}`.toLowerCase().includes(termo)),
  );
  const destaques = filtradas.filter((o) => o.destaque);
  const favoritas = [...filtradas].sort((a, b) => b.curtidas - a.curtidas);

  return (
    <Tela comAbas titulo="Clube de vantagens" subtitulo="Descontos de parceiros de Natal para quem doa leite.">
      {apta ? (
        <Entrada style={estilos.beneficio}>
          <Heart size={18} color={cores.primaria} fill={cores.primaria} />
          <Text style={[tipo.legenda, { flex: 1, color: cores.primaria }]}>
            <Text style={{ fontFamily: familia.semi }}>Benefício por doar.</Text> Seu cadastro de doadora libera todos os cupons.
          </Text>
        </Entrada>
      ) : null}

      <Entrada ordem={1} style={estilos.busca}>
        <Search size={18} color={cores.textoSuave} />
        <TextInput
          value={busca}
          onChangeText={setBusca}
          placeholder="Buscar por produto ou loja"
          placeholderTextColor={cores.textoSuave}
          accessibilityLabel="Buscar ofertas"
          style={estilos.buscaCampo}
        />
      </Entrada>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -20 }}>
        <View style={{ width: 12 }} />
        {CATEGORIAS.map(({ nome, icone: Icone }) => {
          const ativa = categoria === nome;
          return (
            <Pressavel
              key={nome}
              accessibilityRole="button"
              accessibilityState={{ selected: ativa }}
              onPress={() => setCategoria(ativa ? null : nome)}
              style={[estilos.chip, ativa && estilos.chipAtivo]}
            >
              <Icone size={16} color={ativa ? "#FFFFFF" : cores.primaria} />
              <Text style={[estilos.chipTexto, ativa && { color: "#FFFFFF" }]}>{nome}</Text>
            </Pressavel>
          );
        })}
        <View style={{ width: 12 }} />
      </ScrollView>

      <Pressavel accessibilityRole="button" onPress={() => router.push("/clube/mapa")} style={estilos.mapa}>
        <Map size={20} color={cores.turquesaTexto} />
        <Text style={[tipo.corpoForte, { flex: 1, color: cores.turquesaTexto }]}>Ver parceiros no mapa de Natal</Text>
      </Pressavel>

      {filtradas.length === 0 ? <Text style={[tipo.corpo, { textAlign: "center", color: cores.textoSuave }]}>Nenhuma oferta encontrada.</Text> : null}

      {destaques.length ? (
        <>
          <Text accessibilityRole="header" style={tipo.subtitulo}>
            Ofertas em destaque
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
            {destaques.map((o) => (
              <CartaoOferta key={o.id} oferta={o} largura={220} />
            ))}
          </ScrollView>
        </>
      ) : null}

      {favoritas.length ? (
        <>
          <Text accessibilityRole="header" style={tipo.subtitulo}>
            Favoritas das doadoras
          </Text>
          {favoritas.map((o) => (
            <CartaoOferta key={o.id} oferta={o} />
          ))}
        </>
      ) : null}
    </Tela>
  );
}

export function Ilustracao({ oferta, altura }: { oferta: Oferta; altura: number }) {
  const Icone = iconeDe(oferta.categoria);
  const desconto = Math.round((1 - oferta.por / oferta.de) * 100);
  return (
    <LinearGradient colors={oferta.cores} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[estilos.ilustracao, { height: altura }]}>
      <View style={estilos.iconeGrande}>
        <Icone size={altura * 0.32} color={cores.texto} strokeWidth={1.4} />
      </View>
      <Text style={estilos.desconto}>{desconto}% OFF</Text>
    </LinearGradient>
  );
}

function CartaoOferta({ oferta, largura }: { oferta: Oferta; largura?: number }) {
  return (
    <Pressavel
      accessibilityRole="button"
      accessibilityLabel={`${oferta.titulo}, ${oferta.parceiro}, de ${reais(oferta.de)} por ${reais(oferta.por)}`}
      onPress={() => router.push({ pathname: "/clube/[id]", params: { id: oferta.id } })}
      style={[estilos.cartao, largura ? { width: largura } : null]}
    >
      <Ilustracao oferta={oferta} altura={largura ? 120 : 150} />
      <View style={{ padding: 14, gap: 4 }}>
        <Text style={estilos.parceiro}>{oferta.parceiro}</Text>
        <Text style={tipo.corpoForte} numberOfLines={2}>
          {oferta.titulo}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
          <Text style={estilos.preco}>{reais(oferta.por)}</Text>
          <Text style={estilos.de}>{reais(oferta.de)}</Text>
        </View>
        {largura ? null : (
          <View style={estilos.rodape}>
            <Store size={14} color={cores.textoSuave} />
            <Text style={[tipo.legenda, { flex: 1 }]}>
              {oferta.bairro} · {oferta.km.toLocaleString("pt-BR")} km
            </Text>
            <View style={estilos.curtidas}>
              <Heart size={13} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={{ fontFamily: familia.semi, fontSize: 12, color: "#FFFFFF" }}>{oferta.curtidas}</Text>
            </View>
          </View>
        )}
      </View>
    </Pressavel>
  );
}

const estilos = StyleSheet.create({
  beneficio: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: raio.g, backgroundColor: cores.rosaSuave, borderWidth: 1, borderColor: cores.borda },
  busca: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, minHeight: toqueMinimo, borderRadius: raio.g, backgroundColor: cores.rosaSuave },
  buscaCampo: { flex: 1, fontFamily: familia.regular, fontSize: 14, color: cores.texto, paddingVertical: 10 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, minHeight: 40, borderRadius: raio.pilula, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.superficie },
  chipAtivo: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  chipTexto: { fontFamily: familia.medio, fontSize: 13, color: cores.primaria },
  mapa: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: raio.g, backgroundColor: cores.turquesaSuave, borderWidth: 1, borderColor: cores.bordaTurquesa },
  cartao: { backgroundColor: cores.superficie, borderRadius: raio.g + 2, borderWidth: 1, borderColor: cores.borda, overflow: "hidden", ...sombra.suave },
  ilustracao: { alignItems: "center", justifyContent: "center" },
  iconeGrande: { padding: 14, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.6)" },
  desconto: { position: "absolute", top: 10, right: 10, fontFamily: familia.semi, fontSize: 12, color: cores.turquesaTexto, backgroundColor: "#FFFFFF", paddingHorizontal: 8, paddingVertical: 3, borderRadius: raio.pilula, overflow: "hidden" },
  parceiro: { fontFamily: familia.medio, fontSize: 11, letterSpacing: 0.5, textTransform: "uppercase", color: cores.textoSuave },
  preco: { fontFamily: familia.semi, fontSize: 17, color: cores.primaria },
  de: { fontFamily: familia.regular, fontSize: 12, color: cores.textoSuave, textDecorationLine: "line-through" },
  rodape: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderColor: cores.linha },
  curtidas: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: raio.pilula, backgroundColor: cores.rosa },
});
