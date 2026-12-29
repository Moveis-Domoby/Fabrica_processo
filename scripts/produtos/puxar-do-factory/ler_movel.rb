# encoding: UTF-8
# SESSAO-93 · O PUXADOR DO FACTORY — a parte em Ruby: lê UM móvel da biblioteca com o código do FACTORY.
#
#   ruby --disable-gems ler_movel.rb "<pedido.json>"
#   pedido = { "plugin": "<pasta do plugin greencam>", "arq": "<arquivo .skp>", "saida": "<arquivo .json da resposta>",
#              "pasta3d": "<pasta onde o FACTORY grava a forma 3D>", "ficha": "<arquivo provisório da ficha da Carga>" }
#
# Roda num processo só para este móvel (o FACTORY avisa: a biblioteca do SketchUp não aguenta dois arquivos no
# mesmo processo) e SEMPRE com a trava de só leitura do FACTORY ligada (LeitorCli.so_leitura.com). Nada aqui
# conserta ou muda o FACTORY: chama o código dele como ele está, do jeito que os exemplos dele chamam
# (Plugins/greencam/visualizador/teste_vis3d.rb e o varre_biblioteca.rb da skill dele):
#   - a lista de peças: Nesting.paineis (uma linha por chapa física, já com o duplado/engrossado do Colado),
#     HcamModel.preencher (furos e rasgos; e é ele que grava a forma 3D) e PcpEtiquetas.poe (a colagem D/E e o par);
#   - a forma 3D: Vis3d.movel, o mesmo arquivo da versão 3 que o QR do FACTORY abre;
#   - o número da peça: o da forma 3D (a posição da peça na varredura do FACTORY, 1, 2, 3...). A lista de peças
#     do FACTORY dá às cópias de um mesmo componente (3 gavetas iguais) o número da PRIMEIRA cópia; aqui cada
#     peça física fica com o SEU número, casando a linha com a peça da varredura pela chapa e, entre cópias, pela
#     ordem — a mesma regra que o FACTORY usa em PcpEtiquetas.casa ("as duas leituras percorrem o modelo na mesma
#     ordem");
#   - os tubos: MetalonCorte.coletar (não estão na forma 3D: ganham os números depois das chapas);
#   - as medidas e o peso: a ficha da Carga do FACTORY (carga/gera_ficha.rb, CargaFicha.gera), gravada num arquivo
#     provisório fora do FACTORY.
# Escreve a resposta inteira no arquivo "saida" (a saída padrão é do FACTORY, que escreve avisos nela).

Encoding.default_external = Encoding::UTF_8
require 'json'

pedido = JSON.parse(File.read(ARGV[0], encoding: 'UTF-8'))
PLUG = pedido['plugin']
require 'stringio'
avisos_io = StringIO.new
$stdout = avisos_io   # os "puts" do FACTORY (avisos) ficam guardados e vão na resposta
t0 = Process.clock_gettime(Process::CLOCK_MONOTONIC)
ms = ->(t) { ((Process.clock_gettime(Process::CLOCK_MONOTONIC) - t) * 1000).round }
res = { ok: false, arq: pedido['arq'] }

def mm(v)
  v.to_f.round(1)
end

