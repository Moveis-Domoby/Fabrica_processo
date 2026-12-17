/**
 * SESSAO-76 · A MATRIZ DE NAVEGADOR DAS PERMISSÕES — gerada do catálogo
 *
 *   npm run teste:permissoes:matriz            grava as duas metades (A e B)
 *   npm run teste:permissoes:matriz -- --conferir  só confere (sai com erro se o catálogo mudou e a matriz não)
 *
 * Uma linha por ação do catálogo (src/permissoes/catalogo.ts): o que é, quem DEVE
 * poder e quem NÃO deve (as pessoas de teste do ambiente local, pela conta pronta
 * de cada uma no banco — o mesmo banco do `npm run teste:permissoes`), onde fica
 * (a tela e o endereço) e o que tem que acontecer nos dois casos. Mais as linhas
 * que não vêm do catálogo (o super admin invisível, a hierarquia, "ver como esta
 * pessoa vê", o ajuste por pessoa, o modo espião, os modos de tela).
 * Permissão nova entra sozinha: rode de novo.
 *
 * Metade A (operação): Produção, PCP e Pedidos, Logística, Rotas, os modos de
 * tela e os avisos dessas áreas. Metade B (escritório): o resto.
 * Grava em _docs/Plataforma/Execucao/dados/ e, para a fila, em
 * _escritorio/handoffs/sessao-76-matriz-A.md e -B.md (lá a 76a e a 76b marcam).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { CATALOGO, GRUPOS, ROTULO_NIVEL } from '../../src/permissoes/catalogo.ts'
import { montarBancoLocal, semear, RAIZ, PESSOAS } from './semente.mjs'

const FILA = process.env.FILA_HANDOFFS ?? 'C:/Users/wccau/Domoby/Domoby - fabrica/_escritorio/handoffs'
const DADOS = path.join(RAIZ, '_docs/Plataforma/Execucao/dados')
const CONFERIR = process.argv.includes('--conferir')

/** Os nomes curtos das pessoas de teste (o login é teste.<chave>). */
const CURTO = {
  super: 'Super', admin: 'Admin', adminfin: 'Admin Fin.', gestor: 'Gestor', pcp: 'Adm PCP', logistica: 'Adm Log.', vendedor: 'Vendedor',
  operador: 'Operador', personalizado: 'Personalizado', rotas: 'Op. Rotas', entregador: 'Entregador', tv: 'TV', tablet: 'Tablet',
  espia: 'Espia', // SESSAO-76c (A-003)
}

// ---------------------------------------------------------------- as telas (lidas do texto: o arquivo importa o React)
const textoTelas = await readFile(path.join(RAIZ, 'src/permissoes/telas.ts'), 'utf8')
const TELAS = [...textoTelas.matchAll(/\{ rota: '([^']+)', permissao: \[([^\]]*)\][^\n]*?(?:rotulo: '([^']+)')?[^\n]*\}/g)]
  .map((m) => ({ rota: m[1], permissoes: [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]), rotulo: m[3] }))
const rotasDe = (codigo) => TELAS.filter((t) => t.permissoes.includes(codigo)).map((t) => t.rota)

// ---------------------------------------------------------------- quem tem o quê (o banco do ambiente)
const bd = await montarBancoLocal()
await semear(bd)
const pessoas = (await bd.query(`select u.usuario, u.permissoes_efetivas as p, u.nivel from public.plt_usuarios u where u.usuario like 'teste.%' and u.ativo`)).rows
const tablet = (await bd.query(`select permissoes from public.plt_cargos where chave = 'tablet' and tipo = 'cargo'`)).rows[0]
await bd.close()
const TEM = new Map(pessoas.map((x) => [x.usuario.replace('teste.', ''), new Set(x.p)]))
if (tablet) TEM.set('tablet', new Set([...tablet.permissoes, 'modos.tablet.so']))
const ORDEM = [...PESSOAS.map(([k]) => k).filter((k) => k !== 'arquivado'), 'tablet']

