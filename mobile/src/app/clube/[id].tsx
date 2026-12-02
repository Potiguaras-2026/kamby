import { useLocalSearchParams } from "expo-router";
import { MapPin, Store, Tag } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Botao } from "@/components/Botao";
import { Celebracao } from "@/components/Celebracao";
import { Entrada } from "@/components/Entrada";
import { Estado } from "@/components/Estado";
import { Tela } from "@/components/Tela";
import { OFERTAS, cupom, reais } from "@/features/clube/ofertas";
import { cores, familia, raio, tipo } from "@/lib/tema";

import { Ilustracao } from "../(abas)/clube";

export default function TelaOferta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const oferta = OFERTAS.find((o) => o.id === id);
  const [resgatado, setResgatado] = useState(false);

  if (!oferta) {
    return (
      <Tela voltar titulo="Oferta">
        <Estado erro={{ codigo: "nao_encontrado", mensagem: "Essa oferta não existe mais.", campos: {} }} />
      </Tela>
    );
  }

  return (
    <Tela voltar titulo={oferta.parceiro}>
      <Entrada style={{ borderRadius: raio.g + 2, overflow: "hidden" }}>
        <Ilustracao oferta={oferta} altura={200} />
      </Entrada>
      <Entrada ordem={1} style={{ gap: 6 }}>
        <View style={estilos.etiquetas}>
          <View style={estilos.etiqueta}>
            <Tag size={13} color={cores.turquesaTexto} />
            <Text style={estilos.etiquetaTexto}>{oferta.categoria}</Text>
          </View>
          <View style={estilos.etiqueta}>
            <MapPin size={13} color={cores.turquesaTexto} />
            <Text style={estilos.etiquetaTexto}>{oferta.km.toLocaleString("pt-BR")} km</Text>
          </View>
        </View>
        <Text accessibilityRole="header" style={tipo.titulo}>
          {oferta.titulo}
        </Text>
        <Text style={tipo.corpo}>{oferta.descricao}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Store size={14} color={cores.textoSuave} />
          <Text style={tipo.legenda}>
            {oferta.parceiro} · {oferta.bairro}, Natal
          </Text>
        </View>
      </Entrada>
      <Entrada ordem={2}>
        <Text style={estilos.de}>De {reais(oferta.de)}</Text>
        <Text style={estilos.por}>Por {reais(oferta.por)}</Text>
      </Entrada>
      <Entrada ordem={3} style={estilos.cupom}>
        <Text style={tipo.legenda}>Cupom</Text>
        <Text style={estilos.codigo} selectable>
          {resgatado ? cupom(oferta.id) : "KAMBY-•••••"}
        </Text>
      </Entrada>
      {resgatado ? (
        <Celebracao titulo="Cupom liberado" texto={`Mostre o código no caixa da ${oferta.parceiro}. Vale por 7 dias.`} />
      ) : (
        <Botao titulo="Resgatar cupom" onPress={() => setResgatado(true)} />
      )}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  etiquetas: { flexDirection: "row", gap: 8 },
  etiqueta: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: raio.pilula, backgroundColor: cores.turquesaSuave },
  etiquetaTexto: { fontFamily: familia.medio, fontSize: 12, color: cores.turquesaTexto },
  de: { fontFamily: familia.regular, fontSize: 14, color: cores.textoSuave, textDecorationLine: "line-through" },
  por: { fontFamily: familia.semi, fontSize: 26, color: cores.primaria },
  cupom: { padding: 16, borderRadius: raio.g, backgroundColor: cores.rosaSuave, borderWidth: 1, borderStyle: "dashed", borderColor: cores.rosa, gap: 2 },
  codigo: { fontFamily: familia.semi, fontSize: 24, letterSpacing: 2, color: cores.texto },
});
