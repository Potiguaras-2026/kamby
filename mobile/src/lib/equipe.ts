import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useSyncExternalStore } from "react";

import { api, chamar } from "./api";

// Token da equipe só em memória: não vira sessão de doadora no aparelho e some ao recarregar a página.
let token: string | null = null;
const ouvintes = new Set<() => void>();

export function definirTokenEquipe(novo: string | null) {
  token = novo;
  ouvintes.forEach((o) => o());
}

export const useTokenEquipe = () =>
  useSyncExternalStore(
    (o) => {
      ouvintes.add(o);
      return () => ouvintes.delete(o);
    },
    () => token,
  );

/** Modo demo: entra sem senha como a equipe fictícia; destino abre o painel ou o app de campo já logado. */
export const useEntrarDemoEquipe = (destino?: "/painel" | "/campo") =>
  useMutation({
    mutationFn: () => chamar(api.POST("/api/v1/auth/demo/equipe")),
    onSuccess: (t) => {
      definirTokenEquipe(t.access);
      if (destino) router.push(destino);
    },
  });

const comToken = () => ({ headers: { Authorization: `Bearer ${token}` } });

async function daEquipe<T>(requisicao: Promise<{ data?: T; error?: unknown; response: Response }>) {
  const r = await requisicao;
  if (r.response.status === 401) definirTokenEquipe(null);
  return chamar(Promise.resolve(r));
}

export const useResumoPainel = () =>
  useQuery({
    queryKey: ["painel", "resumo", useTokenEquipe()],
    queryFn: () => daEquipe(api.GET("/api/v1/painel/resumo", comToken())),
    enabled: !!useTokenEquipe(),
    // A coleta que a mãe agenda no celular aparece aqui sozinha.
    refetchInterval: 5_000,
  });

export const useRota = () =>
  useQuery({
    queryKey: ["painel", "rota", useTokenEquipe()],
    queryFn: () => daEquipe(api.GET("/api/v1/painel/rota", comToken())),
    enabled: !!useTokenEquipe(),
    refetchInterval: 10_000,
  });

export type Parada = NonNullable<ReturnType<typeof useRota>["data"]>[number];

type Acao = { tipo: "avancar" | "ausente"; id: string } | { tipo: "coletar"; id: string; frascos: number };

export function useAcaoEquipe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (a: Acao) => {
      const path = { coleta_id: a.id };
      if (a.tipo === "coletar")
        return daEquipe(api.POST("/api/v1/painel/coletas/{coleta_id}/coletar", { ...comToken(), params: { path }, body: { quantidade_frascos: a.frascos } }));
      if (a.tipo === "ausente") return daEquipe(api.POST("/api/v1/painel/coletas/{coleta_id}/ausente", { ...comToken(), params: { path } }));
      return daEquipe(api.POST("/api/v1/painel/coletas/{coleta_id}/avancar", { ...comToken(), params: { path } }));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["painel"] }),
  });
}

export const ATIVAS = ["agendada", "confirmada", "a_caminho"];
