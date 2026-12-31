/**
 * SESSAO-61 · Chat 2.0 · arquivos, prints e áudio — o bloco da bateria
 * (`npm run test:banco` importa e roda este arquivo no fim, com o banco local
 * já montado). Fica num arquivo próprio para a junção não brigar com as outras
 * frentes no arquivo grande da bateria.
 *
 * O armário (storage) não existe no PGlite: este bloco monta um armário
 * SIMULADO com as mesmas colunas que a Supabase usa (bucket_id, name,
 * owner_id, metadata.size/mimetype, created_at) e reaplica a migration — aí o
 * trecho do armário (balde e políticas) roda e é provado com papel simulado.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

export async function blocoS61({ bd, MIGRATIONS, conferir, velocidade, deveRecusar, titulo, linhas, comoChat, PESSOA, SESSAO_CHAT }) {
  const MIG = '20261201110000_plt_chat2_arquivos_e_audio.sql'
  const ONDA = Buffer.alloc(64, 7).toString('base64')
  const MB = 1024 * 1024

  titulo('SESSAO-61 · a migration de arquivos e áudio: duas vezes seguidas, com o armário simulado')
  await bd.exec(`
    create schema if not exists storage;
    create table if not exists storage.buckets (
      id text primary key, name text not null, public boolean default false,
      file_size_limit bigint, allowed_mime_types text[]);
    create table if not exists storage.objects (
      id uuid primary key default gen_random_uuid(),
      bucket_id text references storage.buckets (id),
      name text not null, owner uuid, owner_id text, metadata jsonb,
      created_at timestamptz not null default now(),
      unique (bucket_id, name));
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated;
    grant select, insert, delete on storage.objects to authenticated;
  `)
  for (const rodada of [1, 2]) {
    try {
      await bd.exec(await readFile(path.join(MIGRATIONS, MIG), 'utf8'))
    } catch (erro) {
      conferir(false, `${MIG} (rodada ${rodada}, com o armário)`, erro.message)
    }
  }
  const balde = (await linhas(`select public, file_size_limit::bigint as lim from storage.buckets where id = 'plt-chat'`))[0]
  conferir(balde && balde.public === false && Number(balde.lim) === 25 * MB,
    'o armário plt-chat é PRIVADO e recusa arquivo acima de 25 MB no próprio balde', JSON.stringify(balde))
  const pols = (await linhas(`select policyname, cmd from pg_policies where schemaname = 'storage' and policyname like 'plt_chat_arquivo_%' order by 1`))
  conferir(pols.length === 3, 'três regras no armário: enviar, ler e apagar (só o não usado)', JSON.stringify(pols))

  // ---- os personagens: um grupo (líder + op1) e a particular op1 × op2
  const S = {}
  await comoChat('lider')
  S.grupo = (await linhas(`select public.plt_fn_chat_criar_canal('Arquivos 2.0 — Montagem', array['${PESSOA.op1}']::uuid[])::int as id`))[0].id
  await comoChat('op1')
  S.part = (await linhas(`select public.plt_fn_chat_abrir_particular('${PESSOA.op2}')::int as id`))[0].id

  const caminho = (conv, quem, ext) => `${conv}/${PESSOA[quem]}/${randomUUID()}.${ext}`
  // "enviar ao armário" COMO a pessoa (papel authenticated + a regra de gravar)
  async function subir(quem, nome, bytes, mime, criadoHa = null) {
    await comoChat(quem)
    await bd.exec(`set role authenticated`)
    try {
      await bd.exec(`insert into storage.objects (bucket_id, name, owner_id, metadata${criadoHa ? ', created_at' : ''})
        values ('plt-chat', '${nome}', '${SESSAO_CHAT[quem]}', jsonb_build_object('size', ${bytes}, 'mimetype', '${mime}')
        ${criadoHa ? `, now() - interval '${criadoHa}'` : ''})`)
    } finally {
      await bd.exec(`reset role`)
    }
  }
  async function veQuantos(quem, nome) {
    await comoChat(quem)
    await bd.exec(`set role authenticated`)
    try {
      return (await linhas(`select count(*)::int as n from storage.objects where bucket_id = 'plt-chat' and name = '${nome}'`))[0].n
    } finally {
      await bd.exec(`reset role`)
    }
  }
  const ehMidia = (m) => (m.startsWith('image/') && !['image/svg+xml', 'image/heic', 'image/heif', 'image/tiff'].includes(m)) || ['video/mp4', 'video/webm', 'video/quicktime'].includes(m)
  const anexo = (arqs) => ({
    arquivos: arqs,
    nome: arqs[0].nome,
    mime: arqs[0].mime,
    ...(arqs.every((a) => !a.documento && ehMidia(a.mime) && a.mime.startsWith('image/')) ? { imagem: true } : {}),
    ...(arqs.every((a) => !a.documento && ehMidia(a.mime) && a.mime.startsWith('video/')) ? { video: true } : {}),
  })
  const enviar = (conv, tipo, texto, dados, extra = '') =>
    `select public.plt_fn_chat_enviar_v2(${conv}, '${tipo}', '${texto}', '${JSON.stringify(dados).replace(/'/g, "''")}'::jsonb${extra}) as m`

  titulo('SESSAO-61 · o armário: só grava quem participa, na própria pasta; executável não entra')
  {
    S.foto = caminho(S.grupo, 'op1', 'webp')
    S.mini = caminho(S.grupo, 'op1', 'webp')
    await subir('op1', S.foto, 180000, 'image/webp')
    await subir('op1', S.mini, 9000, 'image/webp')
    conferir(await veQuantos('op1', S.foto) === 1, 'quem participa grava na pasta {conversa}/{eu}/ e lê o próprio envio')
    for (const [quem, nome, desc] of [
      ['op1', caminho(S.grupo, 'lider', 'png'), 'na pasta de OUTRA pessoa'],
      ['op2', caminho(S.grupo, 'op2', 'png'), 'numa conversa de que não participa'],
      ['op1', caminho(S.grupo, 'op1', 'exe'), 'um .exe (bloqueado pela extensão)'],
      ['op1', `${S.grupo}/${PESSOA.op1}/foto.png`, 'fora do padrão de nome (sem o código único)'],
    ]) {
      await comoChat(quem)
      await bd.exec(`set role authenticated`)
      await deveRecusar(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('plt-chat', '${nome}', '${SESSAO_CHAT[quem]}', '{"size":10,"mimetype":"image/png"}')`,
        `o armário recusa gravar ${desc}`, /row-level security|violates|política/i)
      await bd.exec(`reset role`)
    }
  }

  titulo('SESSAO-61 · anexo: o banco confere o arquivo no armário (existe, é de quem envia, tamanho e tipo)')
  {
    await bd.exec(`delete from realtime.messages`)
    await comoChat('op1')
    const dados = anexo([{ caminho: S.foto, nome: 'Print do tampo.png', mime: 'image/webp', tamanho: 180000, largura: 1600, altura: 900, miniatura: S.mini, thumbhash: 'HBkSHYSIeHiPiHh8eJd4eTN0EEQG' }])
    const m = (await linhas(enviar(S.grupo, 'anexo', 'Olha o tampo', dados)))[0].m
    S.msgFoto = m.id
    conferir(m.tipo === 'anexo' && m.dados.arquivos.length === 1 && m.texto === 'Olha o tampo', 'a foto com legenda é gravada pela porta única', JSON.stringify(m.dados))
    const reg = await linhas(`select caminho, classe, ordem from public.plt_chat_arquivos where mensagem_id = ${m.id} order by classe`)
    conferir(reg.length === 2 && reg.some((r) => r.classe === 'midia') && reg.some((r) => r.classe === 'miniatura'),
      'o arquivo e a miniatura ficam registrados NESTA conversa', JSON.stringify(reg))
    const sinal = (await linhas(`select payload from realtime.messages where topic = 'plt-chat-u:${PESSOA.lider}' and event = 'mensagem'`))[0]?.payload
    conferir(sinal?.previa_dados?.imagem === true && sinal?.previa_dados?.nome === 'Print do tampo.png' && !JSON.stringify(sinal).includes(S.foto.split('/')[2]),
      'o sinal da lista leva só a prévia ("📷 Foto") — nunca o endereço do arquivo', JSON.stringify(sinal?.previa_dados))

    const naoSubiu = caminho(S.grupo, 'op1', 'pdf')
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ caminho: naoSubiu, nome: 'a.pdf', mime: 'application/pdf', tamanho: 100 }])),
      'arquivo que NÃO chegou ao armário é recusado', /não chegou ao armário/i)
    const pdf = caminho(S.grupo, 'op1', 'pdf')
    await subir('op1', pdf, 5000, 'application/pdf')
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ caminho: pdf, nome: 'a.pdf', mime: 'application/pdf', tamanho: 4999 }])),
      'tamanho declarado diferente do armário é recusado', /tamanho não confere/i)
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ caminho: pdf, nome: 'a.pdf', mime: 'image/png', tamanho: 5000 }])),
      'tipo declarado diferente do armário é recusado', /tipo não confere/i)
    // um objeto na pasta do op1 gravado por OUTRA conta (só a chave de serviço faria isso)
    const alheio = caminho(S.grupo, 'op1', 'pdf')
    await bd.exec(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('plt-chat', '${alheio}', '${SESSAO_CHAT.lider}', '{"size":10,"mimetype":"application/pdf"}')`)
    await comoChat('op1')
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ caminho: alheio, nome: 'a.pdf', mime: 'application/pdf', tamanho: 10 }])),
      'arquivo que outra conta enviou não sai no meu nome', /não foi enviado por você/i)
    const doLider = caminho(S.grupo, 'lider', 'pdf')
    await subir('lider', doLider, 10, 'application/pdf')
    await comoChat('op1')
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ caminho: doLider, nome: 'a.pdf', mime: 'application/pdf', tamanho: 10 }])),
      'arquivo da pasta de outra pessoa (sem encaminhar) é recusado', /não é desta conversa/i)
    const daParticular = caminho(S.part, 'op1', 'pdf')
    await subir('op1', daParticular, 10, 'application/pdf')
    await comoChat('op1')
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ caminho: daParticular, nome: 'a.pdf', mime: 'application/pdf', tamanho: 10 }])),
      'arquivo da pasta de OUTRA conversa é recusado', /não é desta conversa/i)
    // a forma dos dados (o validador)
    const ok = { caminho: pdf, nome: 'a.pdf', mime: 'application/pdf', tamanho: 5000 }
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ ...ok, tamanho: 26 * MB }])), 'arquivo acima de 25 MB é recusado no banco', /25 MB/i)
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ ...ok, nome: 'nota.exe' }])), 'nome .exe é recusado no banco', /programas e instaladores/i)
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ ...ok, mime: 'application/x-msdownload' }])), 'tipo de programa do Windows é recusado no banco', /programas e instaladores/i)
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo([{ ...ok, nome: '../../etc.pdf' }])), 'nome com barras é recusado', /sem barras/i)
    await deveRecusar(enviar(S.grupo, 'anexo', '', anexo(Array.from({ length: 11 }, () => ok))), 'mais de 10 arquivos numa mensagem é recusado', /1 a 10/i)
    await deveRecusar(enviar(S.grupo, 'anexo', '', { ...anexo([ok]), imagem: true }), 'o resumo da prévia que não bate com a lista é recusado', /resumo do anexo/i)
    await deveRecusar(enviar(S.grupo, 'anexo', '', { ...anexo([ok]), html: '<b>' }), 'campo estranho no anexo é recusado', /não aceita/i)
    // revisão r1: foto de iPhone (HEIC) e vídeo que o navegador não toca (MKV)
    // são DOCUMENTO — mesmo sem a marca; o resumo "foto" é recusado
    const heic = caminho(S.grupo, 'op1', 'heic')
    const mkv = caminho(S.grupo, 'op1', 'mkv')
    await subir('op1', heic, 2000, 'image/heic')
    await subir('op1', mkv, 3000, 'video/x-matroska')
    await comoChat('op1')
    await deveRecusar(enviar(S.grupo, 'anexo', '', { ...anexo([{ caminho: heic, nome: 'IMG_0001.HEIC', mime: 'image/heic', tamanho: 2000 }]), imagem: true }),
      'HEIC não é "foto" para o mosaico: o resumo de foto é recusado', /resumo do anexo/i)
    const semMarca = (await linhas(enviar(S.grupo, 'anexo', '', { arquivos: [{ caminho: heic, nome: 'IMG_0001.HEIC', mime: 'image/heic', tamanho: 2000 }, { caminho: mkv, nome: 'obra.mkv', mime: 'video/x-matroska', tamanho: 3000 }], nome: 'IMG_0001.HEIC', mime: 'image/heic' })))[0].m
    const classes = await linhas(`select classe from public.plt_chat_arquivos where mensagem_id = ${semMarca.id} order by ordem`)
    conferir(classes.length === 2 && classes.every((c) => c.classe === 'documento'),
      'HEIC e MKV caem na aba Documentos (não em Mídia), mesmo sem a marca de documento', JSON.stringify(classes))
    const doc = (await linhas(enviar(S.grupo, 'anexo', '', anexo([ok]))))[0].m
    S.msgDoc = doc.id
    conferir(doc.dados.arquivos[0].nome === 'a.pdf', 'o documento certo passa (legenda vazia pode)')
  }

  titulo('SESSAO-61 · áudio: até 15 min, no mínimo 1 s, com a onda; o armário confere igual')
  {
    S.audio = caminho(S.grupo, 'op1', 'webm')
    await subir('op1', S.audio, 126000, 'audio/webm')
    await comoChat('op1')
    const base = { caminho: S.audio, mime: 'audio/webm', tamanho: 126000, duracao_s: 42.3, onda: ONDA }
    await deveRecusar(enviar(S.grupo, 'audio', '', { ...base, duracao_s: 0.4 }), 'áudio com menos de 1 s é recusado', /curto demais/i)
    await deveRecusar(enviar(S.grupo, 'audio', '', { ...base, duracao_s: 901 }), 'áudio acima de 15 min é recusado', /15 minutos/i)
    await deveRecusar(enviar(S.grupo, 'audio', '', { ...base, onda: 'abc' }), 'onda fora do formato (64 barras) é recusada', /onda/i)
    await deveRecusar(enviar(S.grupo, 'audio', '', { ...base, mime: 'audio/x-exe' }), 'formato de áudio estranho é recusado', /formato do áudio/i)
    const a = (await linhas(enviar(S.grupo, 'audio', '', base)))[0].m
    S.msgAudio = a.id
    conferir(a.tipo === 'audio' && a.dados.onda === ONDA, 'o áudio certo passa, com a onda para desenhar sem baixar')
    S.audio2 = caminho(S.grupo, 'op1', 'webm')
    await subir('op1', S.audio2, 9000, 'audio/webm')
    await comoChat('op1')
    S.msgAudio2 = (await linhas(enviar(S.grupo, 'audio', '', { ...base, caminho: S.audio2, tamanho: 9000, duracao_s: 3 })))[0].m.id
  }

  titulo('SESSAO-61 · de fora da conversa não lê, não lista e não baixa nada (papel simulado)')
  {
    conferir(await veQuantos('lider', S.foto) === 1, 'quem participa do grupo lê o arquivo (o link assinado sai)')
    conferir(await veQuantos('op2', S.foto) === 0, 'quem NÃO participa não lê o arquivo (nenhum link sai)')
    await comoChat('op2')
    await bd.exec(`set role authenticated`)
    const lista = (await linhas(`select count(*)::int as n from storage.objects where bucket_id = 'plt-chat'`))[0].n
    await bd.exec(`reset role`)
    conferir(lista === 0, 'quem não participa de conversa nenhuma com arquivo não LISTA nada no armário', `${lista}`)
    conferir(await veQuantos('admin', S.foto) === 0, 'nem o admin lê arquivo de conversa de que não participa')
    await deveRecusar(`select public.plt_fn_chat_midia(${S.grupo})`, 'de fora: a mídia da conversa é recusada', /não participa/i)
    await deveRecusar(`select public.plt_fn_chat_marcar_ouvido(${S.msgAudio})`, 'de fora: marcar ouvido é recusado', /não encontrada/i)
    await deveRecusar(`select * from public.plt_fn_chat_ouvintes(${S.msgAudio})`, 'de fora: quem ouviu é recusado', /não encontrada/i)
    await comoChat('op1')
    await bd.exec(`set role authenticated`)
    for (const t of ['plt_chat_arquivos', 'plt_chat_ouvidos']) {
      await deveRecusar(`select * from public.${t} limit 1`, `a tabela ${t} não se lê pela API (só pelas portas)`, /permission denied|permissão negada/i)
    }
    await bd.exec(`reset role`)
    // saiu do grupo: perde o acesso
    await comoChat('lider')
    await bd.exec(`select public.plt_fn_chat_adicionar_membros(${S.grupo}, array['${PESSOA.admin}']::uuid[])`)
    conferir(await veQuantos('admin', S.foto) === 1, 'quem entra no grupo passa a ler os arquivos dele')
    await comoChat('lider')
    await bd.exec(`select public.plt_fn_chat_remover_membro(${S.grupo}, '${PESSOA.admin}')`)
    conferir(await veQuantos('admin', S.foto) === 0, 'quem SAI do grupo deixa de ler os arquivos dele')
  }

  titulo('SESSAO-61 · encaminhar o anexo NÃO copia o arquivo: a conversa de destino ganha a leitura')
  {
    await comoChat('op1')
    const r = (await linhas(`select public.plt_fn_chat_encaminhar(${S.msgFoto}, array[${S.part}]::bigint[]) as r`))[0].r
    conferir(r.length === 1, 'encaminhar a foto para a particular passa')
    const obj = (await linhas(`select count(*)::int as n from storage.objects where bucket_id = 'plt-chat' and name like '%' || split_part('${S.foto}', '/', 3)`))[0].n
    conferir(obj === 1, 'o arquivo continua UM só no armário (nada copiado)')
    conferir(await veQuantos('op2', S.foto) === 1 && await veQuantos('op2', S.mini) === 1,
      'quem está na conversa de destino passa a ler o arquivo e a miniatura')
    conferir(await veQuantos('op2', S.audio) === 0, '… e só eles: o áudio que ficou no grupo continua fechado para ele')
    // forjar "encaminhada" pela porta de envio, citando um arquivo que não pode ler
    await comoChat('op2')
    await deveRecusar(enviar(S.part, 'audio', '', { caminho: S.audio, mime: 'audio/webm', tamanho: 126000, duracao_s: 42.3, onda: ONDA }, ', null, null, true'),
      'marcar "encaminhada" à mão citando arquivo que não pode ler é recusado', /não tem acesso/i)
    // re-encaminhar (op2 encaminha a foto que recebeu de volta para a particular) passa
    const fw = (await linhas(`select public.plt_fn_chat_encaminhar((select max(id) from public.plt_chat_mensagens where conversa_id = ${S.part} and tipo = 'anexo'), array[${S.part}]::bigint[]) as r`))[0].r
    conferir(fw.length === 1, 'quem recebeu pode encaminhar de novo (já lê o arquivo)')
  }

  titulo('SESSAO-61 · "ouvido": uma linha por pessoa na 1ª vez; o microfone azul pelo websocket e na página')
  {
    await bd.exec(`delete from realtime.messages`)
    await comoChat('lider')
    conferir((await linhas(`select public.plt_fn_chat_marcar_ouvido(${S.msgAudio}) as v`))[0].v === true, 'ouvir pela 1ª vez marca')
    conferir((await linhas(`select public.plt_fn_chat_marcar_ouvido(${S.msgAudio}) as v`))[0].v === false, 'ouvir de novo não grava outra linha')
    const ev = await linhas(`select payload from realtime.messages where topic = 'plt-chat-c:${S.grupo}' and event = 'ouvido'`)
    conferir(ev.length === 1 && ev[0].payload.mensagem_id === S.msgAudio && ev[0].payload.usuario_id === PESSOA.lider,
      'o evento "ouvido" vai UMA vez à conversa aberta (o autor pinta o microfone sem reler)', JSON.stringify(ev))
    conferir((await linhas(`select public.plt_fn_chat_marcar_ouvido(${S.msgFoto}) as v`))[0].v === false, 'marcar ouvido numa foto não faz nada')
    await comoChat('op1')
    conferir((await linhas(`select public.plt_fn_chat_marcar_ouvido(${S.msgAudio}) as v`))[0].v === false, 'quem gravou não conta como ouvinte')
    const pagOp1 = (await linhas(`select public.plt_fn_chat_mensagens_v2(${S.grupo}) as p`))[0].p.mensagens
    const meu = pagOp1.find((m) => m.id === S.msgAudio)
    const meu2 = pagOp1.find((m) => m.id === S.msgAudio2)
    conferir(meu?.ouvido === true && meu2?.ouvido === false && pagOp1.find((m) => m.id === S.msgFoto)?.ouvido === null,
      'na página: meu áudio ouvido = azul; o não ouvido = cinza; foto sem o campo', JSON.stringify({ a: meu?.ouvido, b: meu2?.ouvido }))
    await comoChat('lider')
    const pagLider = (await linhas(`select public.plt_fn_chat_mensagens_v2(${S.grupo}) as p`))[0].p.mensagens
    conferir(pagLider.find((m) => m.id === S.msgAudio)?.ouvido === true && pagLider.find((m) => m.id === S.msgAudio2)?.ouvido === false,
      'na página de quem recebe: o que EU já ouvi e o que ainda não')
    await comoChat('op1')
    const quem = await linhas(`select * from public.plt_fn_chat_ouvintes(${S.msgAudio})`)
    conferir(quem.length === 1 && quem[0].nome === 'Chat Líder' && quem[0].total === 1, '"Ouviram" nos dados da mensagem (só do meu áudio)', JSON.stringify(quem))
    await comoChat('lider')
    await deveRecusar(`select * from public.plt_fn_chat_ouvintes(${S.msgAudio})`, 'quem ouviu o áudio dos OUTROS não se consulta', /só dos seus áudios/i)
  }

  titulo('SESSAO-61 · "Mídia, links e documentos": uma aba por vez, por cursor, com os encaminhados')
  {
    await comoChat('op1')
    for (let i = 0; i < 3; i++) {
      await bd.exec(`select public.plt_fn_chat_enviar_v2(${S.grupo}, 'texto', 'veja https://domoby.com.br/p/${i} e http://exemplo.com/a')`)
    }
    const midia = (await linhas(`select public.plt_fn_chat_midia(${S.grupo}, 'midia') as r`))[0].r
    conferir(midia.length === 1 && midia[0].arquivo.caminho === S.foto && midia[0].autor_nome === 'Chat Operador Um',
      'aba Mídia: a foto (sem a miniatura, sem documento, sem áudio)', JSON.stringify(midia))
    const docs = (await linhas(`select public.plt_fn_chat_midia(${S.grupo}, 'documento') as r`))[0].r
    conferir(docs.length === 3 && docs.some((d) => d.arquivo.nome === 'a.pdf') && docs.some((d) => d.arquivo.nome === 'IMG_0001.HEIC') && docs.some((d) => d.arquivo.nome === 'obra.mkv'),
      'aba Documentos: o PDF, a foto de iPhone e o vídeo MKV', JSON.stringify(docs.map((d) => d.arquivo.nome)))
    const links = (await linhas(`select public.plt_fn_chat_midia(${S.grupo}, 'link', null, null, 2) as r`))[0].r
    conferir(links.length === 2 && links[0].links.length === 2 && links[0].links.includes('https://domoby.com.br/p/2'),
      'aba Links: os endereços achados no texto, 2 por página', JSON.stringify(links[0]))
    const links2 = (await linhas(`select public.plt_fn_chat_midia(${S.grupo}, 'link', ${links[1].mensagem_id}, null, 2) as r`))[0].r
    conferir(links2.length === 1 && links2[0].links.includes('https://domoby.com.br/p/0'), 'a página seguinte pelo cursor (a mais antiga)')
    await comoChat('op2')
    const midiaPart = (await linhas(`select public.plt_fn_chat_midia(${S.part}, 'midia') as r`))[0].r
    conferir(midiaPart.length >= 1, 'a foto encaminhada aparece na mídia da conversa de destino')
    await deveRecusar(`select public.plt_fn_chat_midia(${S.part}, 'tudo')`, 'aba desconhecida é recusada', /Aba desconhecida/i)
  }

  titulo('SESSAO-61 · apagar do armário: só o próprio envio que NÃO está em mensagem (cancelar)')
  {
    const largado = caminho(S.grupo, 'op1', 'png')
    await subir('op1', largado, 10, 'image/png')
    await comoChat('op1')
    await bd.exec(`set role authenticated`)
    const n1 = (await linhas(`with x as (delete from storage.objects where bucket_id = 'plt-chat' and name = '${S.foto}' returning 1) select count(*)::int as n from x`))[0].n
    const n2 = (await linhas(`with x as (delete from storage.objects where bucket_id = 'plt-chat' and name = '${largado}' returning 1) select count(*)::int as n from x`))[0].n
    await bd.exec(`reset role`)
    conferir(n1 === 0, 'o arquivo de uma mensagem NÃO se apaga do armário (nem pelo autor)')
    conferir(n2 === 1, 'o envio cancelado (ainda sem mensagem) o autor apaga')
    const doLider = caminho(S.grupo, 'lider', 'png')
    await subir('lider', doLider, 10, 'image/png')
    await comoChat('op1')
    await bd.exec(`set role authenticated`)
    const n3 = (await linhas(`with x as (delete from storage.objects where bucket_id = 'plt-chat' and name = '${doLider}' returning 1) select count(*)::int as n from x`))[0].n
    await bd.exec(`reset role`)
    conferir(n3 === 0, 'o envio de OUTRA pessoa não se apaga')
  }

  titulo('SESSAO-61 · órfãos: só os de mais de 24 h, fora de toda mensagem; só a função do servidor vê')
  {
    const velho = caminho(S.grupo, 'op1', 'png')
    const novo = caminho(S.grupo, 'op1', 'png')
    await subir('op1', velho, 4321, 'image/png', '30 hours')
    await subir('op1', novo, 10, 'image/png')
    await bd.exec(`update storage.objects set created_at = now() - interval '3 days' where name = '${S.foto}'`)
    await comoChat(null)
    const orf = await linhas(`select * from public.plt_fn_chat_orfaos()`)
    conferir(orf.some((o) => o.caminho === velho && Number(o.bytes) === 4321) && !orf.some((o) => o.caminho === novo) && !orf.some((o) => o.caminho === S.foto),
      'o largado há 30 h é órfão; o de agora e o de mensagem (mesmo antigo) não', JSON.stringify(orf.map((o) => o.caminho.split('/')[2])))
    await bd.exec(`set role authenticated`)
    await deveRecusar(`select * from public.plt_fn_chat_orfaos()`, 'a lista de órfãos não é executável por quem tem login', /permission denied|permissão negada/i)
    await bd.exec(`reset role`)
    await bd.exec(`select public.plt_fn_chat_orfaos_registrar(1, 4321)`)
    conferir((await linhas(`select count(*)::int as n from public.plt_logs_atividade where acao = 'chat_orfaos_limpos'`))[0].n === 1,
      'a limpeza deixa UM registro com o total (sem nome de arquivo)')
  }

  titulo('SESSAO-61 · espaço dos arquivos: só o admin; quanto cada armário usa e o banco')
  {
    await comoChat('admin')
    const e = (await linhas(`select public.plt_fn_chat_espaco() as e`))[0].e
    const chat = e.baldes.find((b) => b.balde === 'plt-chat')
    conferir(chat && chat.arquivos >= 5 && Number(e.total_bytes) >= Number(chat.bytes) && e.limite_bytes === 1073741824 && Number(e.banco_bytes) > 0,
      'o admin vê o uso por armário, o total, o limite de 1 GB e o tamanho do banco', JSON.stringify({ ...e, baldes: e.baldes.length }))
    await comoChat('op1')
    await deveRecusar(`select public.plt_fn_chat_espaco()`, 'quem não administra não vê o espaço', /só para quem administra/i)
  }

  titulo('SESSAO-61 · volume ×100 e EXPLAIN: a mídia, a leitura do armário, os órfãos e a página com áudios')
  {
    // 120 conversas × 100 arquivos = 12.000 arquivos (≈ 100× um mês real),
    // 12.600 objetos no armário (600 órfãos), 3.000 áudios e ~1.500
    // "ouvidos". Os gatilhos da mensagem ficam desligados só durante a carga.
    await comoChat(null)
    await bd.exec(`alter table public.plt_chat_mensagens disable trigger plt_chat_mensagens_transmitir`)
    await bd.exec(`alter table public.plt_chat_mensagens disable trigger plt_chat_mensagens_arquivos`)
    await bd.exec(`alter table public.plt_chat_mensagens disable trigger plt_chat_mensagens_validar`)
    await bd.exec(`
      insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, dados, criada_em)
      select c.id, '${PESSOA.lider}', case when g % 4 = 0 then 'audio' else 'anexo' end, '',
             case when g % 4 = 0
                  then jsonb_build_object('caminho', c.id || '/${PESSOA.lider}/' || md5(c.id || '-' || g)::uuid || '.webm', 'mime', 'audio/webm',
                                          'tamanho', 60000, 'duracao_s', 20, 'onda', '${ONDA}')
                  else jsonb_build_object('arquivos', jsonb_build_array(jsonb_build_object(
                         'caminho', c.id || '/${PESSOA.lider}/' || md5(c.id || '-' || g)::uuid || '.webp', 'nome', 'foto ' || g || '.webp',
                         'mime', 'image/webp', 'tamanho', 150000, 'largura', 1600, 'altura', 1200)),
                         'nome', 'foto ' || g || '.webp', 'mime', 'image/webp', 'imagem', true) end,
             now() - make_interval(mins => 200 - g)
        from public.plt_chat_conversas c cross join generate_series(1, 100) g
       where c.nome like 'Volume %';
      insert into public.plt_chat_arquivos (caminho, conversa_id, mensagem_id, classe, ordem)
      select coalesce(m.dados ->> 'caminho', m.dados -> 'arquivos' -> 0 ->> 'caminho'), m.conversa_id, m.id,
             case when m.tipo = 'audio' then 'audio' else 'midia' end, 0
        from public.plt_chat_mensagens m join public.plt_chat_conversas c on c.id = m.conversa_id and c.nome like 'Volume %'
       where m.tipo in ('anexo', 'audio');
      insert into storage.objects (bucket_id, name, owner_id, metadata, created_at)
      select 'plt-chat', a.caminho, '${SESSAO_CHAT.lider}', '{"size":150000,"mimetype":"image/webp"}', now() - interval '2 days'
        from public.plt_chat_arquivos a join public.plt_chat_conversas c on c.id = a.conversa_id and c.nome like 'Volume %';
      insert into storage.objects (bucket_id, name, owner_id, metadata, created_at)
      select 'plt-chat', c.id || '/${PESSOA.lider}/' || md5('orfao' || c.id || '-' || g)::uuid || '.png', '${SESSAO_CHAT.lider}',
             '{"size":1000,"mimetype":"image/png"}', now() - interval '2 days'
        from public.plt_chat_conversas c cross join generate_series(1, 5) g where c.nome like 'Volume %';
      insert into public.plt_chat_ouvidos (mensagem_id, usuario_id)
      select m.id, '${PESSOA.op2}' from public.plt_chat_mensagens m
        join public.plt_chat_conversas c on c.id = m.conversa_id and c.nome like 'Volume %'
       where m.tipo = 'audio' and m.id % 2 = 0;
      analyze public.plt_chat_arquivos; analyze public.plt_chat_ouvidos; analyze storage.objects; analyze public.plt_chat_mensagens;
    `)
    await bd.exec(`alter table public.plt_chat_mensagens enable trigger plt_chat_mensagens_validar`)
    await bd.exec(`alter table public.plt_chat_mensagens enable trigger plt_chat_mensagens_arquivos`)
    await bd.exec(`alter table public.plt_chat_mensagens enable trigger plt_chat_mensagens_transmitir`)
    await bd.exec(`vacuum analyze public.plt_chat_mensagens`)
    const vol = (await linhas(`select (select count(*) from public.plt_chat_arquivos)::int as a, (select count(*) from storage.objects)::int as o,
                                      (select count(*) from public.plt_chat_ouvidos)::int as u`))[0]
    console.log(`  volume: ${vol.a} arquivos registrados, ${vol.o} objetos no armário, ${vol.u} "ouvidos"`)

    await comoChat('op2')
    const conv = (await linhas(`select id::int as id from public.plt_chat_conversas where nome = 'Volume 60'`))[0].id
    const algum = (await linhas(`select caminho from public.plt_chat_arquivos where conversa_id = ${conv} limit 1 offset 40`))[0].caminho
    async function medir(nome, sql) {
      const tempos = []
      for (let i = 0; i < 7; i++) {
        const t0 = velocidade.agora()
        await bd.query(sql)
        tempos.push(velocidade.agora() - t0)
      }
      tempos.sort((a, b) => a - b)
      console.log(`  ⏱ ${nome}: mediana ${tempos[3].toFixed(1)} ms (pior ${tempos[6].toFixed(1)} ms)`)
      return tempos[3]
    }
    // SESSAO-102: as medidas numa função (cada uma com a sua pessoa), para o ajudante repetir só elas
    const medirT61 = async () => { const T = {}
    await comoChat('op2')
    T.pagina = await medir('página de 30 mensagens (com áudios e o "ouvido")', `select public.plt_fn_chat_mensagens_v2(${conv})`)
    T.midia = await medir('aba Mídia (30)', `select public.plt_fn_chat_midia(${conv}, 'midia')`)
    T.links = await medir('aba Links (30)', `select public.plt_fn_chat_midia(${conv}, 'link')`)
    T.ler = await medir('regra de leitura do armário (1 arquivo)', `select plt_privado.fn_chat_pode_ler_arquivo('${algum}')`)
    await comoChat('admin')
    T.espaco = await medir('espaço dos arquivos (admin, armário inteiro)', `select public.plt_fn_chat_espaco()`)
    await comoChat(null)
    T.orfaos = await medir('órfãos (armário inteiro × registro)', `select count(*) from public.plt_fn_chat_orfaos(1000)`)
    return T }
    const T = await medirT61()
    await velocidade('toda porta nova responde com o volume ×100 (PGlite, teto largo de 400 ms)',
      async (n) => (n === 1 ? T : medirT61()), (m) => Object.values(m).every((t) => t < 400))
    await velocidade('as de tela ficam na régua (página e mídia ≤ 60 ms no PGlite; a regra do armário ≤ 20 ms por arquivo)',
      async (n) => (n === 1 ? T : medirT61()), (m) => m.pagina < 60 && m.midia < 60 && m.ler < 20)

    const plano = async (sql) => (await linhas(`explain (analyze, buffers, costs off) ${sql}`)).map((l) => l['QUERY PLAN']).join('\n')
    const pMidia = await plano(`select a.mensagem_id, a.ordem from public.plt_chat_arquivos a
       where a.conversa_id = ${conv} and a.classe = 'midia' order by a.mensagem_id desc, a.ordem limit 30`)
    const pLer = await plano(`select 1 from public.plt_chat_arquivos a
       join public.plt_chat_participantes p on p.conversa_id = a.conversa_id and p.usuario_id = '${PESSOA.op2}' and p.saiu_em is null
       where a.caminho = '${algum}'`)
    const pOuvido = await plano(`select 1 from public.plt_chat_ouvidos o where o.mensagem_id = 12345 and o.usuario_id <> '${PESSOA.op2}'`)
    const pLinks = await plano(`select m0.id from public.plt_chat_mensagens m0 where m0.conversa_id = ${conv}
       and m0.texto ~* 'https?://' and m0.apagada_em is null order by m0.id desc limit 30`)
    const pOrf = await plano(`select o.name from storage.objects o where o.bucket_id = 'plt-chat' and o.created_at < now() - interval '24 hours'
       and not exists (select 1 from public.plt_chat_arquivos a where a.caminho = o.name) limit 1000`)
    for (const [nome, p] of [['aba Mídia', pMidia], ['leitura do armário', pLer], ['ouvido', pOuvido], ['aba Links', pLinks], ['órfãos', pOrf]]) {
      console.log(`  --- EXPLAIN ${nome} ---\n${p.split('\n').map((l) => '    ' + l).join('\n')}`)
    }
    conferir(/plt_chat_arquivos_aba_idx/.test(pMidia) && !/Seq Scan/.test(pMidia), 'a aba Mídia anda pelo índice (conversa, classe, mensagem) — sem varrer')
    conferir(/plt_chat_arquivos_pkey/.test(pLer) && !/Seq Scan on plt_chat_arquivos/.test(pLer), 'a leitura do armário acha o arquivo pela chave (caminho) — sem varrer')
    conferir(/plt_chat_ouvidos_pkey/.test(pOuvido), 'o "ouvido" sai da chave (mensagem, pessoa)')
    conferir(!/Seq Scan on plt_chat_mensagens/.test(pLinks), 'a aba Links não varre as mensagens (índice parcial dos links ou o da conversa)', pLinks)
    // a limpeza da madrugada passa o armário inteiro UMA vez por dia: a anti-junção
    // (uma leitura de cada lado) é o plano certo para o lote — e cabe folgado
    conferir(/Anti Join/.test(pOrf) && T.orfaos < 200, 'os órfãos saem numa anti-junção (o armário inteiro uma vez por dia, sem laço por arquivo)', pOrf)

    const peso = (await linhas(`select pg_total_relation_size('public.plt_chat_arquivos')::bigint as arq, (select count(*) from public.plt_chat_arquivos)::bigint as narq,
                                      pg_total_relation_size('public.plt_chat_ouvidos')::bigint as ouv, (select count(*) from public.plt_chat_ouvidos)::bigint as nouv,
                                      pg_relation_size('public.plt_chat_mensagens_links_idx')::bigint as links`))[0]
    console.log(`  📦 arquivos: ${(Number(peso.arq) / 1024).toFixed(0)} kB para ${peso.narq} (${(Number(peso.arq) / Number(peso.narq)).toFixed(0)} B/linha com índices) · ouvidos: ${(Number(peso.ouv) / 1024).toFixed(0)} kB para ${peso.nouv} (${(Number(peso.ouv) / Number(peso.nouv)).toFixed(0)} B/linha) · índice dos links ${(Number(peso.links) / 1024).toFixed(0)} kB`)
  }

  // o armário simulado sai (os blocos de outras frentes, depois deste, não o esperam)
  await comoChat(null)
  await bd.exec(`drop schema storage cascade`)
}