// ---------------------------------------------------------------- as linhas do catálogo
const metadeDe = (p) => {
  if (['producao', 'pcp', 'logistica', 'rotas', 'modos'].includes(p.grupo)) return 'A'
  if (p.grupo === 'avisos') return ['avisos.pcp', 'avisos.logistica', 'avisos.lideranca'].includes(p.codigo) ? 'A' : 'B'
  return 'B'
}
const esperado = (p) => {
  const rotas = rotasDe(p.codigo)
  const tela = rotas.length ? `abre a tela (${rotas.join(' · ')})` : 'o botão aparece e funciona'
  const nao = [
    rotas.length ? 'a tela some do menu e o endereço direto leva para a casa' : 'o botão não aparece',
    p.soTela ? '' : 'pelo banco, recusa com a frase de permissão',
  ].filter(Boolean).join('; ')
  const extra = p.soSuper ? ' — e quem não é super admin nem vê que isso existe' : p.modo ? ' — a conta fica presa na tela do modo' : ''
  return `**Pode:** ${tela}${extra}. **Não pode:** ${nao}.`
}
const celula = (t) => String(t ?? '').replace(/\|/g, '/').replace(/\n/g, ' ')

const linhas = { A: [], B: [] }
for (const p of CATALOGO) {
  const m = metadeDe(p)
  const podem = ORDEM.filter((k) => TEM.get(k)?.has(p.codigo)).map((k) => CURTO[k])
  const naoPodem = ORDEM.filter((k) => TEM.has(k) && !TEM.get(k).has(p.codigo)).map((k) => CURTO[k])
  linhas[m].push({
    oque: `${p.acao}${p.reservada ? ' _(reservada: a porta vem depois — ⏭️)_' : ''}`,
    detalhe: `${p.descricao} _(nível sugerido: ${ROTULO_NIVEL[p.nivel]})_`,
    podem: podem.join(', ') || '—', naoPodem: naoPodem.join(', ') || '—',
    onde: `${GRUPOS[p.grupo]} › ${p.tela}`, esperado: esperado(p), codigo: p.codigo,
  })
}