begin
  require File.join(PLUG, 'leitor_cli.rb')
  g = PD::GreenCAM
  g::LeitorCli.carrega
  res[:ms_carregar] = ms.call(t0)
  res[:versao_factory] = g::VERSION.to_s
  g::Vis3d.pasta = pedido['pasta3d']
  model = Sketchup.active_model
  raise 'A trava de só leitura do FACTORY não existe nesta versão do leitor.' unless g::LeitorCli.respond_to?(:so_leitura)

  g::LeitorCli.so_leitura.com do
    raise 'A trava de só leitura não ligou.' unless g::LeitorCli.so_leitura.ligada?
    t1 = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    d = model.definitions.load(pedido['arq'])
    inst = model.entities.add_instance(d, Geom::Transformation.new)
    rows = g::Nesting.paineis([inst])
    g::HcamModel.preencher(rows, model)
    g::PcpEtiquetas.poe(rows)

    # a varredura do FACTORY (a mesma de HcamModel.preencher) e o arquivo da forma 3D com os números
    gm = g::GcodeModel
    pieces = []
    trans = []
    gm.send(:scan, model.entities, Geom::Transformation.new, pieces, trans)
    raizes = pieces.map { |p| p[:root] }.uniq
    raise "A varredura achou #{raizes.size} móveis dentro do arquivo (esperava 1)." if raizes.size > 1
    mv = raizes.empty? ? nil : g::Vis3d.movel(pieces, raizes.first)
    raise 'O FACTORY não montou a forma 3D deste móvel.' unless mv && mv[:cod]
    forma_arq = g::Vis3d.arquivo(mv[:cod])
    raise 'O FACTORY não gravou o arquivo da forma 3D.' unless File.file?(forma_arq)
    res[:forma3d_arquivo] = forma_arq
    res[:forma3d_codigo] = mv[:cod]

    # a peça da varredura de cada linha: pela chapa e, entre cópias da mesma chapa, pela ordem
    fila = Hash.new { |h, k| h[k] = [] }
    pieces.each do |pc|
      ch = gm.send(:find_chapa_child_safe, pc[:inst])
      next unless ch
      fila[ch.persistent_id] << { n: mv[:num][pc], ch: ch, pc: pc }
    end
    sem_par = []
    pecas = rows.each_with_index.map do |r, i|
      alvo = r[:chapa_pid] ? fila[r[:chapa_pid]].shift : nil
      sem_par << i + 1 unless alvo
      # os lados da fita pela geometria da chapa: x0/x1 são as bordas que cortam o eixo X (o comprimento delas é a
      # medida Y da chapa); y0/y1, as que cortam o Y. Sem a posição de verdade, o padrão do UpMobb (Nesting e
      # PcpEtiquetas: frente = y0, fundo = y1, esquerda = x0, direita = x1).
      bx = by = nil
      if alvo
        bb = alvo[:ch].definition.bounds
        bx = mm(bb.width.to_f * 25.4)
        by = mm(bb.height.to_f * 25.4)
      end
      geo = r[:fita_geo].is_a?(Hash) ? r[:fita_geo] : {}
      lados = {}
      { borda_f: 'y0', borda_t: 'y1', borda_e: 'x0', borda_d: 'x1' }.each do |k, padrao|
        next unless r[k].to_i == 1
        lado = (geo[k] || geo[k.to_s] || padrao).to_s
        borda = lado.start_with?('x') ? by : bx   # o comprimento da borda
        fita = ((r[:fitas].is_a?(Hash) && (r[:fitas][k] || r[:fitas][k.to_s])) || r[:fita]).to_s
        lados[k] = { lado: lado, borda_mm: borda, fita: fita }
      end
      etq = r[:etq].is_a?(Hash) ? r[:etq] : {}
      {
        n: alvo && alvo[:n],
        n_factory: r[:v3].to_s.split('-')[1].to_i,
        nome: r[:desc].to_s,
        material: r[:material].to_s,
        esp: mm(r[:esp]),
        comprimento: mm(r[:comprimento]),
        largura: mm(r[:largura]),
        chapa_x: bx,
        chapa_y: by,
        veio: !g::Nesting.gira?(r),
        veio_na_largura: g::Nesting.veio_na_largura?(r) ? true : false,
        fitas: lados,
        acab_borda: r[:acab_borda].to_s,
        furos: r[:holes].is_a?(Array) ? r[:holes] : [],
        rasgos: r[:rasgos].is_a?(Array) ? r[:rasgos] : [],
        colagem: etq[:col] ? { tipo: etq[:col].to_s, par: etq[:cp] } : nil,
        colado: r[:colado]
      }
    end
    res[:linhas_sem_peca_no_3d] = sem_par
    res[:pecas_no_3d] = pieces.count { |pc| gm.send(:find_chapa_child_safe, pc[:inst]) }
    res[:pecas] = pecas

    # os tubos de metalon (não entram na forma 3D)
    tubos = begin
      g::MetalonCorte.coletar(model)
    rescue StandardError => e
      res[:erro_tubos] = "#{e.class}: #{e.message}"
      []
    end
    res[:tubos] = tubos.map { |t| { comp: t[:comp], bitola: t[:bitola], acab: t[:acab], origem: t[:origem] } }
    bbm = inst.bounds
    res[:caixa_mm] = [bbm.width, bbm.height, bbm.depth].map { |v| mm(v.to_f * 25.4) }
    res[:ms_ler] = ms.call(t1)

    # a ficha da Carga do FACTORY (medidas do móvel montado e peso), num arquivo provisório fora do FACTORY
    t2 = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    begin
      require File.join(PLUG, 'carga', 'gera_ficha.rb')
      f = CargaFicha.gera(pedido['arq'], pedido['ficha'], 'ficha', 'DOMOBY')
      res[:ficha] = { largura: f[:l], profundidade: f[:p], altura: f[:a], kg: f[:kg], chapas: f[:chapas], tubos: f[:tubos] }
    rescue StandardError, ScriptError => e
      res[:erro_ficha] = "#{e.class}: #{e.message}"[0, 400]
    end
    res[:ms_ficha] = ms.call(t2)
  end
  res[:pastas_nao_criadas] = g::LeitorCli.so_leitura.puladas
  res[:ok] = true
rescue Exception => e # rubocop:disable Lint/RescueException
  raise if e.is_a?(SystemExit)
  res[:erro] = "#{e.class}: #{e.message}".scrub('?')[0, 600]
  res[:onde] = (e.backtrace || []).first(4)
end
res[:ms] = ms.call(t0)
res[:avisos_factory] = avisos_io.string.scrub('?').lines.map(&:strip).reject(&:empty?).uniq.first(40)
File.write(pedido['saida'], JSON.generate(res), encoding: 'UTF-8')
begin
  ::PD::GreenCAM::Fora::Dll.encerra if defined?(::PD::GreenCAM::Fora::Dll)
rescue StandardError, ScriptError
  nil
end
exit(res[:ok] ? 0 : 1)
