import { router } from "expo-router";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";

import { Pressavel } from "@/components/Pressavel";
import { useGuias } from "@/lib/consultas";
import { cores, familia, raio, sombra, tipo } from "@/lib/tema";

import { imagem } from "./imagens";

/** Guias em faixa que rola para o lado, cada um com a sua foto. semDestaque: a tela já mostra o guia em destaque à parte. */
export function AtalhosGuias({ semDestaque }: { semDestaque?: boolean }) {
  const guias = useGuias().data?.filter((g) => !(semDestaque && g.destaque));
  if (!guias?.length) return null;
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={estilos.secao}>
        Guias
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.faixa} style={{ marginHorizontal: -20 }}>
        {guias.map((g) => (
          <Pressavel
            key={g.slug}
            accessibilityRole="button"
            accessibilityLabel={`Guia: ${g.titulo}`}
            onPress={() => router.push({ pathname: "/guia/[tema]", params: { tema: g.slug } })}
            style={estilos.cartao}
          >
            <Image source={imagem(g.imagem)} style={estilos.foto} resizeMode="cover" accessibilityIgnoresInvertColors />
            <View style={estilos.texto}>
              <Text style={[tipo.corpoForte, { lineHeight: 19 }]} numberOfLines={2}>
                {g.titulo}
              </Text>
              {g.resumo ? (
                <Text style={[tipo.legenda, { fontSize: 12, lineHeight: 16 }]} numberOfLines={2}>
                  {g.resumo}
                </Text>
              ) : null}
            </View>
          </Pressavel>
        ))}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: { fontFamily: familia.medio, fontSize: 14, color: cores.texto },
  faixa: { gap: 12, paddingHorizontal: 20, paddingBottom: 4 },
  cartao: { width: 168, borderRadius: raio.g, backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.borda, overflow: "hidden", ...sombra.suave },
  foto: { width: "100%", height: 104, backgroundColor: cores.rosaSuave },
  texto: { padding: 10, gap: 2, minHeight: 72 },
});