// ---------------------------------------------------------------- as linhas que não vêm do catálogo
const extras = {
  A: [
    ['Modo tablet: entrar pelo PIN do setor', 'Na tela de entrar, "Modo tablet do setor", PIN 76 (MONTAGEM)', 'Tablet', 'qualquer PIN errado', 'Abre o quadro da MONTAGEM no tamanho do tablet; PIN errado: aviso vermelho, nada abre.'],
    ['Modo tablet: cada gesto pede o PIN da pessoa', 'No tablet, iniciar um card', 'Operador (7601), Personalizado (7602), Gestor (7603)', 'PIN de quem não trabalha no setor', 'O gesto pede o PIN; com o PIN certo grava em nome da pessoa; com PIN de quem não pode, recusa.'],
    ['Modo tablet: a conta não sai da tela', 'Logado como tablet, digitar outro endereço (ex.: /fabrica/producao/pcp)', '—', 'Tablet', 'Volta para /tablet.'],
    ['Modo TV: a conta não sai da tela', 'teste.tv, digitar /inicio/meu-painel', '—', 'TV', 'Volta para o Modo TV.'],
    ['Modo entregador: só as entregas do dia', 'teste.entregador, abrir o menu e digitar /fabrica/rotas/programacao', 'Entregador (só as rotas dele)', 'Entregador fora das Entregas do dia', 'Vê só as entregas da equipe dele (hoje e amanhã); o resto leva de volta às Entregas do dia.'],
    ['Pessoa arquivada não entra', 'Entrar como teste.arquivado / teste76', '—', 'Arquivada', 'O login é recusado.'],
  ],
  B: [
    ['Super admin invisível (visto por um admin)', 'teste.admin → Configurações › Gestão da equipe', '—', 'Admin', 'O TESTE Super Admin não aparece na lista; a palavra "super" não aparece em lugar nenhum.'],
    ['Super admin invisível (visto por um gestor)', 'teste.gestor → Afazeres do time / Equipe', '—', 'Gestor', 'O super admin não aparece.'],
    ['Hierarquia: admin não edita admin', 'teste.admin → Equipe → caneta no TESTE Admin Financeiro', 'Super', 'Admin, Admin Fin.', 'A caneta não aparece (ou o banco recusa) para quem está no mesmo nível ou acima; o super edita.'],
    ['Hierarquia: gestor só no time', 'teste.gestor → Equipe', 'Gestor (Operador e Personalizado)', 'Gestor (fora do time)', 'Edita/vê só quem está abaixo e no setor que ele gere; os outros não aparecem ou vêm sem caneta.'],
    ['Hierarquia: ninguém dá o que não tem', 'teste.gestor → ajustar a pessoa do time → marcar uma permissão que ele não tem', '—', 'Gestor', 'A permissão que ele não tem não aparece para marcar (ou o banco recusa).'],
    ['"Ver como esta pessoa vê"', 'teste.admin → Equipe → uma pessoa → "Ver como esta pessoa vê"', 'Admin, Super', 'Gestor, Operador', 'Mostra o menu e os botões que a pessoa teria, sem entrar com a senha dela.'],
    ['Ajuste por pessoa', 'teste.admin → Equipe → TESTE Operador Personalizado → ajuste', 'Admin, Super', 'Operador', 'Mostra "+ criar card avulso" e "− comentar"; na conta dele, o botão de criar avulso aparece e o de comentar não.'],
    ['"Voltar ao cargo"', 'No ajuste do Personalizado, "Voltar ao cargo"', 'Admin, Super', 'Operador', 'As permissões a mais e a menos somem; ele volta a ser Operador de Produção puro.'],
    ['Modo espião: abrir um teste', 'teste.super → Super admin › Modo espião → "Abrir um teste"', 'Super', 'Admin, todos', 'Aparece a faixa roxa "Modo espião · só você e os convidados veem isto"; para os outros a tela nem existe.'],
    ['Modo espião: criar dentro', 'Dentro do teste, criar um grupo no chat e um card avulso', 'Super', '—', 'Grava; quem está fora (teste.admin em outra janela) não vê nada.'],
    ['Modo espião: o real é só para olhar', 'Dentro do teste, mover um card real / mudar Setores e etapas / o tema no Meu Perfil', '—', 'Super (dentro)', 'Recusa com "No modo espião só dá para mexer no que nasceu no teste. Use \'Copiar para o teste\'."'],
    ['Modo espião: copiar para o teste', 'Dentro do teste, abrir um card real → "Copiar para o teste"', 'Super', '—', 'Nasce "Cópia do teste · …" no mesmo setor; mexer nela não muda o real.'],
    ['Modo espião: nada sai', 'Dentro do teste, lista de disparo → Enviar / Disparar', '—', 'Super (dentro)', 'Os botões aparecem desligados com "No teste, isto não sai do sistema"; /local/saidas do servidor não ganha nada.'],
    ['Modo espião: convidar pessoa', '"Convidar pessoa" → teste.gestor', 'Super', 'Admin', 'No sino do gestor chega o convite e aparece "Entrar no teste"; dentro, ele vê o teste.'],
    ['Modo espião: conta temporária', '"Conta temporária"', 'Super', '—', 'Usuário e senha aparecem uma vez; a conta entra já dentro do teste.'],
    ['Modo espião: encerrar e apagar', '"Encerrar e apagar tudo"', 'Super', '—', 'A confirmação diz o que some; depois some tudo e quem estava dentro volta ao real.'],
    ['Só super admin: as telas reservadas', 'teste.admin digita /super-admin/automacoes, /super-admin/auditoria, /super-admin/modo-espiao', 'Super', 'Admin e todos', 'Para quem não é super: leva para a casa e o menu não mostra "Super admin".'],
    ['Interleads falsa: o envio', 'teste.vendedor → Listas de disparo → TESTE Lista Recompra → "Enviar" num cliente', 'Vendedor, Admin, Super', 'Operador, Gestor', 'Aparece o aviso de que saiu; o cliente muda para "aguardando resposta"; /local/saidas do servidor registra "Interleads FALSA" (nada sai do computador).'],
  ],
}

