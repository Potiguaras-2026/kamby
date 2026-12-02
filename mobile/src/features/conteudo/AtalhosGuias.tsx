import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { CartaoOnda } from "@/components/CartaoOnda";
import { useGuias } from "@/lib/consultas";

export function AtalhosGuias() {
  const { data: guias } = useGuias();
  if (!guias?.length) return null;
  // Linhas de três: os cartões não espremem quando o banco cadastra mais guias.
  const linhas = Array.from({ length: Math.ceil(guias.length / 3) }, (_, i) => guias.slice(i * 3, i * 3 + 3));
  return (
    <View style={{ gap: 8 }}>
      {linhas.map((linha, i) => (
        <View key={i} style={estilos.linha}>
          {linha.map((g) => (
            <CartaoOnda
              key={g.slug}
              compacto
              tom={g.tom as "rosa" | "turquesa" | "azul"}
              titulo={g.titulo}
              onPress={() => router.push({ pathname: "/guia/[tema]", params: { tema: g.slug } })}
            />
          ))}
          {Array.from({ length: 3 - linha.length }, (_, j) => (
            <View key={j} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: "row", gap: 8 },
});
