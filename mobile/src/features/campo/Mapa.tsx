import { View } from "react-native";
import Svg, { Circle, G, Path, Rect, Text as SvgText } from "react-native-svg";

// shortcut: mapa ilustrativo, sem ruas nem posições reais; trocar por geocodificação e um mapa de verdade depois da banca.
const L = 360;
const A = 220;
const BASE = { x: 20, y: 200 };
const KM_POR_UNIDADE = 0.012;

export type Ponto = { id: string; rotulo?: string; estado?: "feita" | "falha" | "atual" | "pendente"; cor?: string };

// Cruzamentos da grade numa volta que parece rota otimizada: a linha anda pelas ruas, não em linha reta.
const CRUZAMENTOS = [
  [60, 180], [100, 140], [140, 180], [180, 140], [220, 100], [180, 60], [140, 20], [220, 20], [260, 60], [300, 100],
  [260, 140], [300, 180], [140, 100], [100, 60], [60, 100], [300, 20], [220, 180], [60, 20],
].map(([x, y]) => ({ x, y }));

export const posicao = (i: number) => CRUZAMENTOS[i % CRUZAMENTOS.length];

/** Distância e tempo ilustrativos das primeiras `n` paradas da rota. */
export function estimativa(n: number) {
  let atual = BASE;
  let unidades = 0;
  for (let i = 0; i < n; i++) {
    const p = posicao(i);
    unidades += Math.abs(p.x - atual.x) + Math.abs(p.y - atual.y);
    atual = p;
  }
  const km = Math.round(unidades * KM_POR_UNIDADE * 10) / 10;
  return { km, minutos: Math.round(km * 3 + n * 10) };
}

function caminho(de: number, ate: number) {
  let d = `M${de < 0 ? BASE.x : posicao(de).x} ${de < 0 ? BASE.y : posicao(de).y}`;
  for (let i = de + 1; i <= ate; i++) d += ` H${posicao(i).x} V${posicao(i).y}`;
  return d;
}

const QUARTEIROES = Array.from({ length: 9 * 6 }, (_, i) => ({ x: 4 + (i % 9) * 40, y: 4 + Math.floor(i / 9) * 40 }));

/** rota: liga os pontos na ordem, com o trecho já feito em linha cheia e o resto tracejado. */
export function Mapa({ pontos, rota, altura = 220, rotulo }: { pontos: Ponto[]; rota?: boolean; altura?: number; rotulo: string }) {
  const feitos = pontos.filter((p) => p.estado === "feita" || p.estado === "falha").length;
  const atual = pontos.findIndex((p) => p.estado === "atual");
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={rotulo} style={{ height: altura, overflow: "hidden", backgroundColor: "#EEF0EC" }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${L} ${A}`} preserveAspectRatio="xMidYMid slice">
        <Rect width={L} height={A} fill="#E9ECE6" />
        {QUARTEIROES.map((q, i) => (
          <Rect key={i} x={q.x} y={q.y} width={32} height={32} rx={3} fill={i === 22 || i === 23 ? "#CFE8C9" : "#F8F7F3"} />
        ))}
        {/* Mar no canto, como a orla de Natal, e duas avenidas largas. */}
        <Path d={`M${L - 70} 0 Q${L - 30} 60 ${L} 90 V0Z`} fill="#CBE4F0" />
        <Path d={`M0 118 L${L} 118`} stroke="#FBE7A8" strokeWidth={8} />
        <Path d={`M236 0 L236 ${A}`} stroke="#FBE7A8" strokeWidth={8} />
        <Path d={`M0 ${A} L180 0`} stroke="#FFFFFF" strokeWidth={6} />
        {rota ? (
          <>
            <Path d={caminho(-1, pontos.length - 1)} stroke="#0E7F79" strokeWidth={4} fill="none" strokeDasharray="8 7" strokeLinecap="round" opacity={0.6} />
            {feitos ? <Path d={caminho(-1, feitos - 1)} stroke="#0E7F79" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
            {atual >= 0 ? <Path d={caminho(atual - 1, atual)} stroke="#2F80ED" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
            <Circle cx={BASE.x} cy={BASE.y} r={9} fill="#FFFFFF" stroke="#0E7F79" strokeWidth={3} />
          </>
        ) : null}
        {pontos.map((p, i) => {
          const { x, y } = posicao(i);
          const cor = p.cor ?? (p.estado === "feita" ? "#0E7F79" : p.estado === "falha" ? "#9C9097" : p.estado === "atual" ? "#2F80ED" : "#C2187F");
          return (
            <G key={p.id}>
              {p.estado === "atual" ? <Circle cx={x} cy={y} r={24} fill="#2F80ED" opacity={0.15} /> : null}
              <Circle cx={x} cy={y} r={p.estado === "atual" ? 12 : 10} fill={cor} stroke="#FFFFFF" strokeWidth={2.5} />
              <SvgText x={x} y={y + 4} fontSize={10} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
                {rota ? String(i + 1) : "•"}
              </SvgText>
              {p.rotulo ? (
                <SvgText x={x + 15} y={y + 4} fontSize={10} fontWeight="600" fill={cor} stroke="#FFFFFF" strokeWidth={0.4}>
                  {p.rotulo}
                </SvgText>
              ) : null}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}
