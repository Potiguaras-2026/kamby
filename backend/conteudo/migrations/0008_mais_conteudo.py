from django.db import migrations

# Rascunho com orientações gerais da Rede Brasileira de Bancos de Leite Humano (rBLH); a equipe do banco revisa no admin.
DICAS = [
    ("retirada-manual", "Retirada com as mãos", "Dedos em C, sem pressa", "poteLeite", "rapidas", [
        "Coloque o polegar acima da aréola e o indicador abaixo, formando a letra C.",
        "Empurre os dedos em direção ao corpo, aperte com suavidade e solte. Repita no mesmo ritmo.",
        "Mude a posição dos dedos ao redor da aréola para esvaziar todas as partes da mama.",
        "Não deslize os dedos sobre a pele: isso machuca. Troque de mama quando o fluxo diminuir.",
    ]),
    ("melhor-momento", "Melhor momento", "Seu bebê mama primeiro", "maeBebe", "rapidas", [
        "Retire o leite depois que o seu bebê mamar, ou entre uma mamada e outra.",
        "Escolha um horário calmo do dia. Muitas mães têm mais leite pela manhã.",
        "Quanto mais a mama é esvaziada, mais leite o corpo produz. Doar não tira o leite do seu filho.",
    ]),
    ("dia-da-coleta", "Dia da coleta", "Frascos congelados até a equipe chegar", "kitGrupo", "rapidas", [
        "Deixe os frascos no congelador até a equipe tocar a campainha. Não descongele.",
        "Confira se cada etiqueta tem seu nome e a data da primeira retirada.",
        "Se não puder estar em casa, remarque pelo app antes de a equipe sair.",
        "A equipe leva os frascos em caixa térmica direto para o banco de leite.",
    ]),
    ("agua-e-alimentacao", "Água e alimentação", "Cuidar de você também é doar", "frascos", "rapidas", [
        "Beba água ao longo do dia. Um copo a cada mamada ou retirada é um bom lembrete.",
        "Faça refeições variadas, com frutas, verduras, feijão e cereais. Não é preciso comer por dois.",
        "Evite bebida alcoólica e cigarro. Eles passam para o leite.",
    ]),
    ("no-banco", "O que acontece no banco de leite", "Análise, pasteurização e controle de qualidade", "bancoFrascos", "leia", [
        "Quando chega ao banco, cada frasco é conferido: cor, cheiro, sujeira e embalagem.",
        "Uma amostra passa por análise de acidez e de calorias, para saber a qualidade do leite.",
        "O leite é pasteurizado a 62,5 °C por 30 minutos. Isso elimina micróbios e mantém os nutrientes.",
        "Depois do controle microbiológico, o leite é distribuído conforme a prescrição de cada bebê internado.",
    ]),
    ("por-que-importa", "Por que o leite humano importa", "Proteção para quem nasceu antes do tempo", "uti", "leia", [
        "O leite humano é mais fácil de digerir e é o alimento mais indicado para recém-nascidos prematuros.",
        "Ele ajuda a proteger contra infecções e contra a enterocolite necrosante, uma doença grave do intestino do prematuro.",
        "Um pouco já faz diferença: um bebê muito pequeno pode precisar de só alguns mililitros por mamada.",
    ]),
    ("remedios", "Remédios e doação", "Sempre conte ao banco de leite", "maeBebe", "leia", [
        "Muitos remédios são compatíveis com a amamentação e com a doação. Outros pedem uma pausa.",
        "Começou um remédio novo? Avise o banco de leite pelo WhatsApp antes de continuar doando.",
        "Nunca pare um tratamento por conta própria para poder doar. Fale com seu médico.",
    ]),
    ("quando-pausar", "Quando fazer uma pausa", "Sua saúde vem primeiro", "maos", "leia", [
        "Faça uma pausa na doação se tiver febre, gripe forte, diarreia ou alguma infecção.",
        "Mama vermelha, quente e dolorida (mastite) ou rachaduras com sangue também pedem pausa.",
        "Avise o banco de leite. Quando melhorar, é só voltar a doar.",
    ]),
    ("mitos", "Mitos e verdades", "Leite fraco não existe", "maeBebe", "leia", [
        "Mito: existe leite fraco. Verdade: o leite materno tem tudo o que o bebê precisa, mesmo quando parece ralo.",
        "Mito: doar diminui o leite do meu filho. Verdade: quanto mais se retira, mais o corpo produz.",
        "Mito: só doa quem tem muito leite. Verdade: qualquer quantidade ajuda, até um frasco.",
    ]),
    ("trabalho", "Amamentação e trabalho", "Direitos de quem amamenta", "maeBebe", "leia", [
        "A licença-maternidade é de 120 dias, e pode chegar a 180 em empresas do programa Empresa Cidadã.",
        "Na volta ao trabalho, a CLT garante dois intervalos de meia hora por dia para amamentar, até o bebê completar 6 meses.",
        "Dá para retirar e guardar o leite no trabalho. Converse com o banco de leite sobre como organizar.",
    ]),
    ("rede-blh", "A maior rede de bancos de leite do mundo", "O Brasil é referência", "bancoFrascos", "leia", [
        "O Brasil tem a maior rede de bancos de leite humano do mundo, a rBLH, coordenada pela Fiocruz.",
        "O modelo brasileiro é seguro e de baixo custo, e já foi levado para dezenas de países.",
        "Em Natal, a doação chega à Maternidade Escola Januário Cicco e a outros bancos da rede.",
    ]),
]

