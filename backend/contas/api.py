from uuid import UUID

from django.conf import settings
from django.contrib.auth import authenticate
from ninja import Router
from ninja.throttling import AnonRateThrottle
from ninja_jwt.exceptions import TokenError
from ninja_jwt.tokens import RefreshToken

from contas import services
from contas.schemas import (
    EnderecoEntrada,
    EnderecoSaida,
    AccessSaida,
    CadastroEntrada,
    CadastroSaida,
    DoadoraEdicao,
    DoadoraSaida,
    EntrarEntrada,
    PerguntaSaida,
    RenovarEntrada,
    TokensSaida,
    TriagemEntrada,
)
from contas.selectors import doadora_do_usuario, endereco_da_doadora
from contas.models import PerguntaSaude, Usuario
from core.erros import ErroDominio

router_auth = Router(tags=["auth"], auth=None, throttle=AnonRateThrottle("10/m"))
router_doadora = Router(tags=["doadora"])


def tokens(usuario) -> dict:
    refresh = RefreshToken.for_user(usuario)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


@router_auth.post("/cadastro", response={201: CadastroSaida})
def cadastro(request, dados: CadastroEntrada):
    usuario = services.cadastrar_doadora(**dados.dict())
    return 201, {**tokens(usuario), "status": usuario.doadora.status}


@router_auth.post("/entrar", response=TokensSaida)
def entrar(request, dados: EntrarEntrada):
    telefone = services.so_digitos(dados.telefone)
    usuario = authenticate(request, telefone=telefone, password=dados.senha)
    if usuario is None:
        raise ErroDominio("nao_autenticado", "Telefone ou senha incorretos.")
    return tokens(usuario)


@router_auth.post("/demo", response=TokensSaida)
def entrar_demo(request):
    """Só no modo demonstração: entra sem senha numa cópia nova da conta fictícia do seed."""
    modelo = Usuario.objects.filter(telefone=services.DOADORA_DEMO).first() if settings.KAMBY_DEMO else None
    if modelo is None or not hasattr(modelo, "doadora"):
        raise ErroDominio("nao_encontrado", "Entrada de demonstração indisponível.")
    from doacoes.services import clonar_doadora_demo  # doacoes depende de contas; import local evita ciclo

    return tokens(clonar_doadora_demo(modelo.doadora))


@router_auth.post("/demo/equipe", response=TokensSaida)
def entrar_demo_equipe(request):
    """Só no modo demonstração: entra sem senha como a equipe fictícia do seed (painel e app de campo)."""
    equipe = Usuario.objects.filter(telefone=services.EQUIPE_DEMO, papel=Usuario.Papel.EQUIPE_BANCO).first() if settings.KAMBY_DEMO else None
    if equipe is None or equipe.banco is None:
        raise ErroDominio("nao_encontrado", "Entrada de demonstração indisponível.")
    from doacoes.services import reabrir_rota_demo

    reabrir_rota_demo(equipe.banco)
    return tokens(equipe)


@router_auth.post("/renovar", response=AccessSaida)
def renovar(request, dados: RenovarEntrada):
    try:
        return {"access": str(RefreshToken(dados.refresh).access_token)}
    except TokenError:
        raise ErroDominio("nao_autenticado", "Sua sessão expirou. Entre de novo.")


@router_doadora.get("/eu", response=DoadoraSaida)
def eu(request):
    return doadora_do_usuario(request.auth)


@router_doadora.put("/eu", response=DoadoraSaida)
def editar_eu(request, dados: DoadoraEdicao):
    return services.editar_doadora(doadora_do_usuario(request.auth), **dados.dict())


# Pública: o cadastro mostra as perguntas antes de existir conta.
@router_doadora.get("/triagem/perguntas", response=list[PerguntaSaida], auth=None)
def perguntas(request):
    return PerguntaSaude.objects.filter(ativa=True)


@router_doadora.post("/triagem", response={201: None})
def responder_triagem(request, dados: TriagemEntrada):
    services.enviar_triagem(doadora_do_usuario(request.auth), dados.respostas, dados.detalhes)
    return 201, None


@router_doadora.get("/enderecos", response=list[EnderecoSaida])
def listar_enderecos(request):
    return doadora_do_usuario(request.auth).enderecos.all()


@router_doadora.post("/enderecos", response={201: EnderecoSaida})
def criar_endereco(request, dados: EnderecoEntrada):
    return 201, services.criar_endereco(doadora_do_usuario(request.auth), **dados.dict())


@router_doadora.put("/enderecos/{endereco_id}", response=EnderecoSaida)
def editar_endereco(request, endereco_id: UUID, dados: EnderecoEntrada):
    endereco = endereco_da_doadora(doadora_do_usuario(request.auth), endereco_id)
    return services.editar_endereco(endereco, **dados.dict())


@router_doadora.post("/enderecos/{endereco_id}/ativar", response=EnderecoSaida)
def ativar_endereco(request, endereco_id: UUID):
    return services.ativar_endereco(endereco_da_doadora(doadora_do_usuario(request.auth), endereco_id))


@router_doadora.delete("/enderecos/{endereco_id}", response={204: None})
def excluir_endereco(request, endereco_id: UUID):
    services.excluir_endereco(endereco_da_doadora(doadora_do_usuario(request.auth), endereco_id))
    return 204, None