// ---------------------------------------------------------------- o arquivo
const legenda = `Pessoas de teste (login \`teste.<nome>\`, senha \`teste76\`): Super = super admin · Admin = admin completo · Admin Fin. = admin com área Financeiro · Gestor = gestor da MONTAGEM (time: Operador e Personalizado) · Adm PCP = Administrativo de PCP e Logística · Adm Log. = Administrativo da Logística · Vendedor · Operador = operador em MONTAGEM e FITAMENTO · Personalizado = operador com "+ criar avulso" e "− comentar" · Op. Rotas = operador de rotas · Entregador (modo) · TV (modo) · Tablet = o tablet da MONTAGEM (PIN do setor 76).`

function montar(metade) {
  const titulo = metade === 'A' ? 'Metade A — operação (Produção, PCP e Pedidos, Logística, Rotas, modos de tela e os avisos dessas áreas)' : 'Metade B — escritório (Configurações, Cargos, Equipe, Chat, Comercial e disparo, Dashboards, Afazeres, Auditoria, só super admin e o modo espião)'
  const doCatalogo = linhas[metade]
  const cab = `| # | O que é | Quem deve poder | Quem NÃO deve | Onde fica | O que tem que acontecer | Resultado |\n|---|---|---|---|---|---|---|`
  const l1 = doCatalogo.map((x, i) => `| ${metade}-${String(i + 1).padStart(3, '0')} | **${celula(x.oque)}** — ${celula(x.detalhe)} <br><sub>${x.codigo}</sub> | ${celula(x.podem)} | ${celula(x.naoPodem)} | ${celula(x.onde)} | ${celula(x.esperado)} |  |`)
  const l2 = extras[metade].map((x, i) => `| ${metade}-X${String(i + 1).padStart(2, '0')} | **${celula(x[0])}** | ${celula(x[2])} | ${celula(x[3])} | ${celula(x[1])} | ${celula(x[4])} |  |`)
  return `---
titulo: "SESSAO-76 · matriz de navegador das permissões — ${metade === 'A' ? 'metade A (operação)' : 'metade B (escritório)'}"
tipo: dados
gerado: scripts/teste-permissoes/matriz.mjs (não edite as colunas da esquerda à mão: rode de novo)
tags: [plataforma, permissoes, testes]
---

# ${titulo}

> Gerada do catálogo das permissões (${doCatalogo.length} linhas) + ${extras[metade].length} linhas que não vêm do catálogo. **A coluna Resultado começa vazia.**
> Como marcar: ✅ deu certo · ❌ deu errado (com o nome do print e a frase de erro que apareceu) · ⏭️ pulei (com o motivo). Achou defeito? **Anote aqui; não conserte.**
> O guia: \`_docs/Plataforma/Execucao/SESSAO-76-como-testar.md\` (o comando, os logins, o "desligar").

${legenda}

## Do catálogo

${cab}
${l1.join('\n')}

## Fora do catálogo

${cab}
${l2.join('\n')}
`
}

let divergiu = false
await mkdir(DADOS, { recursive: true })
for (const metade of ['A', 'B']) {
  const texto = montar(metade)
  const destino = path.join(DADOS, `SESSAO-76-matriz-${metade}.md`)
  const atual = await readFile(destino, 'utf8').catch(() => '')
  if (atual.replace(/\r/g, '') === texto) console.log(`igual     ${path.relative(RAIZ, destino)}`)
  else if (CONFERIR) {
    console.error(`DIVERGIU  ${path.relative(RAIZ, destino)} — rode npm run teste:permissoes:matriz`)
    divergiu = true
  } else {
    await writeFile(destino, texto)
    console.log(`gravado   ${path.relative(RAIZ, destino)} (${linhas[metade].length + extras[metade].length} linhas)`)
  }
  if (!CONFERIR && process.argv.includes('--fila')) {
    // a cópia da fila (fora do git): só se ainda não existe — lá a 76a e a 76b marcam o resultado
    const naFila = path.join(FILA, `sessao-76-matriz-${metade}.md`)
    const ja = await readFile(naFila, 'utf8').catch(() => null)
    if (ja && /\| (✅|❌|⏭️)/.test(ja)) console.log(`mantida   ${naFila} (já tem marcações)`)
    else {
      await writeFile(naFila, texto)
      console.log(`copiada   ${naFila}`)
    }
  }
}
if (divergiu) process.exit(1)