GUIAS = [
    ("cuidados-mamas", "Cuidados com as mamas", "Para retirar o leite sem dor.", "rosa", "maeBebe", [
        "Antes de retirar, faça uma massagem leve com a ponta dos dedos, em círculos, da aréola para fora.",
        "Use a pega correta na hora de amamentar: boca bem aberta, abocanhando boa parte da aréola.",
        "Deixe um pouco do próprio leite secar no mamilo depois da mamada. Ele protege a pele.",
        "Mama empedrada, vermelha ou com febre: procure a unidade de saúde ou o banco de leite.",
    ]),
    ("antes-da-coleta", "Antes da coleta", "Checklist para o dia da visita.", "turquesa", "kitGrupo", [
        "Frascos bem fechados e congelados.",
        "Etiqueta com nome e data da primeira retirada.",
        "Endereço certo no app.",
        "Alguém em casa no horário marcado.",
        "Kit novo pedido, se precisar de mais frascos.",
    ]),
    ("seu-leite", "Para onde vai seu leite", "Da sua casa até a UTI.", "azul", "uti", [
        "A equipe busca os frascos congelados na sua casa.",
        "No banco de leite, o leite é analisado e pasteurizado.",
        "O leite aprovado vai para bebês internados na UTI neonatal.",
        "Você acompanha cada etapa pelo app.",
    ]),
]


def criar(apps, schema_editor):
    Dica, Guia = apps.get_model("conteudo", "Dica"), apps.get_model("conteudo", "Guia")
    for ordem, (slug, titulo, resumo, imagem, secao, paragrafos) in enumerate(DICAS, start=10):
        Dica.objects.get_or_create(
            slug=slug,
            defaults={"titulo": titulo, "resumo": resumo, "imagem": imagem, "secao": secao, "paragrafos": "\n".join(paragrafos), "ordem": ordem},
        )
    for ordem, (slug, titulo, resumo, tom, imagem, passos) in enumerate(GUIAS, start=10):
        Guia.objects.get_or_create(
            slug=slug,
            defaults={"titulo": titulo, "resumo": resumo, "tom": tom, "imagem": imagem, "passos": "\n".join(passos), "ordem": ordem},
        )
    # A foto da retirada tinha mamadeira com bico (NBCAL); o guia principal passa a usar a foto do pote no banco.
    Guia.objects.filter(slug="passo-a-passo", imagem="retirada").update(imagem="bancoFrascos")


class Migration(migrations.Migration):
    dependencies = [("conteudo", "0007_remove_textos_jornada")]
    operations = [migrations.RunPython(criar, migrations.RunPython.noop)]
