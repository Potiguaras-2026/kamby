"""API da equipe do banco: painel no computador e app de campo de quem faz a rota de coletas."""

from datetime import date
from uuid import UUID

from django.db.models import Count, Q, Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone
from ninja import Field, Router, Schema

from contas.models import Doadora, Usuario
from core.erros import ErroDominio
from doacoes import services
from doacoes.models import Coleta
from doacoes.schemas import MesSaida
from doacoes.selectors import ML_POR_RECEM_NASCIDO_DIA

router = Router(tags=["painel"])


class ParadaSaida(Schema):
    id: UUID
    doadora: str
    endereco: str
    bairro: str
    data: date
    horario_rotulo: str
    quantidade_frascos: int
    status: str
    status_rotulo: str
    volume_ml: int | None

    @staticmethod
    def resolve_doadora(obj):
        return obj.doadora.usuario.nome_completo

    @staticmethod
    def resolve_bairro(obj):
        # O endereço da coleta é uma cópia em texto: "Rua, número, Bairro, Cidade-UF (Ref.: ...)".
        partes = obj.endereco.split(" (Ref.:")[0].split(", ")
        return partes[-2] if len(partes) >= 3 else ""

    @staticmethod
    def resolve_status_rotulo(obj):
        return obj.get_status_display()


class StatusTotal(Schema):
    status: str
    rotulo: str
    total: int


class ResumoSaida(Schema):
    banco: str
    doadoras_aptas: int
    doadoras_em_analise: int
    coletas_hoje: int
    coletas_ativas: int
    volume_mes_ml: int
    volume_total_ml: int
    recem_nascidos_dia: int
    historico: list[MesSaida]
    por_status: list[StatusTotal]
    coletas: list[ParadaSaida]


class ColetarEntrada(Schema):
    quantidade_frascos: int = Field(ge=1, le=20)


def equipe(request) -> Usuario:
    usuario = request.auth
    if usuario.papel != Usuario.Papel.EQUIPE_BANCO or usuario.banco_id is None:
        raise ErroDominio("sem_permissao", "Área só para a equipe do banco de leite.")
    return usuario


def coletas_do_banco(usuario: Usuario):
    return Coleta.objects.filter(banco_id=usuario.banco_id).select_related("doadora__usuario")


def coleta_do_banco(usuario: Usuario, coleta_id) -> Coleta:
    coleta = coletas_do_banco(usuario).filter(id=coleta_id).first()
    if coleta is None:
        raise ErroDominio("nao_encontrado", "Coleta não encontrada.")
    return coleta


@router.get("/resumo", response=ResumoSaida)
def resumo(request):
    usuario = equipe(request)
    hoje = timezone.localdate()
    coletas = coletas_do_banco(usuario)
    doadoras = Doadora.objects.filter(banco_id=usuario.banco_id).aggregate(
        aptas=Count("id", filter=Q(status=Doadora.Status.APTA)),
        em_analise=Count("id", filter=Q(status=Doadora.Status.EM_ANALISE)),
    )
    coletadas = coletas.filter(status=Coleta.Status.COLETADA)
    total = coletadas.aggregate(v=Sum("volume_ml"))["v"] or 0
    indices = [hoje.year * 12 + hoje.month - 1 - i for i in reversed(range(6))]
    meses = [date(i // 12, i % 12 + 1, 1) for i in indices]
    volumes = dict(
        coletadas.filter(data__gte=meses[0]).annotate(mes=TruncMonth("data")).values("mes").annotate(v=Sum("volume_ml")).values_list("mes", "v")
    )
    contagem = dict(coletas.values("status").annotate(n=Count("id")).values_list("status", "n"))
    return {
        "banco": usuario.banco.nome,
        "doadoras_aptas": doadoras["aptas"],
        "doadoras_em_analise": doadoras["em_analise"],
        "coletas_hoje": coletas.filter(data=hoje).exclude(status=Coleta.Status.CANCELADA).count(),
        "coletas_ativas": coletas.filter(status__in=Coleta.ATIVAS).count(),
        "volume_mes_ml": volumes.get(meses[-1]) or 0,
        "volume_total_ml": total,
        "recem_nascidos_dia": total // ML_POR_RECEM_NASCIDO_DIA,
        "historico": [{"mes": m, "volume_ml": volumes.get(m) or 0} for m in meses],
        "por_status": [{"status": s.value, "rotulo": s.label, "total": contagem.get(s.value, 0)} for s in Coleta.Status],
        "coletas": list(coletas.order_by("-criado_em")[:25]),
    }


@router.get("/rota", response=list[ParadaSaida])
def rota(request):
    """Paradas do próximo dia de coleta: as ativas até o primeiro dia agendável e as resolvidas hoje."""
    usuario = equipe(request)
    hoje = timezone.localdate()
    limite = services.dias_disponiveis(hoje)[0]
    return list(
        coletas_do_banco(usuario)
        .filter(
            Q(status__in=Coleta.ATIVAS, data__lte=limite)
            | Q(status=Coleta.Status.COLETADA, coletada_em__date=hoje)
            | Q(status=Coleta.Status.AUSENTE, atualizado_em__date=hoje, data__lte=limite)
        )
        .order_by("data", "horario_inicio", "criado_em")
    )


@router.post("/coletas/{coleta_id}/avancar", response=ParadaSaida)
def avancar(request, coleta_id: UUID):
    return services.simular_proxima_etapa(coleta_do_banco(equipe(request), coleta_id))


@router.post("/coletas/{coleta_id}/coletar", response=ParadaSaida)
def coletar(request, coleta_id: UUID, dados: ColetarEntrada):
    coleta = coleta_do_banco(equipe(request), coleta_id)
    if coleta.status in (Coleta.Status.AGENDADA, Coleta.Status.CONFIRMADA):
        services.simular_proxima_etapa(coleta)
    if coleta.status != Coleta.Status.A_CAMINHO:
        raise ErroDominio("transicao_invalida", "Essa coleta não está mais na rota.")
    coleta.quantidade_frascos = dados.quantidade_frascos
    return services.simular_proxima_etapa(coleta)


@router.post("/coletas/{coleta_id}/ausente", response=ParadaSaida)
def ausente(request, coleta_id: UUID):
    coleta = coleta_do_banco(equipe(request), coleta_id)
    if coleta.status == Coleta.Status.AGENDADA:
        services.mudar_status_coleta(coleta, Coleta.Status.CONFIRMADA)
    return services.mudar_status_coleta(coleta, Coleta.Status.AUSENTE)
