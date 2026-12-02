import { router } from "expo-router";
import { MapPin, Store } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { Entrada } from "@/components/Entrada";
import { Pressavel } from "@/components/Pressavel";
import { Tela } from "@/components/Tela";
import { Mapa } from "@/features/campo/Mapa";
import { OFERTAS, PARCEIROS } from "@/features/clube/ofertas";
import { cores, raio, sombra, tipo } from "@/lib/tema";

const CORES = [cores.primaria, cores.turquesaTexto, "#B26A00", "#2F5A9E", "#2E6B3F"];

export default function TelaMapaParceiros() {
  return (
    <Tela voltar titulo="Nossos parceiros" subtitulo="Lojas de Natal com desconto para doadoras.">
      <Entrada style={estilos.mapa}>
        <Mapa
          altura={320}
          rotulo={`Mapa com ${PARCEIROS.length} parceiros em Natal`}
          pontos={PARCEIROS.map((p, i) => ({ id: p.nome, rotulo: p.nome.split(" ").slice(-2).join(" "), cor: CORES[i % CORES.length] }))}
        />
      </Entrada>
      {PARCEIROS.map((p, i) => {
        const primeira = OFERTAS.find((o) => o.parceiro === p.nome)!;
        const quantas = OFERTAS.filter((o) => o.parceiro === p.nome).length;
        return (
          <Entrada key={p.nome} ordem={i + 1}>
            <Pressavel
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/clube/[id]", params: { id: primeira.id } })}
              style={estilos.linha}
            >
              <View style={[estilos.pino, { backgroundColor: CORES[i % CORES.length] }]}>
                <Store size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={tipo.corpoForte}>{p.nome}</Text>
                <Text style={tipo.legenda}>
                  {p.bairro} · {quantas} {quantas === 1 ? "oferta" : "ofertas"}
                </Text>
              </View>
              <MapPin size={14} color={cores.textoSuave} />
              <Text style={tipo.legenda}>{p.km.toLocaleString("pt-BR")} km</Text>
            </Pressavel>
          </Entrada>
        );
      })}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  mapa: { borderRadius: raio.g + 2, overflow: "hidden", borderWidth: 1, borderColor: cores.borda, ...sombra.suave },
  linha: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: raio.g, backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.borda },
  pino: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
});
