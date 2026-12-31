-- ============================================================================
-- SESSAO-75 (rodada 2) · O FILTRO DO MODO ESPIÃO NAS PORTAS DE LEITURA
-- GERADO por scripts/permissoes/espiao-filtro.mjs. NÃO EDITE À MÃO.
-- Só o corpo muda: cada leitura de tabela marcada passa a ver o real e o teste de
-- quem pergunta (nos painéis e contagens, só o real). Assinatura, dono e quem
-- executa ficam como estão. 180 funções.
-- ============================================================================

do $trava$
declare
  v_f record;
  v_hoje text;
begin
  for v_f in select * from (values
    ('plt_privado.fn_anexos_do_card(bigint,boolean,integer)', '7fbc319119f9b13420e0a0eed21e510e', 'cb77904e559599897077ef5706fff9fa'),
    ('plt_privado.fn_automacao_condicao(jsonb,plt_automacao_execucoes)', 'd5d862028dd472654f76069d45787889', '2f4344e39ae4fbd55240751cc102f9f5'),
    ('plt_privado.fn_automacao_texto(text,plt_automacao_execucoes)', '2ea4ae7074ed692b450a0660e87d86c7', '62554f8995c6fe003f6d8fc0e1348962'),
    ('plt_privado.fn_aviso_entrega_alvos(date)', 'a6ace21d8cb37d63b0a9333956aef405', '63dae61317ab958620e23cb7c40508f1'),
    ('plt_privado.fn_aviso_entrega_proxima_rota()', 'bb1700f8f40759293b325094f6ba3fd1', 'f3311e858eebd4bb7a2047cda07ab5f7'),
    ('plt_privado.fn_capas_dos_cards(bigint[])', '3e7e9c365bbe89be96f8622d26de7884', '3c6e7b2880f88591f833ffe6340a4bae'),
    ('plt_privado.fn_card_aceita_capa(bigint)', '1415cbf84726580de8381ee6e2b1eaaa', 'e52c6900e1db688e6b54b25a0a0cb840'),
    ('plt_privado.fn_card_esquecido_proximo()', '91d56e87314ac242f27b40060626ce53', 'fddcdff4e72e6ee759a19edbd060017d'),
    ('plt_privado.fn_card_rotulo(bigint)', 'af7b05a73767957da6b82b8e9d8cc65b', '7928ddf84893bfe0b8fc27830f38aed4'),
    ('plt_privado.fn_chat_administra(bigint,uuid)', '55af5aec8b1b64a29840ed8cb8b8d4eb', 'eb691141411ecf09493e538d08081472'),
    ('plt_privado.fn_chat_avisos_id()', 'f198711f2a4b9f6bf658213d1b604c33', '1162be9fd46af29102b462be139b9bb8'),
    ('plt_privado.fn_chat_figurinha_visivel(bigint,uuid)', 'bbe892f189deeab7ee84ad0a0f7722d9', '1fbcda46accf2e124a918625adde5687'),
    ('plt_privado.fn_chat_figurinhas_orfas(integer)', '6ec8b7320f333ea58de91783f87533e2', '5b3edd017457999f1d41c205405f54b8'),
    ('plt_privado.fn_chat_foto_pode_ler(text)', 'c485df944811890fe38c1f4dc0f8fba0', 'a4b3784847f4e631158502e03b347eb3'),
    ('plt_privado.fn_chat_gravacao_titulo(bigint)', '912df4a27a8b744b86bc7e2927049d93', 'bbb51003742e413d503f572916396529'),
    ('plt_privado.fn_chat_mensagem_json(plt_chat_mensagens,uuid)', '623a86aec733bd8034acfddb1f6e75b5', '6cd901240bedc0675860850f5a5aefd7'),
    ('plt_privado.fn_chat_min_lida(bigint)', 'd58836dda1fa7414e8fed0911c126450', '8dca82a49f01563deb956df788e15daf'),
    ('plt_privado.fn_chat_minhas_conversas()', '0627333598b23b431c56f819837edd4c', 'f5902b70bb0ca1f02fdf2689710b26d7'),
    ('plt_privado.fn_chat_no_publico(bigint,uuid)', '5a63e1d97ae9af566880ca4ddcf78fd9', 'bfb38bdcff70f55047b8ab887e899365'),
    ('plt_privado.fn_chat_obrigatorio(bigint)', 'f4eb89857f89105c929657c5931af607', '984334da6d921bc6b78b5d0cb23ce391'),
    ('plt_privado.fn_chat_participa(bigint)', '2ba59feadb792a2f185b51e2ed7441fd', '67edcff382403c4ef18a544427b02899'),
    ('plt_privado.fn_chat_pode_apagar_arquivo(text)', 'f8a996d7d96456bbf0b8da4e5da9766c', '0933fd3c21310753f415609a1ab5434b'),
    ('plt_privado.fn_chat_pode_editar_dados(bigint,uuid)', 'b74946061e9c35b97b0d60cc6d6bbc7b', '8eca32cdab8ddefc7a3097462358f422'),
    ('plt_privado.fn_chat_pode_entrar_chamada(bigint,uuid)', '85d2755017402bf5babf7fb29746ad1b', '3517d6580d7c9247f04aabe5d18e66c5'),
    ('plt_privado.fn_chat_pode_escrever(bigint,uuid)', 'fb151dacbf8b69c4f5585699eab03653', '5b83980ce281eac5ae63df4d994965d8'),
    ('plt_privado.fn_chat_pode_excluir(bigint,uuid)', 'df3515bc812a3fc099c411a42f047a66', 'ae20182208a1a6d710a45582285b7ee4'),
    ('plt_privado.fn_chat_pode_fixar_mensagem(bigint,uuid)', 'c34420523a104af0b7faca4e7b99d0a2', 'dab95256ae838da59d1e4dc9053c19b5'),
    ('plt_privado.fn_chat_pode_ler_arquivo(text)', '5cd46619cdf7c103529b857b69bd618e', '8e59d3364088857bb75df0782c672e83'),
    ('plt_privado.fn_chat_pode_ligar(bigint,uuid)', '2e2359623e66d0e34178c34975f1412b', '4d76bc6bf72fddd7d24980950609da8f'),
    ('plt_privado.fn_chat_pode_mencionar_todos(bigint,uuid)', '60ee85ace43293d1c7e6f7d1844c5172', 'fdf45aa46307aa5fad6217d766aa5524'),
    ('plt_privado.fn_chat_pode_mexer_evento(bigint,uuid,uuid)', 'ed43176600ace7a5eb3b8c8bc1cfab2b', 'df2e9747387e25236ab9a3480e251085'),
    ('plt_privado.fn_chat_publico_do_aviso(bigint,uuid)', 'f12000ab05ea472cfa8f96a0a9569dc2', '936c972ce06a655b646b054c2a5abfc7'),
    ('plt_privado.fn_chat_resultado_enquete(bigint,integer,uuid)', 'b168158e31af4b922c6429f48ef6fa01', '84971f50f76fafc933c0aac7bfa40b71'),
    ('plt_privado.fn_chat_vazia(bigint)', 'f365aa604d2e93fe5f775ae05ff19500', '11aa4c7f744f8f7f6d9325b80df5bec6'),
    ('plt_privado.fn_entregue(bigint)', '81d7dc49069180f17ab163d03ce1cfef', '0362003bc889889dbecd398c9527d099'),
    ('plt_privado.fn_estoque_contar(bigint)', '0be73d743dac7bd2048b6eb94ec8ea7d', '675157b22fd1ba2ab6554f84a1fe8a94'),
    ('plt_privado.fn_estoque_por_produto()', '60938556aa6cb2de5493d9e12e2011f6', '88fdfea972ecb03c00dfb6ad2d01e8ce'),
    ('plt_privado.fn_evento_estornado(bigint)', 'c12a9923012bf4fbfda55ee21a2d02b5', '4dcb2d67b4c95124a02a49a153b0ef8c'),
    ('plt_privado.fn_executor_pelo_log(bigint)', '4474baad9ce5887068206f43bce8d33d', 'c3de47467cc34197e12776492a0cb00e'),
    ('plt_privado.fn_liberar_peca_avaliar(bigint,integer)', '2f0c58573e211238e7c78d2d1bc2f272', '8c1007723b6681e817f43742fd1f6f20'),
    ('plt_privado.fn_mesma_peca_json(bigint,integer,integer)', '6bf7ddf0940864fc72afe76a497c117e', '53166b36c0712a9c5fb5ada125de959d'),
    ('plt_privado.fn_mesma_peca_vagas(bigint)', 'be116a7cee178843c8c2584428341b62', '02fdc2be31ff19e78ed8fed244ec67b6'),
    ('plt_privado.fn_meu_perfil()', '5cf855201c315639b6d96b198f97f271', '1fa817ad332f5532552baf652ca43a97'),
    ('plt_privado.fn_na_equipe_da_rota(date,bigint,integer)', 'da2e70b2dbbfb4434a99653b3d74d4f0', '63612d99de4a1547373681a005c76f25'),
    ('plt_privado.fn_observacao_das_unidades(bigint[])', 'e57dab5e64e7ea0374c4d06b7e539d90', 'de8e464ad5063724f2fd34d56773daf1'),
    ('plt_privado.fn_parcial_estado(bigint)', '4d80a31dd4f36d86e2e36486eeb56fd5', 'f174bb7244aca90868ac27d4393731c2'),
    ('plt_privado.fn_participantes_do_card(bigint)', '31725562d1aa63243a3c4d60e2e79cab', '0ef4b7ea5c2dd863a70de653873e5c32'),
    ('plt_privado.fn_pausas_execucao(bigint,timestamp with time zone,timestamp with time zone)', '33f2d895a6231efc16dddfd6d0a26a1b', '97b6ff0efa0854552112b5adc093734f'),
    ('plt_privado.fn_pcp_aviso_resumo(bigint)', '663bd0596ff11e1d41abfc91a7a9ca5b', 'd8a65112efb7f66bdc47e364acbdc382'),
    ('plt_privado.fn_pcp_ocultos_linhas(text,integer,timestamp with time zone,bigint,boolean)', '1a6cd8895b6e023539255e7ea7cbb9d2', 'ce1819bb409343e7bb9e40f4925cdac3'),
    ('plt_privado.fn_pcp_pecas_do_pedido(bigint)', 'd923af1ab04359f20b15ae32de14cb28', '2ec8bfdae4f4ce9ec82bf2e76cc8e104'),
    ('plt_privado.fn_pcp_pecas_ocultar(bigint)', '1a58bce258a897cac184c679c4ce15ba', '7404fa1a9d029b2b50cc1a245d49940a'),
    ('plt_privado.fn_pcp_tempo_do_pedido(bigint)', 'd027ec118adb87541d1d1d68a6d91c1c', '0c7256a77a9aacf599d14fae8c7f5c0c'),
    ('plt_privado.fn_pedido_cancelado(bigint)', '424495dc8369ffa9688dcdc0eaaf4290', '5c30b190d4b70be3a73895289feb4d78'),
    ('plt_privado.fn_pedidos_sem_producao()', '41e359af41eda2b8995f182adb7a1663', 'f726f4b4d2ddc42ae4dd6d19129cf8c8'),
    ('plt_privado.fn_quadro_cards(bigint[])', '71f36b2533feb10a2c1832df1b855611', '5d4cafb52190ca71b32309ab1f9c94e2'),
    ('plt_privado.fn_quadro_filtrados(bigint,text)', 'b816c84aa514e9a0af139c6a849eb4bc', '4bed3e9304e0f19539456b3493f164d0'),
    ('plt_privado.fn_quadro_junto(bigint[])', 'f388e1895079898b5930a22569b21491', 'b45a89d8ed923c73935716a432d8f23e'),
    ('plt_privado.fn_quadro_pagina(bigint,bigint,timestamp with time zone,bigint,integer,text,bigint[])', '42050d88907ae35ae4460e865ebeb5c9', 'c5b9d7b1c8cffd7a45335b9a1bb0cd3c'),
    ('plt_privado.fn_quadro_total(bigint,bigint,bigint[])', '6595924e6f16c336fa9ec84003a2518c', '3543d73a5b1f129e11f6cd3ac879d6e5'),
    ('plt_privado.fn_reservados_producao()', '1bd446e6c613622215be1a4326c27f23', '97852d6a4c2992d1bb2e73140119d0c5'),
    ('plt_privado.fn_rota_padrao(date,bigint)', '4f3a3e59758c06c2c23bf1c597b5b3ba', '0884ef8748b5e20996299e8d33114fff'),
    ('plt_privado.fn_rotulo_card_motivos(bigint)', 'edf4e09017c48526ca93862b96789713', 'a683fcd26161e888f5385897fc7fb3a9'),
    ('plt_privado.fn_setores_executados(bigint)', '97773bfad2610391f5ac2b1ead3b034d', 'a83404dda5d8f2d08ab35083d173c687'),
    ('plt_privado.fn_sugestoes_em_producao(bigint,jsonb)', '37077278b7270c5dc215a479a013d905', '6104da7bac242c5b3da9839556280053'),
    ('plt_privado.fn_sugestoes_pagina(text,jsonb,integer,uuid,boolean)', 'cdf70b5c290f47940312c265f7078280', '2f9d80dba67e7cd147f3780ad4961981'),
    ('plt_privado.fn_tempo_lote_do_card(bigint)', '2b24a9837cafe12b191a58e80e9421ca', '034f420905276a9ece297188c3501289'),
    ('plt_privado.fn_tempo_trabalho_da_pessoa(uuid,date,date,integer,boolean,boolean)', '80bf1760d73207fc7805b6402b951d63', '6704e725c89e5d612a37783fcb5ebaf0'),
    ('plt_privado.fn_troca_avaliar(bigint,integer)', '7a5faaac343b6f9ae4ffc8acf00c6a8f', '529b1c8e111a30caead16bc28179f611'),
    ('plt_privado.fn_troca_peca(bigint)', '7caff6cfef053e79fb5267a6020b44fa', '266c840171fef2cf3741896967f5a037'),
    ('plt_privado.fn_unidades_em_aguardo()', '49e0bab5b13d7143e65ab2f330084a89', '57bda58eadf266279bf275aab3fac845'),
    ('plt_privado.fn_unidades_ja_entregues(bigint)', 'bd2d9072cf004586fff139b337691fc3', 'c22329d9989f187a6b92a27b149d803f'),
    ('plt_privado.fn_vagas_pedido(bigint)', '45a990e3b1a3cd4f93e3e36bb0e0d0a6', 'd71552b75cc94e47bd0513c5d0827715'),
    ('plt_privado.fn_vinculo_rotulo(text,bigint)', '588dcfa96ef1c9d4b5f7aaff1adfb7f7', '5b1d132ab2aaa23a35ccf21217922971'),
    ('plt_privado.fn_vinculo_valido(text,bigint)', 'e2349608859f72031b27544e81142459', '7c818f8cefcdd64159ebfdcd7ba39e87'),
    ('plt_privado.fn_volta_pcp_resumo(bigint)', '6d11890629c1b0c3d861c6f74463b747', '23b7dc4caba8efe89f23b7a55edb13ee'),
    ('plt_privado.fn_voltar_pcp_estado(bigint)', 'b7d832c714b3849e48bd278664939275', 'bc55e8c328bd0c2ba126e9929c8dcb1a'),
    ('plt_privado.fn_voltou_producao_resumo(bigint)', '4ccf305d8f5177859312fa81fc6d9eba', '593ecec6087ea5bbb54a077e2050c77f'),
    ('plt_fn_abertura(text,boolean,jsonb)', 'e356bea13c9d11a055332c589531df2e', '617163317b5ce25ad07740a425eb5ffa'),
    ('plt_fn_auditoria(integer,timestamp with time zone,bigint,uuid,text[],timestamp with time zone,timestamp with time zone,text,boolean)', 'c500c0cf6c56e83621c03b27f521142a', 'abb8711cb9ea0b53aa1e724773b6a8ee'),
    ('plt_fn_automacao_execucoes(bigint,integer,bigint)', 'e0f5b44cb42acf72988499e2cb01dc0b', '958bacb57871d0eb9eec8309250f98f3'),
    ('plt_fn_avisos(uuid)', '71713d198c8922b1527a12d6e84685bd', 'c3ab0b90d7a7a9e892a1bfe28facbe84'),
    ('plt_fn_avulsos(text,text,bigint,integer)', '9f05bbb603b33dc2aa8cffea439801dd', '9e0053161147320cc8ded8af6e8d4165'),
    ('plt_fn_busca_cards(text,bigint,integer)', '34a7ff1c6d72cf43b97a9eb17874db6b', '259a1cc95874bed6fa9a278ccd33adf7'),
    ('plt_fn_card_janela(bigint)', '1d99ef9cde8098f040d7b0aa0d836de3', '8c392afe26153cbbf9c7f935de02792e'),
    ('plt_fn_card_mensagem_versoes(bigint)', 'f6fdf7186a3e265d4ea602e4f096b5cd', 'a1ecbdf2558ebcaabed0c9b8512d54cc'),
    ('plt_fn_card_mensagens(bigint,bigint,integer,boolean)', 'fbe1d401c3dbcff9444db71b6ed6026b', 'b2cd8e205223aa186ca44db859d045a3'),
    ('plt_fn_cards_pedido_pcp(integer,integer,text)', 'e5cec815acb782a4b2a88aa4ed0ef791', 'd7abc18626f1fd5f609b217b8deb231b'),
    ('plt_fn_chat_buscar(text,bigint,bigint,integer)', 'e17862f86d7bf025fc7e633a567e1a2d', 'fecbf30db4e26e566f515e09b822af28'),
    ('plt_fn_chat_ciencias(bigint,boolean,text,uuid,integer)', '43bff51aab3bf794f2048d2360f3750e', 'a630dd0c315c7265cc461486d49fa4ce'),
    ('plt_fn_chat_conversas(timestamp with time zone,bigint,integer,bigint)', '69f86d9c960d6ce99fca8c10cde7d316', '36fa51c025951641793b6a19bcc9ff7e'),
    ('plt_fn_chat_conversas_v2(text,text,timestamp with time zone,bigint,integer,bigint)', '8b324b3b0db56c6ef72a557e9df39b00', '8900b97d09f10a2277ad10d7b370a42f'),
    ('plt_fn_chat_dados_conversa(bigint)', 'daafd06553c13574c17fe024b94280df', 'bcea177c59ad52d0b04e3e34991a2630'),
    ('plt_fn_chat_explorar(text,text,text,bigint,integer)', '7085fd902230b02ba55cb15eb9b2a7c2', 'cecb72ed27a78dc08245d5388959a9af'),
    ('plt_fn_chat_favoritas(bigint,integer)', '257134a81b23dd7e2e7eb1ad870588d3', 'd8e9ea403fc871f850df4866830d4f01'),
    ('plt_fn_chat_favoritas_conversa(bigint,bigint,integer)', 'b0853bea89f5babcbae55f13bb815630', 'c1f462ff6db11d269feca06314db7284'),
    ('plt_fn_chat_leitores(bigint,boolean,text,uuid,integer)', '7ee2b00d18445d22280b5256e55880b4', 'ec1f5f9a6b8e35ba5243320c6844b6a7'),
    ('plt_fn_chat_membros(bigint,text,integer,integer)', 'acd5e87d348a7483317e347b41860c30', '4efae86839ec5161de6ba7992aadcbe5'),
    ('plt_fn_chat_membros_v2(bigint,text,smallint,text,uuid,integer)', '3e4daf75909920e5de90c4e6304ffecf', '2285bef51e7739affd553bd453b40bd8'),
    ('plt_fn_chat_mensagens(bigint,bigint,integer)', '6cd642507b3d03777b16232ed2d35cbc', '7a599a2d79f7ca9fd491f976e8db7f00'),
    ('plt_fn_chat_mensagens_v2(bigint,bigint,integer,bigint)', 'e61154999b9517451f8996cc77b91831', '96a883779d4d7e831a653e8a4b79491e'),
    ('plt_fn_chat_midia(bigint,text,bigint,smallint,integer)', '18c65148589b83ac8c41a3f96b084dd0', '379c1ee5ca53a64f325f29dd4347b3d4'),
    ('plt_fn_chat_minhas_chamadas(bigint,integer)', 'd7e8c0ce7f048b6a365ea726ebefbda6', 'fb8e9677cf54e3708a2a5575f84e3694'),
    ('plt_fn_chat_orfaos(integer)', '49d81881dfec6d30714a609e2ce35572', '8728607b4822d41e8a02c7d8dcedd469'),
    ('plt_fn_chat_ouvintes(bigint,text,uuid,integer)', '6c42dac41a44448c0ee442781dfea847', 'ca958daaf4e4f6520e037a4f1fa55bac'),
    ('plt_fn_chat_push_chamada(text,bigint,text)', '6f7b62a2fa746c5bd4bd0cc6c0536daf', '07ea884b792d9441850b95f8f5aae897'),
    ('plt_fn_chat_push_mensagem(text,bigint)', '35ad872f43d6622cd7854160b1858987', 'a38fcb970800c0fe47a558879f91f44c'),
    ('plt_fn_chat_reacoes(bigint,text,text,uuid,integer)', '5ff13d34acad02b2305996b381edd62d', '81016c88fcf088b154187116f7bb4907'),
    ('plt_fn_chat_vazia_dados(bigint)', '981b2bb0027dc30f7320f749baff0f1a', '63fb1ea07d0c28d280220e688f8de122'),
    ('plt_fn_chat_versoes(bigint)', '3dad98553666f96a6c0a4bdb8c9b0051', 'c0b1f6a20675dfa13ec3be14709071a7'),
    ('plt_fn_chat_votos(bigint,smallint,text,uuid,integer)', '0159237b183e730cabf3b326e7b22237', '0904da0aacb445f74ba042606ffcdee6'),
    ('plt_fn_danificados(boolean,text,integer,integer)', '246c1e16da36b89a49491ba6bd3f7525', '614188bf67082b033f5f944feb0569cd'),
    ('plt_fn_dash_agora()', '9a9350fad1ae8b39404c39443aa45c51', '26b8b977f71c17c7c7bbe00c53496e5b'),
    ('plt_fn_dash_danificados_abertos()', 'db0154867d8df746048d5467916fe450', '5e1ebee0c71cb43148ea0481339891f3'),
    ('plt_fn_dash_dia(date)', '6ff31bcf56e03ba31d227d5e4c8e4763', '86aa850ac78fcb3bbdc9e387aa0b4c28'),
    ('plt_fn_dash_estoque()', 'de36ba976fcba9d94cf4bd51eb20c2d7', 'c0d447ace301d2a8b1c159eb1441ac5f'),
    ('plt_fn_dash_execucoes(timestamp with time zone,timestamp with time zone,bigint,uuid,integer,integer)', 'd13b8128e8c0aaff727b84017d858ada', '6d76767eb50548cc52760dccf564f13d'),
    ('plt_fn_dash_fim_de_linha(date)', 'a36295773d4c6f4618e2a07a5f284dff', 'c5a43ebc5265d1afa35b628580ea2679'),
    ('plt_fn_dash_motivos(timestamp with time zone,timestamp with time zone,bigint)', '14a903a03fb9941a6c789cf1de435561', 'a4c32596805d0ef9cff0371f266a9c82'),
    ('plt_fn_dash_motivos_detalhe(text,text,timestamp with time zone,timestamp with time zone,bigint,integer,timestamp with time zone,bigint)', '88a6b78e36e26da7095a9af02e655314', '8656e174504bd9ef2089c449bff0b59d'),
    ('plt_fn_dash_pcp_dia(date)', 'd7ca79a157fd3939bfaba27f9a9c1090', '665b3683039798a488f9a857199f182a'),
    ('plt_fn_dash_producao_hora(date)', '8b7de68920b73f5f4b20318cf07aafed', 'ef99d8c7310c8493a8540fd145426fe6'),
    ('plt_fn_dash_tempos_item(timestamp with time zone,timestamp with time zone)', '9c3fb35c02dd3fd04dfdea04aeb50f22', '25db9553049feff7c55c31a3d26c0092'),
    ('plt_fn_dash_tendencia_semanas(integer)', 'cff0ba26d69dbcadcd1096a7f0b02e51', 'cd467037c669c090410fc9ee4fa69ffc'),
    ('plt_fn_destino_pendentes(bigint)', '5073b75717365a5dc43e9b1702be7b03', '943e0a964f64f15b826d00927005b799'),
    ('plt_fn_devolucao_detalhe(bigint)', 'ef2a5da4b9a24dd9c6266e781de16ac4', 'd9f4d0f85c567ee5990ab6b7847debcb'),
    ('plt_fn_devolucao_realocar_opcoes(bigint)', 'd72bb967c6688cba2e3ed682103d02fe', '19eeee5810e8853a0d16cca35a2006cc'),
    ('plt_fn_devolucoes(bigint,bigint,integer)', 'b92f7c7a086b7cc25301f83267a9b1a6', 'ac23b20a7f6a0460054a76d364daf1c6'),
    ('plt_fn_disparo_pedidos(uuid,uuid)', '96e91a96c5ffe2d32defc3d7fb5c8e13', '0bb2743fd9e0d07d26b904e7c8661762'),
    ('plt_fn_entrega_parcial_abrir(bigint)', 'dfe4df23981b96274e3ba4a7d5d8af68', 'c9e514fe917041a6a08417ae77d1281b'),
    ('plt_fn_entrega_pecas(bigint)', '614b944e8f4fb9f14d7368d22f33bc97', '470e16e1e18e3a28e04642c1b550fa2a'),
    ('plt_fn_entregas_do_dia(date,bigint,integer)', '6b4056d2271e1096c152ecdb7470c56a', '67313ac51a36bf2e6d6a02110b445f44'),
    ('plt_fn_entregas_parciais(text,integer,timestamp with time zone,bigint)', 'c43314825dc5363df0d22ba2e10f1491', '8fa41d3a6be338d04d57432c77e43435'),
    ('plt_fn_estoque(text,integer,integer,bigint,text)', '3114527e60ca34b4d41d1e537d74b4dd', 'b2d50e9076558b76827c3463fa1653c9'),
    ('plt_fn_estoque_personalizadas(bigint,integer)', 'd40e6f7c2e8fbf31d574cc1d266ee370', '445803cd4c75c4758c2cf8f704339179'),
    ('plt_fn_estoque_produtos(text,text,text,integer,integer)', '1b0856fcd29fa6fecc62d201a812a6f9', '9cf8bf689f22c4591890f3af1e664b83'),
    ('plt_fn_expedicao(text,text,integer,integer)', '504f816a19142117a73c0e88dbfb7f3a', '2c915055b6b86036607e41f6ee9b8b3d'),
    ('plt_fn_expedicao_kanban(text,integer,integer)', '0f3362e62ae6ff8d1066efe824809b27', '49269ccfb2c0a13b6fda4308568cfe7d'),
    ('plt_fn_fotos_tiny_pendentes(integer)', '36f3e6aa6e4687a2ea9877f6fa6dcafd', '6a63bed9158c73aa0fe67498c7d02304'),
    ('plt_fn_linha_tempo_card(bigint)', '1c904325a0ecf5fd7db70d54449246ad', 'fdaee53734412442dd2b8d6726425367'),
    ('plt_fn_metas_painel(boolean,integer,integer)', 'bfa54f230ec151ed26802c1871fcd6d2', '9b5b76d633795088162b5981043890f3'),
    ('plt_fn_meu_desempenho(timestamp with time zone,timestamp with time zone)', '0bb018598d9eb0823cb7b860a67255f6', 'cb585223ac366e2ba7a1964b20bfc04e'),
    ('plt_fn_meu_tempo_dias(timestamp with time zone,timestamp with time zone)', '5325b28d00d3cbcded5530c5de4c95f6', '1cbb06a89d0474748803ef98b33980ef'),
    ('plt_fn_meu_tempo_tarefas(timestamp with time zone,timestamp with time zone,integer,integer)', '44a0c920dfbafc3cf4bb9a42ece0fd02', 'c89b8e05c9266b5f37fc1cbe8575ce53'),
    ('plt_fn_meu_trabalho(text,boolean)', '7c7349fcabaf08e686718f6f16bed3e5', '27dedf5f621e9485a8220186c599dd06'),
    ('plt_fn_minhas_execucoes()', '62e4452ab8b640897ed4993a416c6ad0', '4577cca03efc141d641400e7937dfb67'),
    ('plt_fn_paradas_avulsas(date,date)', '28b41e4ea33232195e5b0d160af2690f', '885536c51613a44afedca7663185df5d'),
    ('plt_fn_pcp_aviso(bigint)', '3c9b71409dec3e79019d101507091bb5', '3dc08be982253a0ade9878f68e1d773e'),
    ('plt_fn_pcp_cancelados(text,integer,timestamp with time zone,bigint)', '16ce117eaddbe5649fbf5dd6ffa615a0', '976ae53a0454f4679dec96e344040426'),
    ('plt_fn_pcp_incluir_lista(text,integer,integer)', '68903ecaa26fba958c15e304c0dfa1ec', 'a5d4f52f8c8262a330a08a5f56f99f9b'),
    ('plt_fn_pcp_liberacao(bigint)', '3102ea688c116d42199b8d1a3254843f', 'afd53d239eadd4bf063ce0ed346fdb1c'),
    ('plt_fn_pcp_pedido_detalhe(bigint)', 'cb2977506ac1a0076a5da3a797ef9e8e', '0c3982149926a082e595ba286a327279'),
    ('plt_fn_pcp_quadro(integer,integer,text,text,text)', 'f23eb276ab1d23b1b8c96fbf2f8fb980', '52ef21530590ed4dff07f66f152800ec'),
    ('plt_fn_pcp_saida_previa(bigint)', '07b98da34a13ecd1b682651244af4fc2', 'ae7522754e1949cabbd09a31caa7af2c'),
    ('plt_fn_pcp_todos_pedidos(text,integer,integer)', '5fdf4308650c50d8b8c468da347d5153', 'e589beaaeb8f493facd7876653214377'),
    ('plt_fn_pedido_endereco(bigint)', '85545c95d5c9c678cf30ec2f82576e4b', '2597c3683e840879bf6e86f8ee9a98e3'),
    ('plt_fn_pedido_producao(bigint)', '453f1a283f2223644c6ea576109839c4', '61fdbc13b4915cef84a60ef599c58289'),
    ('plt_fn_pedido_unidades(bigint)', 'f64ca7ae74ae565bc75c59218490313c', '33aeb0c9325a1af8ec03bfcfdaa793b5'),
    ('plt_fn_pedidos_aguardo(text,integer,integer)', '9772c16e6d0565ac009f4c1c7ddedd72', '687be42a551b79609754961d4da4b06f'),
    ('plt_fn_pedidos_cancelados(text,integer,timestamp with time zone,bigint)', 'e428003e4264d87ef18fad6bf8b8ce63', 'd762d0e133b3050fb97e2a7036bc68ce'),
    ('plt_fn_pedidos_kanban(text,boolean,bigint[],integer,integer)', 'cecefdfce31a9fac07ca383ac2872b10', '89c1cfe96ca0809ab4a72b04fa14ae9b'),
    ('plt_fn_pedidos_lista(text,integer,integer,boolean)', '40078d8bf4e1432b1a1bbb78df9db007', '4a571eea669f660bd0476ff8a1e266c6'),
    ('plt_fn_pedidos_pagina(text,integer,integer,boolean)', '55f5acad62a0eaddaaaa05f0a2818dc1', 'fe4fdb5839b3ae72483da09e7105f1a5'),
    ('plt_fn_produtos_reservados(text,integer,integer)', '1e4dd582e3f94b98596724485e316c18', '885848d010dac0fa18a72d9009be79f6'),
    ('plt_fn_programacao_candidatos(text,text,text,text,text,text,integer)', '015e0b94ebeb4a5a09489ea35732d8cc', '5d432dfbccf7804206198ed632f7e6bc'),
    ('plt_fn_programadas(boolean,date,bigint,integer,integer,text)', 'c590ee9a0b5f7f947ca426fb93427153', '44f1c44f9bad616f48aa6bc596b9fe88'),
    ('plt_fn_quadro_setor(bigint,integer,text,text)', 'dc34753893a0428b1a2e49433249aa4a', 'db7cef1e4b938e32a8a40ab544c79a26'),
    ('plt_fn_reposicao_unidades(bigint)', '3b232a406d614c58180521b29f2c46d8', 'bdd1fc1a491be5f3ec9eaf4aed56f4dd'),
    ('plt_fn_reposicoes_resumo(bigint[])', 'c8fd0b35d4332722783fcce9f95432ba', '79f84d3b150e365b77450c7189324d8e'),
    ('plt_fn_rotas(text,text,integer,integer)', '6935748b2117e2e04db054cb6142656a', 'be83d1b215b134c21faee7da93e8c524'),
    ('plt_fn_rotas_calendario(date,date,integer,integer)', 'fc5a45d4e1dcda282340f1a9114fb53c', '236a0da346bb710cef1fd44ce42d1afe'),
    ('plt_fn_rotas_do_dia(date)', '9642949ad4bcdbe8a42674dd32f67f58', '349855a1edcb9308816f423ccd1f3d9e'),
    ('plt_fn_sugestao_detalhe(bigint)', '0c6034f784489c45aa55d6257cc5861e', 'e97bf8dab68705468450e03a81752a72'),
    ('plt_fn_sugestoes_alocacao(bigint)', '86a13c8f03b547ee1a0c99be07302b79', '52a75bb7b17894fdf2a3adf2981da590'),
    ('plt_fn_tempos_conferir(bigint,date,date,uuid,boolean,text,timestamp with time zone,text,bigint,integer)', '7cd379bf40a3df518ea682ab8663f177', 'ef7f9a5255b46982b519a80e76fb7427'),
    ('plt_fn_tempos_dia(bigint,date,date,date,uuid,bigint,boolean,timestamp with time zone,text,bigint,integer)', '6640e8bd7d40d66f097e3a5a46f45a72', '793dca2deb2921a058642f2446bb0b64'),
    ('plt_fn_tempos_modelo_passagens(bigint,bigint,date,date,uuid,boolean,boolean,timestamp with time zone,text,bigint,integer)', 'e1e7285077fcb2d3b78fe80857c0b9cc', '2fb615a32c92d464e2d67bb965474cdb'),
    ('plt_fn_tempos_procurar(bigint,text,boolean)', 'c53fe5fe54d7de9a1f3bebe6754b33e1', 'f987e0f55b438c8a67eb2afd99224cea'),
    ('plt_fn_tiny_estoque_situacao()', '436d23491cd73da5c454e661b87d13ea', '25ad41fb5e0fc8ac56844ea3031a24ed'),
    ('plt_fn_vinculo_buscar(text,text,boolean,integer)', '3a7f373411bb326ee2691329a84b3885', '37668f3244dd7c22a808cd3663aa9a20')
  ) as t (assinatura, antes, depois) loop
    select md5(replace(p.prosrc, chr(13), '')) into v_hoje from pg_proc p where p.oid = to_regprocedure(v_f.assinatura);
    -- (SESSAO-82b: e a versão que uma atualização LIGADA DEPOIS desta recriou, marcada no corpo
    -- "RECRIADA DEPOIS DA TROCA" — A-326; só pesa ao rodar tudo de novo, na bateria)
    if v_hoje is null or (v_hoje not in (v_f.antes, v_f.depois)
        and not exists (select 1 from pg_proc p where p.oid = to_regprocedure(v_f.assinatura)
                         and p.prosrc ~ 'RECRIADA DEPOIS DA TROCA')) then
      raise exception 'A função % mudou depois que esta atualização foi gerada. Rode scripts/permissoes/espiao-filtro.mjs de novo.', v_f.assinatura;
    end if;
  end loop;
end $trava$;

CREATE OR REPLACE FUNCTION plt_privado.fn_anexos_do_card(p_card_id bigint, p_com_removidos boolean, p_limite integer)
 RETURNS TABLE(id bigint, tipo text, caminho text, nome_arquivo text, mime text, tamanho integer, duracao_s integer, enviado_por uuid, enviado_por_nome text, enviado_em timestamp with time zone, removido_em timestamp with time zone, removido_por_nome text, miniatura text, thumbhash text, largura integer, altura integer, pode_tirar boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with eu as materialized (
    select plt_privado.fn_usuario_atual() as id,
           plt_privado.fn_pode('producao.anexo.tirar') as tira,
           plt_privado.fn_alcanca_card(p_card_id) as edita
  )
  select a.id, a.tipo, a.caminho, a.nome_arquivo, a.mime, a.tamanho, a.duracao_s,
         a.enviado_por, u.nome, a.enviado_em, a.removido_em, ur.nome,
         a.miniatura, a.thumbhash, a.largura, a.altura,
         -- a mesma regra de plt_fn_anexo_remover
         a.removido_em is null and eu.tira and (eu.edita or coalesce(a.enviado_por = eu.id, false))
    from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) a
    cross join eu
    left join public.plt_usuarios u on u.id = a.enviado_por
    left join public.plt_usuarios ur on ur.id = a.removido_por
   where a.card_id = p_card_id and (a.removido_em is null or p_com_removidos)
   order by a.enviado_em desc, a.id desc
   limit p_limite;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_automacao_condicao(p_passo jsonb, p_exec plt_automacao_execucoes)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card   public.plt_cards%rowtype;
  v_cond   text := p_passo ->> 'condicao';
  v_ok     boolean := false;
  v_nome   text;
  v_valor  jsonb;
  v_campo  public.plt_campos%rowtype;
  v_pedido bigint := p_exec.pedido_id;
  v_sit    text;
begin
  if p_exec.card_id is not null then
    select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_exec.card_id;
    v_pedido := coalesce(v_pedido, v_card.pedido_id);
  end if;

  if v_cond in ('tem_etiqueta', 'nao_tem_etiqueta') then
    select nome into v_nome from public.plt_etiquetas where id = (p_passo ->> 'etiqueta_id')::bigint;
    v_ok := coalesce((p_passo ->> 'etiqueta_id')::bigint = any (v_card.etiquetas), false);
    if v_cond = 'nao_tem_etiqueta' then v_ok := not v_ok; end if;
    return jsonb_build_object('ok', v_ok, 'frase',
      case when v_cond = 'tem_etiqueta' then 'tem a etiqueta "' else 'não tem a etiqueta "' end || coalesce(v_nome, '?') || '"');
  elsif v_cond in ('campo_igual', 'campo_vazio', 'campo_preenchido') then
    select * into v_campo from public.plt_campos where id = (p_passo ->> 'campo_id')::bigint;
    if v_card.id is not null and v_card.tipo <> 'pedido' then
      select valor into v_valor from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) plt_campos_valores where campo_id = v_campo.id and card_id = v_card.id;
    elsif v_pedido is not null then
      select valor into v_valor from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) plt_campos_valores where campo_id = v_campo.id and pedido_id = v_pedido;
    end if;
    if v_cond = 'campo_vazio' then
      v_ok := v_valor is null;
      return jsonb_build_object('ok', v_ok, 'frase', '"' || v_campo.nome || '" está vazio');
    elsif v_cond = 'campo_preenchido' then
      v_ok := v_valor is not null;
      return jsonb_build_object('ok', v_ok, 'frase', '"' || v_campo.nome || '" está preenchido');
    end if;
    v_ok := v_valor is not null and v_valor = plt_privado.fn_campo_valor_normalizado(v_campo, p_passo -> 'valor');
    return jsonb_build_object('ok', v_ok, 'frase', '"' || v_campo.nome || '" = ' || (p_passo -> 'valor')::text);
  elsif v_cond = 'no_setor' then
    select nome into v_nome from public.plt_setores where id = (p_passo ->> 'setor_id')::bigint;
    v_ok := v_card.id is not null and v_card.setor_atual_id = (p_passo ->> 'setor_id')::bigint
            and (nullif(p_passo ->> 'etapa_id', '') is null or v_card.etapa_atual_id = (p_passo ->> 'etapa_id')::bigint);
    return jsonb_build_object('ok', v_ok, 'frase', 'está em ' || coalesce(v_nome, '?'));
  elsif v_cond = 'situacao_pedido' then
    if v_pedido is not null then
      select plt_privado.fn_situacao_normalizada(p.situacao) into v_sit from public.pedidos p where p.id = v_pedido;
    end if;
    v_ok := v_sit is not null and (p_passo -> 'valores') ? v_sit;
    return jsonb_build_object('ok', v_ok, 'frase', 'situação do pedido é ' || coalesce(v_sit, '(sem pedido)'));
  elsif v_cond = 'tipo_card' then
    v_ok := v_card.id is not null and (p_passo -> 'valores') ? v_card.tipo;
    return jsonb_build_object('ok', v_ok, 'frase', 'o card é ' || coalesce(v_card.tipo, '(nenhum)'));
  end if;
  return jsonb_build_object('ok', false, 'frase', 'condição desconhecida');
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_automacao_texto(p_modelo text, p_exec plt_automacao_execucoes)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card     public.plt_cards%rowtype;
  v_pedido   bigint := p_exec.pedido_id;
  v_numero   text := '';
  v_situacao text := '';
  v_produto  text := '';
  v_setor    text := '';
  v_etapa    text := '';
begin
  if p_exec.card_id is not null then
    select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_exec.card_id;
    v_pedido := coalesce(v_pedido, v_card.pedido_id);
    v_produto := coalesce(v_card.item_descricao, '');
    select coalesce(s.nome, '') into v_setor from public.plt_setores s where s.id = v_card.setor_atual_id;
    select coalesce(e.nome, '') into v_etapa from public.plt_etapas e where e.id = v_card.etapa_atual_id;
  end if;
  if v_pedido is not null then
    select coalesce(p.numero::text, ''), coalesce(p.situacao, '') into v_numero, v_situacao
      from public.pedidos p where p.id = v_pedido;
  end if;
  if v_produto = '' and v_numero <> '' then
    v_produto := 'Pedido ' || v_numero;
  end if;
  return replace(replace(replace(replace(replace(replace(coalesce(p_modelo, ''),
           '{pedido}', coalesce(v_numero, '')),
           '{produto}', coalesce(v_produto, '')),
           '{setor}', coalesce(v_setor, '')),
           '{etapa}', coalesce(v_etapa, '')),
           '{automacao}', coalesce(p_exec.automacao_nome, '')),
           '{situacao}', coalesce(v_situacao, ''));
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_aviso_entrega_alvos(p_dia date)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, celular text, chave text, caminhao_id bigint, caminhao_nome text, rota integer, ordem integer, nao_avisar boolean, endereco_curto text, inicio time without time zone, fim time without time zone, sai_as time without time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select v.card_id, v.pedido_id, v.numero, coalesce(nullif(btrim(c.nome), ''), ''),
         cel.celular, plt_privado.fn_celular_chave(cel.celular),
         v.caminhao_id, cam.nome, v.rota, v.ordem, pr.nao_avisar,
         nullif(btrim(concat_ws(', ', nullif(btrim(ee.endereco), ''), nullif(btrim(ee.numero), ''))
                      || coalesce(' · ' || nullif(btrim(ee.bairro), ''), '')), ''),
         j.inicio, j.fim, rs.sai_as
    from plt_privado.vw_pedidos_para_rota v
    join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.card_id = v.card_id
    left join public.clientes c on c.id = v.cliente_id
    left join public.plt_caminhoes cam on cam.id = v.caminhao_id
    left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = v.pedido_id
    left join public.plt_rotas_saida rs
           on rs.data_entrega = p_dia and rs.caminhao_id = v.caminhao_id and rs.rota = v.rota
   cross join lateral (select coalesce(plt_privado.fn_celular_valido(c.raw ->> 'celular'),
                                       plt_privado.fn_celular_valido(c.fone)) as celular) cel
   cross join lateral plt_privado.fn_aviso_janela(v.rota, rs.sai_as) j
   where v.programacao_data = p_dia;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_aviso_entrega_proxima_rota()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_amanha date := (now() at time zone 'America/Fortaleza')::date + 1;
  v_dia    date;
  v_saida  jsonb;
begin
  select min(pr.data_entrega) into v_dia from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr where pr.data_entrega >= v_amanha;
  if v_dia is null then
    return null;
  end if;
  select jsonb_build_object(
           'dia', v_dia,
           'amanha', v_dia = v_amanha,
           'pedidos', count(*),
           'clientes', count(distinct a.chave) filter (where a.chave is not null and not a.nao_avisar),
           'sem_celular', count(*) filter (where a.chave is null and not a.nao_avisar),
           'nao_avisar', count(*) filter (where a.nao_avisar),
           'exemplo', (select jsonb_build_object('numero', e.numero, 'cliente_nome', e.cliente_nome,
                                                 'telefone', e.celular, 'endereco_curto', e.endereco_curto,
                                                 'rota', e.rota, 'janela_inicio', to_char(e.inicio, 'HH24:MI'),
                                                 'janela_fim', to_char(e.fim, 'HH24:MI'))
                         from plt_privado.fn_aviso_entrega_alvos(v_dia) e
                        order by e.caminhao_nome, e.caminhao_id, e.rota, e.ordem nulls last, e.numero
                        limit 1))
    into v_saida
    from plt_privado.fn_aviso_entrega_alvos(v_dia) a;
  return v_saida;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_capas_dos_cards(p_ids bigint[])
 RETURNS TABLE(card_id bigint, capa jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select c.id,
         jsonb_build_object(
           'anexo_id', a.id,
           'previa', case when a.previa = 'audio' then 'arquivo' else a.previa end,
           'caminho', coalesce(a.miniatura, case when a.previa = 'imagem' then a.caminho end),
           'nome', a.nome_arquivo, 'mime', a.mime,
           'thumbhash', a.thumbhash, 'largura', a.largura, 'altura', a.altura)
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
    join public.plt_setores s on s.id = c.setor_atual_id and s.papel_no_fluxo <> 'entrada'
    cross join lateral (
      select x.id, x.caminho, x.miniatura, x.nome_arquivo, x.mime, x.thumbhash, x.largura, x.altura,
             plt_privado.fn_previa_do_anexo(x.mime) as previa
        from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) x
       where x.card_id = c.id and x.removido_em is null
         and x.tipo <> 'audio' and x.mime not like 'audio/%'
       order by (x.id is not distinct from c.capa_anexo_id) desc, x.enviado_em, x.id
       limit 1
    ) a
   where c.id = any (p_ids) and c.tipo <> 'pedido' and c.capa_tirada_em is null;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_card_aceita_capa(p_card_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      join public.plt_setores s on s.id = c.setor_atual_id
     where c.id = p_card_id and c.tipo <> 'pedido' and s.papel_no_fluxo <> 'entrada');
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_card_esquecido_proximo()
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select least(
    (select min(c.esquecido_vence_em) from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      where c.esquecido_vence_em is not null and c.esquecido_aviso_em is null),
    (select min(c.esquecido_aviso_em + make_interval(mins => (plt_privado.fn_tempo_regra(c.setor_atual_id)).sem_resposta_min))
       from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.esquecido_aviso_em is not null),
    (select min(c.corte_em) from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.corte_em is not null));
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_card_rotulo(p_card_id bigint)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case
           when c.tipo = 'avulso' then c.titulo
           when c.tipo = 'pedido' then 'Pedido ' || coalesce(p.numero::text, '')
           when c.tipo = 'reposicao' then 'Reposição · ' || coalesce(c.item_descricao, 'produto')
           else coalesce(c.item_descricao, 'Peça')
                || coalesce(' (' || c.indice_unidade || '/' || c.total_unidades || ')', '')
                || coalesce(' · Pedido ' || p.numero, '')
         end
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c left join public.pedidos p on p.id = c.pedido_id
   where c.id = p_card_id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_administra(p_conversa_id bigint, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
      join (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c on c.id = p.conversa_id and c.tipo in ('canal', 'avisos')
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where p.conversa_id = p_conversa_id
       and p.usuario_id = p_usuario
       and p.saiu_em is null
       and (p.papel = 'administrador' or plt_privado.fn_usuario_pode(u.id, 'chat.grupos.administrar'))
  );
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_avisos_id()
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select c.id from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.tipo = 'avisos' order by c.id limit 1;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_figurinha_visivel(p_figurinha_id bigint, p_eu uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p_eu is not null and (
       exists (select 1 from public.plt_chat_figurinhas f
                where f.id = p_figurinha_id and f.criada_por = p_eu)
    or exists (select 1 from public.plt_chat_minhas_figurinhas m
                where m.usuario_id = p_eu and m.figurinha_id = p_figurinha_id)
    or exists (select 1 from public.plt_chat_figurinha_pacote_itens i
                 join public.plt_chat_figurinha_pacotes p on p.id = i.pacote_id
                where i.figurinha_id = p_figurinha_id and (p.dono_id is null or p.dono_id = p_eu))
    or exists (select 1 from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) x
                 join (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) pa
                   on pa.conversa_id = x.conversa_id and pa.usuario_id = p_eu
                where x.tipo = 'figurinha' and (x.dados ->> 'figurinha_id')::bigint = p_figurinha_id)
    or coalesce(current_setting('plt.figurinha_importada', true), '') = p_figurinha_id::text);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_figurinhas_orfas(p_limite integer)
 RETURNS SETOF bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select f.id
    from public.plt_chat_figurinhas f
   where f.criada_em < now() - interval '1 day'
     and not exists (select 1 from public.plt_chat_minhas_figurinhas m where m.figurinha_id = f.id)
     and not exists (select 1 from public.plt_chat_figurinha_pacote_itens i where i.figurinha_id = f.id)
     and not exists (select 1 from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) x
                      where x.tipo = 'figurinha' and (x.dados ->> 'figurinha_id')::bigint = f.id)
   order by f.id
   limit greatest(coalesce(p_limite, 100), 1);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_foto_pode_ler(p_nome text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p_nome ~ '^[0-9]{1,18}/grupo/'
     and plt_privado.fn_usuario_atual() is not null
     and (plt_privado.fn_chat_participa(split_part(p_nome, '/', 1)::bigint)
          or exists (select 1 from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
                      where c.id = split_part(p_nome, '/', 1)::bigint
                        and c.tipo = 'canal' and c.visibilidade = 'aberto' and c.arquivada_em is null));
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_gravacao_titulo(p_conversa_id bigint)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when c.tipo = 'particular'
              then (select string_agg(u.nome, ' e ' order by u.nome)
                      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
                      join public.plt_usuarios u on u.id = p.usuario_id
                     where p.conversa_id = c.id)
              else coalesce(c.nome, 'Conversa') end
    from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_mensagem_json(p_msg plt_chat_mensagens, p_eu uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'id', p_msg.id, 'conversa_id', p_msg.conversa_id, 'autor_id', p_msg.autor_id,
    'autor_nome', coalesce(u.nome, 'Sistema'), 'autor_foto', u.foto_caminho,
    'tipo', p_msg.tipo,
    'texto', case when p_msg.apagada_em is null then p_msg.texto end,
    'dados', case when p_msg.apagada_em is null then p_msg.dados end,
    'criada_em', p_msg.criada_em, 'card_id', p_msg.card_id,
    'editada_em', p_msg.editada_em, 'apagada_em', p_msg.apagada_em,
    'editada_vezes', (select count(*)::int from (select * from public.plt_chat_versoes where (plt_chat_versoes.espiao is null or plt_chat_versoes.espiao = plt_privado.fn_espiao_atual())) v where v.mensagem_id = p_msg.id),
    'encaminhada', p_msg.encaminhada,
    'cliente_id', case when p_msg.autor_id = p_eu then p_msg.cliente_id end,
    'resposta', (
      select jsonb_build_object(
               'id', r.id, 'autor_id', r.autor_id, 'autor_nome', coalesce(ru.nome, 'Sistema'),
               'tipo', r.tipo,
               'texto', case when r.apagada_em is null then left(r.texto, 120) end,
               'previa_dados', case when r.apagada_em is null then plt_privado.fn_chat_previa_dados(r.tipo, r.dados) end,
               'apagada', r.apagada_em is not null)
        from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) r
        left join public.plt_usuarios ru on ru.id = r.autor_id
       where r.id = p_msg.resposta_a),
    'reacoes', coalesce((
      select jsonb_agg(jsonb_build_object('emoji', g.emoji, 'qtd', g.qtd, 'minha', g.minha)
                       order by g.qtd desc, g.primeira)
        from (select x.emoji, count(*)::int as qtd, bool_or(x.usuario_id = p_eu) as minha,
                     min(x.criada_em) as primeira
                from (select * from public.plt_chat_reacoes where (plt_chat_reacoes.espiao is null or plt_chat_reacoes.espiao = plt_privado.fn_espiao_atual())) x
               where x.mensagem_id = p_msg.id
               group by x.emoji) g), '[]'::jsonb),
    'favorita', exists (select 1 from (select * from public.plt_chat_favoritas where (plt_chat_favoritas.espiao is null or plt_chat_favoritas.espiao = plt_privado.fn_espiao_atual())) f
                         where f.usuario_id = p_eu and f.mensagem_id = p_msg.id))
    from (select 1) um
    left join public.plt_usuarios u on u.id = p_msg.autor_id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_min_lida(p_conversa_id bigint)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(min(p.ultima_lida_id), 0)
    from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
   where p.conversa_id = p_conversa_id
     and p.saiu_em is null;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_minhas_conversas()
 RETURNS SETOF bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p.conversa_id
    from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
   where p.usuario_id = plt_privado.fn_usuario_atual()
     and p.saiu_em is null;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_no_publico(p_conversa_id bigint, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1
      from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
      join public.plt_usuarios u on u.id = p_usuario and u.ativo
     where c.id = p_conversa_id and c.tipo = 'avisos'
       and (c.publico_setores is null
            or exists (select 1 from public.plt_usuario_setores us
                        where us.usuario_id = p_usuario and us.setor_id = any (c.publico_setores))));
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_obrigatorio(p_conversa_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((
    select c.tipo = 'avisos' and (c.obrigatorio or c.id = plt_privado.fn_chat_avisos_id())
      from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id), false);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_participa(p_conversa_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
     where p.conversa_id = p_conversa_id
       and p.usuario_id = plt_privado.fn_usuario_atual()
       and p.saiu_em is null
  ) or coalesce(current_setting('plt.chat_vazia_leitura', true), '') = p_conversa_id::text;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_apagar_arquivo(p_caminho text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  return v_eu is not null
     and plt_privado.fn_chat_caminho_valido(p_caminho)
     and split_part(p_caminho, '/', 2) = v_eu::text
     and not exists (select 1 from (select * from public.plt_chat_arquivos where (plt_chat_arquivos.espiao is null or plt_chat_arquivos.espiao = plt_privado.fn_espiao_atual())) a where a.caminho = p_caminho);
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_editar_dados(p_conversa_id bigint, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1
      from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
      join (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p on p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where c.id = p_conversa_id
       and c.tipo in ('canal', 'avisos')
       and (p.papel = 'administrador' or plt_privado.fn_usuario_pode(u.id, 'chat.grupos.administrar')
            or (c.tipo = 'canal' and not c.so_admins_editam))
  );
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_entrar_chamada(p_conversa_id bigint, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((select k.chamadas_ligadas from public.plt_chat_config k where k.id = 1), false)
     and exists (
       select 1
         from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
         join (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p on p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null
         join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
        where c.id = p_conversa_id
          and plt_privado.fn_chat_chamada_permitida(c.tipo)
          and case when c.tipo = 'particular' then not u.conta_tablet and not exists (
                     select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) o
                       join public.plt_usuarios ou on ou.id = o.usuario_id
                      where o.conversa_id = c.id and o.usuario_id <> p_usuario and ou.conta_tablet)
                   else c.chamadas <> 'desligadas'
              end);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_escrever(p_conversa_id bigint, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
      join (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c on c.id = p.conversa_id
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where p.conversa_id = p_conversa_id
       and plt_privado.fn_usuario_pode(p_usuario, 'chat.conversar')
       and p.usuario_id = p_usuario
       and p.saiu_em is null
       and case c.tipo
             when 'avisos' then p.papel in ('escritor', 'administrador') or plt_privado.fn_usuario_pode(u.id, 'chat.grupos.administrar')
             when 'particular' then exists (
               select 1
                 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) o
                 join public.plt_usuarios ou on ou.id = o.usuario_id and ou.ativo
                where o.conversa_id = c.id and o.usuario_id <> p_usuario and o.saiu_em is null)
             else not c.so_admins_enviam or p.papel = 'administrador' or plt_privado.fn_usuario_pode(u.id, 'chat.grupos.administrar')
           end
  );
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_excluir(p_conversa_id bigint, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((
    select c.tipo in ('canal', 'avisos')
           and c.criada_por = p_usuario
           and c.arquivada_em is null
           and not plt_privado.fn_chat_obrigatorio(c.id)
           and exists (select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
                        where p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null)
      from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id), false);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_fixar_mensagem(p_conversa_id bigint, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select plt_privado.fn_usuario_pode(p_usuario, 'chat.mensagem.fixar') and case c.tipo
           when 'particular' then exists (
             select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
              where p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null)
           when 'avisos' then plt_privado.fn_chat_pode_escrever(c.id, p_usuario)
           else plt_privado.fn_chat_pode_editar_dados(c.id, p_usuario)
         end
    from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
   where c.id = p_conversa_id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_ler_arquivo(p_caminho text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_chat_caminho_valido(p_caminho) then
    return false;
  end if;
  if split_part(p_caminho, '/', 2) = v_eu::text
     and plt_privado.fn_chat_participa(split_part(p_caminho, '/', 1)::bigint) then
    return true;
  end if;
  if exists (
    select 1
      from (select * from public.plt_chat_arquivos where (plt_chat_arquivos.espiao is null or plt_chat_arquivos.espiao = plt_privado.fn_espiao_atual())) a
      join (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
        on p.conversa_id = a.conversa_id and p.usuario_id = v_eu and p.saiu_em is null
     where a.caminho = p_caminho) then
    return true;
  end if;
  -- SESSAO-71: o super admin lê (só lê) os arquivos de um grupo VAZIO
  return plt_privado.fn_pode('chat.grupos_excluidos.ver')
     and exists (select 1 from (select * from public.plt_chat_arquivos where (plt_chat_arquivos.espiao is null or plt_chat_arquivos.espiao = plt_privado.fn_espiao_atual())) a
                  where a.caminho = p_caminho and plt_privado.fn_chat_vazia(a.conversa_id));
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_ligar(p_conversa_id bigint, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((select k.chamadas_ligadas from public.plt_chat_config k where k.id = 1), false)
     and plt_privado.fn_usuario_pode(p_usuario, 'chat.ligar')
     and exists (
       select 1
         from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
         join (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p on p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null
         join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
        where c.id = p_conversa_id
          and plt_privado.fn_chat_chamada_permitida(c.tipo)
          and case when c.tipo = 'particular' then exists (
                     select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) o
                       join public.plt_usuarios ou on ou.id = o.usuario_id and ou.ativo and not ou.conta_tablet
                      where o.conversa_id = c.id and o.usuario_id <> p_usuario and o.saiu_em is null)
                   else c.chamadas = 'todos'
                        or (c.chamadas = 'admins' and plt_privado.fn_chat_administra(c.id, p_usuario))
              end);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_mencionar_todos(p_conversa_id bigint, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select plt_privado.fn_usuario_pode(p_usuario, 'chat.mencionar_todos') and case c.tipo
           when 'canal' then plt_privado.fn_chat_pode_escrever(c.id, p_usuario)
                             and ((select count(*) from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
                                    where x.conversa_id = c.id and x.saiu_em is null) <= 10
                                  or plt_privado.fn_chat_administra(c.id, p_usuario))
           when 'avisos' then plt_privado.fn_chat_pode_escrever(c.id, p_usuario)
           else false
         end
    from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
   where c.id = p_conversa_id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_pode_mexer_evento(p_conversa_id bigint, p_autor uuid, p_eu uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p_eu is not null and (
    p_autor = p_eu
    or exists (select 1 from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
                where c.id = p_conversa_id and c.tipo <> 'particular'
                  and plt_privado.fn_chat_administra(c.id, p_eu)));
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_publico_do_aviso(p_conversa_id bigint, p_autor uuid)
 RETURNS TABLE(usuario_id uuid, nome text, foto_caminho text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select u.id, u.nome, u.foto_caminho
    from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
   where p.conversa_id = p_conversa_id and p.saiu_em is null
     and p.usuario_id is distinct from p_autor;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_resultado_enquete(p_mensagem_id bigint, p_qtd integer, p_eu uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'contagem', coalesce((
      select jsonb_agg(coalesce(c.n, 0) order by o.i)
        from generate_series(0, greatest(coalesce(p_qtd, 0), 1) - 1) as o(i)
        left join (select v.opcao, count(*)::int as n from (select * from public.plt_chat_votos where (plt_chat_votos.espiao is null or plt_chat_votos.espiao = plt_privado.fn_espiao_atual())) v
                    where v.mensagem_id = p_mensagem_id group by v.opcao) c on c.opcao = o.i), '[]'::jsonb),
    'votantes', (select count(distinct v.usuario_id)::int from (select * from public.plt_chat_votos where (plt_chat_votos.espiao is null or plt_chat_votos.espiao = plt_privado.fn_espiao_atual())) v where v.mensagem_id = p_mensagem_id),
    'minhas', coalesce((select jsonb_agg(v.opcao order by v.opcao) from (select * from public.plt_chat_votos where (plt_chat_votos.espiao is null or plt_chat_votos.espiao = plt_privado.fn_espiao_atual())) v
                         where v.mensagem_id = p_mensagem_id and v.usuario_id = p_eu), '[]'::jsonb));
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_vazia(p_conversa_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((
    select c.tipo in ('canal', 'avisos')
           and c.id is distinct from plt_privado.fn_chat_avisos_id()
           and not exists (select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
                            where x.conversa_id = c.id and (x.saiu_em is null or x.excluida_na_lista))
      from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id), false);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_entregue(p_card_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((select c.entrega_evento_id is not null from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_card_id), false);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_estoque_contar(p_produto bigint)
 RETURNS TABLE(livres integer, reservadas_estoque integer, prontas_pedido integer, producao_sem_dono integer, producao_de_pedido integer, em_devolucao integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with dono as (
    select pr.codigo
      from public.produtos pr
     where pr.tiny_id = p_produto
       and pr.codigo is not null
       and pr.tiny_id = (select min(p2.tiny_id) from public.produtos p2
                          where p2.codigo = pr.codigo and p2.situacao = 'A')
  ),
  pecas as (
    select c.pedido_id, c.reservada_pedido_id, c.concluido_em, c.arquivado_em, c.setor_atual_id,
           c.cancelada_em, c.destino_pendente_em   -- SESSAO-48
      from (select * from public.plt_cards where plt_cards.espiao is null) c
     where c.tipo = 'unidade' and c.arquivado_em is null and c.pedido_id is null
       and c.produto_tiny_id = p_produto
       and not plt_privado.fn_eh_personalizado(c.item_descricao)
    union all
    select c.pedido_id, c.reservada_pedido_id, c.concluido_em, c.arquivado_em, c.setor_atual_id,
           c.cancelada_em, c.destino_pendente_em   -- SESSAO-48
      from (select * from public.plt_cards where plt_cards.espiao is null) c, dono d
     where c.tipo = 'unidade' and c.arquivado_em is null and c.pedido_id is not null
       and c.item_codigo = d.codigo
       and not plt_privado.fn_eh_personalizado(c.item_descricao)
  ),
  cat as (
    select plt_privado.fn_estoque_categoria(p.pedido_id, p.reservada_pedido_id, p.concluido_em,
                                            p.arquivado_em, s.codigo, s.papel_no_fluxo,
                                            p.cancelada_em, p.destino_pendente_em) as categoria
      from pecas p left join public.plt_setores s on s.id = p.setor_atual_id
  )
  select count(*) filter (where categoria = 'livre')::int,
         count(*) filter (where categoria = 'reservada_estoque')::int,
         count(*) filter (where categoria = 'pronta_pedido')::int,
         count(*) filter (where categoria = 'producao_sem_dono')::int,
         count(*) filter (where categoria = 'producao_de_pedido')::int,
         count(*) filter (where categoria = 'devolucao')::int
    from cat;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_estoque_por_produto()
 RETURNS TABLE(tiny_id bigint, codigo text, descricao text, classe text, unidade text, situacao text, minimo numeric, saldo_tiny numeric, reservado_tiny numeric, lido_em timestamp with time zone, origem_leitura text, evento_leitura_id bigint, reservas_loja numeric, disponivel numeric, prontos_reservados integer, prontos_livres integer, reposicao_card_id bigint, reposicao_estado text, reposicao_quantidade integer, reposicao_liberadas integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with cfg as (
    select plt_privado.fn_estoque_top_x() as top_x
  ),
  reservas as (
    select r.tiny_id, r.quantidade from plt_privado.fn_estoque_reservas_loja() r where r.tiny_id is not null
  ),
  reposicao as (
    select distinct on (rc.produto_tiny_id)
           rc.produto_tiny_id as tiny_id,
           rc.id              as card_id,
           rc.total_unidades  as quantidade,
           u.liberadas,
           case
             when u.em_producao > 0                then 'em_producao'
             when rc.arquivado_em is not null      then 'arquivada'
             when rc.liberado_completo_em is null  then 'no_pcp'
             else 'concluida'
           end                as estado
      from (select * from public.plt_cards where plt_cards.espiao is null) rc
      left join lateral (
        select count(*)::int as liberadas,
               count(*) filter (where cu.arquivado_em is null and cu.concluido_em is null)::int as em_producao
          from (select * from public.plt_cards where plt_cards.espiao is null) cu
         where cu.card_pai_id = rc.id and cu.tipo = 'unidade'
      ) u on true
     where rc.tipo = 'reposicao'
     order by rc.produto_tiny_id, rc.id desc
  )
  select pr.tiny_id,
         pr.codigo,
         pr.descricao,
         pr.classe,
         pr.unidade,
         pr.situacao,
         -- D-83: móvel = mínimo da plataforma, só no Top X; insumo/peça = plataforma, senão o do Tiny (D-138: o tipo é o de plt — móvel, insumo ou peça).
         case when pr.tipo_estoque_efetivo = 'movel'
              then case when n.posicao is not null and n.posicao <= cfg.top_x then pr.minimo_plataforma end
              else coalesce(pr.minimo_plataforma, pr.estoque_minimo) end      as minimo,
         n.saldo_tiny,
         n.reservado_tiny,
         n.lido_em,
         n.origem_leitura,
         n.evento_leitura_id,
         coalesce(r.quantidade, 0)                                           as reservas_loja,
         case when pr.tipo_estoque_efetivo = 'movel'
              then coalesce(n.livres, 0)::numeric
              when n.saldo_tiny is not null
              then n.saldo_tiny - coalesce(r.quantidade, 0) end               as disponivel,
         -- D-118: reservados em venda = prontas de pedido (aguardo + ROTAS até a
         -- entrega) + as peças do estoque reservadas pela venda.
         coalesce(n.prontas_pedido, 0) + coalesce(n.reservadas_estoque, 0)   as prontos_reservados,
         coalesce(n.livres, 0)                                               as prontos_livres,
         rp.card_id,
         rp.estado,
         rp.quantidade,
         rp.liberadas
    from public.produtos pr
    cross join cfg
    left join public.plt_estoque_numeros n on n.produto_tiny_id = pr.tiny_id
    left join reservas  r  on r.tiny_id  = pr.tiny_id
    left join reposicao rp on rp.tiny_id = pr.tiny_id
   -- migration 107 (D-148): o produto apagado no Tiny não está no estoque
   where not exists (select 1 from public.plt_produtos_excluidos_tiny xp where xp.tiny_id = pr.tiny_id);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_evento_estornado(p_evento_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) x
     where x.tipo = 'estorno' and x.evento_referencia_id = p_evento_id
  );
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_executor_pelo_log(p_card_id bigint)
 RETURNS uuid
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with ultima_chegada as (
    select p.ocorrido_em, p.id
      from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) p
     where p.card_id = p_card_id
       and p.tipo in ('card_criado', 'movimentacao_setor', 'movimentacao_etapa')
     order by p.ocorrido_em desc, p.id desc
     limit 1
  )
  select i.usuario_id
    from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) i
    cross join ultima_chegada uc
   where i.card_id = p_card_id
     and i.tipo = 'execucao_iniciada'
     and (i.ocorrido_em, i.id) > (uc.ocorrido_em, uc.id)
     and not plt_privado.fn_evento_estornado(i.id)
     and not exists (
       -- uma finalização válida DEPOIS deste início encerra a execução
       select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) f
        where f.card_id = p_card_id
          and f.tipo = 'execucao_finalizada'
          and (f.ocorrido_em, f.id) > (i.ocorrido_em, i.id)
          and not plt_privado.fn_evento_estornado(f.id)
     )
   order by i.ocorrido_em desc, i.id desc
   limit 1;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_liberar_peca_avaliar(p_peca_id bigint, p_numero integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_p      public.plt_cards%rowtype;
  v_setor  text;
  v_danif  boolean;
  v_a      public.plt_cards%rowtype;
  v_num_a  integer;
  v_chave  text;
  v_base   jsonb;
  v_pb     public.pedidos%rowtype;
  v_b      public.plt_cards%rowtype;
  v_cli    text;
  v_vaga   record;
  nao      constant jsonb := jsonb_build_object('ok', false);
begin
  select * into v_p from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_peca_id;
  if not found or v_p.tipo <> 'unidade' then
    return nao || jsonb_build_object('motivo', 'Peça não encontrada.');
  end if;
  if v_p.arquivado_em is not null then
    return nao || jsonb_build_object('motivo', 'Esta peça já saiu (entregue, usada noutro pedido ou arquivada).');
  end if;
  if v_p.pedido_id is null then
    return nao || jsonb_build_object('motivo', 'Esta peça não é de um pedido.');
  end if;
  select s.codigo into v_setor from public.plt_setores s where s.id = v_p.setor_atual_id;
  select coalesce(e.eh_danificado, false) into v_danif from public.plt_etapas e where e.id = v_p.etapa_atual_id;
  if coalesce(v_setor, '') not in ('aguardo', 'rotas') or coalesce(v_danif, false) then
    return nao || jsonb_build_object('motivo', 'Só a peça PRONTA (na Expedição ou já na rota) pode ser liberada.');
  end if;
  if coalesce(v_p.qualidade_atual, 'perfeito') <> 'perfeito' then
    return nao || jsonb_build_object('motivo', 'Só peça em perfeito estado vai para outro pedido.');
  end if;
  select * into v_a from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_p.pedido_id and tipo = 'pedido';
  if v_a.id is null or v_a.entrega_evento_id is not null then
    return nao || jsonb_build_object('motivo', 'O pedido desta peça já foi entregue.');
  end if;
  select p.numero into v_num_a from public.pedidos p where p.id = v_p.pedido_id;
  v_chave := plt_privado.fn_chave_peca(
               plt_privado.fn_estoque_produto_da_peca(v_p.pedido_id, v_p.produto_tiny_id, v_p.item_codigo, v_p.item_descricao),
               v_p.item_codigo, v_p.item_descricao);
  v_base := jsonb_build_object('ok', true, 'peca_id', v_p.id, 'descricao', v_p.item_descricao,
                               'indice', v_p.indice_unidade, 'total', v_p.total_unidades,
                               'numero_origem', v_num_a, 'pedido_origem', v_p.pedido_id, 'card_origem', v_a.id);
  if p_numero is null then
    return v_base;
  end if;

  if p_numero = v_num_a then
    return nao || jsonb_build_object('motivo', 'É o mesmo pedido da peça.');
  end if;
  select p.* into v_pb
    from public.pedidos p
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.pedido_id = p.id and c.tipo = 'pedido'
   where p.numero = p_numero
   order by (c.arquivado_em is null) desc, p.id desc
   limit 1;
  if v_pb.id is null then
    if exists (select 1 from public.pedidos p where p.numero = p_numero) then
      return nao || jsonb_build_object('motivo', format('O pedido %s ainda não chegou ao PCP.', p_numero));
    end if;
    return nao || jsonb_build_object('motivo', format('Não achei o pedido %s.', p_numero));
  end if;
  select * into v_b from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_pb.id and tipo = 'pedido';
  if v_b.arquivado_em is not null or v_b.entrega_evento_id is not null then
    return nao || jsonb_build_object('motivo', format('O pedido %s já foi entregue ou encerrado.', p_numero));
  end if;
  if plt_privado.fn_pedido_cancelado(v_pb.id) then
    return nao || jsonb_build_object('motivo', format('O pedido %s foi cancelado no Tiny.', p_numero));
  end if;
  -- a vaga que espera ESTE móvel; a sem reserva do estoque primeiro
  select w.seq, w.indice, w.total, w.descricao, w.reserva_card_id into v_vaga
    from plt_privado.fn_vagas_pedido(v_pb.id) w
   where w.card_id is null and w.chave = v_chave
   order by (w.reserva_card_id is not null), w.seq, w.indice
   limit 1;
  if v_vaga.seq is null then
    if exists (select 1 from plt_privado.fn_vagas_pedido(v_pb.id) w where w.chave = v_chave) then
      return nao || jsonb_build_object('motivo', format(
        'O pedido %s já tem esse móvel liberado para a produção — a peça só vai para um pedido que ainda espera esse móvel no PCP.',
        p_numero));
    end if;
    return nao || jsonb_build_object('motivo', format(
      'O pedido %s não tem esse móvel (o mesmo produto, cor e medidas).', p_numero));
  end if;
  select coalesce(c.nome, '') into v_cli from public.clientes c where c.id = v_pb.cliente_id;
  return v_base || jsonb_build_object(
    'numero_destino', v_pb.numero, 'pedido_destino', v_pb.id, 'card_destino', v_b.id,
    'cliente_destino', coalesce(v_cli, ''),
    'data_prevista_destino', plt_privado.fn_data_entrega(v_pb.id, v_pb.data_prevista),
    'vaga', jsonb_build_object('item_seq', v_vaga.seq, 'indice_unidade', v_vaga.indice, 'total', v_vaga.total,
                               'descricao', v_vaga.descricao),
    'tinha_reserva', v_vaga.reserva_card_id is not null);
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_mesma_peca_json(p_peca_id bigint, p_seq integer, p_indice integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
           'item_seq', p_seq, 'indice_unidade', p_indice, 'peca_card_id', c.id,
           'descricao', c.item_descricao,
           'setor_id', s.id, 'setor', coalesce(s.nome, e.dados ->> 'setor'),
           'etapa_id', et.id, 'etapa', coalesce(et.nome, e.dados ->> 'etapa'),
           -- a sugestão só vale se o setor e a etapa ainda existem (o PCP pode trocar sempre)
           'sugestao_vale', coalesce(s.ativo, false) and s.papel_no_fluxo = 'producao'
                            and (et.id is null or (et.ativa and not coalesce(et.cancela_fabricacao, false))),
           'motivo', e.dados ->> 'motivo', 'observacao', e.dados ->> 'observacao',
           'escolha', e.dados ->> 'escolha', 'voltou_em', e.ocorrido_em)
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
    join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e on e.id = c.voltou_pcp_evento_id
    left join public.plt_setores s on s.id = nullif(e.dados ->> 'setor_id', '')::bigint
    left join public.plt_etapas et on et.id = nullif(e.dados ->> 'etapa_id', '')::bigint
   where c.id = p_peca_id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_mesma_peca_vagas(p_card_id bigint)
 RETURNS TABLE(seq integer, indice integer, j jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_card public.plt_cards%rowtype;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo in ('pedido', 'reposicao');
  if not found then
    return;
  end if;
  if v_card.tipo = 'pedido' then
    if not exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) v
                    where v.voltou_pcp_pedido_id = v_card.pedido_id and v.voltou_pcp_em is not null
                      and v.voltou_pcp_reposicao_id is null) then
      return;
    end if;
    return query
    with vagas as (
      select w.seq, w.indice, w.chave from plt_privado.fn_vagas_pedido(v_card.pedido_id) w
       where w.card_id is null and w.reserva_card_id is null
    ),
    pecas as (
      select v.id, v.item_seq, v.indice_unidade, v.voltou_pcp_evento_id,
             plt_privado.fn_chave_peca(coalesce(v.produto_tiny_id, plt_privado.fn_produto_do_item(v.item_codigo, v.item_descricao)),
                                       v.item_codigo, v.item_descricao) as chave
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) v
       where v.voltou_pcp_pedido_id = v_card.pedido_id and v.voltou_pcp_em is not null
         and v.voltou_pcp_reposicao_id is null and v.arquivado_em is not null and v.tipo = 'unidade'
    ),
    exatas as (
      select distinct on (va.seq, va.indice) va.seq, va.indice, pe.id
        from vagas va join pecas pe on pe.chave = va.chave and pe.item_seq = va.seq and pe.indice_unidade = va.indice
       order by va.seq, va.indice, pe.id
    ),
    resto_v as (
      select va.seq, va.indice, va.chave, row_number() over (partition by va.chave order by va.seq, va.indice) as n
        from vagas va where not exists (select 1 from exatas e where e.seq = va.seq and e.indice = va.indice)
    ),
    resto_p as (
      select pe.id, pe.chave, row_number() over (partition by pe.chave order by pe.voltou_pcp_evento_id desc, pe.id) as n
        from pecas pe where not exists (select 1 from exatas e where e.id = pe.id)
    ),
    par as (
      select e.seq, e.indice, e.id from exatas e
      union all
      select rv.seq, rv.indice, rp.id from resto_v rv join resto_p rp on rp.chave = rv.chave and rp.n = rv.n
    )
    select par.seq, par.indice, plt_privado.fn_mesma_peca_json(par.id, par.seq, par.indice)
      from par;
  else
    return query
    with abertas as (
      select k.k as indice, row_number() over (order by k.k) as n
        from generate_series(1, coalesce(v_card.total_unidades, 0)) as k(k)
       where not exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                          where u.card_pai_id = v_card.id and u.tipo = 'unidade' and u.pedido_id is null
                            and u.indice_unidade = k.k)
    ),
    pecas as (
      select v.id, row_number() over (order by v.voltou_pcp_evento_id desc, v.id) as n
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) v
       where v.voltou_pcp_reposicao_id = v_card.id and v.voltou_pcp_em is not null
         and v.arquivado_em is not null and v.tipo = 'unidade'
    )
    select 1, a.indice, plt_privado.fn_mesma_peca_json(p.id, 1, a.indice)
      from abertas a join pecas p on p.n = a.n;
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_meu_perfil()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
           'id', u.id, 'nome', u.nome, 'usuario', u.usuario, 'email', u.email, 'telefone', u.telefone,
           'matricula', u.matricula, 'senha_padrao', u.senha_padrao, 'ativo', u.ativo,
           'arquivado_em', u.arquivado_em, 'tema', u.tema, 'foto_caminho', u.foto_caminho,
           'conta_tablet', u.conta_tablet,
           'nivel', u.nivel, 'areas', to_jsonb(u.areas), 'cargo', c.nome,
           'modo', plt_privado.fn_modo_da_pessoa(u.id), 'permissoes', to_jsonb(u.permissoes_efetivas),
           -- SESSAO-75: o teste em que ela está (a faixa) e os convites que ela tem
           'espiao', u.espiao_sessao,
           'espiao_temporaria', u.espiao is not null,
           'espiao_convites', coalesce((
             select jsonb_agg(distinct (l.contexto ->> 'teste'))
               from (select * from public.plt_logs_atividade where (plt_logs_atividade.espiao is null or plt_logs_atividade.espiao = plt_privado.fn_espiao_atual())) l
              where l.acao = 'espiao_convite' and l.contexto ->> 'pessoa' = u.id::text and l.espiao is null
                and plt_privado.fn_espiao_aberto((l.contexto ->> 'teste')::uuid)
                and (l.contexto ->> 'teste')::uuid is distinct from u.espiao_sessao), '[]'::jsonb))
    from public.plt_usuarios u left join public.plt_cargos c on c.id = u.cargo_id
   where u.id = plt_privado.fn_usuario_atual()
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_na_equipe_da_rota(p_data date, p_caminhao_id bigint, p_rota integer)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select plt_privado.fn_pode('rotas.entrega.confirmar_minhas') and exists (select 1 from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq
                  where eq.data_entrega = p_data and eq.caminhao_id = p_caminhao_id and eq.rota = p_rota
                    and eq.usuario_id = plt_privado.fn_usuario_atual());
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_observacao_das_unidades(p_ids bigint[])
 RETURNS TABLE(card_id bigint, texto text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  return query
    with pagina as (
      -- as peças da página cujo pedido tem alguma observação
      select c.id, c.pedido_id, c.item_seq, c.indice_unidade, c.item_codigo, c.item_descricao
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
       where c.id = any (p_ids)
         and c.tipo = 'unidade'
         and c.pedido_id is not null
         and exists (select 1 from public.plt_itens_observacao x where x.pedido_id = c.pedido_id)
    ),
    exatas as (
      -- o 1º passo do casamento: a vaga (posição, unidade) da própria peça, o mesmo
      -- produto, e nenhuma peça mais antiga do pedido nessa vaga com o mesmo produto.
      -- O mesmo código e a mesma descrição dão a mesma chave sem calcular nada (o caso
      -- de sempre: o retrato do item na peça = o item de hoje); só quando diferem a
      -- chave do produto é calculada, como na fn_vagas_pedido.
      select pg.id, pg.pedido_id, pg.item_seq
        from pagina pg
        join plt_privado.vw_itens_producao v
          on v.pedido_id = pg.pedido_id and v.seq = pg.item_seq
         and pg.indice_unidade between 1 and v.unidades
       where ((v.codigo is not distinct from pg.item_codigo and v.descricao is not distinct from pg.item_descricao)
              or plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(v.codigo, v.descricao), v.codigo, v.descricao)
                 = plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(pg.item_codigo, pg.item_descricao),
                                             pg.item_codigo, pg.item_descricao))
         and not exists (
               select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) p2
                where p2.pedido_id = pg.pedido_id and p2.tipo = 'unidade'
                  and p2.item_seq = pg.item_seq and p2.indice_unidade = pg.indice_unidade and p2.id < pg.id
                  and ((p2.item_codigo is not distinct from pg.item_codigo
                        and p2.item_descricao is not distinct from pg.item_descricao)
                       or plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(p2.item_codigo, p2.item_descricao),
                                                    p2.item_codigo, p2.item_descricao)
                          = plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(pg.item_codigo, pg.item_descricao),
                                                      pg.item_codigo, pg.item_descricao)))
    ),
    fora as (
      -- o pedido que tem peça da página fora do passo exato: o casamento inteiro
      select distinct pg.pedido_id from pagina pg where not exists (select 1 from exatas e where e.id = pg.id)
    )
    select e.id, o.texto
      from exatas e
      join public.plt_itens_observacao o on o.pedido_id = e.pedido_id and o.seq = e.item_seq
    union all
    select w.card_id, o.texto
      from fora f
      cross join lateral plt_privado.fn_vagas_pedido(f.pedido_id) w
      join public.plt_itens_observacao o on o.pedido_id = f.pedido_id and o.seq = w.seq
     where w.card_id = any (p_ids)
       and not exists (select 1 from exatas e where e.id = w.card_id);
exception when others then
  raise warning 'plt_observacao_das_unidades: % — os cards seguem sem a observação', sqlerrm;
  return;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_parcial_estado(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card      public.plt_cards%rowtype;
  v_p         public.pedidos%rowtype;
  v_cliente   text;
  v_producao  jsonb;
  v_prontas   jsonb;
  v_retiradas jsonb;
  v_n_prod    integer := 0;
  v_n_pront   integer := 0;
  v_n_ret     integer := 0;
  v_vagas     integer := 0;
  v_situacao  text;
  v_porque    text;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido';
  if not found or v_card.parcial_evento_id is null then
    return null;
  end if;
  select * into v_p from public.pedidos where id = v_card.pedido_id;
  select cl.nome into v_cliente from public.clientes cl where cl.id = v_p.cliente_id;
  v_situacao := plt_privado.fn_situacao_normalizada(v_p.situacao);

  -- o que ainda está na fábrica: as peças vivas em setor de entrada ou de produção
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', u.id, 'descricao', u.item_descricao, 'indice', u.indice_unidade, 'total', u.total_unidades,
           'setor', s.nome, 'etapa', et.nome, 'trabalhando', u.executor_atual_id is not null)
           order by s.ordem, et.ordem nulls last, u.id), '[]'::jsonb),
         count(*)::int
    into v_producao, v_n_prod
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
    join public.plt_setores s on s.id = u.setor_atual_id
    left join public.plt_etapas et on et.id = u.etapa_atual_id
   where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.arquivado_em is null
     and u.cancelada_em is null and u.destino_pendente_em is null
     and s.papel_no_fluxo in ('entrada', 'producao');

  -- o que já está pronto (Pedidos em aguardo, a rota, a decisão pós devolução):
  -- o revogar não mexe nelas (D-327)
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', u.id, 'descricao', u.item_descricao, 'indice', u.indice_unidade, 'total', u.total_unidades,
           'onde', s.nome, 'na_rota', s.codigo = 'rotas') order by s.ordem, u.id), '[]'::jsonb),
         count(*)::int
    into v_prontas, v_n_pront
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
    join public.plt_setores s on s.id = u.setor_atual_id
   where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.arquivado_em is null
     and u.cancelada_em is null and s.papel_no_fluxo = 'terminal';

  -- as que a entrega parcial (ou o revogar) tirou da produção, e para onde voltam:
  -- a mesma etapa; etapa arquivada → a primeira etapa ativa do setor; setor que
  -- não existe mais (ou sem etapa ativa) → vira vaga no PCP (D-327)
  select coalesce(jsonb_agg(x.j order by x.ordem, x.id), '[]'::jsonb), count(*)::int
    into v_retiradas, v_n_ret
    from (
      select u.id, coalesce(sr.ordem, 999) as ordem,
             jsonb_build_object(
               'id', u.id, 'descricao', u.item_descricao, 'indice', u.indice_unidade, 'total', u.total_unidades,
               'setor_id', r.setor_id, 'setor', r.setor, 'etapa_id', r.etapa_id, 'etapa', r.etapa,
               'retirada_em', u.retirada_parcial_em,
               'destino_setor', case when d.ok then sr.nome end,
               'destino_etapa_id', case when d.ok then d.etapa_id end,
               'destino_etapa', case when d.ok then d.etapa end,
               'mudou_etapa', d.ok and d.etapa_id is distinct from r.etapa_id,
               'vira_vaga', not d.ok) as j
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
        cross join lateral (
          select nullif(e.dados ->> 'setor_id', '')::bigint as setor_id, e.dados ->> 'setor' as setor,
                 nullif(e.dados ->> 'etapa_id', '')::bigint as etapa_id, e.dados ->> 'etapa' as etapa
            from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e where e.id = u.retirada_parcial_evento_id) r
        left join public.plt_setores sr on sr.id = r.setor_id
        cross join lateral (
          select coalesce(sr.ativo, false) and sr.papel_no_fluxo = 'producao' and et.id is not null as ok,
                 et.id as etapa_id, et.nome as etapa
            from (select 1) um
            left join lateral (
              select e2.id, e2.nome
                from public.plt_etapas e2
               where e2.setor_id = r.setor_id and e2.ativa
                 and (e2.id = r.etapa_id or (not coalesce(e2.eh_danificado, false)
                                             and not coalesce(e2.cancela_fabricacao, false)))
               order by (e2.id = r.etapa_id) desc, e2.ordem, e2.id
               limit 1) et on true) d
       where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade'
         and u.retirada_parcial_em is not null and u.arquivado_em is not null
    ) x;

  -- as vagas do pedido ainda sem peça (nem reserva do estoque) — as que estão
  -- (ou estariam) no PCP para liberar
  select count(*)::int into v_vagas
    from plt_privado.fn_vagas_pedido(v_card.pedido_id) w
   where w.card_id is null and w.reserva_card_id is null;

  v_porque := case
    when v_card.parcial_decisao is null then 'Esta entrega parcial não deixou nada na fábrica para decidir.'
    when v_card.entrega_evento_id is not null and v_card.entrega_evento_id <> v_card.parcial_evento_id
      then 'O resto do pedido já foi entregue.'
    when v_card.arquivado_em is not null then 'O pedido foi arquivado.'
    when v_situacao = 'cancelado' or v_card.cancelado_plataforma_em is not null then 'O pedido foi cancelado.'
    when exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = v_p.id)
      then 'O pedido foi excluído no Tiny.'
    when v_situacao in ('entregue', 'nao_entregue') then 'O Tiny marcou o pedido como "' || coalesce(v_p.situacao, '') || '".'
    when v_card.removido_pcp_motivo = 'oculto' then 'O pedido foi ocultado do PCP.'
    when v_card.parcial_decisao = 'manter' and v_n_prod = 0 and v_vagas = 0
      then 'Não sobrou nada na fábrica nem no PCP.'
    when v_card.parcial_decisao = 'limpar' and v_n_ret = 0 and v_vagas = 0
      then 'Não sobrou nada para voltar à produção.'
  end;

  return jsonb_build_object(
    'card_id', v_card.id, 'pedido_id', v_p.id, 'numero', v_p.numero, 'cliente', coalesce(v_cliente, ''),
    'parcial_em', v_card.parcial_em,
    'parcial_por', (select u.nome from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e join public.plt_usuarios u on u.id = e.usuario_id
                     where e.id = v_card.parcial_evento_id),
    'entregues', v_card.parcial_entregues, 'total', v_card.parcial_total,
    'decisao', v_card.parcial_decisao, 'decisao_em', v_card.parcial_decisao_em,
    'decisao_por', (select u.nome from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e join public.plt_usuarios u on u.id = e.usuario_id
                     where e.id = v_card.parcial_decisao_evento_id),
    'na_producao', v_producao, 'prontas', v_prontas, 'retiradas', v_retiradas,
    'n_producao', v_n_prod, 'n_prontas', v_n_pront, 'n_retiradas', v_n_ret, 'vagas', v_vagas,
    'fechado', v_card.entrega_evento_id is not null,
    'acao', case v_card.parcial_decisao when 'manter' then 'remover' when 'limpar' then 'voltar' end,
    'pode_revogar', v_porque is null, 'porque_nao', v_porque);
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_participantes_do_card(p_card_id bigint)
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(array_agg(distinct p) filter (where p is not null), '{}')
    from (
      select c.criado_por_id as p from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_card_id
      union all
      select unnest(c.responsaveis) from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_card_id
      union all
      select nullif(m.v, '')::uuid
        from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
        cross join lateral jsonb_array_elements_text(coalesce(e.dados -> 'mencoes', '[]'::jsonb)) as m(v)
       where e.card_id = p_card_id and e.tipo = 'comentario_adicionado'
      -- SESSAO-38 (D-152): o responsável definido para um setor
      union all
      select nullif(r.v, '')::uuid
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
        cross join lateral jsonb_each(coalesce(c.responsaveis_setor, '{}'::jsonb)) as s(setor, lista)
        cross join lateral jsonb_array_elements_text(s.lista) as r(v)
       where c.id = p_card_id
    ) x;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_pausas_execucao(p_evento_inicio_id bigint, p_ini timestamp with time zone, p_fim timestamp with time zone)
 RETURNS TABLE(ini timestamp with time zone, fim timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select greatest(p.ocorrido_em, p_ini)                as ini,
         least(coalesce(r.ocorrido_em, p_fim), p_fim)  as fim
    from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) p
    left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) r
      on r.tipo = 'execucao_retomada'
     and r.evento_referencia_id = p.id
   where p.tipo = 'execucao_pausada'
     and p.evento_referencia_id = p_evento_inicio_id
     and greatest(p.ocorrido_em, p_ini) < least(coalesce(r.ocorrido_em, p_fim), p_fim);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_pcp_aviso_resumo(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
           'desde', pc.pcp_aviso_em,
           'pecas', count(u.id)::int,
           'motivo', case when count(u.id) > 0 and bool_and(u.cancelada_motivo = 'nao_encontrada')
                          then 'nao_encontrada' else 'cancelada' end,
           -- SESSAO-50 (frente 5): o laço — 3 ou mais peças do pedido canceladas em 24 h
           'laco', count(u.id) filter (where u.cancelada_em >= now() - interval '24 hours') >= 3)
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
    left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
           on u.cancelada_pedido_id = pc.pedido_id and u.tipo = 'unidade'
          and u.cancelada_em is not null and u.cancelada_em >= pc.pcp_aviso_em
   where pc.id = p_card_id and pc.pcp_aviso_em is not null
   group by pc.pcp_aviso_em;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_pcp_ocultos_linhas(p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_depois_em timestamp with time zone DEFAULT NULL::timestamp with time zone, p_depois_id bigint DEFAULT NULL::bigint, p_todos boolean DEFAULT false)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, data_pedido date, situacao text, oculto_em timestamp with time zone, oculto_por text, motivo text, texto text, pecas_ocultadas integer, a_liberar integer, fora_pelo_tiny boolean, dias integer, tem_mais boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_lim   integer     := least(greatest(coalesce(p_limite, 20), 1), 100);
  v_ate   timestamptz := coalesce(p_depois_em, 'infinity'::timestamptz);
  v_id    bigint      := coalesce(p_depois_id, 9223372036854775807);
  v_dias  integer     := plt_privado.fn_ocultos_dias();
  v_desde timestamptz;
  v_ativo boolean;
  v_num   text;
  v_nome  text;
  v_ids   bigint[] := '{}';
  r       record;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('pcp.quadro.ver') then
    return;
  end if;
  v_desde := case when coalesce(p_todos, false) then '-infinity'::timestamptz
                  else now() - make_interval(days => v_dias) end;
  select f.ativo, f.numero, f.nome into v_ativo, v_num, v_nome from plt_privado.fn_filtro_do_quadro(p_busca) f;
  v_ativo := coalesce(v_ativo, false);

  for r in select pc.id, pc.pedido_id as ped
             from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
            where pc.removido_pcp_em is not null
              and pc.removido_pcp_em >= v_desde
              and (pc.removido_pcp_em, pc.id) < (v_ate, v_id)
              and pc.tipo = 'pedido' and pc.arquivado_em is null
              and pc.cancelado_plataforma_em is null
              -- SESSAO-51: o pedido que a entrega parcial tirou do PCP mora em
              -- "Entregas parciais" (o revogar o devolve), não nos ocultos
              and pc.removido_pcp_motivo is distinct from 'entrega_parcial'
            order by pc.removido_pcp_em desc, pc.id desc
  loop
    continue when exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = r.ped);
    continue when v_ativo and not plt_privado.fn_pedido_bate_filtro(r.ped, v_num, v_nome);
    v_ids := v_ids || r.id;
    exit when cardinality(v_ids) > v_lim;
  end loop;

  return query
  select pc.id                         as card_id,
         p.id                          as pedido_id,
         p.numero                      as numero,
         coalesce(cl.nome, '')         as cliente_nome,
         p.data_pedido                 as data_pedido,
         p.situacao                    as situacao,
         pc.removido_pcp_em            as oculto_em,
         ur.nome                       as oculto_por,
         pc.removido_pcp_motivo        as motivo,
         pc.removido_pcp_texto         as texto,
         coalesce((er.dados ->> 'ocultadas')::int, 0) as pecas_ocultadas,
         (select count(*)::int from plt_privado.fn_vagas_pedido(p.id) w
           where w.card_id is null and w.reserva_card_id is null) as a_liberar,
         plt_privado.fn_fora_do_pcp(p.situacao, pc.volta_pcp_em, null, false, null) as fora_pelo_tiny,
         v_dias                        as dias,
         cardinality(v_ids) > v_lim    as tem_mais
    from unnest(v_ids) with ordinality as pg(id, ord)
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pg.id
    join public.pedidos p on p.id = pc.pedido_id
    left join public.clientes cl on cl.id = p.cliente_id
    left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) er on er.id = pc.removido_pcp_evento_id
    left join public.plt_usuarios ur on ur.id = er.usuario_id
   where pg.ord <= v_lim
   order by pg.ord;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_pcp_pecas_do_pedido(p_pedido_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with pecas as (
    select s.id as setor_id, s.nome as setor, s.ordem as s_ordem, s.papel_no_fluxo as papel,
           et.id as etapa_id, et.nome as etapa, et.ordem as e_ordem, count(*)::int as n
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
      left join public.plt_setores s on s.id = u.setor_atual_id
      left join public.plt_etapas et on et.id = u.etapa_atual_id
     where u.pedido_id = p_pedido_id and u.tipo = 'unidade' and u.arquivado_em is null
     group by s.id, s.nome, s.ordem, s.papel_no_fluxo, et.id, et.nome, et.ordem
  )
  select jsonb_build_object(
           -- a mesma régua do que conta (fn_estoque_categoria): pronta = num fim de
           -- linha (aguardo; ROTAS até a entrega); o resto ainda está na produção
           'em_producao', coalesce(sum(p.n) filter (where p.papel is distinct from 'terminal'), 0)::int,
           'prontas',     coalesce(sum(p.n) filter (where p.papel = 'terminal'), 0)::int,
           'onde', coalesce(jsonb_agg(jsonb_build_object('setor', p.setor, 'etapa', p.etapa,
                                                          'pronta', p.papel = 'terminal', 'pecas', p.n)
                                      order by p.s_ordem nulls last, p.setor_id, p.e_ordem nulls last, p.etapa_id),
                            '[]'::jsonb))
    from pecas p;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_pcp_pecas_ocultar(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with pc as (
    select c.id, c.pedido_id,
           exists (select 1 from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr where pr.card_id = c.id) as programado
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_card_id
  ),
  pecas as (
    select s.nome as setor, s.ordem as s_ordem, s.id as setor_id, et.nome as etapa, et.ordem as e_ordem,
           et.id as etapa_id, s.papel_no_fluxo = 'terminal' as pronta,
           (s.codigo = 'rotas' or u.entrega_evento_id is not null
            or ((select programado from pc) and s.papel_no_fluxo = 'terminal')) as fica,
           count(*)::int as n
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
      left join public.plt_setores s on s.id = u.setor_atual_id
      left join public.plt_etapas et on et.id = u.etapa_atual_id
     where u.pedido_id = (select pedido_id from pc) and u.tipo = 'unidade'
       and u.arquivado_em is null and u.cancelada_em is null
     group by 1, 2, 3, 4, 5, 6, 7, 8
  )
  select jsonb_build_object(
           'ocultaveis', coalesce(sum(p.n) filter (where not p.fica), 0)::int,
           'ficam',      coalesce(sum(p.n) filter (where p.fica), 0)::int,
           'programado', coalesce((select programado from pc), false),
           'onde', coalesce(jsonb_agg(jsonb_build_object('setor', p.setor, 'etapa', p.etapa, 'pronta', p.pronta,
                                                          'fica', p.fica, 'pecas', p.n)
                                      order by p.fica, p.s_ordem nulls last, p.setor_id, p.e_ordem nulls last, p.etapa_id),
                            '[]'::jsonb))
    from pecas p;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_pcp_tempo_do_pedido(p_pedido_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((
    select jsonb_build_object(
             'entrou_pcp_em', (select min(e.ocorrido_em) from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                                where e.card_id = pc.id and e.tipo = 'card_criado'),
             'liberado_completo_em', pc.liberado_completo_em,
             'standby_desde', pc.standby_desde,
             'standby_motivo', pc.standby_motivo,
             'standby_periodos', pc.standby_periodos)
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
     where pc.pedido_id = p_pedido_id and pc.tipo = 'pedido'), '{}'::jsonb);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_pedido_cancelado(p_pedido_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(
    (select plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado'
       from public.pedidos p where p.id = p_pedido_id),
    false)
    or exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = p_pedido_id)
    or exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
                where c.pedido_id = p_pedido_id and c.tipo = 'pedido'
                  and c.cancelado_plataforma_em is not null);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_pedidos_sem_producao()
 RETURNS TABLE(card_pedido_id bigint, pedido_id bigint, desde timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with sem_unidade as materialized (
    select pc.id, pc.pedido_id, pc.criado_em
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
     where pc.tipo = 'pedido'
       and pc.arquivado_em is null
       and pc.liberado_completo_em is null
       and pc.lancado_rotas_em is null
       and not exists (select 1 from plt_privado.vw_itens_producao v
                        where v.pedido_id = pc.pedido_id and v.unidades > 0)
  )
  select s.id, s.pedido_id, s.criado_em
    from sem_unidade s
    join public.pedidos p on p.id = s.pedido_id
   where plt_privado.fn_situacao_normalizada(p.situacao) not in ('entregue', 'nao_entregue', 'cancelado')
     and not exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                      where u.pedido_id = s.pedido_id and u.tipo = 'unidade'
                        and u.arquivado_em is null);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_quadro_cards(p_ids bigint[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'espiao', c.espiao is not null, 'tipo', c.tipo, 'pedido_id', c.pedido_id, 'card_pai_id', c.card_pai_id,
           'item_seq', c.item_seq, 'item_codigo', c.item_codigo, 'item_descricao', c.item_descricao,
           'indice_unidade', c.indice_unidade, 'total_unidades', c.total_unidades,
           'setor_atual_id', c.setor_atual_id, 'etapa_atual_id', c.etapa_atual_id, 'desde', c.desde,
           'executor_atual_id', c.executor_atual_id, 'responsavel_id', c.responsavel_id,
           'delegado_em', c.delegado_em, 'qualidade_atual', c.qualidade_atual, 'concluido_em', c.concluido_em,
           'pausado_em', c.pausado_em, 'liberado_completo_em', c.liberado_completo_em,
           'produto_tiny_id', c.produto_tiny_id, 'etiquetas', c.etiquetas,
           'parecer_pendente_id', c.parecer_pendente_id,
           -- SESSAO-31: a frente do card (D-125 / §2)
           'titulo', c.titulo, 'descricao', left(c.descricao, 600),
           'inicio_em', c.inicio_em, 'vence_em', c.vence_em, 'responsaveis', to_jsonb(c.responsaveis),
           'anexos_qtd', c.anexos_qtd, 'mensagens_qtd', c.mensagens_qtd,
           'vinculo_tipo', c.vinculo_tipo, 'vinculo_id', c.vinculo_id,
           'vinculo_rotulo', case when c.vinculo_tipo is null then null
                                  else plt_privado.fn_vinculo_rotulo(c.vinculo_tipo, c.vinculo_id) end,
           'ajuste_destino', c.ajuste_destino, 'criado_por_id', c.criado_por_id,
           'pausa_motivo', c.pausa_motivo,
           'auxiliares', to_jsonb(c.auxiliares),
           -- SESSAO-38 (D-150): a prioridade efetiva (a peça herda a do pedido)
           -- e a data de entrega (a do pedido no Tiny, ao vivo; no avulso, o vencimento)
           'prioridade', v.prioridade,
           'prioridade_herdada', v.prioridade_herdada,
           'data_entrega', v.data_entrega
         )
         -- SESSAO-48: a peça cancelada (quando saiu, o motivo, o pedido de antes) e a que
         -- espera a decisão do destino — as chaves só nascem quando há o que dizer (E-237)
         || case when c.cancelada_em is null then '{}'::jsonb
                 else jsonb_build_object('cancelada_em', c.cancelada_em, 'cancelada_motivo', c.cancelada_motivo,
                                         'cancelada_pedido_numero',
                                         (select pp.numero from public.pedidos pp where pp.id = c.cancelada_pedido_id)) end
         || case when c.destino_pendente_em is null then '{}'::jsonb
                 else jsonb_build_object('destino_pendente_em', c.destino_pendente_em) end
         -- SESSAO-50 (bloco A): a observação do item do Tiny que a peça cobre — só quando há
         || case when ob.texto is null then '{}'::jsonb
                 else jsonb_build_object('observacao_item', ob.texto) end
         -- SESSAO-73: a capa (a regra única: fn_capas_dos_cards) — só quando há
         || case when cp.capa is null then '{}'::jsonb
                 else jsonb_build_object('capa', cp.capa) end
         order by o.ord), '[]'::jsonb)
    from unnest(p_ids) with ordinality as o(id, ord)
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = o.id
    join plt_privado.vw_card_ordem v on v.id = c.id
    -- SESSAO-50 (bloco A): a regra única da observação — UMA chamada por página
    left join plt_privado.fn_observacao_das_unidades(p_ids) ob on ob.card_id = c.id
    -- SESSAO-73: as capas da página — UMA chamada por página
    left join plt_privado.fn_capas_dos_cards(p_ids) cp on cp.card_id = c.id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_quadro_filtrados(p_setor_id bigint, p_filtro text)
 RETURNS bigint[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with f as (select * from plt_privado.fn_filtro_do_quadro(p_filtro))
  select case when (select ativo from f) then coalesce((
    select array_agg(c.id)
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      left join public.pedidos p on p.id = c.pedido_id
     where c.setor_atual_id = p_setor_id
       and c.arquivado_em is null and c.tipo in ('unidade', 'avulso')
       and case when (select numero from f) is not null
                then p.numero::text like (select numero from f) || '%'
                else c.nome_busca like '%' || (select nome from f) || '%' end), '{}'::bigint[]) end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_quadro_junto(p_ids bigint[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    -- SESSAO-42: o tempo do móvel no setor (o fechado do cálculo único + de
    -- quando o trecho aberto começou; o aparelho soma o vivo pela régua)
    'tempos', coalesce((
      select jsonb_object_agg(ps.card_id, plt_privado.fn_tempo_card_vivo(ps.card_id))
        from public.plt_tempo_passagens ps
       where ps.card_id = any (p_ids) and ps.saida_em is null), '{}'::jsonb),
    'execucoes', coalesce((
      select jsonb_agg(jsonb_build_object('evento_inicio_id', v.evento_inicio_id, 'card_id', v.card_id,
                                          'usuario_inicio_id', v.usuario_inicio_id, 'iniciou_em', v.iniciou_em))
        from public.plt_vw_execucoes v
       where v.card_id = any (p_ids) and v.em_andamento), '[]'::jsonb),
    'auxilios', coalesce((
      select jsonb_agg(jsonb_build_object('card_id', a.card_id, 'usuario_id', a.usuario_id,
                                          'iniciado_em', a.iniciado_em, 'pausado_em', a.pausado_em,
                                          'pausa_motivo', a.pausa_motivo, 'segundos', a.segundos,
                                          'ultimo_inicio', a.ultimo_inicio))
        from (select * from public.plt_auxilios where (plt_auxilios.espiao is null or plt_auxilios.espiao = plt_privado.fn_espiao_atual())) a
       where a.card_id = any (p_ids) and a.encerrado_em is null), '[]'::jsonb),
    'pessoas', coalesce((
      select jsonb_object_agg(u.id, jsonb_build_object('nome', u.nome, 'foto', u.foto_caminho))
        from public.plt_usuarios u
       where u.id in (select c.executor_atual_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = any (p_ids)
                      union select unnest(c.responsaveis) from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = any (p_ids)
                      union select unnest(c.auxiliares) from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = any (p_ids)
                      union select e.usuario_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e on e.id = c.parecer_pendente_id
                             where c.id = any (p_ids))), '{}'::jsonb),
    'pedidos', coalesce((
      select jsonb_object_agg(p.id, jsonb_build_object(
               'pedido_id', p.id, 'numero', p.numero,
               'situacao', p.situacao, 'data_prevista', plt_privado.fn_data_entrega(p.id, p.data_prevista), 'data_pedido', p.data_pedido,
               'entrou_pcp_em', (select min(e.ocorrido_em) from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e where e.card_id = pc.id and e.tipo = 'card_criado'),
               'liberado_completo_em', pc.liberado_completo_em,
               -- SESSAO-38 (D-167): o relógio do PCP do pedido desconta o stand-by
               'standby_desde', pc.standby_desde, 'standby_periodos', pc.standby_periodos))
        from public.pedidos p
        left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.pedido_id = p.id and pc.tipo = 'pedido'
       where p.id in (select c.pedido_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = any (p_ids) and c.pedido_id is not null)), '{}'::jsonb),
    'valores', coalesce((
      select jsonb_agg(jsonb_build_object('campo_id', v.campo_id, 'card_id', v.card_id, 'valor', v.valor))
        from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) v
       where v.card_id = any (p_ids)), '[]'::jsonb)
  );
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_quadro_pagina(p_setor_id bigint, p_etapa_id bigint, p_corte_desde timestamp with time zone, p_corte_id bigint, p_n integer, p_ordem text DEFAULT NULL::text, p_so_ids bigint[] DEFAULT NULL::bigint[])
 RETURNS bigint[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with m as (select plt_privado.fn_ordem_do_quadro(p_ordem) as modo),
  col as (
    select v.id,
           case (select modo from m) when 'prioridade' then v.rank_prioridade else v.rank_urgente end as k1,
           (case (select modo from m) when 'entrega' then v.chave_entrega
                                      when 'alfabetica' then v.chave_nome else '' end) collate "C" as k2,
           case (select modo from m) when 'entrega' then coalesce(v.pedido_numero, 2147483647) else 0 end as k3,
           coalesce(v.desde, 'infinity'::timestamptz) as k4
      from plt_privado.vw_card_ordem v
     where v.setor_atual_id = p_setor_id
       and (case when p_etapa_id is null then v.etapa_atual_id is null else v.etapa_atual_id = p_etapa_id end)
       and v.arquivado_em is null and v.tipo in ('unidade', 'avulso')
       -- SESSAO-40 (D-187): com o filtro, só os cards que bateram (o conjunto
       -- vem resolvido UMA vez por quadro — fn_quadro_filtrados)
       and (p_so_ids is null or v.id = any (p_so_ids))
       -- SESSAO-48: na coluna que cancela a fabricação, só os últimos N dias (o resto a
       -- rotina da madrugada arquiva) — a coluna não incha nem antes de a limpeza rodar.
       -- Os que passaram do prazo saem por um conjunto calculado UMA vez (o índice
       -- plt_cards_cancelada_idx; vazio fora das colunas que cancelam) — nada linha a linha
       -- (a 1ª versão lia a data de cada card: +60 ms no ensaio ×100 — E-255).
       and v.id not in (select c2.id
                          from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c2
                          join public.plt_etapas e on e.id = c2.etapa_atual_id and e.cancela_fabricacao
                         where c2.etapa_atual_id = p_etapa_id
                           and c2.cancelada_em is not null and c2.arquivado_em is null
                           and c2.cancelada_em < now() - make_interval(days => e.cancela_dias::int))
  ),
  corte as (
    select case (select modo from m) when 'prioridade' then v.rank_prioridade else v.rank_urgente end as k1,
           (case (select modo from m) when 'entrega' then v.chave_entrega
                                      when 'alfabetica' then v.chave_nome else '' end) collate "C" as k2,
           case (select modo from m) when 'entrega' then coalesce(v.pedido_numero, 2147483647) else 0 end as k3,
           coalesce(v.desde, 'infinity'::timestamptz) as k4,
           v.id
      from plt_privado.vw_card_ordem v
     where coalesce(p_corte_id, 0) > 0 and v.id = p_corte_id
  )
  select coalesce(array_agg(x.id order by x.k1, x.k2, x.k3, x.k4, x.id), '{}')
    from (select c.*
            from col c
           where not exists (select 1 from corte)
              or (c.k1, c.k2, c.k3, c.k4, c.id) > (select k.k1, k.k2, k.k3, k.k4, k.id from corte k)
           order by c.k1, c.k2, c.k3, c.k4, c.id
           limit greatest(coalesce(p_n, 10), 1)) x;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_quadro_total(p_setor_id bigint, p_etapa_id bigint, p_so_ids bigint[] DEFAULT NULL::bigint[])
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_n     integer;
  v_corte timestamptz;
begin
  -- SESSAO-48: na coluna que cancela a fabricação, só os últimos N dias
  if p_etapa_id is not null then
    select now() - make_interval(days => e.cancela_dias::int) into v_corte
      from public.plt_etapas e
     where e.id = p_etapa_id and e.cancela_fabricacao;
  end if;
  v_corte := coalesce(v_corte, '-infinity'::timestamptz);
  -- SESSAO-40 (D-187): com o filtro, conta só os que bateram (pela chave)
  if p_so_ids is not null then
    select count(*)::int into v_n
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.id = any (p_so_ids)
       and (case when p_etapa_id is null then c.etapa_atual_id is null else c.etapa_atual_id = p_etapa_id end)
       and (c.cancelada_em is null or c.cancelada_em >= v_corte);
    return v_n;
  end if;
  if p_etapa_id is null then
    select count(*)::int into v_n from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.setor_atual_id = p_setor_id and c.etapa_atual_id is null
       and c.arquivado_em is null and c.tipo in ('unidade', 'avulso');
  else
    select count(*)::int into v_n from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.setor_atual_id = p_setor_id and c.etapa_atual_id = p_etapa_id
       and c.arquivado_em is null and c.tipo in ('unidade', 'avulso')
       and (c.cancelada_em is null or c.cancelada_em >= v_corte);
  end if;
  return v_n;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_reservados_producao()
 RETURNS TABLE(tiny_id bigint, para_estoque integer, de_pedidos integer, pcp_pendentes integer, exibicao integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with pcp as (
    select rc.produto_tiny_id as tiny_id,
           sum(greatest(rc.total_unidades - u.liberadas, 0))::int as q
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) rc
      left join lateral (
        select count(*)::int as liberadas
          from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
         where cu.card_pai_id = rc.id and cu.tipo = 'unidade'
      ) u on true
     where rc.tipo = 'reposicao'
       and rc.arquivado_em is null and rc.liberado_completo_em is null
       and now() < plt_privado.fn_reposicao_vence_em(rc.criado_em)
       -- SESSAO-51 (D-332): a que veio da produção não entra na conta enquanto não for liberada
       and rc.reposicao_origem_card_id is null
     group by rc.produto_tiny_id
  ),
  chaves as (
    select n.produto_tiny_id as tiny_id from public.plt_estoque_numeros n
     where n.producao_sem_dono > 0 or n.producao_de_pedido > 0
    union
    select p.tiny_id from pcp p
  )
  select k.tiny_id,
         coalesce(n.producao_sem_dono, 0) + coalesce(p.q, 0)                               as para_estoque,
         coalesce(n.producao_de_pedido, 0)                                                 as de_pedidos,
         coalesce(p.q, 0)                                                                  as pcp_pendentes,
         coalesce(n.producao_sem_dono, 0) + coalesce(p.q, 0) + coalesce(n.producao_de_pedido, 0) as exibicao
    from chaves k
    left join public.plt_estoque_numeros n on n.produto_tiny_id = k.tiny_id
    left join pcp p on p.tiny_id = k.tiny_id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_rota_padrao(p_data date, p_caminhao_id bigint)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(max(pr.rota), 1)::int
    from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
   where pr.data_entrega = p_data and pr.caminhao_id = p_caminhao_id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_rotulo_card_motivos(p_card_id bigint)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when c.tipo = 'avulso' then c.titulo
              else concat_ws(' · ',
                             case when p.numero is not null then 'Pedido ' || p.numero end,
                             c.item_descricao || case when c.indice_unidade is not null
                                                      then ' (' || c.indice_unidade || '/' || c.total_unidades || ')'
                                                      else '' end)
         end
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
    left join public.pedidos p on p.id = c.pedido_id
   where c.id = p_card_id;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_setores_executados(p_card_id bigint)
 RETURNS bigint[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(array_agg(distinct coalesce(e.setor_origem_id, e.setor_destino_id)), '{}')
    from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
   where e.card_id = p_card_id
     and e.tipo in ('execucao_iniciada', 'auxilio_iniciado')
     and coalesce(e.setor_origem_id, e.setor_destino_id) is not null
     and not exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) x where x.tipo = 'estorno' and x.evento_referencia_id = e.id);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_sugestoes_em_producao(p_card_id bigint, p_cobertas jsonb)
 RETURNS TABLE(item_seq integer, indice_unidade integer, total_unidades integer, peca_card_id bigint, setor_nome text, etapa_nome text, peca_origem text, peca_origem_numero integer, pecas_iguais integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with alvo as (
    select pc.id, pc.pedido_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
     where pc.id = p_card_id
       and pc.tipo = 'pedido'
       and pc.arquivado_em is null
       and (pc.lancado_rotas_em is null or pc.liberado_completo_em is null)
       and not plt_privado.fn_pedido_cancelado(pc.pedido_id)
  ),
  itens as (
    -- D-63: frete não é vaga (vw_itens_producao: unidades = 0).
    select v.seq, v.unidades as n, v.codigo, x.produto,
           plt_privado.fn_chave_peca(x.produto, v.codigo, v.descricao) as chave
      from plt_privado.vw_itens_producao v
      join alvo a on a.pedido_id = v.pedido_id
     cross join lateral (select plt_privado.fn_produto_do_item(v.codigo, v.descricao) as produto) x
     where v.unidades >= 1
  ),
  -- SESSAO-44 (frente 3): as vagas cobertas pela peça do mesmo produto — uma vez só
  cobertas as materialized (
    select w.seq, w.indice
      from alvo a cross join lateral plt_privado.fn_vagas_pedido(a.pedido_id) w
     where w.card_id is not null
  ),
  -- as vagas ainda sem unidade e que o estoque não cobre (a sugestão do estoque vem antes)
  vagas as (
    select i.seq, k.k, i.n, i.chave,
           row_number() over (partition by i.chave order by i.seq, k.k) as ordem
      from itens i
      cross join lateral generate_series(1, i.n) as k(k)
     where not exists (
             select 1 from cobertas cb where cb.seq = i.seq and cb.indice = k.k)
       and not exists (
             select 1 from jsonb_array_elements(coalesce(p_cobertas, '[]'::jsonb)) c
              where (c ->> 'item_seq')::int = i.seq and (c ->> 'indice_unidade')::int = k.k)
  ),
  candidatas as (
    -- da REPOSIÇÃO: sem dono, pelo produto (o índice das peças sem dono por produto)
    select c.id, c.setor_atual_id, c.etapa_atual_id, c.desde, c.concluido_em, c.qualidade_atual,
           'reposicao'::text as origem, null::integer as origem_numero,
           plt_privado.fn_chave_peca(c.produto_tiny_id, c.item_codigo, c.item_descricao) as chave
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) rp on rp.id = c.card_pai_id and rp.tipo = 'reposicao'
     where c.tipo = 'unidade' and c.arquivado_em is null and c.pedido_id is null
       and c.cancelada_em is null   -- SESSAO-48: a peça com a fabricação cancelada não é sugestão
       and c.produto_tiny_id in (select i.produto from itens i where i.produto is not null)
    union all
    -- de pedido CANCELADO que segue em produção: pelo SKU (o índice das peças de pedido por SKU)
    select c.id, c.setor_atual_id, c.etapa_atual_id, c.desde, c.concluido_em, c.qualidade_atual,
           'cancelamento', x.numero,
           plt_privado.fn_chave_peca(coalesce(c.produto_tiny_id,
                                              plt_privado.fn_produto_do_item(c.item_codigo, c.item_descricao)),
                                     c.item_codigo, c.item_descricao)
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      -- o pedido de CADA peça do mesmo SKU (o caminho é o índice do SKU; nunca o de
      -- todos os cancelados — no ensaio ×100 o planejador ia pelos 11 mil cancelados);
      -- a régua do cancelado é a de sempre (fn_pedido_cancelado), com a comparação
      -- barata antes (chamar a função peça a peça custava ~20 ms no ×100)
      cross join lateral (
        select p.numero from public.pedidos p
         where p.id = c.pedido_id
           and lower(p.situacao) like 'cancel%'
           and plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado'
        offset 0) x
     where c.tipo = 'unidade' and c.arquivado_em is null and c.pedido_id is not null
       and c.cancelada_em is null   -- SESSAO-48
       and c.item_codigo in (select i.codigo from itens i where i.codigo is not null)
       and c.pedido_id <> (select a.pedido_id from alvo a)
  ),
  em_producao as (
    select c.id, c.chave, c.origem, c.origem_numero, s.nome as setor_nome, et.nome as etapa_nome,
           -- a mais adiantada primeiro: setor mais à frente, etapa mais à frente, há mais tempo ali
           row_number() over (partition by c.chave
                              order by s.ordem desc, et.ordem desc nulls last, c.desde nulls last, c.id) as ordem,
           count(*) over (partition by c.chave) as iguais
      from candidatas c
      join public.plt_setores s on s.id = c.setor_atual_id and s.papel_no_fluxo = 'producao'
      left join public.plt_etapas et on et.id = c.etapa_atual_id
     where c.concluido_em is null
       and coalesce(c.qualidade_atual, 'perfeito') <> 'danificado'
       and not coalesce(et.eh_danificado, false)
       and c.chave in (select v.chave from vagas v)
  )
  select v.seq, v.k, v.n, e.id, e.setor_nome, e.etapa_nome, e.origem, e.origem_numero, e.iguais::int
    from vagas v
    join em_producao e on e.chave = v.chave and e.ordem = v.ordem
   order by v.seq, v.k;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_sugestoes_pagina(p_coluna text, p_cursor jsonb, p_lim integer, p_eu uuid, p_com_total boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_ids   bigint[];
  v_mais  boolean;
  v_itens jsonb;
  v_ult   public.plt_sugestoes%rowtype;
  v_prox  jsonb;
  v_total integer;
begin
  -- A página nasce primeiro, só pelo índice da coluna (E-172); os dados, só dela.
  if p_coluna in ('solicitacoes', 'backlog', 'fazendo') then
    if p_cursor is null then
      select array_agg(x.id order by x.o, x.id) into v_ids
        from (select s.id, -s.nivel as o from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) s
               where s.coluna = p_coluna
                 and s.coluna in ('solicitacoes', 'backlog', 'fazendo')
               order by -s.nivel, s.id
               limit p_lim + 1) x;
    else
      select array_agg(x.id order by x.o, x.id) into v_ids
        from (select s.id, -s.nivel as o from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) s
               where s.coluna = p_coluna
                 and s.coluna in ('solicitacoes', 'backlog', 'fazendo')
                 and (-s.nivel, s.id) > (-((p_cursor ->> 'nivel')::integer), (p_cursor ->> 'id')::bigint)
               order by -s.nivel, s.id
               limit p_lim + 1) x;
    end if;
  else
    if p_cursor is null then
      select array_agg(x.id order by x.movida_em desc, x.id desc) into v_ids
        from (select s.id, s.movida_em from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) s
               where s.coluna = p_coluna
                 and s.coluna in ('finalizada', 'recusada')
               order by s.movida_em desc, s.id desc
               limit p_lim + 1) x;
    else
      select array_agg(x.id order by x.movida_em desc, x.id desc) into v_ids
        from (select s.id, s.movida_em from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) s
               where s.coluna = p_coluna
                 and s.coluna in ('finalizada', 'recusada')
                 and (s.movida_em, s.id) < ((p_cursor ->> 'movida_em')::timestamptz, (p_cursor ->> 'id')::bigint)
               order by s.movida_em desc, s.id desc
               limit p_lim + 1) x;
    end if;
  end if;

  v_ids := coalesce(v_ids, '{}');
  v_mais := cardinality(v_ids) > p_lim;
  if v_mais then
    v_ids := v_ids[1:p_lim];
    select * into v_ult from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) plt_sugestoes where id = v_ids[p_lim];
    v_prox := case when p_coluna in ('solicitacoes', 'backlog', 'fazendo')
                   then jsonb_build_object('nivel', v_ult.nivel, 'id', v_ult.id)
                   else jsonb_build_object('movida_em', v_ult.movida_em, 'id', v_ult.id) end;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', s.id,
           'tipo', s.tipo,
           'nivel', s.nivel,
           'resumo', plt_privado.fn_sugestao_resumo(s.texto, 160),
           'autor_nome', u.nome,
           'minha', s.autor_id = p_eu,
           'criada_em', s.criada_em,
           'movida_em', s.movida_em,
           'arquivos', jsonb_array_length(s.anexos),
           'tipos_arquivo', (select coalesce(jsonb_agg(distinct plt_privado.fn_sugestao_tipo_arquivo(a ->> 'mime')), '[]'::jsonb)
                               from jsonb_array_elements(s.anexos) a),
           'teste', s.teste,
           'origem_id', s.origem_id,
           'devolvida_para_id', s.devolvida_para_id,
           'motivo_recusa', plt_privado.fn_sugestao_resumo(s.motivo_recusa, 140))
         order by o.ord), '[]'::jsonb)
    into v_itens
    from unnest(v_ids) with ordinality as o(id, ord)
    join (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) s on s.id = o.id
    left join public.plt_usuarios u on u.id = s.autor_id;

  if p_com_total then
    select count(*)::integer into v_total from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) s where s.coluna = p_coluna;
  end if;

  return jsonb_build_object('coluna', p_coluna, 'total', v_total, 'itens', v_itens, 'proximo', v_prox);
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_tempo_lote_do_card(p_card_id bigint)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select nullif(e.dados ->> 'lote', '')
    from (select * from public.plt_eventos where plt_eventos.espiao is null) e
   where e.card_id = p_card_id and e.tipo = 'execucao_iniciada'
     and not exists (select 1 from (select * from public.plt_eventos where plt_eventos.espiao is null) x
                      where x.card_id = p_card_id and x.tipo = 'estorno' and x.evento_referencia_id = e.id)
   order by e.ocorrido_em desc, e.id desc
   limit 1;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_tempo_trabalho_da_pessoa(p_usuario uuid, p_de date, p_ate date, p_limite integer DEFAULT NULL::integer, p_auxiliar boolean DEFAULT NULL::boolean, p_por_tempo boolean DEFAULT false)
 RETURNS TABLE(passagem_id bigint, card_id bigint, setor_id bigint, etapa_id bigint, auxiliar boolean, iniciou_em timestamp with time zone, finalizou_em timestamp with time zone, em_andamento boolean, segundos bigint, pausado_s bigint, motivos jsonb, especial_s bigint, motivos_especiais jsonb, motivo_aberto text, especial_aberto boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with t as (
    select t.*, (case when t.fim is not null then t.segundos else plt_privado.fn_tempo_trecho_agora_s(t) end) as s
      from public.plt_tempo_trechos t
     where t.usuario_id = p_usuario and t.dia between p_de and p_ate and not t.descartado
  ),
  g as (
    select t.passagem_id, t.card_id, t.setor_id, max(t.etapa_id) as etapa_id, bool_and(t.papel = 'auxilio') as auxiliar,
           min(t.inicio) as ini, case when bool_or(t.fim is null) then null else max(t.fim) end as fim,
           bool_or(t.fim is null) as andamento, floor(sum(t.s))::bigint as seg
      from t
     group by t.passagem_id, t.card_id, t.setor_id
  ),
  -- só a página que a tela mostra (os mais novos, ou os de mais tempo) ganha o parado e os motivos
  gl as (
    select g.* from g
     where p_auxiliar is null or g.auxiliar = p_auxiliar
     order by case when p_por_tempo then g.seg end desc nulls last, g.ini desc
     limit p_limite
  )
  select g.passagem_id, g.card_id, g.setor_id, g.etapa_id, g.auxiliar, g.ini, g.fim, g.andamento, g.seg,
         pz.pausado_s, pz.motivos, pz.especial_s, pz.motivos_especiais, pz.motivo_aberto, pz.especial_aberto
    from gl g
    cross join lateral (
      select coalesce(floor(sum(coalesce(pp.segundos_uteis, extract(epoch from now() - pp.inicio)))), 0)::bigint as pausado_s,
             coalesce(jsonb_agg(distinct coalesce(nullif(e.dados ->> 'motivo', ''), m.texto))
                        filter (where coalesce(nullif(e.dados ->> 'motivo', ''), m.texto) is not null), '[]'::jsonb) as motivos,
             coalesce(floor(sum(coalesce(pp.segundos_uteis, extract(epoch from now() - pp.inicio))) filter (where pp.especial)), 0)::bigint as especial_s,
             coalesce(jsonb_agg(distinct m.texto) filter (where pp.especial and m.texto is not null), '[]'::jsonb) as motivos_especiais,
             max(coalesce(nullif(e.dados ->> 'motivo', ''), m.texto)) filter (where pp.fim is null) as motivo_aberto,
             coalesce(bool_or(pp.especial) filter (where pp.fim is null), false) as especial_aberto
        from public.plt_pessoa_pausas pp
        left join (select * from public.plt_eventos where plt_eventos.espiao is null) e on e.id = pp.evento_id
        left join public.plt_motivos m on m.id = pp.motivo_id
       where pp.usuario_id = p_usuario and pp.card_id = g.card_id
         -- a pausa que fechou o último trecho também é do card (inicio = fim)
         and pp.inicio >= g.ini and pp.inicio <= coalesce(g.fim, now())
         and (pp.setor_id is null or pp.setor_id = g.setor_id)
    ) pz;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_troca_avaliar(p_peca_id bigint, p_numero integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_a      jsonb;
  v_pb     public.pedidos%rowtype;
  v_b      public.plt_cards%rowtype;
  v_cli    text;
  v_cands  jsonb := '[]'::jsonb;
  v_motivo text;
  v_iguais integer := 0;
  r        record;
  v_pec    jsonb;
  v_par    jsonb;
begin
  v_a := plt_privado.fn_troca_peca(p_peca_id);
  if p_numero is null or not coalesce((v_a ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', coalesce((v_a ->> 'ok')::boolean, false), 'motivo', v_a ->> 'motivo',
                              'origem', v_a);
  end if;
  if p_numero = (v_a ->> 'numero')::int then
    return jsonb_build_object('ok', false, 'motivo', 'É o mesmo pedido da peça.', 'origem', v_a);
  end if;
  select p.* into v_pb
    from public.pedidos p
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.pedido_id = p.id and c.tipo = 'pedido'
   where p.numero = p_numero
   order by (c.arquivado_em is null) desc, p.id desc
   limit 1;
  if v_pb.id is null then
    return jsonb_build_object('ok', false, 'origem', v_a, 'motivo',
      case when exists (select 1 from public.pedidos p where p.numero = p_numero)
           then format('O pedido %s ainda não chegou ao PCP.', p_numero)
           else format('Não achei o pedido %s.', p_numero) end);
  end if;
  select * into v_b from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_pb.id and tipo = 'pedido';
  if v_b.entrega_evento_id is not null or v_b.arquivado_em is not null
     or plt_privado.fn_situacao_normalizada(v_pb.situacao) = 'entregue' then
    return jsonb_build_object('ok', false, 'origem', v_a, 'motivo', format('O pedido %s já foi entregue.', p_numero));
  end if;
  if plt_privado.fn_pedido_cancelado(v_pb.id) then
    return jsonb_build_object('ok', false, 'origem', v_a, 'motivo', format('O pedido %s foi cancelado.', p_numero));
  end if;
  select coalesce(c.nome, '') into v_cli from public.clientes c where c.id = v_pb.cliente_id;

  -- as peças vivas do outro pedido com o mesmo móvel (o índice da vaga: pedido_id)
  for r in
    select u.id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
     where u.pedido_id = v_pb.id and u.tipo = 'unidade' and u.arquivado_em is null
       and plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(u.item_codigo, u.item_descricao),
                                     u.item_codigo, u.item_descricao) = v_a ->> 'chave'
     order by u.item_seq, u.indice_unidade, u.id
  loop
    v_iguais := v_iguais + 1;
    v_pec := plt_privado.fn_troca_peca(r.id);
    v_par := plt_privado.fn_troca_par(v_a, v_pec);
    if coalesce((v_par ->> 'ok')::boolean, false) then
      v_cands := v_cands || jsonb_build_array(v_pec || jsonb_build_object('tiny', v_par -> 'tiny',
                                                                         'comparacao', (v_par ->> 'comparacao')::int));
    elsif v_motivo is null then
      v_motivo := v_par ->> 'motivo';
    end if;
  end loop;

  -- a menos adiantada primeiro (⏳ provisória: a que vem marcada na janela de liberar peça)
  select coalesce(jsonb_agg(c order by (c -> 'adiantamento' ->> 0)::int, (c -> 'adiantamento' ->> 1)::int,
                                       (c -> 'adiantamento' ->> 2)::int, (c ->> 'peca_id')::bigint), '[]'::jsonb)
    into v_cands
    from jsonb_array_elements(v_cands) c;

  if jsonb_array_length(v_cands) = 0 then
    v_motivo := coalesce(v_motivo, case when v_iguais = 0 then format(
      'O pedido %s não tem esse móvel (o mesmo produto, cor e medidas) em produção.', p_numero) end,
      format('Nenhuma peça desse móvel no pedido %s pode trocar agora.', p_numero));
  end if;
  return jsonb_build_object(
    'ok', jsonb_array_length(v_cands) > 0,
    'motivo', case when jsonb_array_length(v_cands) = 0 then v_motivo end,
    'origem', v_a,
    'destino', jsonb_build_object('numero', v_pb.numero, 'pedido_id', v_pb.id, 'card_pedido_id', v_b.id,
                                  'cliente', coalesce(v_cli, ''), 'situacao_tiny', v_pb.situacao,
                                  'entrega_prevista', plt_privado.fn_data_entrega(v_pb.id, v_pb.data_prevista)),
    'candidatas', v_cands);
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_troca_peca(p_peca_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_p      public.plt_cards%rowtype;
  v_s      public.plt_setores%rowtype;
  v_e      public.plt_etapas%rowtype;
  v_ped    public.pedidos%rowtype;
  v_pc     public.plt_cards%rowtype;
  v_exec   text;
  v_porque text;
  v_pronta boolean;
begin
  select * into v_p from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_peca_id;
  if v_p.id is null or v_p.tipo <> 'unidade' then
    return jsonb_build_object('ok', false, 'motivo', 'Peça não encontrada.');
  end if;
  select * into v_s from public.plt_setores where id = v_p.setor_atual_id;
  select * into v_e from public.plt_etapas where id = v_p.etapa_atual_id;
  select * into v_ped from public.pedidos where id = v_p.pedido_id;
  select * into v_pc from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_p.pedido_id and tipo = 'pedido';
  select u.nome into v_exec from public.plt_usuarios u where u.id = v_p.executor_atual_id;
  v_pronta := coalesce(v_s.codigo, '') = 'aguardo';

  v_porque := case
    when v_p.pedido_id is null
      then 'Esta peça não é de um pedido (peça de reposição de estoque entra pela liberação de unidades).'
    when v_p.arquivado_em is not null
      then 'Esta peça não está mais no quadro (entregue, usada noutro pedido ou arquivada).'
    when v_p.cancelada_em is not null or coalesce(v_e.cancela_fabricacao, false)
      then 'A fabricação desta peça foi cancelada.'
    when coalesce(v_e.eh_danificado, false) or coalesce(v_p.qualidade_atual, 'perfeito') = 'danificado'
      then 'Peça danificada não troca de pedido.'
    when v_p.retirada_parcial_em is not null
      then 'Esta peça saiu da produção numa entrega parcial.'
    when v_p.destino_pendente_em is not null
      then 'O pedido desta peça foi cancelado e ela espera a logística decidir o destino.'
    when v_p.ajuste_destino is not null
      then 'Peça de ajuste não troca de pedido — ela segue o ajuste.'
    when coalesce(v_s.codigo, '') = 'rotas'
      then 'A peça já está em ROTAS — não troca de pedido.'
    when coalesce(v_s.codigo, '') = 'estoque'
      then 'A peça está no ESTOQUE — não troca de pedido.'
    when not (coalesce(v_s.papel_no_fluxo, '') = 'producao' or v_pronta)
      then format('A peça está em %s — só troca de pedido a peça em produção ou em %s.',
                  coalesce(v_s.nome, 'outro lugar'),
                  coalesce((select s2.nome from public.plt_setores s2 where s2.codigo = 'aguardo'), 'PEDIDOS EM AGUARDO'))
    when v_pc.id is null
      then 'O pedido desta peça não está no PCP.'
    when v_pc.entrega_evento_id is not null or v_pc.arquivado_em is not null
         or plt_privado.fn_situacao_normalizada(v_ped.situacao) = 'entregue'
      then format('O pedido %s já foi entregue.', v_ped.numero)
    when plt_privado.fn_pedido_cancelado(v_p.pedido_id)
      then format('O pedido %s foi cancelado.', v_ped.numero)
  end;

  return jsonb_build_object(
    'ok', v_porque is null, 'motivo', v_porque,
    'peca_id', v_p.id, 'descricao', v_p.item_descricao,
    'indice', v_p.indice_unidade, 'total', v_p.total_unidades,
    'item_seq', v_p.item_seq, 'item_codigo', v_p.item_codigo,
    'card_pai_id', v_p.card_pai_id,
    'pai_reposicao', exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) r where r.id = v_p.card_pai_id and r.tipo = 'reposicao'),
    'chave', plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(v_p.item_codigo, v_p.item_descricao),
                                       v_p.item_codigo, v_p.item_descricao),
    'pedido_id', v_p.pedido_id, 'numero', v_ped.numero, 'card_pedido_id', v_pc.id,
    'situacao_tiny', v_ped.situacao,
    'tiny_adiantado', coalesce(plt_privado.fn_tiny_adiantou(v_ped.situacao), false),
    'entrega_prevista', case when v_ped.id is not null then plt_privado.fn_data_entrega(v_ped.id, v_ped.data_prevista) end,
    'programado_para', (select pr.data_entrega from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr where pr.card_id = v_pc.id),
    'setor_id', v_s.id, 'setor', v_s.nome, 'etapa', v_e.nome,
    'onde', concat_ws(' · ', v_s.nome, v_e.nome),
    'executor', v_exec, 'pausado', v_p.pausado_em is not null,
    'pronta', v_pronta,
    'adiantamento', jsonb_build_array(case when v_pronta then 1 else 0 end,
                                      coalesce(v_s.ordem, 0), coalesce(v_e.ordem, 0)));
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_unidades_em_aguardo()
 RETURNS TABLE(unidade_id bigint, card_pedido_id bigint, pedido_id bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select u.id, pc.id, u.pedido_id
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
    join public.plt_setores s on s.id = u.setor_atual_id and s.papel_no_fluxo = 'terminal'
                               and s.codigo <> 'devolucao'  -- SESSAO-31 (D-129): em decisão não é aguardo
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.pedido_id = u.pedido_id and pc.tipo = 'pedido'
   where u.tipo = 'unidade'
     and u.pedido_id is not null
     and u.arquivado_em is null
     and pc.arquivado_em is null
     and pc.lancado_rotas_em is null;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_unidades_ja_entregues(p_pedido_id bigint)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select count(*)::int
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
   where u.pedido_id = p_pedido_id
     and u.tipo = 'unidade'
     and u.arquivado_em is not null
     and (select a.dados ->> 'motivo'
            from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) a
           where a.card_id = u.id and a.tipo = 'card_arquivado'
           order by a.id desc limit 1) = 'entregue';
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_vagas_pedido(p_pedido_id bigint)
 RETURNS TABLE(seq integer, indice integer, total integer, codigo text, descricao text, chave text, card_id bigint, reserva_card_id bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  -- plpgsql: o plano fica guardado na sessão (a função SQL replanejaria a cada chamada)
  return query
  with vagas as (
    select v.seq, k.k as indice, v.unidades as total, v.codigo, v.descricao,
           plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(v.codigo, v.descricao),
                                     v.codigo, v.descricao) as chave
      from plt_privado.vw_itens_producao v
      cross join lateral generate_series(1, v.unidades) as k(k)
     where v.pedido_id = p_pedido_id and v.unidades >= 1
  ),
  -- a peça carrega o produto dela (o retrato do item quando nasceu)
  pecas as (
    select u.id, u.item_seq, u.indice_unidade,
           plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(u.item_codigo, u.item_descricao),
                                     u.item_codigo, u.item_descricao) as chave
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
     where u.pedido_id = p_pedido_id and u.tipo = 'unidade'
  ),
  -- 1º o mesmo produto na mesma posição; 2º o mesmo produto na ordem das posições
  exatas as (
    select distinct on (va.seq, va.indice) va.seq, va.indice, p.id
      from vagas va
      join pecas p on p.chave = va.chave and p.item_seq = va.seq and p.indice_unidade = va.indice
     order by va.seq, va.indice, p.id
  ),
  resto_v as (
    select va.seq, va.indice, va.chave,
           row_number() over (partition by va.chave order by va.seq, va.indice) as n
      from vagas va
     where not exists (select 1 from exatas e where e.seq = va.seq and e.indice = va.indice)
  ),
  resto_p as (
    select p.id, p.chave,
           row_number() over (partition by p.chave order by p.item_seq, p.indice_unidade, p.id) as n
      from pecas p
     where not exists (select 1 from exatas e where e.id = p.id)
  ),
  com_peca as (
    select e.seq, e.indice, e.id from exatas e
    union all
    select rv.seq, rv.indice, rp.id
      from resto_v rv join resto_p rp on rp.chave = rv.chave and rp.n = rv.n
  ),
  -- a peça do ESTOQUE que a venda reservou cobre a vaga ainda sem peça
  sem_peca as (
    select va.seq, va.indice, va.chave
      from vagas va
     where not exists (select 1 from com_peca c where c.seq = va.seq and c.indice = va.indice)
  ),
  reservas as (
    select c.id, c.reservada_item_seq as seq, c.reservada_indice as indice,
           'p:' || c.produto_tiny_id as chave
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.reservada_pedido_id = p_pedido_id and c.arquivado_em is null
  ),
  res_exatas as (
    select distinct on (s.seq, s.indice) s.seq, s.indice, r.id
      from sem_peca s
      join reservas r on r.chave = s.chave and r.seq = s.seq and r.indice = s.indice
     order by s.seq, s.indice, r.id
  ),
  res_v as (
    select s.seq, s.indice, s.chave,
           row_number() over (partition by s.chave order by s.seq, s.indice) as n
      from sem_peca s
     where not exists (select 1 from res_exatas e where e.seq = s.seq and e.indice = s.indice)
  ),
  res_p as (
    select r.id, r.chave,
           row_number() over (partition by r.chave order by r.seq, r.indice, r.id) as n
      from reservas r
     where not exists (select 1 from res_exatas e where e.id = r.id)
  ),
  com_reserva as (
    select e.seq, e.indice, e.id from res_exatas e
    union all
    select v.seq, v.indice, p.id
      from res_v v join res_p p on p.chave = v.chave and p.n = v.n
  )
  select va.seq, va.indice, va.total, va.codigo, va.descricao, va.chave, cp.id, cr.id
    from vagas va
    left join com_peca cp on cp.seq = va.seq and cp.indice = va.indice
    left join com_reserva cr on cr.seq = va.seq and cr.indice = va.indice
   order by va.seq, va.indice;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_vinculo_rotulo(p_tipo text, p_id bigint)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case p_tipo
           when 'pedido' then (select 'Pedido ' || p.numero from public.pedidos p where p.id = p_id)
           when 'produto' then (select coalesce('SKU ' || nullif(btrim(pr.codigo), '') || ' · ', '') || coalesce(pr.descricao, 'Produto')
                                  from public.produtos pr where pr.tiny_id = p_id)
           when 'peca' then (select coalesce(c.item_descricao, 'Peça')
                                    || coalesce(' (' || c.indice_unidade || '/' || c.total_unidades || ')', '')
                                    || coalesce(' · Pedido ' || p.numero, '')
                               from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c left join public.pedidos p on p.id = c.pedido_id
                              where c.id = p_id)
         end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_vinculo_valido(p_tipo text, p_id bigint)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case
           when p_tipo is null and p_id is null then true
           when p_tipo = 'pedido'  then exists (select 1 from public.pedidos p where p.id = p_id)
           when p_tipo = 'produto' then exists (select 1 from public.produtos pr where pr.tiny_id = p_id)
           when p_tipo = 'peca'    then exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_id and c.tipo = 'unidade')
           else false
         end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_volta_pcp_resumo(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
           'desde', c.volta_pcp_em,
           'situacao_pedida', c.volta_pcp_situacao,
           'situacao_tiny', p.situacao,
           'estado', case when f.pedido_id is null or f.motivo <> 'volta_pcp' then 'aceito'
                          when f.parado_em is not null then 'parado'
                          when f.ultimo_erro is not null then 'falhando'
                          else 'esperando' end)
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
    join public.pedidos p on p.id = c.pedido_id
    left join public.plt_tiny_pedido_fila f on f.pedido_id = c.pedido_id
   where c.id = p_card_id and c.volta_pcp_em is not null;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_voltar_pcp_estado(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card     public.plt_cards%rowtype;
  v_setor    public.plt_setores%rowtype;
  v_etapa    public.plt_etapas%rowtype;
  v_p        public.pedidos%rowtype;
  v_pc       public.plt_cards%rowtype;
  v_pai      public.plt_cards%rowtype;
  v_produto  bigint;
  v_catalogo boolean := false;
  v_porque   text;
  v_volta_ok boolean := false;
  v_fora     text;
  v_volta_nao text;
  v_rep_nao  text;
  v_executor text;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if v_card.id is null then
    return jsonb_build_object('pode', false, 'porque_nao', 'Peça não encontrada.');
  end if;
  select * into v_setor from public.plt_setores where id = v_card.setor_atual_id;
  select * into v_etapa from public.plt_etapas where id = v_card.etapa_atual_id;
  select u.nome into v_executor from public.plt_usuarios u where u.id = v_card.executor_atual_id;

  v_porque := case
    when v_card.tipo <> 'unidade' then 'Só a peça do quadro volta ao PCP (card avulso e card de pedido não).'
    when v_card.arquivado_em is not null then 'Esta peça não está mais no quadro.'
    when v_card.cancelada_em is not null then 'A fabricação desta peça foi cancelada.'
    when v_card.destino_pendente_em is not null
      then 'O pedido desta peça foi cancelado e ela espera a logística decidir o destino (Estoque → "Para onde vai este móvel?").'
    when v_card.ajuste_destino is not null then 'Peça de ajuste não nasceu no PCP — ela segue o ajuste.'
    when coalesce(v_setor.papel_no_fluxo, '') <> 'producao' then 'Só peça em setor de produção volta ao PCP.'
    when coalesce(v_etapa.cancela_fabricacao, false) then 'A peça está numa coluna que cancela a fabricação.'
  end;

  if v_card.pedido_id is not null then
    select * into v_p from public.pedidos where id = v_card.pedido_id;
    select * into v_pc from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_card.pedido_id and tipo = 'pedido';
    v_fora := case
      when v_pc.id is null then 'o pedido não tem card no PCP'
      when plt_privado.fn_pedido_cancelado(v_card.pedido_id) or v_pc.cancelado_plataforma_em is not null then 'foi cancelado'
      when v_pc.entrega_evento_id is not null then 'já foi entregue'
      when v_pc.arquivado_em is not null then 'foi arquivado'
      when v_pc.removido_pcp_motivo = 'oculto' then 'foi ocultado do PCP'
      when v_pc.removido_pcp_em is not null then 'saiu do PCP'
      when plt_privado.fn_fora_do_pcp(v_p.situacao, v_pc.volta_pcp_em, v_pc.removido_pcp_em,
                                      v_pc.pedido_id in (select x.pedido_id from public.plt_pedidos_excluidos_tiny x),
                                      v_pc.cancelado_plataforma_em)
        then 'o Tiny já o levou adiante ("' || coalesce(v_p.situacao, '') || '")'
    end;
    v_volta_ok := v_fora is null;
    if not v_volta_ok then
      v_volta_nao := 'O pedido ' || coalesce(v_p.numero::text, '') || ' ' || v_fora || ' — a peça só pode virar reposição de estoque.';
    end if;
    v_produto := coalesce(v_card.produto_tiny_id, plt_privado.fn_produto_do_item(v_card.item_codigo, v_card.item_descricao));
    select exists (select 1 from public.produtos pr
                    where pr.tiny_id = v_produto and pr.situacao = 'A' and pr.tipo_estoque_efetivo = 'movel')
      into v_catalogo;
    if not v_catalogo then
      v_rep_nao := 'Este móvel não está no catálogo do estoque (personalizado ou fora do Tiny) — ele só pode voltar ao PCP.';
    end if;
  else
    select * into v_pai from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = v_card.card_pai_id;
    if v_pai.tipo is distinct from 'reposicao' then
      v_volta_nao := 'Esta peça não é de um pedido nem de uma reposição de estoque.';
    end if;
    v_rep_nao := 'A peça já é de reposição de estoque — use "Voltar para o PCP".';
  end if;
  if v_porque is null and v_volta_nao is not null and v_rep_nao is not null then
    v_porque := v_volta_nao;
  end if;

  return jsonb_build_object(
    'card_id', v_card.id, 'descricao', v_card.item_descricao, 'indice', v_card.indice_unidade,
    'total', v_card.total_unidades, 'pedido_id', v_card.pedido_id, 'numero', v_p.numero,
    'card_pedido_id', v_pc.id, 'reposicao_id', case when v_pai.tipo = 'reposicao' then v_pai.id end,
    'reposicao_viva', v_pai.tipo = 'reposicao' and v_pai.arquivado_em is null,
    'setor_id', v_setor.id, 'setor', v_setor.nome, 'etapa_id', v_etapa.id, 'etapa', v_etapa.nome,
    'executor', v_executor, 'pausado', v_card.pausado_em is not null,
    'produto_tiny_id', v_produto,
    'pode', v_porque is null, 'porque_nao', v_porque,
    'voltar', jsonb_build_object('pode', v_porque is null and v_volta_nao is null, 'porque_nao', v_volta_nao),
    'reposicao', jsonb_build_object('pode', v_porque is null and v_rep_nao is null, 'porque_nao', v_rep_nao));
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_voltou_producao_resumo(p_pedido_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with v as (
    select c.id, c.voltou_pcp_evento_id, c.voltou_pcp_reposicao_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.voltou_pcp_pedido_id = p_pedido_id and c.voltou_pcp_em is not null
  ),
  u as (select max(v.voltou_pcp_evento_id) as id from v)
  select jsonb_build_object(
           'voltar', (select count(*) from v where v.voltou_pcp_reposicao_id is null),
           'reposicao', (select count(*) from v where v.voltou_pcp_reposicao_id is not null),
           'ultimo', (select jsonb_build_object('escolha', e.dados ->> 'escolha', 'motivo', e.dados ->> 'motivo',
                                                'observacao', e.dados ->> 'observacao', 'setor', e.dados ->> 'setor',
                                                'etapa', e.dados ->> 'etapa', 'em', e.ocorrido_em, 'por', pu.nome)
                        from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                        left join public.plt_usuarios pu on pu.id = e.usuario_id
                       where e.id = (select u.id from u)));
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_abertura(p_rota text DEFAULT NULL::text, p_meu_painel boolean DEFAULT false, p_contexto jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_id      uuid;
  v_perfil  jsonb;
  v_setores bigint[];
  v_ret     jsonb;
  v_ctx     jsonb := '{}'::jsonb;
begin
  -- SESSAO-74: o perfil com o nível, as áreas, o cargo e as permissões, numa leitura só
  v_perfil := plt_privado.fn_meu_perfil();
  v_id := (v_perfil ->> 'id')::uuid;

  -- O instante da leitura: o canal pessoal entra pedindo a reprise desde aqui
  -- (nada que saia entre ler e ouvir se perde).
  v_ret := jsonb_build_object('agora_ms', floor(extract(epoch from clock_timestamp()) * 1000)::bigint);
  if v_id is null then
    return v_ret || jsonb_build_object('perfil', null, 'vinculos', '[]'::jsonb);
  end if;

  if p_rota is not null and length(p_rota) > 300 then
    p_rota := left(p_rota, 300);
  end if;

  select coalesce(array_agg(us.setor_id order by us.setor_id), '{}') into v_setores
    from public.plt_usuario_setores us where us.usuario_id = v_id;

  v_ret := v_ret || jsonb_build_object(
    'perfil', v_perfil,
    'vinculos', plt_privado.fn_meus_vinculos(),
    'setores', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'codigo', s.codigo, 'nome', s.nome, 'papel_no_fluxo', s.papel_no_fluxo,
               'ordem', s.ordem, 'ativo', s.ativo, 'limite_execucoes_por_pessoa', s.limite_execucoes_por_pessoa,
               'modo_delegacao', s.modo_delegacao, 'qualidade_envio_tipos', s.qualidade_envio_tipos,
               'qualidade_recebimento_tipos', s.qualidade_recebimento_tipos)
             order by s.ordem, s.id)
        from public.plt_setores s where s.ativo), '[]'::jsonb),
    'avisos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'tipo', a.tipo, 'titulo', a.titulo, 'corpo', a.corpo, 'card_id', a.card_id,
               'lida_em', a.lida_em, 'criada_em', a.criada_em)
             order by a.criada_em desc, a.id desc)
        from (select n.id, n.tipo, n.titulo, n.corpo, n.card_id, n.lida_em, n.criada_em
                from (select * from public.plt_notificacoes where (plt_notificacoes.espiao is null or plt_notificacoes.espiao = plt_privado.fn_espiao_atual())) n
               where n.destinatario_id = v_id
               order by n.criada_em desc, n.id desc limit 20) a), '[]'::jsonb),
    'conversas', coalesce((
      select jsonb_agg(to_jsonb(c) - 'ordinality' order by c.ordinality)
        -- ↩️ SESSAO-68 (o dono, 02/12): as fixadas (até 5) + 7 (o teto é do banco)
        from public.plt_fn_chat_conversas_v2('todas', null::text, null::timestamptz, null::bigint, 7, null::bigint) with ordinality as c), '[]'::jsonb),
    -- SESSAO-68: as três chaves do chat (Chamadas, Gravação, Avisos com o
    -- sistema fechado) — desligada = nenhum botão e nenhum pedaço baixado
    'chat_recursos', plt_privado.fn_chat_recursos(),
    'tarefas', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.criada_em, t.id)
        from (select tt.id, tt.titulo, tt.descricao, tt.card_id, tt.setor_id, tt.responsavel_id, tt.criada_por_id,
                     tt.delegacao, tt.situacao, tt.prazo, tt.iniciada_em, tt.concluida_em, tt.criada_em,
                     tt.tarefa_mae_id, tt.origem, tt.evento_referencia_id, tt.privada, tt.tempo_acumulado
                from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) tt
               where tt.responsavel_id = v_id and tt.situacao <> 'concluida' and tt.tarefa_mae_id is null) t), '[]'::jsonb),
    'execucoes', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.iniciou_em, x.evento_inicio_id)
        from public.plt_fn_minhas_execucoes() x), '[]'::jsonb),
    -- SESSAO-38 (D-172): a régua do tempo útil (o horário de cada setor e as
    -- pausas de setor) — o card conta só o expediente, no aparelho
    'regua_tempo', public.plt_fn_regua_tempo(),
    -- migration 80: os catálogos que os quadros, o PCP, os pedidos e a janela
    -- do card usam (antes: 2 leituras a mais ao abrir qualquer um deles)
    'etiquetas', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'nome', e.nome, 'cor', e.cor, 'arquivada_em', e.arquivada_em)
             order by e.nome)
        from public.plt_etiquetas e), '[]'::jsonb),
    'campos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', c.id, 'nome', c.nome, 'tipo', c.tipo, 'opcoes', c.opcoes, 'em_pecas', c.em_pecas,
               'em_pedidos', c.em_pedidos, 'em_avulsos', c.em_avulsos, 'arquivado_em', c.arquivado_em)
             order by c.nome)
        from public.plt_campos c), '[]'::jsonb));

  if p_meu_painel then
    v_ret := v_ret || jsonb_build_object('meu_painel', jsonb_build_object(
      'cards', coalesce((
        select jsonb_agg(to_jsonb(c) order by c.desde nulls last, c.id)
          from (select cc.id, cc.tipo, cc.pedido_id, cc.card_pai_id, cc.item_seq, cc.item_codigo, cc.item_descricao,
                       cc.indice_unidade, cc.total_unidades, cc.setor_atual_id, cc.etapa_atual_id, cc.desde,
                       cc.executor_atual_id, cc.responsavel_id, cc.delegado_em, cc.qualidade_atual, cc.concluido_em,
                       cc.pausado_em, cc.liberado_completo_em, cc.produto_tiny_id, cc.etiquetas, cc.parecer_pendente_id
                  from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cc
                 where cc.responsavel_id = v_id and cc.concluido_em is null and cc.arquivado_em is null) c), '[]'::jsonb),
      'setores_chave', array_to_string(v_setores, ','),
      'tarefas_sistema', case when cardinality(v_setores) = 0 then '[]'::jsonb else coalesce((
        select jsonb_agg(to_jsonb(t) order by t.criada_em, t.id)
          from (select tt.id, tt.titulo, tt.descricao, tt.card_id, tt.setor_id, tt.responsavel_id, tt.criada_por_id,
                       tt.delegacao, tt.situacao, tt.prazo, tt.iniciada_em, tt.concluida_em, tt.criada_em,
                       tt.tarefa_mae_id, tt.origem, tt.evento_referencia_id, tt.privada, tt.tempo_acumulado
                  from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) tt
                 where tt.origem = 'sistema' and tt.setor_id = any (v_setores) and tt.situacao <> 'concluida') t), '[]'::jsonb) end,
      'fila_prioridade', coalesce((select u.fila_prioridade from public.plt_usuarios u where u.id = v_id), '[]'::jsonb),
      'metas', coalesce((
        select jsonb_agg(to_jsonb(m) - 'ordinality' order by m.ordinality)
          from public.plt_fn_metas_painel(false, 20, 0) with ordinality as m), '[]'::jsonb)));
  end if;

  -- O gesto de abrir: o registro da navegação da 1ª rota (que já carimba a
  -- presença) — o que a casca gravava em duas requisições a mais. Sem rota é a
  -- releitura do perfil depois de um gesto (editar o perfil, o tema): nada a
  -- gravar — a presença já veio do próprio gesto.
  if p_rota is not null and length(btrim(p_rota)) > 0 then
    -- ↩️ SESSAO-48 (frente 5): a 1ª abertura de cada PÁGINA diz por que abriu —
    -- o navegador (navegou, atualizou, voltou; a aba descartada) e a própria
    -- plataforma (versão nova, pedaço sumido, troca de setor). Só o que o banco
    -- conhece entra na trilha; sem contexto (a tela de antes ou trocar de conta
    -- sem recarregar), '{}' como sempre — não é abertura.
    if jsonb_typeof(p_contexto) = 'object' then
      v_ctx := jsonb_build_object('abertura', true)
        || case when p_contexto->>'carga' in ('navigate', 'reload', 'back_forward', 'prerender')
                then jsonb_build_object('carga', p_contexto->>'carga') else '{}'::jsonb end
        || case when p_contexto->'descartada' = 'true'::jsonb
                then jsonb_build_object('descartada', true) else '{}'::jsonb end
        || case when p_contexto->>'recarga' in ('versao_nova', 'versao_nova_botao', 'pedaco_sumido', 'troca_setor')
                then jsonb_build_object('recarga', p_contexto->>'recarga') else '{}'::jsonb end
        || case when jsonb_typeof(p_contexto->'versao') = 'string' and (p_contexto->>'versao') ~ '^[0-9a-f]{6,40}$'
                then jsonb_build_object('versao', p_contexto->>'versao') else '{}'::jsonb end;
    end if;
    perform public.plt_fn_registrar_log('navegacao', p_rota, v_ctx);
  end if;

  return v_ret;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_auditoria(p_limite integer DEFAULT 30, p_antes_em timestamp with time zone DEFAULT NULL::timestamp with time zone, p_antes_id bigint DEFAULT NULL::bigint, p_usuario uuid DEFAULT NULL::uuid, p_acoes text[] DEFAULT NULL::text[], p_desde timestamp with time zone DEFAULT NULL::timestamp with time zone, p_ate timestamp with time zone DEFAULT NULL::timestamp with time zone, p_busca text DEFAULT NULL::text, p_sistema boolean DEFAULT NULL::boolean)
 RETURNS TABLE(id bigint, criado_em timestamp with time zone, usuario_id uuid, usuario_nome text, acao text, rota text, contexto jsonb, pedido_numero integer, card_tipo text, setor_origem text, setor_destino text, etapa_origem text, etapa_destino text, motivo text, tem_mais boolean, contagem_total bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu     uuid    := plt_privado.fn_usuario_atual();
  v_busca  text    := nullif(btrim(coalesce(p_busca, '')), '');
  v_cards  bigint[];
  v_lim    integer := least(greatest(coalesce(p_limite, 30), 1), 100);
  v_total  bigint;
begin
  if v_eu is null or not plt_privado.fn_pode('super.auditoria') then
    raise exception 'Você não tem acesso à auditoria.' using errcode = 'insufficient_privilege';
  end if;
  if v_busca is not null and length(v_busca) > 120 then
    raise exception 'Busca longa demais (até 120 caracteres).';
  end if;
  -- só dígitos: pode ser o nº de um pedido — os cards dele entram na busca
  if v_busca ~ '^[0-9]{3,9}$' then
    select coalesce(array_agg(c.id), '{}') into v_cards
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c join public.pedidos p on p.id = c.pedido_id
     where p.numero = v_busca::integer;
  end if;

  -- O total só na 1ª página, até 10.001 (a tela mostra "10.000+").
  if p_antes_em is null then
    select count(*) into v_total from (
      select 1
        from (select * from public.plt_logs_atividade where (plt_logs_atividade.espiao is null or plt_logs_atividade.espiao = plt_privado.fn_espiao_atual())) l
       where (p_usuario is null or l.usuario_id = p_usuario)
         and (p_acoes is null or cardinality(p_acoes) = 0 or l.acao = any (p_acoes))
         and (p_desde is null or l.criado_em >= p_desde)
         and (p_ate is null or l.criado_em < p_ate)
         and (p_sistema is null
              or (p_sistema and l.usuario_id is null)
              or (not p_sistema and l.usuario_id is not null))
         and (v_busca is null
              or l.acao ilike '%' || v_busca || '%'
              or l.rota ilike '%' || v_busca || '%'
              or l.contexto::text ilike '%' || v_busca || '%'
              or (cardinality(v_cards) > 0
                  and (case when l.contexto->>'card_id' ~ '^[0-9]+$'
                            then (l.contexto->>'card_id')::bigint end) = any (v_cards)))
         -- D-51: tarefa pessoal PRIVADA não aparece nem para o admin (só para quem a criou)
         and not (l.acao like 'tarefa\_%'
                  and exists (select 1 from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) t
                               where t.id = case when l.contexto->>'tarefa_id' ~ '^[0-9]+$'
                                                 then (l.contexto->>'tarefa_id')::bigint end
                                 and t.privada
                                 and t.criada_por_id is distinct from v_eu))
       limit 10001) x;
  end if;

  return query
  with pagina as (
    select l.id, l.criado_em, l.usuario_id, l.acao, l.rota, l.contexto
      from (select * from public.plt_logs_atividade where (plt_logs_atividade.espiao is null or plt_logs_atividade.espiao = plt_privado.fn_espiao_atual())) l
     where (p_usuario is null or l.usuario_id = p_usuario)
       and (p_acoes is null or cardinality(p_acoes) = 0 or l.acao = any (p_acoes))
       and (p_desde is null or l.criado_em >= p_desde)
       and (p_ate is null or l.criado_em < p_ate)
       and (p_sistema is null
            or (p_sistema and l.usuario_id is null)
            or (not p_sistema and l.usuario_id is not null))
       and (v_busca is null
            or l.acao ilike '%' || v_busca || '%'
            or l.rota ilike '%' || v_busca || '%'
            or l.contexto::text ilike '%' || v_busca || '%'
            or (cardinality(v_cards) > 0
                and (case when l.contexto->>'card_id' ~ '^[0-9]+$'
                          then (l.contexto->>'card_id')::bigint end) = any (v_cards)))
       -- D-51: tarefa pessoal PRIVADA não aparece nem para o admin (só para quem a criou)
       and not (l.acao like 'tarefa\_%'
                and exists (select 1 from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) t
                             where t.id = case when l.contexto->>'tarefa_id' ~ '^[0-9]+$'
                                               then (l.contexto->>'tarefa_id')::bigint end
                               and t.privada
                               and t.criada_por_id is distinct from v_eu))
       and (p_antes_em is null
            or (l.criado_em, l.id) < (p_antes_em, coalesce(p_antes_id, 9223372036854775807)))
     order by l.criado_em desc, l.id desc
     limit v_lim + 1
  ),
  numerada as (
    select pa.*, row_number() over (order by pa.criado_em desc, pa.id desc) as n from pagina pa
  )
  select pg.id, pg.criado_em, pg.usuario_id, u.nome, pg.acao, pg.rota,
         -- ajuste da SESSAO-27 (pedido do dono): linha de uma automação que já
         -- não existe ganha a marca "automacao_excluida" (a trilha é imutável —
         -- a marca é calculada na leitura). Vale para as linhas da própria
         -- automação (contexto) e para os gestos dela (dados do evento).
         case when coalesce(pg.contexto->>'automacao_id', ev.dados->>'automacao_id') ~ '^[0-9]+$'
                   and not exists (select 1 from public.plt_automacoes a
                                    where a.id = coalesce(pg.contexto->>'automacao_id', ev.dados->>'automacao_id')::bigint)
              then coalesce(pg.contexto, '{}'::jsonb) || '{"automacao_excluida": true}'::jsonb
              else pg.contexto end,
         pe.numero, cd.tipo, so.nome, sd.nome, eo.nome, ed.nome,
         coalesce(nullif(btrim(ev.observacao), ''),
                  nullif(btrim(pg.contexto->>'motivo'), ''),
                  nullif(btrim(ev.dados->>'motivo'), '')),
         (select count(*) from pagina) > v_lim,
         v_total
    from numerada pg
    left join public.plt_usuarios u on u.id = pg.usuario_id
    left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ev
           on ev.id = case when pg.contexto->>'evento_id' ~ '^[0-9]+$' then (pg.contexto->>'evento_id')::bigint end
    left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cd
           on cd.id = case when pg.contexto->>'card_id' ~ '^[0-9]+$' then (pg.contexto->>'card_id')::bigint end
    left join public.pedidos pe on pe.id = cd.pedido_id
    left join public.plt_setores so
           on so.id = case when pg.contexto->>'setor_origem_id' ~ '^[0-9]+$' then (pg.contexto->>'setor_origem_id')::bigint end
    left join public.plt_setores sd
           on sd.id = case when pg.contexto->>'setor_destino_id' ~ '^[0-9]+$' then (pg.contexto->>'setor_destino_id')::bigint end
    left join public.plt_etapas eo
           on eo.id = case when pg.contexto->>'etapa_origem_id' ~ '^[0-9]+$' then (pg.contexto->>'etapa_origem_id')::bigint end
    left join public.plt_etapas ed
           on ed.id = case when pg.contexto->>'etapa_destino_id' ~ '^[0-9]+$' then (pg.contexto->>'etapa_destino_id')::bigint end
   where pg.n <= v_lim
   order by pg.criado_em desc, pg.id desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_automacao_execucoes(p_automacao_id bigint, p_limite integer DEFAULT 20, p_antes_id bigint DEFAULT NULL::bigint)
 RETURNS TABLE(id bigint, gatilho text, situacao text, avaliacao text, resultado jsonb, profundidade integer, card_id bigint, card_tipo text, card_arquivado boolean, produto text, unidade text, pedido_numero bigint, setor text, etapa text, contexto jsonb, executar_em timestamp with time zone, criada_em timestamp with time zone, atualizada_em timestamp with time zone, tem_mais boolean, contagem_total bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_lim   integer := least(greatest(coalesce(p_limite, 20), 1), 100);
  v_total bigint;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('super.automacoes') then
    raise exception 'Você não tem acesso às automações.' using errcode = 'insufficient_privilege';
  end if;
  -- o total só na 1ª página, até 10.001
  if p_antes_id is null then
    select count(*) into v_total from (
      select 1 from public.plt_automacao_execucoes t where t.automacao_id = p_automacao_id limit 10001) q;
  end if;
  return query
  with pagina as (
    select pe.* from public.plt_automacao_execucoes pe
     where pe.automacao_id = p_automacao_id
       and (p_antes_id is null or pe.id < p_antes_id)
     order by pe.id desc
     limit v_lim + 1
  ),
  numerada as (
    select pa.*, row_number() over (order by pa.id desc) as n from pagina pa
  )
  select x.id, x.gatilho, x.situacao, x.avaliacao, x.resultado, x.profundidade,
         x.card_id, c.tipo, c.arquivado_em is not null, c.item_descricao,
         case when c.tipo = 'unidade' then c.indice_unidade || '/' || c.total_unidades end,
         p.numero::bigint, s.nome, e.nome, x.contexto, x.executar_em,
         x.criada_em, x.atualizada_em,
         (select count(*) from pagina) > v_lim, v_total
    from numerada x
    left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = x.card_id
    left join public.pedidos p on p.id = coalesce(x.pedido_id, c.pedido_id)
    left join public.plt_setores s on s.id = c.setor_atual_id
    left join public.plt_etapas e on e.id = c.etapa_atual_id
   where x.n <= v_lim
   order by x.id desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_avisos(p_usuario_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_admin  boolean := plt_privado.fn_pode('configuracoes.avisos.dos_outros');
  v_alvo   public.plt_usuarios%rowtype;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para escolher os avisos.' using errcode = 'insufficient_privilege';
  end if;
  if p_usuario_id is not null and p_usuario_id <> v_eu and not (v_admin and plt_privado.fn_eh_do_meu_time(p_usuario_id)) then
    raise exception 'Você não tem a permissão de escolher os avisos dos outros.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_alvo from public.plt_usuarios
   where id = coalesce(p_usuario_id, v_eu) and ativo and arquivado_em is null and not conta_tablet;
  if v_alvo.id is null then
    raise exception 'Pessoa não encontrada (ou desativada).' using errcode = 'no_data_found';
  end if;

  return jsonb_build_object(
    'pessoa', jsonb_build_object('id', v_alvo.id, 'nome', v_alvo.nome),
    'avisos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'tipo', c.tipo, 'grupo', c.grupo, 'grupo_nome', c.grupo_nome, 'nome', c.nome,
               'descricao', c.descricao, 'obrigatorio', c.obrigatorio, 'erro', c.erro,
               'padrao', case when c.erro then plt_privado.fn_usuario_pode(v_alvo.id, 'avisos.sistema') else true end,
               'ligado', plt_privado.fn_aviso_ligado(c.tipo, v_alvo.id),
               'recebidos_30d', coalesce(q.n, 0))
             order by c.ordem)
        from plt_privado.fn_avisos_catalogo() c
        left join (select n.tipo, count(*)::int as n
                     from (select * from public.plt_notificacoes where (plt_notificacoes.espiao is null or plt_notificacoes.espiao = plt_privado.fn_espiao_atual())) n
                    where n.destinatario_id = v_alvo.id and n.criada_em > now() - interval '30 days'
                    group by n.tipo) q on q.tipo = c.tipo
       where plt_privado.fn_aviso_publico_de(c.publico, v_alvo.id)), '[]'::jsonb),
    'pessoas', case when v_admin then coalesce((
      select jsonb_agg(jsonb_build_object('id', u.id, 'nome', u.nome) order by u.nome)
        from public.plt_usuarios u
       where u.ativo and u.arquivado_em is null and not u.conta_tablet
         and (u.id = v_eu or plt_privado.fn_eh_do_meu_time(u.id))), '[]'::jsonb) end);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_avulsos(p_visao text DEFAULT 'a_lancar'::text, p_busca text DEFAULT NULL::text, p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 20)
 RETURNS TABLE(card_id bigint, tipo text, titulo text, descricao text, setor_id bigint, setor_nome text, etapa_nome text, desde timestamp with time zone, executor_nome text, pausado_em timestamp with time zone, inicio_em date, vence_em date, responsaveis jsonb, etiquetas bigint[], vinculo_tipo text, vinculo_id bigint, vinculo_rotulo text, ajuste_destino text, criado_em timestamp with time zone, criado_por text, concluido_em timestamp with time zone, anexos_qtd integer, mensagens_qtd integer, tem_mais boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with lim as (select least(greatest(coalesce(p_limite, 20), 1), 50) as n),
  ok as (select plt_privado.fn_pode_criar_avulso() as v),
  base as (
    -- Dois ramos, cada um pelo seu índice (o avulso pelo id; a peça em ajuste
    -- pela marca do ajuste) — nada de varrer os cards.
    select u.* from (
      (select c.*
         from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
         left join public.plt_setores s on s.id = c.setor_atual_id
        where (select v from ok)
          and c.tipo = 'avulso'
          and (p_antes_id is null or c.id < p_antes_id)
          and (p_busca is null or char_length(btrim(p_busca)) < 2 or c.titulo ilike '%' || btrim(p_busca) || '%')
          and case coalesce(p_visao, 'a_lancar')
                when 'a_lancar' then c.arquivado_em is null and s.papel_no_fluxo = 'entrada'
                when 'em_producao' then c.arquivado_em is null and s.papel_no_fluxo = 'producao'
                when 'concluidos' then c.concluido_em is not null and c.arquivado_em is not null
                else false
              end
        order by c.id desc
        limit (select n + 1 from lim))
      union all
      (select c.*
         from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
        where (select v from ok)
          and coalesce(p_visao, 'a_lancar') = 'em_producao'
          and c.ajuste_evento_id is not null and c.ajuste_destino is not null
          and c.tipo = 'unidade' and c.arquivado_em is null
          and (p_antes_id is null or c.id < p_antes_id)
          and (p_busca is null or char_length(btrim(p_busca)) < 2 or c.item_descricao ilike '%' || btrim(p_busca) || '%')
        order by c.id desc
        limit (select n + 1 from lim))
    ) u
    order by u.id desc
    limit (select n + 1 from lim)
  ),
  pagina as (
    select b.*, row_number() over (order by b.id desc) as rn from base b
  )
  select p.id, p.tipo,
         coalesce(p.titulo, coalesce(p.item_descricao, 'Peça')
                            || coalesce(' (' || p.indice_unidade || '/' || p.total_unidades || ')', '')),
         p.descricao, p.setor_atual_id, s.nome, e.nome, p.desde,
         ue.nome, p.pausado_em, p.inicio_em, p.vence_em,
         coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'nome', u.nome, 'foto', u.foto_caminho) order by u.nome)
                     from public.plt_usuarios u where u.id = any (p.responsaveis)), '[]'::jsonb),
         p.etiquetas,
         case when p.tipo = 'unidade' then 'peca' else p.vinculo_tipo end,
         case when p.tipo = 'unidade' then p.id else p.vinculo_id end,
         case when p.tipo = 'unidade' then plt_privado.fn_vinculo_rotulo('peca', p.id)
              else plt_privado.fn_vinculo_rotulo(p.vinculo_tipo, p.vinculo_id) end,
         p.ajuste_destino, p.criado_em, uc.nome, p.concluido_em, p.anexos_qtd, p.mensagens_qtd,
         (select count(*) from base) > (select n from lim)
    from pagina p
    left join public.plt_setores s on s.id = p.setor_atual_id
    left join public.plt_etapas e on e.id = p.etapa_atual_id
    left join public.plt_usuarios ue on ue.id = p.executor_atual_id
    left join public.plt_usuarios uc on uc.id = p.criado_por_id
   where p.rn <= (select n from lim)
   order by p.id desc;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_busca_cards(p_texto text, p_depois_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 20)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_tudo    boolean;
  v_setores bigint[] := '{}';
  v_filtro  record;
  v_numb    bigint;
  v_lim     integer := least(greatest(coalesce(p_limite, 20), 1), 50);
  v_ids     bigint[] := '{}';
  v_parte   bigint[];
  v_mais    boolean;
  v_e       integer;
  v_ini     bigint;
  v_fim     bigint;
  -- o corte (o último mostrado)
  v_c_num   bigint;
  v_c_k3    integer;
  v_c_k4    integer;
  v_c_k5    integer;
  v_c_arq   boolean;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para buscar.' using errcode = 'insufficient_privilege';
  end if;
  v_tudo := plt_privado.fn_pode('producao.quadro.ver_todos');
  if not v_tudo then
    v_setores := array(select plt_privado.fn_setores_do_usuario() where plt_privado.fn_pode('producao.quadro.ver'));
  end if;

  -- A mesma leitura do texto do filtro dos quadros (D-187).
  select * into v_filtro from plt_privado.fn_filtro_do_quadro(p_texto);
  -- E-106: a conversão calculada uma vez, só quando casa.
  v_numb := case when v_filtro.numero ~ '^[1-9][0-9]{0,8}$' then v_filtro.numero::bigint end;
  if v_numb is null and coalesce(length(v_filtro.nome), 0) < 3 then
    return jsonb_build_object('itens', '[]'::jsonb, 'tem_mais', false, 'numero', null);
  end if;

  if coalesce(p_depois_id, 0) > 0 then
    select coalesce(p.numero, 0),
           case c.tipo when 'pedido' then 0 when 'reposicao' then 1 when 'unidade' then 2 else 3 end,
           coalesce(c.item_seq, 0), coalesce(c.indice_unidade, 0), c.arquivado_em is not null
      into v_c_num, v_c_k3, v_c_k4, v_c_k5, v_c_arq
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      left join public.pedidos p on p.id = c.pedido_id
     where c.id = p_depois_id;
  end if;

  if v_numb is not null then
    -- o NÚMERO: as faixas da maior para a menor; cada uma de trás para a frente
    for v_e in reverse greatest(0, 10 - length(v_filtro.numero)) .. 0 loop
      v_ini := v_numb * (10::bigint ^ v_e)::bigint;
      v_fim := (v_numb + 1) * (10::bigint ^ v_e)::bigint;
      continue when v_c_num is not null and v_ini > v_c_num;  -- faixa toda antes do corte
      select coalesce(array_agg(x.id order by x.numero desc, x.k3, x.k4, x.k5, x.id), '{}')
        into v_parte
        from (select c.id, p.numero,
                     case c.tipo when 'pedido' then 0 when 'reposicao' then 1 when 'unidade' then 2 else 3 end as k3,
                     coalesce(c.item_seq, 0) as k4, coalesce(c.indice_unidade, 0) as k5
                from public.pedidos p
                join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.pedido_id = p.id
               where p.numero >= v_ini and p.numero < v_fim
                 and (v_c_num is null
                      or (-p.numero::bigint,
                          case c.tipo when 'pedido' then 0 when 'reposicao' then 1 when 'unidade' then 2 else 3 end,
                          coalesce(c.item_seq, 0), coalesce(c.indice_unidade, 0), c.id)
                         > (-v_c_num, v_c_k3, v_c_k4, v_c_k5, p_depois_id))
                 and (c.tipo in ('pedido', 'avulso')
                      or (c.tipo = 'unidade' and (c.arquivado_em is null or c.pedido_id is not null or c.cancelada_em is not null))
                      or (c.tipo = 'reposicao' and c.arquivado_em is null and c.liberado_completo_em is null))
                 and (v_tudo
                      or c.setor_atual_id = any (v_setores)
                      or c.executor_atual_id = v_eu
                      or v_eu = any (c.participantes))
               order by p.numero desc, k3, k4, k5, c.id
               limit v_lim + 1 - cardinality(v_ids)) x;
      v_ids := v_ids || v_parte;
      exit when cardinality(v_ids) > v_lim;
    end loop;
  else
    -- o NOME: o vivo primeiro, o card mais novo primeiro (trigramas)
    select coalesce(array_agg(x.id order by x.arq, x.id desc), '{}')
      into v_ids
      from (select c.id, c.arquivado_em is not null as arq
              from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
             where c.nome_busca like '%' || v_filtro.nome || '%'
               and (p_depois_id is null or v_c_arq is null
                    or (c.arquivado_em is not null, -c.id) > (v_c_arq, -p_depois_id))
               and (c.tipo in ('pedido', 'avulso')
                    or (c.tipo = 'unidade' and (c.arquivado_em is null or c.pedido_id is not null or c.cancelada_em is not null))
                    or (c.tipo = 'reposicao' and c.arquivado_em is null and c.liberado_completo_em is null))
               and (v_tudo
                    or c.setor_atual_id = any (v_setores)
                    or c.executor_atual_id = v_eu
                    or v_eu = any (c.participantes))
             order by c.arquivado_em is not null, c.id desc
             limit v_lim + 1) x;
  end if;

  v_mais := cardinality(v_ids) > v_lim;
  if v_mais then
    v_ids := v_ids[1:v_lim];
  end if;

  return jsonb_build_object(
    'tem_mais', v_mais,
    'numero', v_numb,
    'itens', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', c.id, 'tipo', c.tipo,
               'pedido_id', c.pedido_id, 'pedido_numero', p.numero, 'pedido_situacao', p.situacao,
               'titulo', coalesce(c.titulo, c.item_descricao), 'sku', c.item_codigo,
               'indice', c.indice_unidade, 'total', c.total_unidades,
               'setor_id', s.id, 'setor_nome', s.nome, 'setor_codigo', s.codigo, 'setor_papel', s.papel_no_fluxo,
               'etapa_nome', e.nome,
               'desde', c.desde,
               'arquivado_em', c.arquivado_em, 'arquivado_motivo', a.motivo,
               'liberado_completo_em', c.liberado_completo_em,
               'standby', c.standby_desde is not null,
               'executor', u.nome,
               'rota_dia', r.data_entrega, 'rota_caminhao', r.caminhao, 'rota_numero', r.rota)
             -- SESSAO-48: o pedido removido do PCP (a chave só nasce quando há o que dizer)
             || case when c.removido_pcp_em is null then '{}'::jsonb
                     else jsonb_build_object('removido_pcp_em', c.removido_pcp_em, 'removido_pcp_motivo', c.removido_pcp_motivo) end
             -- SESSAO-48: a peça cancelada (a chave só nasce quando há o que dizer)
             || case when c.cancelada_em is null then '{}'::jsonb
                     else jsonb_build_object('cancelada_em', c.cancelada_em, 'cancelada_motivo', c.cancelada_motivo,
                                             'cancelada_pedido_numero',
                                             (select pp.numero from public.pedidos pp where pp.id = c.cancelada_pedido_id)) end
             -- SESSAO-52: o dia REAL da entrega com que o card saiu (a chave só nasce quando há o que dizer)
             || case when d.em is null then '{}'::jsonb
                     else jsonb_build_object('entregue_em', d.em) end
             order by o.ord)
        from unnest(v_ids) with ordinality as o(id, ord)
        join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = o.id
        left join public.pedidos p on p.id = c.pedido_id
        left join public.plt_setores s on s.id = c.setor_atual_id
        left join public.plt_etapas e on e.id = c.etapa_atual_id
        left join public.plt_usuarios u on u.id = c.executor_atual_id
        left join lateral (
          select ev.dados ->> 'motivo' as motivo,
                 -- SESSAO-52: a entrega com que a peça saiu (E-106: a conversão só quando casa)
                 case when (ev.dados ->> 'entrega_evento_id') ~ '^[0-9]{1,18}$'
                      then (ev.dados ->> 'entrega_evento_id')::bigint end as entrega_evento_id
            from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ev
           where c.arquivado_em is not null and ev.card_id = c.id and ev.tipo = 'card_arquivado'
           order by ev.id desc limit 1
        ) a on true
        -- a rota do pedido (programada no card do pedido), enquanto não entregue
        left join lateral (
          select pr.data_entrega, cm.nome as caminhao, pr.rota
            from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
            join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.card_id = pc.id
            left join public.plt_caminhoes cm on cm.id = pr.caminhao_id
           where c.pedido_id is not null and c.arquivado_em is null
             and pc.pedido_id = c.pedido_id and pc.tipo = 'pedido'
           limit 1
        ) r on true
        -- SESSAO-52 (D-276 item 4 — uma data de entrega só): QUANDO a entrega com que o card
        -- saiu aconteceu de fato. A vigente lê a data única do card do pedido
        -- (plt_cards.entrega_em — já com a correção do administrador); a que não é a vigente
        -- (a entrega em parte que deixou o resto na fábrica, a desfeita) lê o fato dela, com a
        -- última correção. Só para o card arquivado como entregue: no máximo uma página.
        left join lateral (
          select coalesce(
                   (select pc.entrega_em
                      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
                     where pc.pedido_id = c.pedido_id and pc.tipo = 'pedido'
                       and pc.entrega_evento_id = a.entrega_evento_id
                     limit 1),
                   (select coalesce((select (k.dados ->> 'entregue_em')::timestamptz
                                       from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) k
                                      where k.evento_referencia_id = en.id
                                        and k.tipo = 'entrega_dia_corrigido'
                                      order by k.id desc
                                      limit 1),
                                    en.ocorrido_em)
                      from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) en
                     where en.id = a.entrega_evento_id and en.tipo = 'pedido_entregue')) as em
           where a.motivo = 'entregue' and a.entrega_evento_id is not null
        ) d on true), '[]'::jsonb)
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_janela(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card     public.plt_cards%rowtype;
  v_editar   boolean;
  v_pessoas  uuid[];
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_admin    boolean := plt_privado.fn_pode('producao.card.pausar_outros') and plt_privado.fn_pode('producao.setor.qualquer');
  v_pcp      boolean := plt_privado.fn_pode('producao.card.editar_todos');
  v_ids      bigint[];
  v_feitos   bigint[];
  v_planeja  boolean;
  v_setores  jsonb;
  v_pedido   public.pedidos%rowtype;
  v_prio     record;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Você não vê este card.' using errcode = 'insufficient_privilege';
  end if;
  v_editar := plt_privado.fn_pode_no_card('producao.card.editar', p_card_id);
  select * into v_pedido from public.pedidos where id = v_card.pedido_id;
  select v.prioridade, v.prioridade_herdada into v_prio from plt_privado.vw_card_ordem v where v.id = p_card_id;

  -- Os cards cuja história conta: o próprio; no card do pedido, as peças dele;
  -- na reposição, as peças que ela gerou.
  v_ids := case v_card.tipo
             when 'pedido' then coalesce((select array_agg(u.id) from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                                           where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade'), '{}')
             when 'reposicao' then coalesce((select array_agg(u.id) from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                                              where u.card_pai_id = v_card.id and u.tipo = 'unidade'), '{}')
             else array[v_card.id]
           end;
  v_feitos := case when v_card.tipo in ('unidade', 'avulso') then plt_privado.fn_setores_executados(p_card_id) else '{}' end;
  -- Definir o responsável dos próximos setores (D-152): admin, PCP/logística,
  -- o líder do setor do card (o líder do setor escolhido também — linha a linha).
  v_planeja := plt_privado.fn_pode('producao.card.responsavel') and v_card.tipo in ('unidade', 'avulso') and v_card.arquivado_em is null and v_eu is not null;

  with fatos as (
    select coalesce(e.setor_origem_id, e.setor_destino_id) as setor_id, e.tipo, e.usuario_id, min(e.ocorrido_em) as primeiro
      from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
     where e.card_id = any (v_ids)
       and e.tipo in ('execucao_iniciada', 'auxilio_iniciado')
       and e.usuario_id is not null
       and not exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) x where x.tipo = 'estorno' and x.evento_referencia_id = e.id)
     group by 1, 2, 3
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'setor_id', s.id, 'setor_nome', s.nome, 'ordem', s.ordem,
           'executaram', coalesce((select jsonb_agg(f.usuario_id order by f.primeiro)
                                     from fatos f where f.setor_id = s.id and f.tipo = 'execucao_iniciada'), '[]'::jsonb),
           'auxiliaram', coalesce((select jsonb_agg(f.usuario_id order by f.primeiro)
                                     from fatos f where f.setor_id = s.id and f.tipo = 'auxilio_iniciado'
                                      and not exists (select 1 from fatos g where g.setor_id = s.id and g.tipo = 'execucao_iniciada'
                                                       and g.usuario_id = f.usuario_id)), '[]'::jsonb),
           'planejados', coalesce(v_card.responsaveis_setor -> s.id::text, '[]'::jsonb),
           'executado', exists (select 1 from fatos f where f.setor_id = s.id),
           'atual', s.id = v_card.setor_atual_id,
           'pode_planejar', v_planeja and not (s.id = any (v_feitos))
                            and (v_pcp
                                 or (v_card.setor_atual_id is not null and plt_privado.fn_pode_como_gestor('producao.card.responsavel', v_card.setor_atual_id))
                                 or plt_privado.fn_pode_como_gestor('producao.card.responsavel', s.id))
         ) order by s.ordem, s.id), '[]'::jsonb)
    into v_setores
    from public.plt_setores s
   where s.ativo and s.papel_no_fluxo = 'producao';

  v_pessoas := array_remove(v_card.responsaveis || v_card.criado_por_id || v_card.executor_atual_id, null)
               || v_card.auxiliares
               || coalesce((select array_agg(distinct x::uuid)
                              from jsonb_array_elements(v_setores) s
                              cross join lateral jsonb_array_elements_text((s -> 'executaram') || (s -> 'auxiliaram') || (s -> 'planejados')) as t(x)),
                           '{}');

  return jsonb_build_object(
    'card', plt_privado.fn_quadro_cards(array[p_card_id]) -> 0,
    'arquivado_em', v_card.arquivado_em,
    'criado_em', v_card.criado_em,
    'setor', (select jsonb_build_object('id', s.id, 'nome', s.nome, 'codigo', s.codigo, 'papel_no_fluxo', s.papel_no_fluxo)
                from public.plt_setores s where s.id = v_card.setor_atual_id),
    -- SESSAO-79: + ativa (a etapa desativada mostra o aviso "mova a peça para a etapa certa")
    'etapa', (select jsonb_build_object('id', e.id, 'nome', e.nome, 'eh_fila', e.eh_fila, 'ativa', e.ativa)
                from public.plt_etapas e where e.id = v_card.etapa_atual_id),
    'execucao', (select jsonb_build_object('usuario_id', v.usuario_inicio_id, 'iniciou_em', v.iniciou_em)
                   from public.plt_vw_execucoes v where v.card_id = p_card_id and v.em_andamento
                  order by v.iniciou_em desc limit 1),
    -- SESSAO-42: o tempo do móvel no setor pelo cálculo único
    'tempo', plt_privado.fn_tempo_card_vivo(p_card_id),
    'auxilios', coalesce((
      select jsonb_agg(jsonb_build_object('usuario_id', a.usuario_id, 'iniciado_em', a.iniciado_em,
                                          'pausado_em', a.pausado_em, 'pausa_motivo', a.pausa_motivo,
                                          'segundos', a.segundos, 'ultimo_inicio', a.ultimo_inicio)
             order by a.iniciado_em)
        from (select * from public.plt_auxilios where (plt_auxilios.espiao is null or plt_auxilios.espiao = plt_privado.fn_espiao_atual())) a
       where a.card_id = p_card_id and a.encerrado_em is null), '[]'::jsonb),
    'pessoas', coalesce((select jsonb_object_agg(u.id, jsonb_build_object('nome', u.nome, 'foto', u.foto_caminho))
                           from public.plt_usuarios u where u.id = any (v_pessoas)), '{}'::jsonb),
    'pedido', case when v_pedido.id is null then null else
                jsonb_build_object('pedido_id', v_pedido.id, 'numero', v_pedido.numero,
                                   'cliente_nome', coalesce((select cl.nome from public.clientes cl where cl.id = v_pedido.cliente_id), ''),
                                   'situacao', v_pedido.situacao, 'data_prevista', plt_privado.fn_data_entrega(v_pedido.id, v_pedido.data_prevista),
                                   'data_pedido', v_pedido.data_pedido)
                -- SESSAO-38 (D-167): a entrada no PCP, a liberação e o stand-by — o
                -- "Tempo útil em PCP" do histórico
                || plt_privado.fn_pcp_tempo_do_pedido(v_pedido.id) end,
    -- SESSAO-38 (D-150): o prazo — do pedido no Tiny (início = a data do
    -- pedido, vencimento = a data de entrega do vendedor) ou, sem pedido, o
    -- digitado no card.
    'prazo', case when v_pedido.id is not null
                  then jsonb_build_object('inicio', v_pedido.data_pedido, 'vencimento', plt_privado.fn_data_entrega(v_pedido.id, v_pedido.data_prevista), 'do_pedido', true)
                  else jsonb_build_object('inicio', v_card.inicio_em, 'vencimento', v_card.vence_em, 'do_pedido', false) end,
    'prioridade', jsonb_build_object('valor', coalesce(v_prio.prioridade, 'comum'),
                                     'do_pedido', coalesce(v_prio.prioridade_herdada, false) and v_card.pedido_id is not null,
                                     'da_reposicao', coalesce(v_prio.prioridade_herdada, false) and v_card.pedido_id is null),
    'responsaveis_por_setor', v_setores,
    'campos', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome, 'tipo', f.tipo, 'opcoes', f.opcoes,
                                          'em_pecas', f.em_pecas, 'em_pedidos', f.em_pedidos, 'em_avulsos', f.em_avulsos,
                                          'arquivado_em', f.arquivado_em,
                                          'valor', (select vv.valor from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) vv
                                                     where vv.campo_id = f.id
                                                       and ((v_card.tipo = 'pedido' and vv.pedido_id = v_card.pedido_id)
                                                            or (v_card.tipo <> 'pedido' and vv.card_id = v_card.id))))
                       order by f.nome)
        from public.plt_campos f
       where f.arquivado_em is null
         and case v_card.tipo when 'avulso' then f.em_avulsos
                              when 'pedido' then f.em_pedidos
                              else f.em_pecas end), '[]'::jsonb),
    'etiquetas', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nome', t.nome, 'cor', t.cor,
                                                               'arquivada_em', t.arquivada_em) order by t.nome)
                             from public.plt_etiquetas t), '[]'::jsonb),
    -- SESSAO-73: os anexos do card já vêm na abertura (os 30 mais recentes, com
    -- as miniaturas) e o total; a capa vem dentro de 'card'
    'anexos', coalesce((select jsonb_agg(to_jsonb(a) order by a.enviado_em desc, a.id desc)
                          from plt_privado.fn_anexos_do_card(p_card_id, false, 30) a), '[]'::jsonb),
    'anexos_total', (select count(*) from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) a where a.card_id = p_card_id and a.removido_em is null),
    'permissoes', jsonb_build_object(
      'editar', v_editar and v_card.arquivado_em is null,
      'editar_nome', v_editar and v_card.tipo = 'avulso' and v_card.arquivado_em is null,
      'concluir', v_card.tipo = 'avulso' and v_card.arquivado_em is null
                  and plt_privado.fn_pode('producao.avulso.concluir')
                  and (plt_privado.fn_alcanca_card(p_card_id) or plt_privado.fn_aparelho_no_setor(v_card.setor_atual_id)),
      'anexar', v_card.arquivado_em is null and plt_privado.fn_pode('producao.anexo.enviar'),
      'ver_removidos', plt_privado.fn_pode('producao.anexo.ver_tirado'),
      'pausar', v_card.executor_atual_id is not null and v_card.pausado_em is null and v_card.arquivado_em is null
                and (v_card.executor_atual_id = v_eu or v_admin
                     or v_eu = any (v_card.auxiliares)
                     or (v_card.setor_atual_id is not null and plt_privado.fn_pode_como_gestor('producao.card.pausar_outros', v_card.setor_atual_id))),
      'retomar', v_card.pausado_em is not null and v_card.arquivado_em is null
                 and (v_card.executor_atual_id = v_eu or v_admin
                      or (v_card.setor_atual_id is not null and plt_privado.fn_pode_como_gestor('producao.card.pausar_outros', v_card.setor_atual_id))),
      'auxiliar', v_card.executor_atual_id is not null and v_card.arquivado_em is null
                  and v_card.concluido_em is null,
      'sair_auxilio', v_eu = any (v_card.auxiliares),
      -- SESSAO-38 (D-151): mudar a prioridade (na peça, muda a do pedido)
      'priorizar', v_card.arquivado_em is null and plt_privado.fn_pode_priorizar(p_card_id)
                   and (v_card.tipo <> 'unidade' or v_card.pedido_id is not null or v_card.card_pai_id is not null),
      -- as datas do card de pedido vêm do Tiny: não se editam aqui
      'editar_datas', v_editar and v_card.arquivado_em is null and v_pedido.id is null)
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_mensagem_versoes(p_mensagem_id bigint)
 RETURNS TABLE(texto text, trocada_por text, trocada_em timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select e.dados ->> 'antes', u.nome, e.ocorrido_em
    from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
    join (select * from public.plt_card_mensagens where (plt_card_mensagens.espiao is null or plt_card_mensagens.espiao = plt_privado.fn_espiao_atual())) m on m.evento_id = e.evento_referencia_id
    left join public.plt_usuarios u on u.id = e.usuario_id
   where e.evento_referencia_id = p_mensagem_id and e.tipo = 'comentario_editado'
     and plt_privado.fn_pode('producao.card.mensagem_historico') and plt_privado.fn_pode_anexar(m.card_id)
   order by e.id;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_mensagens(p_card_id bigint, p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 10, p_tudo boolean DEFAULT false)
 RETURNS TABLE(id bigint, tipo text, autor_id uuid, autor_nome text, autor_foto text, texto text, mencoes jsonb, criada_em timestamp with time zone, editada_em timestamp with time zone, apagada_em timestamp with time zone, editada_vezes integer, resumo jsonb, tem_mais boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_n     integer := least(greatest(coalesce(p_limite, 10), 1), 20);
  v_admin boolean := plt_privado.fn_pode('producao.card.mensagem_historico');
begin
  if not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Você não vê este card.' using errcode = 'insufficient_privilege';
  end if;

  return query
  with linhas as (
    select m.evento_id as id, 'mensagem'::text as tipo, m.autor_id, m.criada_em as quando,
           m.texto, m.mencoes, m.editada_em, m.apagada_em, null::jsonb as resumo
      from (select * from public.plt_card_mensagens where (plt_card_mensagens.espiao is null or plt_card_mensagens.espiao = plt_privado.fn_espiao_atual())) m
     where m.card_id = p_card_id and (p_antes_id is null or m.evento_id < p_antes_id)
    union all
    select e.id, e.tipo, e.usuario_id, e.ocorrido_em, e.observacao, '{}'::uuid[], null, null,
           jsonb_strip_nulls(jsonb_build_object(
             'setor_origem', so.nome, 'setor_destino', sd.nome, 'etapa_destino', ed.nome,
             'estado', e.estado_qualidade, 'origem', e.origem,
             'etiqueta', (select t.nome from public.plt_etiquetas t where t.id = nullif(e.dados ->> 'etiqueta_id', '')::bigint),
             'responsavel', (select u2.nome from public.plt_usuarios u2 where u2.id = nullif(e.dados ->> 'responsavel_id', '')::uuid),
             'mudancas', e.dados -> 'mudancas'))
      from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
      left join public.plt_setores so on so.id = e.setor_origem_id
      left join public.plt_setores sd on sd.id = e.setor_destino_id
      left join public.plt_etapas  ed on ed.id = e.etapa_destino_id
     where coalesce(p_tudo, false)
       and e.card_id = p_card_id and (p_antes_id is null or e.id < p_antes_id)
       and e.tipo not in ('comentario_adicionado', 'comentario_editado', 'comentario_apagado', 'notificacao_enviada')
     order by 1 desc
     limit v_n + 1
  ),
  numeradas as (select l.*, row_number() over (order by l.id desc) as rn from linhas l)
  select x.id, x.tipo, x.autor_id, coalesce(u.nome, 'Sistema'), u.foto_caminho,
         case when x.tipo <> 'mensagem' or x.apagada_em is null or v_admin then x.texto end,
         coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome) order by p.nome)
                     from public.plt_usuarios p where p.id = any (x.mencoes)), '[]'::jsonb),
         x.quando, x.editada_em, x.apagada_em,
         case when x.tipo = 'mensagem'
              then (select count(*)::int from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) v
                     where v.evento_referencia_id = x.id and v.tipo = 'comentario_editado') else 0 end,
         x.resumo,
         (select count(*) from linhas) > v_n
    from numeradas x
    left join public.plt_usuarios u on u.id = x.autor_id
   where x.rn <= v_n
   order by x.id desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_cards_pedido_pcp(p_limite integer DEFAULT 10, p_deslocamento integer DEFAULT 0, p_grupo text DEFAULT NULL::text)
 RETURNS TABLE(id bigint, tipo text, pedido_id bigint, card_pai_id bigint, item_seq integer, item_codigo text, item_descricao text, indice_unidade integer, total_unidades integer, setor_atual_id bigint, etapa_atual_id bigint, desde timestamp with time zone, executor_atual_id uuid, responsavel_id uuid, delegado_em timestamp with time zone, qualidade_atual text, concluido_em timestamp with time zone, pausado_em timestamp with time zone, liberado_completo_em timestamp with time zone, pecas_estoque integer, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select c.id, c.tipo, c.pedido_id, c.card_pai_id, c.item_seq, c.item_codigo,
         c.item_descricao, c.indice_unidade, c.total_unidades, c.setor_atual_id,
         c.etapa_atual_id, c.desde, c.executor_atual_id, c.responsavel_id,
         c.delegado_em, c.qualidade_atual, c.concluido_em, c.pausado_em,
         c.liberado_completo_em,
         pe.n as pecas_estoque,
         count(*) over ()::bigint as contagem_total
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
    join public.plt_setores s on s.id = c.setor_atual_id and s.papel_no_fluxo = 'entrada'
    left join public.pedidos p on p.id = c.pedido_id
    cross join lateral (
      select case when c.tipo <> 'pedido' then 0 else (
        select count(*)::int
          from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
          join public.plt_setores se on se.id = u.setor_atual_id and se.codigo = 'estoque'
         where u.tipo = 'unidade' and u.pedido_id is null and u.arquivado_em is null
           and (u.reservada_pedido_id = c.pedido_id
                or (u.reservada_pedido_id is null
                    and u.item_codigo is not null
                    and not plt_privado.fn_eh_personalizado(u.item_descricao)
                    and exists (select 1 from public.pedido_itens pi
                                 where pi.pedido_id = c.pedido_id
                                   and pi.codigo = u.item_codigo
                                   and not plt_privado.fn_eh_personalizado(pi.descricao))))
      ) end as n
    ) pe
   where plt_privado.fn_usuario_atual() is not null
     and (
       (select plt_privado.fn_pode('pcp.quadro.ver'))
     )
     and c.tipo in ('pedido', 'reposicao')
     -- SESSAO-38 (D-169): o grupo 'standby' é a aba nova; os outros ficam sem ele
     and (case when p_grupo = 'standby' then c.tipo = 'pedido' and c.standby_desde is not null
               else (p_grupo is null or c.tipo = p_grupo) and c.standby_desde is null end)
     and c.arquivado_em is null
     and c.liberado_completo_em is null
     -- D-132 (14/10): o pedido que o Tiny já levou adiante (faturado, pronto
     -- para envio, enviado, entregue, não entregue, cancelado) sai do quadro e
     -- segue o Tiny; o CANCELADO mora em Pedidos → Cancelados. A reposição não
     -- tem pedido: fica até ser liberada por inteiro, arquivada ou vencer (D-85).
     and (c.tipo = 'reposicao'
          or (p.id is not null
              -- SESSAO-47: D-132 + a marca de devolvido ao PCP (a regra única)
              and not plt_privado.fn_fora_do_pcp(p.situacao, c.volta_pcp_em, c.removido_pcp_em, c.pedido_id in (select xexc.pedido_id from public.plt_pedidos_excluidos_tiny xexc), c.cancelado_plataforma_em)
              -- D-63: sem nada a produzir (só frete), o pedido não espera
              -- liberação — vai direto para Pedidos em aguardo.
              and exists (select 1 from plt_privado.vw_itens_producao v
                           where v.pedido_id = p.id and v.unidades > 0)))
   order by c.desde asc nulls last, c.id
   limit least(greatest(coalesce(p_limite, 10), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_buscar(p_termo text, p_conversa_id bigint DEFAULT NULL::bigint, p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 20)
 RETURNS TABLE(mensagem_id bigint, conversa_id bigint, conversa_tipo text, conversa_titulo text, autor_id uuid, autor_nome text, tipo text, texto text, criada_em timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_q       tsquery := plt_privado.fn_chat_consulta_busca(p_termo);
  v_minhas  bigint[];
  v_lim     integer := least(greatest(coalesce(p_limite, 20), 1), 50);
  v_achou   integer := 0;
  v_n       integer;
  v_topo    bigint;
  v_piso    bigint;
  v_janela  bigint := 500;
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if v_q is null then
    raise exception 'Digite pelo menos 2 letras de uma palavra para buscar.' using errcode = 'check_violation';
  end if;
  if p_conversa_id is not null then
    if not plt_privado.fn_chat_participa(p_conversa_id) then
      raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
    end if;
    v_minhas := array[p_conversa_id];
  else
    v_minhas := array(select plt_privado.fn_chat_minhas_conversas());
  end if;

  -- numa conversa só, o índice da conversa já anda na ordem certa: a página sai direto
  if p_conversa_id is not null then
    v_janela := null;
  end if;
  v_topo := coalesce(p_antes_id, (select max(m.id) + 1 from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m));
  v_piso := (select min(m.id) from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m);
  if v_topo is null or v_piso is null then
    return;
  end if;

  while v_achou < v_lim and v_topo > v_piso loop
    return query
    select m.id, m.conversa_id, c.tipo,
           case when c.tipo = 'particular' then o.nome else c.nome end,
           m.autor_id, coalesce(u.nome, 'Sistema'), m.tipo, left(m.texto, 200), m.criada_em
      from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
      join (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c on c.id = m.conversa_id
      left join public.plt_usuarios u on u.id = m.autor_id
      left join lateral (
        select x.nome from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) y
          join public.plt_usuarios x on x.id = y.usuario_id
         where c.tipo = 'particular' and y.conversa_id = c.id and y.usuario_id <> v_eu
         limit 1) o on true
     where m.apagada_em is null
       and to_tsvector('portuguese', plt_privado.fn_chat_sem_acento(m.texto)) @@ v_q
       and m.conversa_id = any (v_minhas)
       and m.id < v_topo
       and (v_janela is null or m.id >= v_topo - v_janela)
     order by m.id desc
     limit v_lim - v_achou;
    get diagnostics v_n = row_count;
    v_achou := v_achou + v_n;
    exit when v_janela is null;
    v_topo := v_topo - v_janela;
    v_janela := v_janela * 2;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_ciencias(p_mensagem_id bigint, p_confirmaram boolean DEFAULT true, p_depois_nome text DEFAULT NULL::text, p_depois_id uuid DEFAULT NULL::uuid, p_limite integer DEFAULT 30)
 RETURNS TABLE(usuario_id uuid, nome text, foto_caminho text, ciente_em timestamp with time zone, confirmaram integer, faltam integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
  v_sim integer;
  v_nao integer;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Aviso não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu
     and not plt_privado.fn_chat_pode_escrever(v_msg.conversa_id, v_eu)
     and not plt_privado.fn_chat_administra(v_msg.conversa_id, v_eu) then
    raise exception 'Só quem publica vê quem confirmou.' using errcode = 'insufficient_privilege';
  end if;
  select count(*) filter (where c.usuario_id is not null)::int, count(*) filter (where c.usuario_id is null)::int
    into v_sim, v_nao
    from plt_privado.fn_chat_publico_do_aviso(v_msg.conversa_id, v_msg.autor_id) g
    left join (select * from public.plt_chat_ciencias where (plt_chat_ciencias.espiao is null or plt_chat_ciencias.espiao = plt_privado.fn_espiao_atual())) c on c.mensagem_id = p_mensagem_id and c.usuario_id = g.usuario_id;
  return query
  select g.usuario_id, g.nome, g.foto_caminho, c.ciente_em, v_sim, v_nao
    from plt_privado.fn_chat_publico_do_aviso(v_msg.conversa_id, v_msg.autor_id) g
    left join (select * from public.plt_chat_ciencias where (plt_chat_ciencias.espiao is null or plt_chat_ciencias.espiao = plt_privado.fn_espiao_atual())) c on c.mensagem_id = p_mensagem_id and c.usuario_id = g.usuario_id
   where (c.usuario_id is not null) = coalesce(p_confirmaram, true)
     and (p_depois_nome is null
          or (g.nome, g.usuario_id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid)))
   order by g.nome, g.usuario_id
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_conversas(p_antes_em timestamp with time zone DEFAULT NULL::timestamp with time zone, p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 5, p_conversa_id bigint DEFAULT NULL::bigint)
 RETURNS TABLE(conversa_id bigint, tipo text, titulo text, foto_caminho text, outro_id uuid, outro_ativo boolean, papel text, pode_escrever boolean, administra boolean, membros integer, atividade_em timestamp with time zone, ultima_id bigint, ultima_previa text, ultima_autor_id uuid, ultima_autor_nome text, ultima_lida_id bigint, nao_lidas integer, total_nao_lidas integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_total integer;
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;

  if p_antes_em is null and p_conversa_id is null then
    select coalesce(sum(n.qtd), 0)::int into v_total
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
      cross join lateral (
        select count(*) as qtd
          from (select 1
                  from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
                 where m.conversa_id = p.conversa_id
                   and m.id > p.ultima_lida_id
                   and m.autor_id is distinct from v_eu
                 limit 100) x
      ) n
     where p.usuario_id = v_eu
       and p.saiu_em is null;
  end if;

  return query
  with minhas as (
    select c.id, c.tipo, c.nome, c.criada_em, p.papel, p.ultima_lida_id
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
      join (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c on c.id = p.conversa_id
     where p.usuario_id = v_eu
       and p.saiu_em is null
       and (p_conversa_id is null or c.id = p_conversa_id)
  ), com_ultima as (
    select mi.id, mi.tipo, mi.nome, mi.papel, mi.ultima_lida_id,
           u.id as u_id, u.texto as u_texto, u.autor_id as u_autor,
           coalesce(u.criada_em, mi.criada_em) as atividade
      from minhas mi
      left join lateral (
        select m.id, m.texto, m.autor_id, m.criada_em
          from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
         where m.conversa_id = mi.id
         order by m.id desc
         limit 1
      ) u on true
     -- particular sem mensagem nenhuma não aparece: ninguém disse nada ainda
     where mi.tipo <> 'particular' or u.id is not null or p_conversa_id is not null
  ), pagina as (
    select cu.*
      from com_ultima cu
     where p_antes_em is null
        or (cu.atividade, cu.id) < (p_antes_em, coalesce(p_antes_id, 0))
     order by cu.atividade desc, cu.id desc
     limit least(greatest(coalesce(p_limite, 5), 1), 5)
  )
  select pg.id,
         pg.tipo,
         case when pg.tipo = 'particular' then o.nome else pg.nome end,
         case when pg.tipo = 'particular' then o.foto_caminho end,
         o.id,
         o.ativo,
         pg.papel,
         plt_privado.fn_chat_pode_escrever(pg.id, v_eu),
         plt_privado.fn_chat_administra(pg.id, v_eu),
         (select count(*)::int from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
           where x.conversa_id = pg.id and x.saiu_em is null),
         pg.atividade,
         pg.u_id,
         left(pg.u_texto, 80),
         pg.u_autor,
         case when pg.u_id is not null then coalesce(ua.nome, 'Sistema') end,
         pg.ultima_lida_id,
         (select count(*)::int
            from (select 1
                    from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
                   where m.conversa_id = pg.id
                     and m.id > pg.ultima_lida_id
                     and m.autor_id is distinct from v_eu
                   limit 100) y),
         v_total
    from pagina pg
    left join lateral (
      select u.id, u.nome, u.foto_caminho, u.ativo
        from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
        join public.plt_usuarios u on u.id = x.usuario_id
       where pg.tipo = 'particular'
         and x.conversa_id = pg.id
         and x.usuario_id <> v_eu
       limit 1
    ) o on true
    left join public.plt_usuarios ua on ua.id = pg.u_autor
   order by pg.atividade desc, pg.id desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_conversas_v2(p_filtro text DEFAULT 'todas'::text, p_busca text DEFAULT NULL::text, p_antes_em timestamp with time zone DEFAULT NULL::timestamp with time zone, p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 7, p_conversa_id bigint DEFAULT NULL::bigint)
 RETURNS TABLE(conversa_id bigint, tipo text, titulo text, foto_caminho text, outro_id uuid, outro_ativo boolean, papel text, pode_escrever boolean, administra boolean, membros integer, atividade_em timestamp with time zone, ultima_id bigint, ultima_previa text, ultima_autor_id uuid, ultima_autor_nome text, ultima_tipo text, ultima_previa_dados jsonb, ultima_apagada boolean, ultima_lida_id bigint, nao_lidas integer, mencoes_nao_lidas integer, fixada_em timestamp with time zone, arquivada boolean, silenciada_ate timestamp with time zone, marcada_nao_lida boolean, total_nao_lidas integer, arquivadas integer, so_admins_enviam boolean, obrigatorio boolean, arquivadas_nao_lidas integer, chamadas text, pode_ligar boolean, excluida_em timestamp with time zone, excluida_por_nome text, so_leitura boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_filtro   text := coalesce(nullif(btrim(p_filtro), ''), 'todas');
  v_busca    text := nullif(replace(replace(plt_privado.fn_chat_sem_acento(btrim(coalesce(p_busca, ''))), '%', ''), '_', ''), '');
  v_lim      integer := least(greatest(coalesce(p_limite, 7), 1), 7);
  v_primeira boolean := p_antes_em is null and p_conversa_id is null;
  v_padrao   bigint := plt_privado.fn_chat_avisos_id();
  -- SESSAO-71: a pasta "Grupos excluídos" (os vazios) é só do super admin
  v_super    boolean := plt_privado.fn_pode('chat.grupos_excluidos.ver');
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if v_filtro not in ('todas', 'nao_lidas', 'grupos', 'canais', 'particulares', 'mencoes', 'arquivadas', 'excluidos') then
    raise exception 'Filtro desconhecido.' using errcode = 'check_violation';
  end if;
  if v_filtro = 'excluidos' and not v_super then
    raise exception 'Você não tem acesso aos grupos excluídos.' using errcode = 'insufficient_privilege';
  end if;

  return query
  with minhas as (
    -- SESSAO-71: + o grupo EXCLUÍDO que a pessoa ainda tem na lista (saiu na
    -- exclusão e não apagou): sem mensagem, sem contagem, sem foto
    select c.id, c.tipo, c.nome, c.criada_em, p.papel,
           case when c.arquivada_em is null then p.ultima_lida_id else 9223372036854775807 end as ultima_lida_id,
           p.fixada_em, p.arquivada_ate, p.silenciada_ate, p.marcada_nao_lida and c.arquivada_em is null as marcada_nao_lida,
           case when c.arquivada_em is null then c.foto_caminho end as c_foto, c.so_admins_enviam as c_so_admins,
           c.obrigatorio as c_obrig, c.chamadas as c_chamadas,
           c.arquivada_em as c_excluida, c.excluida_por as c_excluida_por, false as vazia,
           null::timestamptz as v_quando
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
      join (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c on c.id = p.conversa_id
     where p.usuario_id = v_eu
       and (p.saiu_em is null or p.excluida_na_lista)
       and v_filtro <> 'excluidos'
       and (p_conversa_id is null or c.id = p_conversa_id)
    union all
    -- SESSAO-71: os grupos VAZIOS (ninguém participa e ninguém tem na lista) —
    -- só o super admin, só na pasta "Grupos excluídos" (ou abrindo um deles)
    -- A ordem da pasta é QUANDO ficou vazio (a exclusão ou a última saída) e a
    -- página (7, cursor) é cortada AQUI, antes de ler a última mensagem de cada um.
    (select c.id, c.tipo, c.nome, c.criada_em, null::text, 9223372036854775807::bigint,
            null::timestamptz, null::bigint, null::timestamptz, false,
            null::text, c.so_admins_enviam, c.obrigatorio, c.chamadas,
            c.arquivada_em, c.excluida_por, true,
            coalesce(c.arquivada_em, z.ultima_saida, c.criada_em)
       from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
       cross join lateral (
         select bool_or(x.saiu_em is null or x.excluida_na_lista) as alguem, max(x.saiu_em) as ultima_saida
           from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
          where x.conversa_id = c.id
       ) z
      where v_super
        and (v_filtro = 'excluidos' or p_conversa_id is not null)
        and (p_conversa_id is null or c.id = p_conversa_id)
        and c.tipo in ('canal', 'avisos')
        and c.id is distinct from v_padrao
        and not coalesce(z.alguem, false)
        and (p_antes_em is null
             or (coalesce(c.arquivada_em, z.ultima_saida, c.criada_em), c.id) < (p_antes_em, coalesce(p_antes_id, 0)))
      order by coalesce(c.arquivada_em, z.ultima_saida, c.criada_em) desc, c.id desc
      limit v_lim)
  ), base as (
    select mi.*, u.id as u_id, u.texto as u_texto, u.autor_id as u_autor, u.tipo as u_tipo,
           u.dados as u_dados, u.apagada_em as u_apagada,
           -- SESSAO-71: o excluído (na lista de quem participava) fica na hora da exclusão
           case when mi.vazia then mi.v_quando
                when mi.c_excluida is not null then mi.c_excluida
                else coalesce(u.criada_em, mi.criada_em) end as atividade,
           o.id as o_id, o.nome as o_nome, o.foto_caminho as o_foto, o.ativo as o_ativo,
           coalesce(mi.silenciada_ate > now(), false) as silenciada,
           -- SESSAO-68: arquivada é arquivada (a mensagem nova não tira da pasta)
           (mi.arquivada_ate is not null) as arquivada_ef
      from minhas mi
      left join lateral (
        select m.id, m.texto, m.autor_id, m.tipo, m.dados, m.apagada_em, m.criada_em
          from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
         where m.conversa_id = mi.id
           and (mi.c_excluida is null or mi.vazia)
         order by m.id desc
         limit 1
      ) u on true
      left join lateral (
        select x.id, x.nome, x.foto_caminho, x.ativo
          from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) y
          join public.plt_usuarios x on x.id = y.usuario_id
         where mi.tipo = 'particular'
           and v_busca is not null
           and y.conversa_id = mi.id
           and y.usuario_id <> v_eu
         limit 1
      ) o on true
     where mi.tipo <> 'particular' or u.id is not null or p_conversa_id is not null or mi.fixada_em is not null
  ), contadas as (
    select b.*,
           case when b.tipo = 'particular' then b.o_nome else b.nome end as tit,
           n.qtd as nl,
           mm.qtd as mn,
           ((b.silenciada or v_filtro = 'mencoes') and n.qtd > 0) as mn_contado
      from base b
      cross join lateral (
        select count(*)::int as qtd
          from (select 1
                  from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
                 where m.conversa_id = b.id
                   and m.id > b.ultima_lida_id
                   and m.autor_id is distinct from v_eu
                 limit 100) x
      ) n
      cross join lateral (
        select count(*)::int as qtd
          from (select 1
                  from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
                 where (b.silenciada or v_filtro = 'mencoes')
                   and n.qtd > 0
                   and m.conversa_id = b.id
                   and m.id > b.ultima_lida_id
                   and m.autor_id is distinct from v_eu
                   and (m.tipo = 'mencao'
                     or coalesce((m.dados ->> 'todos')::boolean, false)
                     or coalesce(m.dados -> 'mencoes' ? v_eu::text, false))
                 limit 100) y
      ) mm
  ), totais as (
    -- o contador (badge) não soma as arquivadas; a pasta diz quantas têm não lida
    select coalesce(sum(case when k.arquivada_ef then 0
                             when k.silenciada then coalesce(k.mn, 0) else k.nl end), 0)::int
             + count(*) filter (where k.marcada_nao_lida and k.nl = 0 and not k.silenciada and not k.arquivada_ef)::int as total,
           count(*) filter (where k.arquivada_ef)::int as arq,
           count(*) filter (where k.arquivada_ef and (k.nl > 0 or k.marcada_nao_lida))::int as arq_nl
      from contadas k
     where v_primeira
  ), filtradas as (
    select k.*,
           row_number() over (partition by k.fixada_em is null order by k.atividade desc, k.id desc) as rn
      from contadas k
     where (p_conversa_id is not null
            or case
                 when v_filtro = 'excluidos' then k.vazia
                 when v_filtro = 'arquivadas' then k.arquivada_ef
                 else not k.arquivada_ef and case v_filtro
                   when 'todas'        then true
                   when 'nao_lidas'    then k.nl > 0 or k.marcada_nao_lida
                   when 'grupos'       then k.tipo = 'canal'
                   when 'canais'       then k.tipo = 'avisos'
                   when 'particulares' then k.tipo = 'particular'
                   when 'mencoes'      then k.mn > 0
                 end
               end)
       and (v_busca is null or plt_privado.fn_chat_sem_acento(coalesce(k.tit, '')) like '%' || v_busca || '%')
       and (p_conversa_id is not null
            or (v_primeira and k.fixada_em is not null and v_filtro <> 'arquivadas')
            or (k.fixada_em is null
                and (p_antes_em is null or (k.atividade, k.id) < (p_antes_em, coalesce(p_antes_id, 0)))))
  )
  select f.id,
         f.tipo,
         case when f.tipo = 'particular' then op.nome else f.nome end,
         case when f.tipo = 'particular' then op.foto_caminho else f.c_foto end,
         op.id,
         op.ativo,
         f.papel,
         plt_privado.fn_chat_pode_escrever(f.id, v_eu),
         plt_privado.fn_chat_administra(f.id, v_eu),
         (select count(*)::int from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
           where x.conversa_id = f.id and x.saiu_em is null),
         f.atividade,
         f.u_id,
         case when f.u_apagada is null then left(f.u_texto, 80) end,
         f.u_autor,
         case when f.u_id is not null then coalesce(ua.nome, 'Sistema') end,
         f.u_tipo,
         case when f.u_apagada is null then plt_privado.fn_chat_previa_dados(f.u_tipo, f.u_dados) end,
         f.u_apagada is not null,
         f.ultima_lida_id,
         f.nl,
         case when f.mn_contado or f.nl = 0 then coalesce(f.mn, 0)
              else (select count(*)::int
                      from (select 1
                              from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
                             where m.conversa_id = f.id
                               and m.id > f.ultima_lida_id
                               and m.autor_id is distinct from v_eu
                               and (m.tipo = 'mencao'
                     or coalesce((m.dados ->> 'todos')::boolean, false)
                     or coalesce(m.dados -> 'mencoes' ? v_eu::text, false))
                             limit 100) z)
         end,
         f.fixada_em,
         f.arquivada_ef,
         f.silenciada_ate,
         f.marcada_nao_lida,
         case when v_primeira then (select t.total from totais t) end,
         case when v_primeira then (select t.arq from totais t) end,
         f.c_so_admins,
         f.tipo = 'avisos' and (f.c_obrig or f.id = v_padrao),
         case when v_primeira then (select t.arq_nl from totais t) end,
         f.c_chamadas,
         plt_privado.fn_chat_pode_ligar(f.id, v_eu),
         f.c_excluida,
         case when f.c_excluida is not null then coalesce(ux.nome, 'Conta excluída') end,
         f.vazia
    from filtradas f
    left join public.plt_usuarios ux on ux.id = f.c_excluida_por
    left join public.plt_usuarios ua on ua.id = f.u_autor
    left join lateral (
      select x.id, x.nome, x.foto_caminho, x.ativo
        from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) y
        join public.plt_usuarios x on x.id = y.usuario_id
       where f.tipo = 'particular'
         and y.conversa_id = f.id
         and y.usuario_id <> v_eu
       limit 1
    ) op on true
   where f.fixada_em is not null and p_conversa_id is null and v_primeira
      or f.rn <= v_lim
      or p_conversa_id is not null
   order by (f.fixada_em is null), f.fixada_em, f.atividade desc, f.id desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_dados_conversa(p_conversa_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_c  public.plt_chat_conversas%rowtype;
  v_p  public.plt_chat_participantes%rowtype;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;
  select * into v_p from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
  return jsonb_build_object(
    'conversa_id', v_c.id, 'tipo', v_c.tipo, 'nome', v_c.nome, 'descricao', v_c.descricao,
    'foto_caminho', v_c.foto_caminho, 'visibilidade', v_c.visibilidade,
    'so_admins_enviam', v_c.so_admins_enviam, 'so_admins_editam', v_c.so_admins_editam,
    'chamadas', v_c.chamadas,
    'criada_por', case when v_c.tipo = 'canal' then v_c.criada_por end,
    'obrigatorio', plt_privado.fn_chat_obrigatorio(v_c.id),
    'padrao', v_c.tipo = 'avisos' and v_c.id = plt_privado.fn_chat_avisos_id(),
    'criada_em', v_c.criada_em,
    'membros', (select count(*)::int from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
                 where x.conversa_id = v_c.id and x.saiu_em is null),
    'administradores', (select count(*)::int from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
                         where x.conversa_id = v_c.id and x.saiu_em is null and x.papel = 'administrador'),
    'membros_pagina', coalesce((select jsonb_agg(to_jsonb(x) order by x.ordem, x.nome, x.usuario_id)
                                  from public.plt_fn_chat_membros_v2(p_conversa_id) x), '[]'::jsonb),
    'publico_setores', case when v_c.tipo = 'avisos' then coalesce((
        select jsonb_agg(jsonb_build_object('id', s.id, 'nome', s.nome) order by s.ordem, s.nome)
          from public.plt_setores s where s.id = any (v_c.publico_setores)), '[]'::jsonb) end,
    'eu', jsonb_build_object(
      'papel', v_p.papel,
      'criador', v_c.tipo in ('canal', 'avisos') and v_c.criada_por = v_eu,
      -- SESSAO-71: excluir o grupo/canal — só quem criou; nunca o canal obrigatório
      'pode_excluir', plt_privado.fn_chat_pode_excluir(v_c.id, v_eu),
      'administra', plt_privado.fn_chat_administra(v_c.id, v_eu),
      'pode_editar', plt_privado.fn_chat_pode_editar_dados(v_c.id, v_eu),
      'pode_escrever', plt_privado.fn_chat_pode_escrever(v_c.id, v_eu),
      'pode_ligar', plt_privado.fn_chat_pode_ligar(v_c.id, v_eu),
      'pode_sair', v_c.tipo = 'canal' or (v_c.tipo = 'avisos' and not plt_privado.fn_chat_obrigatorio(v_c.id)),
      'admin_plataforma', plt_privado.fn_pode('chat.canal_avisos.criar')));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_explorar(p_tipo text DEFAULT 'grupos'::text, p_busca text DEFAULT NULL::text, p_depois_nome text DEFAULT NULL::text, p_depois_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 20)
 RETURNS TABLE(conversa_id bigint, tipo text, nome text, descricao text, foto_caminho text, membros integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_busca text := nullif(replace(replace(plt_privado.fn_chat_sem_acento(btrim(coalesce(p_busca, ''))), '%', ''), '_', ''), '');
  v_lim   integer := least(greatest(coalesce(p_limite, 20), 1), 50);
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if p_tipo not in ('grupos', 'canais') then
    raise exception 'Escolha grupos ou canais.' using errcode = 'check_violation';
  end if;
  return query
  select c.id, c.tipo, c.nome, left(c.descricao, 200), c.foto_caminho,
         (select count(*)::int from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x where x.conversa_id = c.id and x.saiu_em is null)
    from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
   where ((p_tipo = 'grupos' and c.tipo = 'canal' and c.visibilidade = 'aberto' and c.arquivada_em is null)
          or (p_tipo = 'canais' and c.tipo = 'avisos' and c.arquivada_em is null
              and not plt_privado.fn_chat_obrigatorio(c.id)
              and plt_privado.fn_chat_no_publico(c.id, v_eu)))
     and not exists (select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
                      where p.conversa_id = c.id and p.usuario_id = v_eu and p.saiu_em is null)
     and (v_busca is null or plt_privado.fn_chat_sem_acento(c.nome) like '%' || v_busca || '%')
     and (p_depois_nome is null or (c.nome, c.id) > (p_depois_nome, coalesce(p_depois_id, 0)))
   order by c.nome, c.id
   limit v_lim;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_favoritas(p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 30)
 RETURNS TABLE(mensagem_id bigint, conversa_id bigint, conversa_tipo text, conversa_titulo text, autor_id uuid, autor_nome text, autor_foto text, tipo text, texto text, previa_dados jsonb, apagada boolean, criada_em timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  return query
  select m.id, m.conversa_id, c.tipo,
         case when c.tipo = 'particular' then o.nome else c.nome end,
         m.autor_id, coalesce(u.nome, 'Sistema'), u.foto_caminho, m.tipo,
         case when m.apagada_em is null then left(m.texto, 300) end,
         case when m.apagada_em is null then plt_privado.fn_chat_previa_dados(m.tipo, m.dados) end,
         m.apagada_em is not null, m.criada_em
    from (select * from public.plt_chat_favoritas where (plt_chat_favoritas.espiao is null or plt_chat_favoritas.espiao = plt_privado.fn_espiao_atual())) f
    join (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m on m.id = f.mensagem_id
    join (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c on c.id = m.conversa_id
    left join public.plt_usuarios u on u.id = m.autor_id
    left join lateral (
      select x.nome from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) y
        join public.plt_usuarios x on x.id = y.usuario_id
       where c.tipo = 'particular' and y.conversa_id = c.id and y.usuario_id <> v_eu
       limit 1) o on true
   where f.usuario_id = v_eu
     and (p_antes_id is null or f.mensagem_id < p_antes_id)
     and m.conversa_id = any (array(select plt_privado.fn_chat_minhas_conversas()))
   order by f.mensagem_id desc
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_favoritas_conversa(p_conversa_id bigint, p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 30)
 RETURNS TABLE(mensagem_id bigint, autor_id uuid, autor_nome text, tipo text, texto text, previa_dados jsonb, apagada boolean, criada_em timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  return query
  select m.id, m.autor_id, coalesce(u.nome, 'Sistema'), m.tipo,
         case when m.apagada_em is null then left(m.texto, 300) end,
         case when m.apagada_em is null then plt_privado.fn_chat_previa_dados(m.tipo, m.dados) end,
         m.apagada_em is not null, m.criada_em
    from (select * from public.plt_chat_favoritas where (plt_chat_favoritas.espiao is null or plt_chat_favoritas.espiao = plt_privado.fn_espiao_atual())) f
    join (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m on m.id = f.mensagem_id and m.conversa_id = p_conversa_id
    left join public.plt_usuarios u on u.id = m.autor_id
   where f.usuario_id = v_eu
     and (p_antes_id is null or f.mensagem_id < p_antes_id)
   order by f.mensagem_id desc
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_leitores(p_mensagem_id bigint, p_lida boolean DEFAULT true, p_depois_nome text DEFAULT NULL::text, p_depois_id uuid DEFAULT NULL::uuid, p_limite integer DEFAULT 20)
 RETURNS TABLE(usuario_id uuid, nome text, foto_caminho text, total integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu then
    raise exception 'Os dados de leitura são só das suas mensagens.' using errcode = 'insufficient_privilege';
  end if;
  return query
  with gente as (
    select u.id, u.nome, u.foto_caminho
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
     where p.conversa_id = v_msg.conversa_id
       and p.saiu_em is null
       and p.usuario_id <> v_eu
       and (p.ultima_lida_id >= p_mensagem_id) = coalesce(p_lida, true)
  )
  select g.id, g.nome, g.foto_caminho, (select count(*)::int from gente)
    from gente g
   where p_depois_nome is null
      or (g.nome, g.id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid))
   order by g.nome, g.id
   limit least(greatest(coalesce(p_limite, 20), 1), 50);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_membros(p_conversa_id bigint, p_papel text DEFAULT NULL::text, p_limite integer DEFAULT 10, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(usuario_id uuid, nome text, foto_caminho text, papel text, ativo boolean, total integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  if not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  return query
  select u.id, u.nome, u.foto_caminho, x.papel, u.ativo, (count(*) over ())::int
    from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
    join public.plt_usuarios u on u.id = x.usuario_id
   where x.conversa_id = p_conversa_id
     and x.saiu_em is null
     and (p_papel is null or x.papel = p_papel)
   order by (x.papel = 'administrador') desc, u.nome, u.id
   limit least(greatest(coalesce(p_limite, 10), 1), 10)
  offset greatest(coalesce(p_deslocamento, 0), 0);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_membros_v2(p_conversa_id bigint, p_busca text DEFAULT NULL::text, p_depois_ordem smallint DEFAULT NULL::smallint, p_depois_nome text DEFAULT NULL::text, p_depois_id uuid DEFAULT NULL::uuid, p_limite integer DEFAULT 20)
 RETURNS TABLE(usuario_id uuid, nome text, foto_caminho text, papel text, ativo boolean, entrou_em timestamp with time zone, ordem smallint, total integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_busca text := nullif(replace(replace(plt_privado.fn_chat_sem_acento(btrim(coalesce(p_busca, ''))), '%', ''), '_', ''), '');
  v_total integer;
begin
  if not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if p_depois_nome is null then
    select count(*)::int into v_total
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
      join public.plt_usuarios u on u.id = x.usuario_id
     where x.conversa_id = p_conversa_id and x.saiu_em is null
       and (v_busca is null or plt_privado.fn_chat_sem_acento(u.nome) like '%' || v_busca || '%');
  end if;
  return query
  select g.id, g.nome, g.foto_caminho, g.papel, g.ativo, g.entrou_em, g.ordem, v_total
    from (select u.id, u.nome, u.foto_caminho, x.papel, u.ativo, x.entrou_em,
                 (case x.papel when 'administrador' then 0 when 'escritor' then 1 else 2 end)::smallint as ordem
            from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
            join public.plt_usuarios u on u.id = x.usuario_id
           where x.conversa_id = p_conversa_id and x.saiu_em is null
             and (v_busca is null or plt_privado.fn_chat_sem_acento(u.nome) like '%' || v_busca || '%')) g
   where p_depois_nome is null
      or (g.ordem, g.nome, g.id) > (coalesce(p_depois_ordem, 0), p_depois_nome,
                                    coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid))
   order by g.ordem, g.nome, g.id
   limit least(greatest(coalesce(p_limite, 20), 1), 50);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_mensagens(p_conversa_id bigint, p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 10)
 RETURNS TABLE(id bigint, conversa_id bigint, autor_id uuid, autor_nome text, autor_foto text, tipo text, texto text, criada_em timestamp with time zone, card_id bigint, editada_em timestamp with time zone, apagada_em timestamp with time zone, editada_vezes integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_admin boolean := plt_privado.fn_pode('chat.mensagem.historico');
begin
  if not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  return query
  select m.id, m.conversa_id, m.autor_id, coalesce(u.nome, 'Sistema'), u.foto_caminho,
         m.tipo, case when m.apagada_em is null or v_admin then m.texto end, m.criada_em,
         m.card_id, m.editada_em, m.apagada_em,
         (select count(*)::int from (select * from public.plt_chat_versoes where (plt_chat_versoes.espiao is null or plt_chat_versoes.espiao = plt_privado.fn_espiao_atual())) v where v.mensagem_id = m.id)
    from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
    left join public.plt_usuarios u on u.id = m.autor_id
   where m.conversa_id = p_conversa_id
     and (p_antes_id is null or m.id < p_antes_id)
   order by m.id desc
   limit least(greatest(coalesce(p_limite, 10), 1), 10);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_mensagens_v2(p_conversa_id bigint, p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 10, p_ate_id bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_lim    integer := least(greatest(coalesce(p_limite, 10), 1), 10);
  v_qtd    integer;
  v_msgs   jsonb;
  v_fix    jsonb;
  v_meu    public.plt_chat_participantes%rowtype;
  v_avisos boolean;
  v_ponto  bigint[];
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  if p_ate_id is not null then
    if not exists (select 1 from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
                    where m.id = p_ate_id and m.conversa_id = p_conversa_id) then
      raise exception 'Mensagem não encontrada nesta conversa.' using errcode = 'no_data_found';
    end if;
    select count(*)::int into v_qtd
      from (select 1 from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
             where m.conversa_id = p_conversa_id and m.id >= p_ate_id
               and (p_antes_id is null or m.id < p_antes_id)
             limit 101) x;
    if v_qtd > 100 then
      raise exception 'Essa mensagem é antiga demais para pular até ela. Use a busca da conversa para achar o trecho.'
        using errcode = 'program_limit_exceeded';
    end if;
  end if;

  select c.tipo = 'avisos' into v_avisos from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;
  if v_avisos then
    select array_agg(p.ultima_lida_id order by p.ultima_lida_id) into v_ponto
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
     where p.conversa_id = p_conversa_id and p.saiu_em is null;
  end if;

  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', m.id, 'conversa_id', m.conversa_id, 'autor_id', m.autor_id,
             'autor_nome', coalesce(u.nome, 'Sistema'), 'autor_foto', u.foto_caminho,
             'tipo', m.tipo,
             'texto', case when m.apagada_em is null then m.texto end,
             'dados', case when m.apagada_em is null then m.dados end,
             'criada_em', m.criada_em, 'card_id', m.card_id,
             'editada_em', m.editada_em, 'apagada_em', m.apagada_em,
             'editada_vezes', coalesce(ed.n, 0),
             'encaminhada', m.encaminhada,
             'cliente_id', case when m.autor_id = v_eu then m.cliente_id end,
             'resposta', case when r.id is not null then jsonb_build_object(
                           'id', r.id, 'autor_id', r.autor_id, 'autor_nome', coalesce(ru.nome, 'Sistema'),
                           'tipo', r.tipo,
                           'texto', case when r.apagada_em is null then left(r.texto, 120) end,
                           'previa_dados', case when r.apagada_em is null then plt_privado.fn_chat_previa_dados(r.tipo, r.dados) end,
                           'apagada', r.apagada_em is not null) end,
             'reacoes', coalesce(re.lista, '[]'::jsonb),
             'favorita', fv.mensagem_id is not null)
           || case when m.tipo = 'audio' and m.apagada_em is null
                   then jsonb_build_object('ouvido', exists (
                          select 1 from (select * from public.plt_chat_ouvidos where (plt_chat_ouvidos.espiao is null or plt_chat_ouvidos.espiao = plt_privado.fn_espiao_atual())) o
                           where o.mensagem_id = m.id
                             and (case when m.autor_id = v_eu then o.usuario_id <> v_eu
                                       else o.usuario_id = v_eu end)))
                   else '{}'::jsonb end
           || case when m.tipo = 'chamada'
                   then jsonb_build_object('minha_resposta', (
                          select cp.resposta from public.plt_chat_chamada_participantes cp
                           where cp.chamada_id = (m.dados ->> 'chamada_id')::bigint and cp.usuario_id = v_eu))
                   else '{}'::jsonb end
           || case when m.tipo = 'enquete' and m.apagada_em is null
                   then jsonb_build_object('enquete', plt_privado.fn_chat_resultado_enquete(
                          m.id, jsonb_array_length(m.dados -> 'opcoes'), v_eu))
                   else '{}'::jsonb end
           -- SESSAO-70: o evento (as respostas: Vou · Talvez · Não vou) e o cartão do contato
           || case when m.tipo in ('evento', 'contato') and m.apagada_em is null
                   then plt_privado.fn_chat_extras_do_tipo(m.id, m.tipo, m.dados, v_eu)
                   else '{}'::jsonb end
           || case when m.apagada_em is null and m.dados ->> 'pedir_ciencia' = 'true'
                   then jsonb_build_object('ciencia', jsonb_build_object(
                          'qtd', (select count(*)::int from (select * from public.plt_chat_ciencias where (plt_chat_ciencias.espiao is null or plt_chat_ciencias.espiao = plt_privado.fn_espiao_atual())) ci where ci.mensagem_id = m.id),
                          'minha', exists (select 1 from (select * from public.plt_chat_ciencias where (plt_chat_ciencias.espiao is null or plt_chat_ciencias.espiao = plt_privado.fn_espiao_atual())) ci
                                            where ci.mensagem_id = m.id and ci.usuario_id = v_eu)))
                   else '{}'::jsonb end
           || case when v_avisos and m.tipo <> 'sistema'
                   then jsonb_build_object('vistos', greatest(0,
                          coalesce(cardinality(v_ponto), 0) - coalesce(width_bucket(m.id - 1, v_ponto), 0)
                          - case when exists (select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) pa
                                                join public.plt_usuarios ua on ua.id = pa.usuario_id and ua.ativo and not ua.conta_tablet
                                               where pa.conversa_id = p_conversa_id and pa.usuario_id = m.autor_id
                                                 and pa.saiu_em is null) then 1 else 0 end))
                   else '{}'::jsonb end
           order by m.id desc), '[]'::jsonb)
    into v_msgs
    from (select * from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m0
           where m0.conversa_id = p_conversa_id
             and (p_antes_id is null or m0.id < p_antes_id)
           order by m0.id desc
           limit v_lim) m
    left join public.plt_usuarios u on u.id = m.autor_id
    left join (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) r on r.id = m.resposta_a
    left join public.plt_usuarios ru on ru.id = r.autor_id
    left join (select * from public.plt_chat_favoritas where (plt_chat_favoritas.espiao is null or plt_chat_favoritas.espiao = plt_privado.fn_espiao_atual())) fv on fv.usuario_id = v_eu and fv.mensagem_id = m.id
    left join lateral (select count(*)::int as n from (select * from public.plt_chat_versoes where (plt_chat_versoes.espiao is null or plt_chat_versoes.espiao = plt_privado.fn_espiao_atual())) v where v.mensagem_id = m.id) ed on true
    left join lateral (
      select jsonb_agg(jsonb_build_object('emoji', g.emoji, 'qtd', g.qtd, 'minha', g.minha)
                       order by g.qtd desc, g.primeira) as lista
        from (select x.emoji, count(*)::int as qtd, bool_or(x.usuario_id = v_eu) as minha,
                     min(x.criada_em) as primeira
                from (select * from public.plt_chat_reacoes where (plt_chat_reacoes.espiao is null or plt_chat_reacoes.espiao = plt_privado.fn_espiao_atual())) x
               where x.mensagem_id = m.id
               group by x.emoji) g
    ) re on true;

  if p_antes_id is null then
    select coalesce(jsonb_agg(jsonb_build_object(
             'mensagem_id', fm.id, 'autor_nome', coalesce(fu.nome, 'Sistema'), 'tipo', fm.tipo,
             'texto', left(fm.texto, 120), 'previa_dados', plt_privado.fn_chat_previa_dados(fm.tipo, fm.dados),
             'fixada_por_nome', fp.nome, 'fixada_em', f.fixada_em)
             order by f.fixada_em), '[]'::jsonb)
      into v_fix
      from (select * from public.plt_chat_fixadas where (plt_chat_fixadas.espiao is null or plt_chat_fixadas.espiao = plt_privado.fn_espiao_atual())) f
      join (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) fm on fm.id = f.mensagem_id and fm.apagada_em is null
      left join public.plt_usuarios fu on fu.id = fm.autor_id
      left join public.plt_usuarios fp on fp.id = f.fixada_por
     where f.conversa_id = p_conversa_id;
  end if;

  select * into v_meu from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
   where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;

  return jsonb_build_object(
    'mensagens', v_msgs,
    'fixadas', v_fix,
    'min_lida', plt_privado.fn_chat_min_lida(p_conversa_id),
    'ponteiro', v_meu.ultima_lida_id,
    'marcada_nao_lida', v_meu.marcada_nao_lida);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_midia(p_conversa_id bigint, p_aba text DEFAULT 'midia'::text, p_antes_id bigint DEFAULT NULL::bigint, p_antes_ordem smallint DEFAULT NULL::smallint, p_limite integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_lim integer := least(greatest(coalesce(p_limite, 30), 1), 60);
  v_out jsonb;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if p_aba in ('midia', 'documento') then
    select coalesce(jsonb_agg(jsonb_build_object(
             'mensagem_id', x.mensagem_id, 'ordem', x.ordem, 'autor_id', m.autor_id,
             'autor_nome', coalesce(u.nome, 'Sistema'), 'criada_em', m.criada_em,
             'arquivo', m.dados -> 'arquivos' -> x.ordem::int)
             order by x.mensagem_id desc, x.ordem), '[]'::jsonb)
      into v_out
      from (select a.mensagem_id, a.ordem
              from (select * from public.plt_chat_arquivos where (plt_chat_arquivos.espiao is null or plt_chat_arquivos.espiao = plt_privado.fn_espiao_atual())) a
             where a.conversa_id = p_conversa_id
               and a.classe = p_aba
               and (p_antes_id is null
                    or a.mensagem_id < p_antes_id
                    or (a.mensagem_id = p_antes_id and a.ordem > coalesce(p_antes_ordem, -1)))
             order by a.mensagem_id desc, a.ordem
             limit v_lim) x
      join (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m on m.id = x.mensagem_id and m.apagada_em is null
      left join public.plt_usuarios u on u.id = m.autor_id;
  elsif p_aba = 'link' then
    select coalesce(jsonb_agg(jsonb_build_object(
             'mensagem_id', m.id, 'autor_id', m.autor_id, 'autor_nome', coalesce(u.nome, 'Sistema'),
             'criada_em', m.criada_em, 'texto', left(m.texto, 200),
             'links', (select coalesce(jsonb_agg(distinct left(l[1], 500)), '[]'::jsonb)
                         from regexp_matches(m.texto, '(https?://[^\s<>"]+)', 'gi') l))
             order by m.id desc), '[]'::jsonb)
      into v_out
      from (select m0.id from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m0
             where m0.conversa_id = p_conversa_id
               and m0.texto ~* 'https?://'
               and m0.apagada_em is null
               and (p_antes_id is null or m0.id < p_antes_id)
             order by m0.id desc
             limit v_lim) k
      join (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m on m.id = k.id
      left join public.plt_usuarios u on u.id = m.autor_id;
  else
    raise exception 'Aba desconhecida.' using errcode = 'check_violation';
  end if;
  return v_out;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_minhas_chamadas(p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 30)
 RETURNS TABLE(chamada_id bigint, conversa_id bigint, tipo_conversa text, titulo text, video boolean, situacao text, iniciada_por uuid, iniciada_nome text, criada_em timestamp with time zone, atendida_em timestamp with time zone, encerrada_em timestamp with time zone, duracao_s integer, minha_resposta text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  return query
    select c.id, c.conversa_id, cv.tipo,
           case when cv.tipo = 'particular'
                then (select ou.nome from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) o
                        join public.plt_usuarios ou on ou.id = o.usuario_id
                       where o.conversa_id = cv.id and o.usuario_id <> v_eu limit 1)
                else cv.nome end,
           c.video, c.situacao, c.iniciada_por, u.nome, c.criada_em, c.atendida_em, c.encerrada_em,
           case when c.atendida_em is not null and c.encerrada_em is not null
                then extract(epoch from c.encerrada_em - c.atendida_em)::int end,
           m.resposta
      from (select p.chamada_id, p.resposta from public.plt_chat_chamada_participantes p
             where p.usuario_id = v_eu and (p_antes_id is null or p.chamada_id < p_antes_id)
             order by p.chamada_id desc
             limit least(greatest(coalesce(p_limite, 30), 1), 50)) m
      join public.plt_chat_chamadas c on c.id = m.chamada_id
      join (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) cv on cv.id = c.conversa_id
      join public.plt_usuarios u on u.id = c.iniciada_por
     order by c.id desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_orfaos(p_limite integer DEFAULT 500)
 RETURNS TABLE(caminho text, bytes bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if to_regclass('storage.objects') is null then
    return;
  end if;
  return query execute $q$
    select o.name::text, coalesce((o.metadata ->> 'size')::bigint, 0)
      from storage.objects o
     where o.bucket_id = 'plt-chat'
       and o.created_at < now() - interval '24 hours'
       and not exists (select 1 from (select * from public.plt_chat_arquivos where (plt_chat_arquivos.espiao is null or plt_chat_arquivos.espiao = plt_privado.fn_espiao_atual())) a where a.caminho = o.name)
       -- SESSAO-67 (auditoria): a foto do grupo mora no mesmo armário e não é
       -- anexo de mensagem — a ATUAL nunca é órfã (a trocada continua sendo)
       and not exists (select 1 from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.foto_caminho = o.name)
     order by o.created_at
     limit $1
  $q$ using least(greatest(coalesce(p_limite, 500), 1), 1000);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_ouvintes(p_mensagem_id bigint, p_depois_nome text DEFAULT NULL::text, p_depois_id uuid DEFAULT NULL::uuid, p_limite integer DEFAULT 20)
 RETURNS TABLE(usuario_id uuid, nome text, foto_caminho text, ouvido_em timestamp with time zone, total integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu then
    raise exception 'Quem ouviu é dado só dos seus áudios.' using errcode = 'insufficient_privilege';
  end if;
  return query
  with gente as (
    select u.id, u.nome, u.foto_caminho, o.ouvido_em
      from (select * from public.plt_chat_ouvidos where (plt_chat_ouvidos.espiao is null or plt_chat_ouvidos.espiao = plt_privado.fn_espiao_atual())) o
      join public.plt_usuarios u on u.id = o.usuario_id
     where o.mensagem_id = p_mensagem_id
  )
  select g.id, g.nome, g.foto_caminho, g.ouvido_em, (select count(*)::int from gente)
    from gente g
   where p_depois_nome is null
      or (g.nome, g.id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid))
   order by g.nome, g.id
   limit least(greatest(coalesce(p_limite, 20), 1), 50);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_push_chamada(p_segredo text, p_chamada_id bigint, p_evento text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_ch   public.plt_chat_chamadas%rowtype;
  v_c    public.plt_chat_conversas%rowtype;
  v_quem public.plt_usuarios%rowtype;
  v_dest jsonb;
begin
  if not plt_privado.fn_chat_push_segredo_ok(p_segredo) then
    raise exception 'Segredo do push não confere.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_ch from public.plt_chat_chamadas c where c.id = p_chamada_id;
  if v_ch.id is null or p_evento is null or p_evento not in ('tocando', 'fim') then
    return jsonb_build_object('destinos', '[]'::jsonb);
  end if;
  select * into v_c from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_ch.conversa_id;
  select * into v_quem from public.plt_usuarios u where u.id = v_ch.iniciada_por;
  select coalesce(jsonb_agg(jsonb_build_object(
           'usuario_id', p.usuario_id,
           'resposta', p.resposta,
           'assinaturas', (select jsonb_agg(jsonb_build_object('id', a.id, 'endpoint', a.endpoint,
                                                               'p256dh', a.p256dh, 'auth', a.auth))
                             from public.plt_chat_push_assinaturas a where a.usuario_id = p.usuario_id))), '[]'::jsonb)
    into v_dest
    from public.plt_chat_chamada_participantes p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
   where p.chamada_id = p_chamada_id
     and p.usuario_id <> v_ch.iniciada_por
     and ((p_evento = 'tocando' and p.resposta = 'tocando')
          or (p_evento = 'fim' and p.resposta in ('tocando', 'perdeu', 'recusou', 'atendeu')))
     and exists (select 1 from public.plt_chat_push_assinaturas a where a.usuario_id = p.usuario_id);
  return jsonb_build_object(
    'chamada_id', v_ch.id,
    'conversa_id', v_ch.conversa_id,
    'tipo_conversa', v_c.tipo,
    'nome_conversa', v_c.nome,
    'video', v_ch.video,
    'situacao', v_ch.situacao,
    'quem_nome', v_quem.nome,
    'quem_foto', v_quem.foto_caminho,
    'destinos', v_dest);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_push_mensagem(p_segredo text, p_mensagem_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_m     public.plt_chat_mensagens%rowtype;
  v_c     public.plt_chat_conversas%rowtype;
  v_autor public.plt_usuarios%rowtype;
  v_todos boolean;
  v_dest  jsonb;
begin
  if not plt_privado.fn_chat_push_segredo_ok(p_segredo) then
    raise exception 'Segredo do push não confere.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_m from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if v_m.id is null or v_m.apagada_em is not null or v_m.autor_id is null
     or v_m.tipo in ('sistema', 'chamada', 'aniversario') then
    return jsonb_build_object('destinos', '[]'::jsonb);
  end if;
  select * into v_c from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_m.conversa_id;
  select * into v_autor from public.plt_usuarios u where u.id = v_m.autor_id;
  v_todos := coalesce((v_m.dados ->> 'todos')::boolean, false);

  select coalesce(jsonb_agg(jsonb_build_object(
           'usuario_id', p.usuario_id,
           'menciona', x.menciona,
           'nao_lidas', (select count(*)::int from (
                           select 1 from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) n
                            where n.conversa_id = v_m.conversa_id and n.id > p.ultima_lida_id
                              and n.autor_id is distinct from p.usuario_id
                            limit 100) q),
           'assinaturas', (select jsonb_agg(jsonb_build_object('id', a.id, 'endpoint', a.endpoint,
                                                               'p256dh', a.p256dh, 'auth', a.auth))
                             from public.plt_chat_push_assinaturas a where a.usuario_id = p.usuario_id))), '[]'::jsonb)
    into v_dest
    from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
    cross join lateral (select (v_m.tipo = 'mencao' or v_todos
                                or coalesce(v_m.dados -> 'mencoes' ? p.usuario_id::text, false)) as menciona) x
   where p.conversa_id = v_m.conversa_id
     and p.saiu_em is null
     and p.usuario_id <> v_m.autor_id
     and p.arquivada_ate is null
     and (p.silenciada_ate is null or p.silenciada_ate <= now() or x.menciona)
     and exists (select 1 from public.plt_chat_push_assinaturas a where a.usuario_id = p.usuario_id);

  return jsonb_build_object(
    'conversa_id', v_c.id,
    'tipo_conversa', v_c.tipo,
    'nome_conversa', v_c.nome,
    'mensagem_id', v_m.id,
    'autor_nome', v_autor.nome,
    'autor_foto', v_autor.foto_caminho,
    'tipo', v_m.tipo,
    'previa', left(v_m.texto, 120),
    'previa_dados', plt_privado.fn_chat_previa_dados(v_m.tipo, v_m.dados),
    'destinos', v_dest);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_reacoes(p_mensagem_id bigint, p_emoji text DEFAULT NULL::text, p_depois_nome text DEFAULT NULL::text, p_depois_id uuid DEFAULT NULL::uuid, p_limite integer DEFAULT 30)
 RETURNS TABLE(usuario_id uuid, nome text, foto_caminho text, emoji text, total integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_conversa bigint;
begin
  select m.conversa_id into v_conversa from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if v_conversa is null or not plt_privado.fn_chat_participa(v_conversa) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  return query
  select u.id, u.nome, u.foto_caminho, r.emoji,
         (select count(*)::int from (select * from public.plt_chat_reacoes where (plt_chat_reacoes.espiao is null or plt_chat_reacoes.espiao = plt_privado.fn_espiao_atual())) z
           where z.mensagem_id = p_mensagem_id and (p_emoji is null or z.emoji = p_emoji))
    from (select * from public.plt_chat_reacoes where (plt_chat_reacoes.espiao is null or plt_chat_reacoes.espiao = plt_privado.fn_espiao_atual())) r
    join public.plt_usuarios u on u.id = r.usuario_id
   where r.mensagem_id = p_mensagem_id
     and (p_emoji is null or r.emoji = p_emoji)
     and (p_depois_nome is null or (u.nome, u.id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid)))
   order by u.nome, u.id
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_vazia_dados(p_conversa_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_c public.plt_chat_conversas%rowtype;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('chat.grupos_excluidos.ver') then
    raise exception 'Você não tem acesso aos grupos excluídos.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_chat_vazia(p_conversa_id) then
    raise exception 'Este grupo não está vazio — só quem participa o vê.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;
  return jsonb_build_object(
    'conversa_id', v_c.id, 'tipo', v_c.tipo, 'nome', v_c.nome, 'descricao', v_c.descricao,
    'criada_em', v_c.criada_em,
    'criada_por_nome', (select u.nome from public.plt_usuarios u where u.id = v_c.criada_por),
    'excluida_em', v_c.arquivada_em,
    'excluida_por_nome', (select u.nome from public.plt_usuarios u where u.id = v_c.excluida_por),
    'membros_total', (select count(*)::int from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
                       where x.conversa_id = v_c.id
                         and (v_c.arquivada_em is null or x.saiu_em = v_c.arquivada_em)),
    'membros', coalesce((
      select jsonb_agg(jsonb_build_object('usuario_id', m.usuario_id, 'nome', m.nome, 'papel', m.papel,
                                          'saiu_em', m.saiu_em) order by m.saiu_em desc, m.nome)
        from (select x.usuario_id, coalesce(u.nome, 'Conta excluída') as nome, x.papel, x.saiu_em
                from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
                left join public.plt_usuarios u on u.id = x.usuario_id
               where x.conversa_id = v_c.id
                 and (v_c.arquivada_em is null or x.saiu_em = v_c.arquivada_em)
               order by x.saiu_em desc, u.nome
               limit 50) m), '[]'::jsonb));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_versoes(p_mensagem_id bigint)
 RETURNS TABLE(texto text, trocada_por text, trocada_em timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select v.texto, u.nome, v.trocada_em
    from (select * from public.plt_chat_versoes where (plt_chat_versoes.espiao is null or plt_chat_versoes.espiao = plt_privado.fn_espiao_atual())) v
    join (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m on m.id = v.mensagem_id
    left join public.plt_usuarios u on u.id = v.trocada_por
   where v.mensagem_id = p_mensagem_id
     and plt_privado.fn_pode('chat.mensagem.historico')
     and plt_privado.fn_chat_participa(m.conversa_id)
   order by v.id;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_votos(p_mensagem_id bigint, p_opcao smallint DEFAULT NULL::smallint, p_depois_nome text DEFAULT NULL::text, p_depois_id uuid DEFAULT NULL::uuid, p_limite integer DEFAULT 30)
 RETURNS TABLE(usuario_id uuid, nome text, foto_caminho text, opcao smallint, total integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_msg public.plt_chat_mensagens%rowtype;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  -- SESSAO-70: + as respostas do evento (0 Vou · 1 Talvez · 2 Não vou)
  if not found or not plt_privado.fn_chat_participa(v_msg.conversa_id) or v_msg.tipo not in ('enquete', 'evento') then
    raise exception 'Enquete não encontrada.' using errcode = 'no_data_found';
  end if;
  return query
  select u.id, u.nome, u.foto_caminho, v.opcao,
         (select count(*)::int from (select * from public.plt_chat_votos where (plt_chat_votos.espiao is null or plt_chat_votos.espiao = plt_privado.fn_espiao_atual())) z
           where z.mensagem_id = p_mensagem_id and (p_opcao is null or z.opcao = p_opcao))
    from (select * from public.plt_chat_votos where (plt_chat_votos.espiao is null or plt_chat_votos.espiao = plt_privado.fn_espiao_atual())) v
    join public.plt_usuarios u on u.id = v.usuario_id
   where v.mensagem_id = p_mensagem_id
     and (p_opcao is null or v.opcao = p_opcao)
     and (p_depois_nome is null
          or (u.nome, u.id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid)))
   order by u.nome, u.id, v.opcao
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_danificados(p_arquivados boolean DEFAULT false, p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, item_codigo text, item_descricao text, indice_unidade integer, total_unidades integer, setor_id bigint, setor_nome text, etapa_nome text, qualidade_atual text, desde timestamp with time zone, arquivado_em timestamp with time zone, origem_setor_nome text, marcacao_estado text, marcacao_por text, marcacao_obs text, marcado_em timestamp with time zone, parecer_estado text, parecer_por text, parecer_obs text, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- SESSAO-76c: a leitura principal da tela recusa com a frase
  select plt_privado.fn_exigir(array['logistica.danificados.ver'], 'Você não tem a permissão de ver os danificados.');
  select c.id                 as card_id,
         c.pedido_id,
         p.numero,
         c.item_codigo,
         c.item_descricao,
         c.indice_unidade,
         c.total_unidades,
         s.id                 as setor_id,
         s.nome               as setor_nome,
         e.nome               as etapa_nome,
         c.qualidade_atual,
         c.desde,
         c.arquivado_em,
         so.nome              as origem_setor_nome,
         m.estado_qualidade   as marcacao_estado,
         um.nome              as marcacao_por,
         m.observacao         as marcacao_obs,
         m.ocorrido_em        as marcado_em,
         pr.estado_qualidade  as parecer_estado,
         up.nome              as parecer_por,
         pr.observacao        as parecer_obs,
         count(*) over ()     as contagem_total
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
    join public.plt_etapas  e on e.id = c.etapa_atual_id and e.eh_danificado
    join public.plt_setores s on s.id = c.setor_atual_id
    left join public.pedidos p on p.id = c.pedido_id
    -- o relato da D-09: a última marcação de quem entregou…
    left join lateral (
      select ev.* from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ev
       where ev.card_id = c.id and ev.tipo = 'qualidade_marcada'
       order by ev.ocorrido_em desc, ev.id desc limit 1
    ) m on true
    left join public.plt_setores  so on so.id = m.setor_origem_id
    left join public.plt_usuarios um on um.id = m.usuario_id
    -- …e o parecer de quem recebeu, quando houve
    left join lateral (
      select ev.* from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ev
       where ev.tipo = 'qualidade_parecer' and ev.evento_referencia_id = m.id
       order by ev.id desc limit 1
    ) pr on true
    left join public.plt_usuarios up on up.id = pr.usuario_id
   where plt_privado.fn_pode('logistica.danificados.ver')
     and c.tipo = 'unidade'
     and ((coalesce(p_arquivados, false) and c.arquivado_em is not null)
          or (not coalesce(p_arquivados, false) and c.arquivado_em is null))
     and (p_busca is null or btrim(p_busca) = ''
          or p.numero::text like btrim(p_busca) || '%'
          or c.item_descricao ilike '%' || btrim(p_busca) || '%'
          or s.nome ilike '%' || btrim(p_busca) || '%')
   order by case when coalesce(p_arquivados, false) then c.arquivado_em end desc nulls last,
            c.desde asc nulls last, c.id
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_agora()
 RETURNS TABLE(setor_id bigint, setor_nome text, setor_codigo text, na_fila integer, em_execucao integer, pessoas_executando integer, espera_mais_antiga interval)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with producao_ok as (
    select s.id, s.nome, s.codigo, s.ordem
      from public.plt_setores s
     where s.ativo
       and s.papel_no_fluxo = 'producao'
       and s.id in (select plt_privado.fn_setores_que_giro('dashboards.visao_do_dia.ver'))
  ),
  -- ↪️ 06/11/2026 (D-268): o painel conta o que o QUADRO mostra — a peça e o
  -- card avulso; "na fila" = a coluna da fila do setor, sem ninguém nela (as
  -- colunas de estacionar, como CANCELADO e NÃO ENCONTRADO da Limpeza, não
  -- entram; o card ainda sem coluna — setor sem etapas — espera, é fila);
  -- "rodando" = alguém trabalhando AGORA (o pausado não conta em lugar nenhum
  -- do painel — resposta do dono). A espera continua em tempo corrido desde a
  -- chegada (lido_em − espera = a chegada do mais antigo): a tela a converte em
  -- horas de expediente com a régua do quadro.
  vivos as (
    select c.setor_atual_id, c.executor_atual_id, c.desde,
           (c.executor_atual_id is null and coalesce(et.eh_fila, true)) as na_fila,
           (c.executor_atual_id is not null and c.pausado_em is null)    as rodando
      from (select * from public.plt_cards where plt_cards.espiao is null) c
      join producao_ok s on s.id = c.setor_atual_id
      left join public.plt_etapas et on et.id = c.etapa_atual_id
     where c.tipo in ('unidade', 'avulso')
       and c.arquivado_em is null
       and c.concluido_em is null
  )
  select s.id                                              as setor_id,
         s.nome                                            as setor_nome,
         s.codigo                                          as setor_codigo,
         count(*) filter (where v.na_fila)::int            as na_fila,
         count(*) filter (where v.rodando)::int            as em_execucao,
         count(distinct v.executor_atual_id) filter (where v.rodando)::int
                                                           as pessoas_executando,
         max(now() - v.desde) filter (where v.na_fila)     as espera_mais_antiga
    from producao_ok s
    left join vivos v on v.setor_atual_id = s.id
   group by s.id, s.nome, s.codigo, s.ordem
  union all
  select null, null, null,
         count(*) filter (where v.na_fila)::int,
         count(*) filter (where v.rodando)::int,
         count(distinct v.executor_atual_id) filter (where v.rodando)::int,
         max(now() - v.desde) filter (where v.na_fila)
    from vivos v
  having exists (select 1 from producao_ok)
   order by setor_id nulls last;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_danificados_abertos()
 RETURNS TABLE(setor_id bigint, setor_nome text, item_descricao text, quantidade integer, mais_antigo interval)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select s.id                              as setor_id,
         s.nome                            as setor_nome,
         coalesce(c.item_descricao, 'Peça sem descrição') as item_descricao,
         count(*)::int                     as quantidade,
         max(now() - c.desde)              as mais_antigo
    from (select * from public.plt_cards where plt_cards.espiao is null) c
    join public.plt_etapas et on et.id = c.etapa_atual_id and et.eh_danificado
    join public.plt_setores s on s.id = c.setor_atual_id
   where c.tipo = 'unidade'
     and c.arquivado_em is null
     and c.setor_atual_id in (select plt_privado.fn_setores_que_giro('dashboards.qualidade.ver', 'dashboards.visao_do_dia.ver'))
   group by s.id, s.nome, coalesce(c.item_descricao, 'Peça sem descrição')
   order by max(c.desde) asc;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_dia(p_dia date DEFAULT NULL::date)
 RETURNS TABLE(concluidas_dia integer, media_concluidas_4sem numeric, danificados_dia integer, aguardando_lancamento integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with setores_ok as (
    select sd as id from plt_privado.fn_setores_que_giro('dashboards.visao_do_dia.ver') sd
  ),
  terminais_ok as (
    select s.id from public.plt_setores s
     where s.papel_no_fluxo = 'terminal'
       and s.id in (select id from setores_ok)
  ),
  dia as (
    select (coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date)::timestamp
            at time zone 'America/Fortaleza') as ini
  ),
  chegadas as (
    -- chegada de unidade a um terminal que este usuário mede, vinda de FORA
    -- dos terminais (S24: terminal → terminal é lançar ou devolver, não produzir)
    select distinct on (e.card_id, ((e.ocorrido_em at time zone 'America/Fortaleza')::date))
           e.card_id,
           (e.ocorrido_em at time zone 'America/Fortaleza')::date as dia_local
      from (select * from public.plt_eventos where plt_eventos.espiao is null) e
      join (select * from public.plt_cards where plt_cards.espiao is null) c on c.id = e.card_id and c.tipo = 'unidade'
      left join public.plt_setores so on so.id = e.setor_origem_id
     where e.tipo = 'movimentacao_setor'
       and e.setor_destino_id in (select id from terminais_ok)
       and coalesce(so.papel_no_fluxo, '') <> 'terminal'
  )
  select
    (select count(*)::int from chegadas ch
      where ch.dia_local = (coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date)))
                                                   as concluidas_dia,
    (select round(count(*)::numeric / 4, 1) from chegadas ch
      where ch.dia_local in (
        coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date) - 7,
        coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date) - 14,
        coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date) - 21,
        coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date) - 28))
                                                   as media_concluidas_4sem,
    (select count(distinct e.card_id)::int
       from (select * from public.plt_eventos where plt_eventos.espiao is null) e
       join public.plt_etapas et on et.id = e.etapa_destino_id and et.eh_danificado
      where e.tipo in ('movimentacao_etapa', 'movimentacao_setor')
        and e.setor_destino_id in (select id from setores_ok)
        and e.ocorrido_em >= (select ini from dia)
        and e.ocorrido_em <  (select ini from dia) + interval '1 day')
                                                   as danificados_dia,
    -- ↪️ 06/11/2026 (D-268): "prontos esperando rota" (a coluna mantém o nome)
    -- = a MESMA regra dos candidatos da Programação — o pedido vivo, fora do
    -- stand-by e da decisão pós devolução, PRONTO (só frete = pronto, D-63) e
    -- ainda SEM programação. Desde a D-156 lançar não é passo: o programado já
    -- tem rota, e o cancelado/entregue no Tiny não é vivo.
    (select count(*)::int
       from plt_privado.vw_pedidos_para_rota v
      where v.pronto
        and v.programacao_data is null
        -- SESSAO-79: a mesma regra da lista "sem programação" — a retirada não espera rota
        and not plt_privado.fn_eh_retirada((select px.raw ->> 'nome_transportador'
                                              from public.pedidos px where px.id = v.pedido_id)))
                                                   as aguardando_lancamento
   where exists (select 1 from terminais_ok);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_estoque()
 RETURNS TABLE(cards_parados integer, tempo_medio interval, tempo_maximo interval, mais_antigo_pedido integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with estoque as (
    select s.id from public.plt_setores s where s.codigo = 'estoque'
  )
  select count(*)::int                              as cards_parados,
         avg(now() - c.desde)                       as tempo_medio,
         max(now() - c.desde)                       as tempo_maximo,
         (select p.numero from (select * from public.plt_cards where plt_cards.espiao is null) c2
            join public.pedidos p on p.id = c2.pedido_id
           where c2.setor_atual_id in (select id from estoque)
             and c2.tipo = 'unidade'
             and c2.arquivado_em is null
             -- o gate vale também aqui: sem direito ao estoque, nada vaza
             and (select id from estoque) in (select plt_privado.fn_setores_que_giro('dashboards.visao_do_dia.ver'))
           order by c2.desde asc limit 1)           as mais_antigo_pedido
    from (select * from public.plt_cards where plt_cards.espiao is null) c
   where c.setor_atual_id in (select id from estoque)
     and c.tipo = 'unidade'
     and c.arquivado_em is null
     and (select id from estoque) in (select plt_privado.fn_setores_que_giro('dashboards.visao_do_dia.ver'));
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_execucoes(p_de timestamp with time zone, p_ate timestamp with time zone, p_setor_id bigint DEFAULT NULL::bigint, p_usuario_id uuid DEFAULT NULL::uuid, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(evento_inicio_id bigint, card_id bigint, pedido_numero integer, item_codigo text, item_descricao text, indice_unidade integer, total_unidades integer, setor_id bigint, setor_nome text, etapa_nome text, executor_nome text, finalizador_nome text, iniciou_em timestamp with time zone, finalizou_em timestamp with time zone, em_andamento boolean, encerramento text, duracao_bruta interval, duracao_util interval, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- uma linha por EXECUÇÃO (o iniciar e as retomadas dela — os trechos), como
  -- antes: a PÁGINA primeiro (os inícios do período, do mais novo), depois os
  -- trechos de cada uma (índice da execução)
  with total as (
    -- quantas no período, contadas até 1.001 ("mais de mil" — Lei §6)
    select count(*) as n from (
      select 1 from public.plt_tempo_trechos t
       where t.papel = 'execucao' and t.inicio_evento_id = t.execucao_id
         and t.inicio >= p_de and t.inicio < p_ate
         and t.setor_id in (select plt_privado.fn_setores_que_giro('dashboards.pessoas.ver'))
         and (p_setor_id is null or t.setor_id = p_setor_id)
         and (p_usuario_id is null or t.usuario_id = p_usuario_id)
       limit 1001) z
  ),
  ini as (
    select t.execucao_id, t.inicio, (select n from total) as total
      from public.plt_tempo_trechos t
     where t.papel = 'execucao' and t.inicio_evento_id = t.execucao_id
       and t.inicio >= p_de and t.inicio < p_ate
       and t.setor_id in (select plt_privado.fn_setores_que_giro('dashboards.pessoas.ver'))
       and (p_setor_id is null or t.setor_id = p_setor_id)
       and (p_usuario_id is null or t.usuario_id = p_usuario_id)
     order by t.inicio desc
     limit least(greatest(coalesce(p_limite, 20), 1), 100)
    offset greatest(coalesce(p_deslocamento, 0), 0)
  ),
  x as (
    select ini.execucao_id, min(ini.total) as total, min(t.card_id) as card_id, min(t.setor_id) as setor_id,
           max(t.etapa_id) as etapa_id, min(t.usuario_id::text)::uuid as usuario_id, min(t.inicio) as iniciou_em,
           case when bool_or(t.fim is null) then null else max(t.fim) end as finalizou_em,
           bool_or(t.fim is null) as em_andamento,
           (array_agg(t.fim_tipo order by t.inicio desc))[1] as fim_tipo,
           (array_agg(t.fim_evento_id order by t.inicio desc))[1] as fim_evento_id,
           sum(greatest(t.inicio, least(coalesce(t.fim, now()), coalesce(t.corte, 'infinity'::timestamptz))) - t.inicio)
             filter (where not t.descartado) as bruta,
           coalesce(sum((case when t.fim is not null then t.segundos else plt_privado.fn_tempo_trecho_agora_s(t) end)) filter (where not t.descartado), 0) as util_s
      from ini
      join public.plt_tempo_trechos t on t.execucao_id = ini.execucao_id
     group by ini.execucao_id
  )
  select x.execucao_id,
         x.card_id,
         p.numero                          as pedido_numero,
         c.item_codigo,
         c.item_descricao,
         c.indice_unidade,
         c.total_unidades,
         x.setor_id,
         s.nome                            as setor_nome,
         e.nome                            as etapa_nome,
         ui.nome                           as executor_nome,
         uf.nome                           as finalizador_nome,
         x.iniciou_em,
         x.finalizou_em,
         x.em_andamento,
         case x.fim_tipo when 'finalizado' then 'finalizada' when 'transferencia' then 'transferencia'
                         when 'fim_expediente' then 'fim_expediente' when 'sem_resposta' then 'sem_resposta'
                         when 'pausa' then 'pausa' when 'esquecido' then 'pausa'
                         else 'movimentacao' end as encerramento,
         coalesce(x.bruta, interval '0')   as duracao_bruta,
         make_interval(secs => x.util_s::double precision) as duracao_util,
         x.total                           as contagem_total
    from x
    join (select * from public.plt_cards where plt_cards.espiao is null) c on c.id = x.card_id
    left join public.pedidos p on p.id = c.pedido_id
    left join public.plt_setores s on s.id = x.setor_id
    left join public.plt_etapas  e on e.id = x.etapa_id
    left join public.plt_usuarios ui on ui.id = x.usuario_id
    left join (select * from public.plt_eventos where plt_eventos.espiao is null) fe on fe.id = x.fim_evento_id
    left join public.plt_usuarios uf on uf.id = fe.usuario_id
   order by x.iniciou_em desc;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_fim_de_linha(p_dia date DEFAULT NULL::date)
 RETURNS TABLE(destino text, quantidade integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with setores_ok as (
    select sd as id from plt_privado.fn_setores_que_giro('dashboards.visao_do_dia.ver') sd
  ),
  dia as (
    select (coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date)::timestamp
            at time zone 'America/Fortaleza') as ini
  ),
  -- o destino da unidade no dia é o ÚLTIMO terminal aonde ela chegou (lançar
  -- para ROTAS move ESTOQUE → ROTAS; contar as duas chegadas duplicaria)
  ultima_chegada as (
    select distinct on (e.card_id)
           e.card_id, s.codigo
      from (select * from public.plt_eventos where plt_eventos.espiao is null) e
      join (select * from public.plt_cards where plt_cards.espiao is null) c   on c.id = e.card_id and c.tipo = 'unidade'
      join public.plt_setores s on s.id = e.setor_destino_id
                               and s.papel_no_fluxo = 'terminal'
     where e.tipo = 'movimentacao_setor'
       and e.setor_destino_id in (select id from setores_ok)
       and e.ocorrido_em >= (select ini from dia)
       and e.ocorrido_em <  (select ini from dia) + interval '1 day'
     order by e.card_id, e.ocorrido_em desc, e.id desc
  )
  select u.codigo       as destino,
         count(*)::int  as quantidade
    from ultima_chegada u
   group by u.codigo
  union all
  select 'danificado',
         count(distinct e.card_id)::int
    from (select * from public.plt_eventos where plt_eventos.espiao is null) e
    join public.plt_etapas et on et.id = e.etapa_destino_id and et.eh_danificado
   where e.tipo in ('movimentacao_etapa', 'movimentacao_setor')
     and e.setor_destino_id in (select id from setores_ok)
     and e.ocorrido_em >= (select ini from dia)
     and e.ocorrido_em <  (select ini from dia) + interval '1 day'
  having count(*) > 0;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_motivos(p_de timestamp with time zone, p_ate timestamp with time zone, p_setor_id bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  a           record;
  v_producao  jsonb := null;
  v_pcp       jsonb := null;
  v_rotas     jsonb := null;
  v_qualidade jsonb := null;
begin
  if p_de is null or p_ate is null or p_ate <= p_de then
    raise exception 'Diga o período do painel.' using errcode = 'check_violation';
  end if;
  if p_ate - p_de > interval '400 days' then
    raise exception 'O painel mostra no máximo um ano por vez.' using errcode = 'check_violation';
  end if;
  select * into a from plt_privado.fn_motivos_alcance(p_setor_id);

  -- ---- PRODUÇÃO ------------------------------------------------------------
  if cardinality(a.producao) > 0 then
    with pausas as (
      -- cada linha = uma pessoa parada (o executor, quem ajudava, o PARADO);
      -- vezes = os gestos; tempo = o útil de cada pessoa (horas-pessoa paradas)
      -- (o tempo útil vem guardado; só a parada ainda aberta é calculada agora)
      select pp.evento_id, pp.usuario_id, pp.especial, pp.setor_id,
             case when pp.motivo_id is not null then 'id:' || pp.motivo_id else 'outro' end as chave,
             coalesce(m.texto, 'Outro (escrito na hora)') as motivo,
             coalesce(pp.segundos_uteis,
                      extract(epoch from plt_privado.fn_tempo_util(pp.inicio, now(), pp.setor_id, pp.usuario_id))::bigint) as seg
        from public.plt_pessoa_pausas pp
        left join public.plt_motivos m on m.id = pp.motivo_id
       where pp.inicio >= p_de and pp.inicio < p_ate
         and pp.setor_id = any (a.producao)
    ), saidas as (
      -- a saída do setor pelo tablet: o tempo útil até a pessoa entrar de novo
      -- (guardado na projeção; só a saída ainda aberta é calculada agora)
      select s.evento_id as id, s.usuario_id, s.setor_id,
             coalesce(nullif(btrim(split_part(s.motivo, ' — ', 1)), ''), 'Sem motivo') as motivo,
             coalesce(s.segundos_uteis,
                      extract(epoch from plt_privado.fn_tempo_util(s.inicio, now(), s.setor_id, s.usuario_id))::bigint) as seg
        from public.plt_presenca_saidas s
       where s.inicio >= p_de and s.inicio < p_ate
         and s.setor_id = any (a.producao)
    ), mover as (
      select e.id, e.setor_origem_id, e.setor_destino_id,
             case when (e.dados ->> 'motivo_id') is not null then 'id:' || (e.dados ->> 'motivo_id') else 'outro' end as chave,
             coalesce(m.texto, 'Outro (escrito na hora)') as motivo
        from (select * from public.plt_eventos where plt_eventos.espiao is null) e
        left join public.plt_motivos m on m.id = (e.dados ->> 'motivo_id')::bigint
       where (e.dados ->> 'como') = 'mover_para_fila'
         and e.ocorrido_em >= p_de and e.ocorrido_em < p_ate
         and (e.setor_origem_id = any (a.producao) or e.setor_destino_id = any (a.producao))
    )
    select jsonb_build_object(
      'pausas', coalesce((select jsonb_agg(to_jsonb(x) order by x.segundos desc, x.vezes desc, x.motivo)
                            from (select chave, max(motivo) as motivo, bool_or(especial) as especial,
                                         count(distinct evento_id)::int as vezes,
                                         coalesce(sum(seg), 0)::bigint as segundos
                                    from pausas group by chave) x), '[]'::jsonb),
      'pausas_por_setor', coalesce((select jsonb_agg(to_jsonb(x) order by x.segundos desc, x.vezes desc)
                            from (select p.setor_id, max(s.nome) as setor, count(distinct p.evento_id)::int as vezes,
                                         coalesce(sum(p.seg), 0)::bigint as segundos
                                    from pausas p join public.plt_setores s on s.id = p.setor_id
                                   group by p.setor_id) x), '[]'::jsonb),
      'pausas_por_pessoa', coalesce((select jsonb_agg(to_jsonb(x) order by x.segundos desc, x.vezes desc)
                            from (select p.usuario_id, max(u.nome) as nome, count(distinct p.evento_id)::int as vezes,
                                         coalesce(sum(p.seg), 0)::bigint as segundos
                                    from pausas p join public.plt_usuarios u on u.id = p.usuario_id
                                   group by p.usuario_id
                                   order by segundos desc, vezes desc limit 10) x), '[]'::jsonb),
      'saidas', coalesce((select jsonb_agg(to_jsonb(x) order by x.segundos desc, x.vezes desc, x.motivo)
                            from (select 'txt:' || lower(motivo) as chave, max(motivo) as motivo,
                                         count(*)::int as vezes, coalesce(sum(seg), 0)::bigint as segundos
                                    from saidas group by lower(motivo)) x), '[]'::jsonb),
      'mover', coalesce((select jsonb_agg(to_jsonb(x) order by x.vezes desc, x.motivo)
                            from (select chave, max(motivo) as motivo, count(*)::int as vezes
                                    from mover group by chave) x), '[]'::jsonb),
      'mover_caminhos', coalesce((select jsonb_agg(to_jsonb(x) order by x.vezes desc, x.de, x.para)
                            from (select so.nome as de, sd.nome as para, count(*)::int as vezes
                                    from mover mv
                                    join public.plt_setores so on so.id = mv.setor_origem_id
                                    join public.plt_setores sd on sd.id = mv.setor_destino_id
                                   group by so.nome, sd.nome
                                   order by vezes desc limit 10) x), '[]'::jsonb)
    ) into v_producao;

    -- ---- QUALIDADE (a marcação de saída — D-09/D-126) ----------------------
    with marcas as (
      select e.id, e.setor_origem_id as setor_id, e.estado_qualidade as estado
        from (select * from public.plt_eventos where plt_eventos.espiao is null) e
       where e.tipo = 'qualidade_marcada' and e.ocorrido_em >= p_de and e.ocorrido_em < p_ate
         and e.setor_origem_id = any (a.producao)
    ), divergencias as (
      select m.setor_id, count(*)::int as n
        from (select * from public.plt_eventos where plt_eventos.espiao is null) pa
        join marcas m on m.id = pa.evento_referencia_id
       where pa.tipo = 'qualidade_parecer' and pa.estado_qualidade is distinct from m.estado
       group by m.setor_id
    )
    select jsonb_build_object(
      'por_setor', coalesce(jsonb_agg(to_jsonb(x) order by x.danificado desc, x.atencao desc, x.setor), '[]'::jsonb))
      into v_qualidade
      from (select m.setor_id, max(s.nome) as setor,
                   count(*)::int as marcadas,
                   count(*) filter (where m.estado = 'atencao')::int as atencao,
                   count(*) filter (where m.estado = 'danificado')::int as danificado,
                   coalesce(max(d.n), 0)::int as divergencias
              from marcas m
              join public.plt_setores s on s.id = m.setor_id
              left join divergencias d on d.setor_id = m.setor_id
             group by m.setor_id
            having count(*) filter (where m.estado in ('atencao', 'danificado')) > 0
                or coalesce(max(d.n), 0) > 0) x;
  end if;

  -- ---- PCP: o stand-by (D-169) ----------------------------------------------
  if a.ver_pcp then
    -- ↪️ 06/11/2026 (D-269): a aba Stand-by do PCP, lida UMA vez — o "em stand-by
    -- agora" e o "ainda segurado" de cada motivo saem dela
    with na as materialized (
      select v.standby_evento_id from plt_privado.vw_standby_na_aba v
    ),
    sb as (
      select e.id,
             case when (e.dados ->> 'motivo_id') is not null then 'id:' || (e.dados ->> 'motivo_id') else 'outro' end as chave,
             coalesce(m.texto, 'Outro (escrito na hora)') as motivo,
             (sai.ocorrido_em is null and e.id in (select na.standby_evento_id from na)) as agora,
             -- o útil vem no fato da saída (1d); só o aberto e o antigo calculam agora
             coalesce(sai.seg,
                      extract(epoch from plt_privado.fn_tempo_util(e.ocorrido_em, coalesce(sai.ocorrido_em, now()),
                                                                   a.pcp_id, null))::bigint) as seg
        from (select * from public.plt_eventos where plt_eventos.espiao is null) e
        left join public.plt_motivos m on m.id = (e.dados ->> 'motivo_id')::bigint
        left join lateral (
          select s.ocorrido_em, (s.dados ->> 'segundos_uteis')::bigint as seg
            from (select * from public.plt_eventos where plt_eventos.espiao is null) s
           where s.evento_referencia_id = e.id and s.tipo = 'pedido_standby_saiu'
           order by s.id limit 1
        ) sai on true
       where e.tipo = 'pedido_standby_entrou' and e.ocorrido_em >= p_de and e.ocorrido_em < p_ate
    )
    select jsonb_build_object(
      'standby', coalesce((select jsonb_agg(to_jsonb(x) order by x.segundos desc, x.vezes desc, x.motivo)
                             from (select chave, max(motivo) as motivo, count(*)::int as vezes,
                                          count(*) filter (where agora)::int as agora,
                                          coalesce(sum(seg), 0)::bigint as segundos
                                     from sb group by chave) x), '[]'::jsonb),
      -- ↪️ 06/11/2026 (D-269): o mesmo número da aba Stand-by do PCP
      'em_standby_agora', (select count(*)::int from na)
    ) into v_pcp;
  end if;

  -- ---- ROTAS: não entrega, devolução e entrega desfeita (D-116/D-129) --------
  if a.ver_rotas then
    with f as (
      select e.id, e.tipo, e.usuario_id, e.origem,
             (e.dados ->> 'caminhao_id')::bigint as caminhao_id,
             case when (e.dados ->> 'motivo_id') is not null then 'id:' || (e.dados ->> 'motivo_id')
                  when e.origem = 'automacao' then 'tiny'
                  when e.dados ->> 'motivo' = 'reentrega' then 'reentrega'
                  else 'outro' end as chave,
             coalesce(m.texto,
                      case when e.origem = 'automacao' then 'Marcado no Tiny'
                           when e.dados ->> 'motivo' = 'reentrega' then 'Reentrega'
                           else 'Outro (escrito na hora)' end) as motivo
        from (select * from public.plt_eventos where plt_eventos.espiao is null) e
        left join public.plt_motivos m on m.id = (e.dados ->> 'motivo_id')::bigint
       where e.tipo in ('entrega_nao_realizada', 'pedido_devolvido', 'entrega_desfeita')
         and e.ocorrido_em >= p_de and e.ocorrido_em < p_ate
    )
    select jsonb_build_object(
      'nao_entregue', coalesce((select jsonb_agg(to_jsonb(x) order by x.vezes desc, x.motivo)
                       from (select chave, max(motivo) as motivo, count(*)::int as vezes
                               from f where tipo = 'entrega_nao_realizada' group by chave) x), '[]'::jsonb),
      'devolucao', coalesce((select jsonb_agg(to_jsonb(x) order by x.vezes desc, x.motivo)
                       from (select chave, max(motivo) as motivo, count(*)::int as vezes
                               from f where tipo = 'pedido_devolvido' group by chave) x), '[]'::jsonb),
      'desfeita', coalesce((select jsonb_agg(to_jsonb(x) order by x.vezes desc, x.motivo)
                       from (select chave, max(motivo) as motivo, count(*)::int as vezes
                               from f where tipo = 'entrega_desfeita' group by chave) x), '[]'::jsonb),
      'por_caminhao', coalesce((select jsonb_agg(to_jsonb(x) order by x.vezes desc, x.caminhao)
                       from (select f.caminhao_id, max(c.nome) as caminhao, count(*)::int as vezes
                               from f join public.plt_caminhoes c on c.id = f.caminhao_id
                              where f.tipo = 'entrega_nao_realizada' group by f.caminhao_id) x), '[]'::jsonb),
      'por_pessoa', coalesce((select jsonb_agg(to_jsonb(x) order by x.vezes desc, x.nome)
                       from (select f.usuario_id, max(u.nome) as nome, count(*)::int as vezes
                               from f join public.plt_usuarios u on u.id = f.usuario_id
                              where f.tipo = 'entrega_nao_realizada' group by f.usuario_id
                              order by vezes desc limit 10) x), '[]'::jsonb),
      -- SESSAO-47: as entregas VIGENTES pelo dia real (a projeção do card, pelo
      -- índice dela) — antes contava os fatos, inclusive os desfeitos
      'entregues', (select count(*)::int from (select * from public.plt_cards where plt_cards.espiao is null) pc
                     where pc.entrega_em >= p_de and pc.entrega_em < p_ate)
    ) into v_rotas;
  end if;

  return jsonb_build_object(
    'de', p_de, 'ate', p_ate, 'setor_id', p_setor_id,
    'producao', v_producao, 'qualidade', v_qualidade, 'pcp', v_pcp, 'rotas', v_rotas);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_motivos_detalhe(p_area text, p_chave text, p_de timestamp with time zone, p_ate timestamp with time zone, p_setor_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 20, p_antes_em timestamp with time zone DEFAULT NULL::timestamp with time zone, p_antes_id bigint DEFAULT NULL::bigint)
 RETURNS TABLE(id bigint, quando timestamp with time zone, pessoa text, onde text, o_que text, motivo text, segundos bigint, card_id bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  a        record;
  v_limite integer := least(greatest(coalesce(p_limite, 20), 1), 100);
  v_em     timestamptz := coalesce(p_antes_em, 'infinity'::timestamptz);
  v_id     bigint := coalesce(p_antes_id, 9223372036854775807);
begin
  if p_de is null or p_ate is null or p_ate <= p_de or p_ate - p_de > interval '400 days' then
    raise exception 'Diga o período do painel (até um ano).' using errcode = 'check_violation';
  end if;
  select * into a from plt_privado.fn_motivos_alcance(p_setor_id);

  if p_area = 'pausa' then
    return query
      select pp.id, pp.inicio, u.nome, s.nome,
             plt_privado.fn_rotulo_card_motivos(c.id),
             coalesce(e.dados ->> 'motivo', e.dados ->> 'motivo_parada', m.texto),
             coalesce(pp.segundos_uteis,
                      extract(epoch from plt_privado.fn_tempo_util(pp.inicio, now(), pp.setor_id, pp.usuario_id))::bigint),
             c.id
        from public.plt_pessoa_pausas pp
        join (select * from public.plt_eventos where plt_eventos.espiao is null) e on e.id = pp.evento_id
        join (select * from public.plt_cards where plt_cards.espiao is null) c on c.id = pp.card_id
        left join public.plt_usuarios u on u.id = pp.usuario_id
        left join public.plt_setores s on s.id = pp.setor_id
        left join public.plt_motivos m on m.id = pp.motivo_id
       where pp.inicio >= p_de and pp.inicio < p_ate
         and pp.setor_id = any (a.producao)
         and (case when pp.motivo_id is not null then 'id:' || pp.motivo_id else 'outro' end) = p_chave
         and (pp.inicio, pp.id) < (v_em, v_id)
       order by pp.inicio desc, pp.id desc
       limit v_limite;

  elsif p_area = 'saida' then
    return query
      select sd.evento_id, sd.inicio, u.nome, s.nome, null::text, sd.motivo,
             coalesce(sd.segundos_uteis,
                      extract(epoch from plt_privado.fn_tempo_util(sd.inicio, now(), sd.setor_id, sd.usuario_id))::bigint),
             null::bigint
        from public.plt_presenca_saidas sd
        left join public.plt_usuarios u on u.id = sd.usuario_id
        left join public.plt_setores s on s.id = sd.setor_id
       where sd.inicio >= p_de and sd.inicio < p_ate
         and sd.setor_id = any (a.producao)
         and 'txt:' || lower(coalesce(nullif(btrim(split_part(sd.motivo, ' — ', 1)), ''), 'Sem motivo')) = p_chave
         and (sd.inicio, sd.evento_id) < (v_em, v_id)
       order by sd.inicio desc, sd.evento_id desc
       limit v_limite;

  elsif p_area in ('mover', 'standby', 'nao_entregue', 'devolucao', 'desfeita', 'qualidade') then
    if (p_area = 'mover' and cardinality(a.producao) = 0)
       or (p_area = 'standby' and not a.ver_pcp)
       or (p_area in ('nao_entregue', 'devolucao', 'desfeita') and not a.ver_rotas)
       or (p_area = 'qualidade' and cardinality(a.producao) = 0) then
      return;
    end if;
    return query
      select e.id, e.ocorrido_em, u.nome,
             case when p_area in ('nao_entregue', 'devolucao', 'desfeita') then cam.nome
                  when p_area = 'mover' then concat_ws(' → ', so.nome, sd.nome)
                  else so.nome end,
             plt_privado.fn_rotulo_card_motivos(e.card_id),
             coalesce(e.observacao, e.dados ->> 'motivo'),
             case when p_area = 'standby' then
               coalesce(sai.seg,
                        extract(epoch from plt_privado.fn_tempo_util(
                          e.ocorrido_em, coalesce(sai.ocorrido_em, now()), a.pcp_id, null))::bigint)
             end,
             e.card_id
        from (select * from public.plt_eventos where plt_eventos.espiao is null) e
        left join public.plt_usuarios u on u.id = e.usuario_id
        left join public.plt_setores so on so.id = e.setor_origem_id
        left join public.plt_setores sd on sd.id = e.setor_destino_id
        left join public.plt_caminhoes cam on cam.id = (e.dados ->> 'caminhao_id')::bigint
        -- a saída do stand-by (só para essa área; o útil vem guardado no fato — 1d)
        left join lateral (
          select s2.ocorrido_em, (s2.dados ->> 'segundos_uteis')::bigint as seg
            from (select * from public.plt_eventos where plt_eventos.espiao is null) s2
           where p_area = 'standby'
             and s2.evento_referencia_id = e.id and s2.tipo = 'pedido_standby_saiu'
           order by s2.id limit 1
        ) sai on true
       where e.ocorrido_em >= p_de and e.ocorrido_em < p_ate
         and (e.ocorrido_em, e.id) < (v_em, v_id)
         and case p_area
               when 'mover' then (e.dados ->> 'como') = 'mover_para_fila'
                                 and (e.setor_origem_id = any (a.producao) or e.setor_destino_id = any (a.producao))
               when 'standby' then e.tipo = 'pedido_standby_entrou'
               when 'nao_entregue' then e.tipo = 'entrega_nao_realizada'
               when 'devolucao' then e.tipo = 'pedido_devolvido'
               when 'desfeita' then e.tipo = 'entrega_desfeita'
               else e.tipo = 'qualidade_marcada' and e.setor_origem_id = any (a.producao)
                    and e.estado_qualidade in ('atencao', 'danificado')
             end
         and case when p_area = 'qualidade' then 'setor:' || e.setor_origem_id
                  when (e.dados ->> 'motivo_id') is not null then 'id:' || (e.dados ->> 'motivo_id')
                  when e.origem = 'automacao' then 'tiny'
                  when e.dados ->> 'motivo' = 'reentrega' then 'reentrega'
                  else 'outro' end = p_chave
       order by e.ocorrido_em desc, e.id desc
       limit v_limite;
  else
    raise exception 'Área desconhecida no painel de motivos.' using errcode = 'check_violation';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_pcp_dia(p_dia date DEFAULT NULL::date)
 RETURNS TABLE(pedidos_a_liberar integer, unidades_liberadas_dia integer, espera_mais_antiga interval)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with dia as (
    select (coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date)::timestamp
            at time zone 'America/Fortaleza') as ini
  ),
  pcp as (
    select s.id from public.plt_setores s where s.codigo = 'pcp'
  ),
  -- D-75: os cards que o quadro do PCP mostra — o MESMO filtro de
  -- plt_fn_cards_pedido_pcp, sem o gate por pessoa do quadro (o do painel
  -- fica no fim). D-132: a regra do Tiny é a mesma função dos dois.
  quadro as (
    select c.id, c.desde
      from (select * from public.plt_cards where plt_cards.espiao is null) c
      join public.plt_setores s on s.id = c.setor_atual_id and s.papel_no_fluxo = 'entrada'
      left join public.pedidos p on p.id = c.pedido_id
     where c.tipo in ('pedido', 'reposicao')
       and c.arquivado_em is null
       and c.liberado_completo_em is null
       -- SESSAO-38 (D-171): o pedido em stand-by não está aguardando liberação
       and c.standby_desde is null
       and (c.tipo = 'reposicao'
            or (p.id is not null
                -- SESSAO-47: D-132 + a marca de devolvido ao PCP (painel = quadro — D-75)
                and not plt_privado.fn_fora_do_pcp(p.situacao, c.volta_pcp_em, c.removido_pcp_em, c.pedido_id in (select xexc.pedido_id from public.plt_pedidos_excluidos_tiny xexc), c.cancelado_plataforma_em)
                and exists (select 1 from plt_privado.vw_itens_producao v
                             where v.pedido_id = p.id and v.unidades > 0)))
  )
  select
    (select count(*)::int from quadro)             as pedidos_a_liberar,
    -- como estava (o dono não pediu mudança): toda unidade criada no dia
    (select count(*)::int
       from (select * from public.plt_eventos where plt_eventos.espiao is null) e
       join (select * from public.plt_cards where plt_cards.espiao is null) c on c.id = e.card_id
      where e.tipo = 'card_criado'
        and c.tipo = 'unidade'
        and e.ocorrido_em >= (select ini from dia)
        and e.ocorrido_em <  (select ini from dia) + interval '1 day')
                                                   as unidades_liberadas_dia,
    (select max(now() - q.desde) from quadro q)    as espera_mais_antiga
   where (select id from pcp) in (select plt_privado.fn_setores_que_giro('dashboards.visao_do_dia.ver'));
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_producao_hora(p_dia date DEFAULT NULL::date)
 RETURNS TABLE(hora integer, concluidas integer, media_4sem numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with setores_ok as (
    select sd as id from plt_privado.fn_setores_que_giro('dashboards.visao_do_dia.ver') sd
  ),
  terminais_ok as (
    select s.id from public.plt_setores s
     where s.papel_no_fluxo = 'terminal'
       and s.id in (select id from setores_ok)
  ),
  alvo as (
    select coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date) as dia
  ),
  chegadas as (
    select distinct on (e.card_id, ((e.ocorrido_em at time zone 'America/Fortaleza')::date))
           e.card_id,
           (e.ocorrido_em at time zone 'America/Fortaleza')::date          as dia_local,
           extract(hour from e.ocorrido_em at time zone 'America/Fortaleza')::int as hora_local
      from (select * from public.plt_eventos where plt_eventos.espiao is null) e
      join (select * from public.plt_cards where plt_cards.espiao is null) c on c.id = e.card_id and c.tipo = 'unidade'
      left join public.plt_setores so on so.id = e.setor_origem_id
     where e.tipo = 'movimentacao_setor'
       and e.setor_destino_id in (select id from terminais_ok)
       and coalesce(so.papel_no_fluxo, '') <> 'terminal'
  )
  select h.hora,
         coalesce(hoje.qtd, 0)                as concluidas,
         round(coalesce(ref.qtd, 0) / 4.0, 2) as media_4sem
    from generate_series(0, 23) as h(hora)
    left join lateral (
      select count(*)::int as qtd from chegadas ch
       where ch.dia_local = (select dia from alvo) and ch.hora_local = h.hora
    ) hoje on true
    left join lateral (
      select count(*)::int as qtd from chegadas ch
       where ch.hora_local = h.hora
         and ch.dia_local in ((select dia from alvo) - 7, (select dia from alvo) - 14,
                              (select dia from alvo) - 21, (select dia from alvo) - 28)
    ) ref on true
   where exists (select 1 from terminais_ok)
   order by h.hora;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_tempos_item(p_de timestamp with time zone, p_ate timestamp with time zone)
 RETURNS TABLE(item_codigo text, item_descricao text, execucoes integer, unidades integer, tempo_util interval, media_por_unidade interval)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select c.item_codigo,
         max(c.item_descricao)                 as item_descricao,
         count(*)::int                         as execucoes,
         count(distinct ps.card_id)::int       as unidades,
         make_interval(secs => sum(ps.execucao_s)::double precision) as tempo_util,
         make_interval(secs => (sum(ps.execucao_s) / greatest(count(distinct ps.card_id), 1))::double precision)
                                               as media_por_unidade
    from public.plt_tempo_passagens ps
    join (select * from public.plt_cards where plt_cards.espiao is null) c on c.id = ps.card_id
   where ps.setor_id in (select plt_privado.fn_setores_que_giro('dashboards.visao_do_dia.ver', 'dashboards.pessoas.ver'))
     and ps.dia between (p_de at time zone 'America/Fortaleza')::date and (p_ate at time zone 'America/Fortaleza')::date
     and ps.situacao = 'valida'
     -- SESSAO-31 (D-125): o card avulso não é item de produto
     and c.tipo <> 'avulso'
   group by c.item_codigo
   order by tempo_util desc nulls last;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_dash_tendencia_semanas(p_semanas integer DEFAULT 6)
 RETURNS TABLE(semana_inicio date, unidades integer, media_total interval)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with alcance as (
    select not exists (
      select 1 from public.plt_setores s
       where s.ativo
         and s.id not in (select plt_privado.fn_setores_que_giro('dashboards.visao_do_dia.ver'))
    ) as completo
  ),
  semanas as (
    select date_trunc('week', (now() at time zone 'America/Fortaleza'))::date
           - (n * 7) as inicio
      from generate_series(0, greatest(least(coalesce(p_semanas, 6), 26), 1) - 1) as n
  ),
  concluidos as (
    -- a PRIMEIRA chegada ao fim de linha vinda de fora dos terminais (S24)
    select c.id as card_id,
           min((e.ocorrido_em at time zone 'America/Fortaleza'))::date as chegou_dia
      from (select * from public.plt_cards where plt_cards.espiao is null) c
      join (select * from public.plt_eventos where plt_eventos.espiao is null) e on e.card_id = c.id and e.tipo = 'movimentacao_setor'
      join public.plt_setores s on s.id = e.setor_destino_id and s.papel_no_fluxo = 'terminal'
      left join public.plt_setores so on so.id = e.setor_origem_id
     where c.tipo = 'unidade'
       and coalesce(so.papel_no_fluxo, '') <> 'terminal'
       and e.ocorrido_em >= (select min(sm.inicio) from semanas sm)::timestamp at time zone 'America/Fortaleza'
     group by c.id
  ),
  jornadas as (
    -- SESSAO-42: a jornada do móvel pelo cálculo único (fila + tempo do móvel de cada setor)
    select co.card_id,
           date_trunc('week', co.chegou_dia)::date as semana,
           (select coalesce(sum(ps.fila_s + ps.execucao_s), 0) from public.plt_tempo_passagens ps
             where ps.card_id = co.card_id and ps.saida_em is not null and ps.situacao <> 'teste') as total_s
      from concluidos co
     where date_trunc('week', co.chegou_dia)::date in (select inicio from semanas)
  )
  select w.inicio                          as semana_inicio,
         count(j.card_id)::int             as unidades,
         make_interval(secs => avg(j.total_s)::double precision) as media_total
    from semanas w
    left join jornadas j on j.semana = w.inicio
   where (select completo from alcance)
   group by w.inicio
   order by w.inicio;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_destino_pendentes(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card  public.plt_cards%rowtype;
  v_p     public.pedidos%rowtype;
  v_pecas jsonb;
  v_cands jsonb;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('logistica.destino.decidir') then
    raise exception 'Você não tem a permissão de decidir o destino das peças.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  -- a peça leva ao pedido dela (o aviso do sino leva ao card do pedido)
  if v_card.tipo = 'unidade' then
    select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_card.pedido_id and tipo = 'pedido';
  end if;
  if v_card.id is null or v_card.tipo is distinct from 'pedido' then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_p from public.pedidos where id = v_card.pedido_id;

  with pend as materialized (
    -- as peças esperando decisão (o índice parcial plt_cards_destino_pendente_idx)
    select u.id, u.item_seq, u.indice_unidade, u.total_unidades, u.item_codigo, u.item_descricao,
           u.destino_pendente_em, s.nome as setor, e.nome as etapa, x.nome as executor,
           coalesce(e.eh_danificado, false) or coalesce(u.qualidade_atual, 'perfeito') = 'danificado' as danificada,
           -- a MESMA régua de fn_vincular_peca_producao (D-62)
           plt_privado.fn_chave_peca(coalesce(u.produto_tiny_id,
                                              plt_privado.fn_produto_do_item(u.item_codigo, u.item_descricao)),
                                     u.item_codigo, u.item_descricao) as chave
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
      left join public.plt_setores s on s.id = u.setor_atual_id
      left join public.plt_etapas e on e.id = u.etapa_atual_id
      left join public.plt_usuarios x on x.id = u.executor_atual_id
     where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade'
       and u.destino_pendente_em is not null and u.arquivado_em is null
     order by u.item_seq, u.indice_unidade, u.id
     limit 100
  ),
  -- um móvel por chave (as peças iguais de um pedido dividem a mesma lista); sem
  -- SKU não há candidato — a mesma régua da sugestão do PCP (D-201)
  moveis as (
    select distinct on (p.chave) p.chave, p.item_codigo
      from pend p
     where not p.danificada and p.item_codigo is not null
     order by p.chave, p.id
  ),
  -- a fila do PCP: o card do pedido aguardando liberação (o índice parcial
  -- plt_cards_pcp_abertos_idx) — UMA passada para todas as peças, sem juntar o
  -- pedido nem chamar regra por linha (E-238)
  fila_pcp as materialized (
    select pc.id as card_id, pc.pedido_id, pc.desde, pc.standby_desde is not null as standby,
           pc.volta_pcp_em, pc.removido_pcp_em, pc.cancelado_plataforma_em
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
     where exists (select 1 from moveis)
       and pc.tipo = 'pedido' and pc.liberado_completo_em is null and pc.arquivado_em is null
       -- "= any(array(…))": o setor resolvido uma vez — o índice da fila é usado (no
       -- ensaio ×100, com "in (select …)" o planejador lia os 30 mil cards do PCP)
       and pc.setor_atual_id = any (array(select s.id from public.plt_setores s where s.papel_no_fluxo = 'entrada'))
       and pc.entrega_evento_id is null
       and pc.pedido_id <> v_card.pedido_id
  ),
  -- × os itens com algum dos móveis, pela chave do item (pedido, seq): o custo é o
  -- tamanho da fila, nunca o de quantas vendas o móvel já teve (no ensaio ×100, juntar
  -- pelo índice do SKU lia 113 mil itens dos 10 móveis — o dobro do tempo)
  fila as materialized (
    select q.card_id, q.pedido_id, q.desde, q.standby, q.volta_pcp_em, q.removido_pcp_em, q.cancelado_plataforma_em, i.codigo
      from fila_pcp q
      cross join lateral (
        select pi.codigo from public.pedido_itens pi
         where pi.pedido_id = q.pedido_id
           and pi.codigo in (select m.item_codigo from moveis m)) i
  ),
  cand as (
    select m.chave, z.*
      from moveis m
      cross join lateral (
        select o.card_id, o.pedido_id, o.desde, o.standby, p2.numero, p2.cliente_id, p2.data_prevista, v.vagas
          from (
            -- os que têm ESTE móvel, o que espera há mais tempo no PCP primeiro (a ordem
            -- da fila do PCP; teto de 200 na procura — Lei §6); o "limit" trava a ordem e
            -- só então vêm a regra do PCP e a conta das vagas, linha a linha, até o 10º
            select distinct f.card_id, f.pedido_id, f.desde, f.standby, f.volta_pcp_em, f.removido_pcp_em, f.cancelado_plataforma_em
              from fila f
             where f.codigo = m.item_codigo
             order by f.desde nulls last, f.card_id
             limit 200) o
          cross join lateral (
            select p.numero, p.cliente_id, p.data_prevista, p.situacao
              from public.pedidos p where p.id = o.pedido_id) p2
          cross join lateral (
            select count(*)::int as vagas
              from plt_privado.fn_vagas_pedido(o.pedido_id) w
             where w.card_id is null and w.reserva_card_id is null and w.chave = m.chave) v
         where not plt_privado.fn_fora_do_pcp(p2.situacao, o.volta_pcp_em, o.removido_pcp_em, o.pedido_id in (select xexc.pedido_id from public.plt_pedidos_excluidos_tiny xexc), o.cancelado_plataforma_em)
           and v.vagas > 0
         order by o.desde nulls last, o.card_id
         limit 10) z
  )
  select (select coalesce(jsonb_agg(jsonb_build_object(
                    'id', p.id, 'descricao', p.item_descricao, 'sku', p.item_codigo,
                    'indice', p.indice_unidade, 'total', p.total_unidades,
                    'setor', p.setor, 'etapa', p.etapa, 'desde', p.destino_pendente_em,
                    'executor', p.executor, 'danificada', p.danificada, 'chave', p.chave)
                  order by p.item_seq, p.indice_unidade, p.id), '[]'::jsonb)
            from pend p),
         (select coalesce(jsonb_object_agg(k.chave, k.lista), '{}'::jsonb)
            from (select c.chave,
                         jsonb_agg(jsonb_build_object(
                           'pedido_id', c.pedido_id, 'card_pedido_id', c.card_id, 'numero', c.numero,
                           'cliente_nome', cl.nome,
                           'data_prevista', plt_privado.fn_data_entrega(c.pedido_id, c.data_prevista),
                           'vagas', c.vagas, 'standby', c.standby)
                           order by c.desde nulls last, c.card_id) as lista
                    from cand c
                    left join public.clientes cl on cl.id = c.cliente_id
                   group by c.chave) k)
    into v_pecas, v_cands;

  return jsonb_build_object(
    'card_id', v_card.id,
    'pedido_id', v_p.id,
    'numero', v_p.numero,
    'cliente_nome', (select c.nome from public.clientes c where c.id = v_p.cliente_id),
    'situacao_tiny', v_p.situacao,
    -- SESSAO-50: o excluído no Tiny e o cancelado pela plataforma também (o rótulo da janela)
    'cancelado', plt_privado.fn_pedido_cancelado(v_p.id),
    'motivo_cancelamento', case when v_card.cancelado_plataforma_em is not null then 'plataforma'
                                when exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = v_p.id) then 'excluido'
                                when plt_privado.fn_situacao_normalizada(v_p.situacao) = 'cancelado' then 'tiny' end,
    'cancelado_em', (select max(e.ocorrido_em) from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                      where e.card_id = v_card.id and e.tipo in ('pedido_cancelado', 'pedido_cancelado_plataforma', 'pedido_excluido_tiny')),
    'pecas', v_pecas,
    'candidatos', v_cands,
    -- o que já foi decidido (as peças que esperaram por este pedido: os fatos
    -- destino_pendente que apontam os cancelamentos dele), o mais novo primeiro
    'decididas', coalesce((
      select jsonb_agg(z.j order by z.id desc)
        from (select d.id, jsonb_build_object(
                       'peca_id', d.card_id, 'descricao', c.item_descricao,
                       'destino', d.dados ->> 'destino', 'via', d.dados ->> 'via',
                       'automatico', coalesce((d.dados ->> 'automatico')::boolean, false),
                       'numero_destino', nullif(d.dados ->> 'numero_destino', '')::int,
                       'quando', d.ocorrido_em, 'quem', u.nome) as j
                from (select distinct e2.card_id
                        from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e1
                        join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e2 on e2.evento_referencia_id = e1.id and e2.tipo = 'destino_pendente'
                       where e1.card_id = v_card.id and e1.tipo in ('pedido_cancelado', 'pedido_cancelado_plataforma', 'pedido_excluido_tiny')) pp
                join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) d on d.card_id = pp.card_id and d.tipo = 'destino_decidido'
                                         and d.dados ->> 'pedido_id' = v_card.pedido_id::text
                join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = d.card_id
                left join public.plt_usuarios u on u.id = d.usuario_id
               order by d.id desc
               limit 50) z), '[]'::jsonb)
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_devolucao_detalhe(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card public.plt_cards%rowtype;
  v_p    public.pedidos%rowtype;
  v_d    public.plt_eventos%rowtype;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('logistica.devolucao.ver') then
    raise exception 'Você não tem a permissão de ver a decisão pós devolução.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido';
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  select * into v_p from public.pedidos where id = v_card.pedido_id;
  if v_card.devolucao_evento_id is not null then
    select * into v_d from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) plt_eventos where id = v_card.devolucao_evento_id;
  else
    -- A última devolução (já decidida) — a tela diz que não há o que decidir.
    select * into v_d from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) plt_eventos
     where card_id = v_card.id and tipo = 'pedido_devolvido' order by id desc limit 1;
  end if;

  return jsonb_build_object(
    'card_id', v_card.id,
    'pedido_id', v_p.id,
    'numero', v_p.numero,
    'situacao_tiny', v_p.situacao,
    'cancelado', plt_privado.fn_pedido_cancelado(v_p.id),
    'cliente', (select jsonb_build_object('nome', c.nome, 'telefone', c.fone, 'cidade', (select ee.cidade from plt_privado.vw_endereco_entrega ee where ee.pedido_id = v_p.id),
                                       'bairro', (select ee.bairro from plt_privado.vw_endereco_entrega ee where ee.pedido_id = v_p.id))
                  from public.clientes c where c.id = v_p.cliente_id),
    'em_decisao', v_card.devolucao_evento_id is not null,
    'devolucao', case when v_d.id is null then null else jsonb_build_object(
        'evento_id', v_d.id, 'quando', v_d.ocorrido_em,
        'quem', (select u.nome from public.plt_usuarios u where u.id = v_d.usuario_id),
        'motivo', v_d.dados ->> 'motivo', 'observacao', v_d.dados ->> 'observacao',
        'entregue', coalesce((v_d.dados ->> 'entregue')::boolean, false)) end,
    -- O histórico da entrega: não entregue (com motivo), entregas e desfeitas,
    -- comentários do entregador e os comprovantes.
    'historico', coalesce((
        select jsonb_agg(h order by h->>'quando' desc)
          from (select jsonb_build_object('tipo', e.tipo,
                         -- SESSAO-52 (D-276 item 4): a entrega aparece no dia VIGENTE — a data única
                         -- do card do pedido (a entrega vigente) ou a última correção do fato
                         'quando', case when e.tipo = 'pedido_entregue'
                                        then coalesce(
                                               case when e.id = v_card.entrega_evento_id then v_card.entrega_em end,
                                               (select (k.dados ->> 'entregue_em')::timestamptz
                                                  from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) k
                                                 where k.evento_referencia_id = e.id
                                                   and k.tipo = 'entrega_dia_corrigido'
                                                 order by k.id desc
                                                 limit 1),
                                               e.ocorrido_em)
                                        else e.ocorrido_em end,
                         'quem', (select u.nome from public.plt_usuarios u where u.id = e.usuario_id),
                         'texto', coalesce(e.dados ->> 'motivo', e.observacao))
                       -- quando a entrega foi REGISTRADA (a tela não mostra a hora do fim do
                       -- expediente de um dia escolhido); a chave só nasce na entrega
                       || case when e.tipo = 'pedido_entregue'
                               then jsonb_build_object('registrado_em', e.registrado_em)
                               else '{}'::jsonb end as h
                  from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                 where e.card_id = v_card.id
                   and e.tipo in ('entrega_nao_realizada', 'pedido_entregue', 'entrega_desfeita',
                                  'comentario_adicionado', 'pedido_devolvido', 'pedido_lancado_rotas')
                 order by e.id desc limit 20) x), '[]'::jsonb),
    'comprovantes', (select count(*)::int from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) a
                      where a.card_id = v_card.id and a.removido_em is null),
    'pecas', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'id', u.id, 'descricao', u.item_descricao, 'sku', u.item_codigo,
                 'indice', u.indice_unidade, 'total', u.total_unidades,
                 'qualidade', u.qualidade_atual,
                 'danificada', coalesce(e.eh_danificado, false),
                 'em_decisao', s.codigo = 'devolucao' and not coalesce(e.eh_danificado, false),
                 'onde', s.nome,
                 'produto_tiny_id', plt_privado.fn_estoque_produto_da_peca(u.pedido_id, u.produto_tiny_id, u.item_codigo, u.item_descricao))
               order by u.item_seq, u.indice_unidade)
          from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
          join public.plt_setores s on s.id = u.setor_atual_id
          left join public.plt_etapas e on e.id = u.etapa_atual_id
         where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.arquivado_em is null
           and s.codigo = 'devolucao'), '[]'::jsonb),
    'decididas', coalesce((
        select jsonb_agg(jsonb_build_object('peca_id', e.card_id, 'decisao', e.dados ->> 'decisao',
                 'quando', e.ocorrido_em, 'quem', (select u.nome from public.plt_usuarios u where u.id = e.usuario_id))
               order by e.id)
          from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
         where e.tipo = 'devolucao_decidida' and (e.dados ->> 'devolucao_evento_id')::bigint = v_d.id), '[]'::jsonb)
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_devolucao_realocar_opcoes(p_peca_id bigint)
 RETURNS TABLE(card_pedido_id bigint, numero integer, cliente_nome text, data_prevista date, item_seq integer, indice_unidade integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with peca as (
    select plt_privado.fn_chave_peca(
             plt_privado.fn_estoque_produto_da_peca(u.pedido_id, u.produto_tiny_id, u.item_codigo, u.item_descricao),
             u.item_codigo, u.item_descricao) as chave,
           u.pedido_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
     where u.id = p_peca_id and u.tipo = 'unidade'
  ),
  vagas as (
    select pc.id as card_pedido_id, p.numero, coalesce(c.nome, '') as cliente_nome, plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           v.seq as item_seq, k.k as indice_unidade
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      join plt_privado.vw_itens_producao v on v.pedido_id = pc.pedido_id and v.unidades >= 1
      cross join lateral generate_series(1, v.unidades::int) as k(k)
      cross join peca pe
     where plt_privado.fn_pode('logistica.devolucao.decidir')
       and pc.tipo = 'pedido' and pc.arquivado_em is null
       and pc.lancado_rotas_em is null and pc.entrega_evento_id is null
       and pc.liberado_completo_em is null
       and pc.pedido_id is distinct from pe.pedido_id
       and not plt_privado.fn_pedido_cancelado(pc.pedido_id)
       and plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(v.codigo, v.descricao), v.codigo, v.descricao) = pe.chave
       and not plt_privado.fn_vaga_coberta(pc.pedido_id, v.seq, k.k)  -- SESSAO-44 (frente 3)
  )
  select distinct on (vg.card_pedido_id) vg.card_pedido_id, vg.numero, vg.cliente_nome, vg.data_prevista,
         vg.item_seq, vg.indice_unidade
    from vagas vg
   order by vg.card_pedido_id, vg.item_seq, vg.indice_unidade
   limit 20;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_devolucoes(p_produto_tiny_id bigint DEFAULT NULL::bigint, p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 20)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, evento_id bigint, quando timestamp with time zone, quem text, motivo text, entregue boolean, pecas integer, tem_mais boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- SESSAO-76c: a leitura principal da tela recusa com a frase
  select plt_privado.fn_exigir(array['logistica.devolucao.ver'], 'Você não tem a permissão de ver a decisão pós devolução.');
  with lim as (select least(greatest(coalesce(p_limite, 20), 1), 100) as n),
  abertas as (
    select pc.id as card_id, pc.pedido_id, d.id as evento_id, d.ocorrido_em, d.usuario_id, d.dados
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
      join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) d on d.id = pc.devolucao_evento_id
     where plt_privado.fn_pode('logistica.devolucao.ver')
       and pc.devolucao_evento_id is not null
       and (p_antes_id is null or pc.devolucao_evento_id < p_antes_id)
       and (p_produto_tiny_id is null or exists (
             select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
               join public.plt_setores s on s.id = u.setor_atual_id and s.codigo = 'devolucao'
              where u.pedido_id = pc.pedido_id and u.tipo = 'unidade' and u.arquivado_em is null
                and plt_privado.fn_estoque_produto_da_peca(u.pedido_id, u.produto_tiny_id, u.item_codigo, u.item_descricao)
                    = p_produto_tiny_id))
     order by pc.devolucao_evento_id desc
     limit (select n + 1 from lim)
  )
  select a.card_id, a.pedido_id, p.numero, coalesce(c.nome, ''), a.evento_id, a.ocorrido_em,
         (select u.nome from public.plt_usuarios u where u.id = a.usuario_id),
         a.dados ->> 'motivo', coalesce((a.dados ->> 'entregue')::boolean, false),
         (select count(*)::int from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
            join public.plt_setores s on s.id = u.setor_atual_id and s.codigo = 'devolucao'
           where u.pedido_id = a.pedido_id and u.tipo = 'unidade' and u.arquivado_em is null),
         (select count(*) from abertas) > (select n from lim)
    from abertas a
    join public.pedidos p on p.id = a.pedido_id
    left join public.clientes c on c.id = p.cliente_id
   order by a.evento_id desc
   limit (select n from lim);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_disparo_pedidos(p_lista_id uuid, p_membro_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(membro_id uuid, numero integer, situacao text, data_pedido date, data_prevista date, total_pedido numeric, itens text[])
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  perform plt_privado.fn_exigir(array['comercial.listas.ver'], 'Você não tem acesso ao módulo Comercial. Peça a liberação a um administrador.');

  return query
  with membros as (
    select m.id,
           case when length(d.digitos) > 11 and d.digitos like '55%' then substring(d.digitos from 3)
                else d.digitos end as fone
      from (select * from public.listas_disparo_membros where (listas_disparo_membros.espiao is null or listas_disparo_membros.espiao = plt_privado.fn_espiao_atual())) m
      cross join lateral (select regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g') as digitos) d
     where m.lista_id = p_lista_id
       and (p_membro_id is null or m.id = p_membro_id)
  ),
  formas as (
    select mb.id,
           case
             when length(mb.fone) = 11 and substr(mb.fone, 3, 1) = '9'
               then array[mb.fone, left(mb.fone, 2) || substr(mb.fone, 4)]
             when length(mb.fone) = 10 and substr(mb.fone, 3, 1) in ('6', '7', '8', '9')
               then array[mb.fone, left(mb.fone, 2) || '9' || substr(mb.fone, 3)]
             when mb.fone <> '' then array[mb.fone]
             else array[]::text[]
           end as fones
      from membros mb
  )
  select f.id, u.numero, u.situacao, u.data_pedido, u.data_prevista, u.total_pedido, u.itens
    from formas f
    left join lateral (
      select p.numero, p.situacao, p.data_pedido, p.data_prevista, p.total_pedido::numeric, v.item_nomes
        from public.plt_comercial_vendas v
        join public.pedidos p on p.id = v.pedido_id
       where v.telefone_normalizado = any (f.fones)
       order by v.data_compra desc nulls last, p.numero desc
       limit 1
    ) u(numero, situacao, data_pedido, data_prevista, total_pedido, itens) on true;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_entrega_parcial_abrir(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card    public.plt_cards%rowtype;
  v_pecas   jsonb;
  v_vagas   integer := 0;
  v_motivos jsonb;
  v_recusa  text;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_na_entrega('rotas.entrega.parcial', p_card_id) then
    raise exception 'Você não tem a permissão de fazer entrega parcial.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido';
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', u.id, 'descricao', u.item_descricao, 'item_seq', u.item_seq,
           'indice', u.indice_unidade, 'total', u.total_unidades,
           'pronta', coalesce(s.papel_no_fluxo = 'terminal' and s.codigo <> 'devolucao', false),
           'onde', s.nome, 'setor', s.nome, 'etapa', et.nome)
           order by coalesce(s.papel_no_fluxo = 'terminal' and s.codigo <> 'devolucao', false) desc,
                    u.item_seq, u.indice_unidade, u.id), '[]'::jsonb)
    into v_pecas
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
    left join public.plt_setores s on s.id = u.setor_atual_id
    left join public.plt_etapas et on et.id = u.etapa_atual_id
   where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.arquivado_em is null;

  select count(*)::int into v_vagas
    from plt_privado.fn_vagas_pedido(v_card.pedido_id) w
   where w.card_id is null and w.reserva_card_id is null;

  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'texto', m.texto) order by m.ordem, m.id), '[]'::jsonb)
    into v_motivos
    from public.plt_motivos m where m.tipo = 'entrega_parcial' and m.ativo;

  v_recusa := case
    when v_card.entrega_evento_id is not null then 'Este pedido já foi registrado como entregue.'
    when v_card.devolucao_evento_id is not null
      then 'Este pedido está em decisão pós devolução — decida a situação das peças antes de entregar.'
    when plt_privado.fn_pedido_cancelado(v_card.pedido_id) then 'Este pedido foi cancelado no Tiny — não se entrega.'
    when exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) s where s.reservada_pedido_id = v_card.pedido_id and s.arquivado_em is null)
      then 'Este pedido leva peça reservada do estoque — a entrega parcial dele é com a logística (use Entregue ou Pedido devolvido).'
  end;

  return jsonb_build_object('pecas', v_pecas, 'vagas', v_vagas, 'motivos', v_motivos,
                            'pode_limpar', plt_privado.fn_pode('rotas.entrega.confirmar'), 'recusa', v_recusa);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_entrega_pecas(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_pedido bigint;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_alcanca_entrega(p_card_id) then
    raise exception 'Você não tem a permissão de confirmar entrega (todas).'
      using errcode = 'insufficient_privilege';
  end if;
  select pc.pedido_id into v_pedido from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc where pc.id = p_card_id and pc.tipo = 'pedido';
  if v_pedido is null then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', u.id, 'descricao', u.item_descricao, 'item_seq', u.item_seq,
             'indice', u.indice_unidade, 'total', u.total_unidades,
             'pronta', coalesce(s.papel_no_fluxo = 'terminal' and s.codigo <> 'devolucao', false),
             'onde', s.nome)
           order by u.item_seq, u.indice_unidade, u.id)
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
      left join public.plt_setores s on s.id = u.setor_atual_id
     where u.pedido_id = v_pedido and u.tipo = 'unidade' and u.arquivado_em is null), '[]'::jsonb);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_entregas_do_dia(p_data date DEFAULT NULL::date, p_caminhao_id bigint DEFAULT NULL::bigint, p_rota integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario   uuid;
  v_logistica boolean;
  v_data      date;
  v_caminhoes jsonb;
  v_caminhao  bigint;
  v_rota      integer;
  v_entregas  jsonb;
  v_paradas   jsonb;
  -- SESSAO-47: o que foi entregue NESTE dia de fato, programado para outro
  v_outro_dia jsonb;
  v_ini       timestamptz;
  v_fim       timestamptz;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Entre na plataforma para ver as entregas.' using errcode = 'insufficient_privilege';
  end if;
  v_logistica := plt_privado.fn_pode('rotas.entregas_do_dia.ver');
  if not v_logistica and not plt_privado.fn_pode('rotas.entregas_do_dia.ver_minhas') then
    raise exception 'Você não tem a permissão de ver as entregas do dia (todas).' using errcode = 'insufficient_privilege';
  end if;
  v_data := coalesce(p_data, (now() at time zone 'America/Fortaleza')::date);

  -- As rotas do dia: a logística vê todas as programadas; o entregador, as da
  -- equipe dele (SESSAO-31 · D-128: a equipe é de cada rota).
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'rota', x.rota, 'nome', x.nome, 'placa', x.placa,
                                               'foto', x.foto_caminho, 'equipe', x.equipe, 'entregas', x.n)
                            order by x.nome, x.id, x.rota), '[]'::jsonb)
    into v_caminhoes
    from (
      select cam.id, cam.nome, cam.placa, cam.foto_caminho, pr.rota::int as rota, count(pr.id)::int as n,
             coalesce((select jsonb_agg(u.nome order by u.nome)
                         from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq join public.plt_usuarios u on u.id = eq.usuario_id
                        where eq.data_entrega = v_data and eq.caminhao_id = cam.id and eq.rota = pr.rota), '[]'::jsonb) as equipe
        from public.plt_caminhoes cam
        join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.caminhao_id = cam.id and pr.data_entrega = v_data
       where v_logistica
          or exists (select 1 from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq
                      where eq.data_entrega = v_data and eq.caminhao_id = cam.id and eq.rota = pr.rota
                        and eq.usuario_id = v_usuario)
       group by cam.id, pr.rota
    ) x;

  select (t.c ->> 'id')::bigint, (t.c ->> 'rota')::int into v_caminhao, v_rota
    from jsonb_array_elements(v_caminhoes) with ordinality as t(c, i)
   where (p_caminhao_id is null or (t.c ->> 'id')::bigint = p_caminhao_id)
     and (p_rota is null or (t.c ->> 'rota')::int = p_rota)
   order by t.i
   limit 1;

  select coalesce(jsonb_agg(e order by (e ->> 'posicao')::int), '[]'::jsonb) into v_entregas
    from (
      select jsonb_build_object(
               'posicao', row_number() over (order by pr.ordem nulls last, p.numero),
               -- SESSAO-39 (D-174): a ordem salva — a tela numera como "Já programadas"
               'ordem', pr.ordem,
               'card_id', pc.id, 'pedido_id', p.id, 'numero', p.numero,
               'cliente_nome', coalesce(c.nome, ''), 'telefone', c.fone,
               'endereco', ee.endereco, 'numero_endereco', ee.numero, 'complemento', ee.complemento,
               'bairro', ee.bairro, 'cidade', ee.cidade, 'uf', ee.uf,
               'latitude', g.latitude, 'longitude', g.longitude,
               -- SESSAO-45: o CEP vai ao Google Maps/Waze; o ponto marcado à mão manda na navegação
               'cep', ee.cep, 'geo_manual', coalesce(g.fonte = 'manual', false),
               'obs', p.obs, 'detalhe', pr.detalhe, 'data_prevista', plt_privado.fn_data_entrega(p.id, p.data_prevista),
               'itens', coalesce(i.itens, '[]'::jsonb), 'unidades', coalesce(i.unidades, 0),
               'volumes', coalesce(i.volumes, 0),
               -- SESSAO-38 (D-156): o programado pode ainda estar em produção.
               'estado', pp.estado, 'pronto', coalesce(pp.pronto, true),
               'prontas', coalesce(pp.unidades_prontas, 0), 'a_entregar', coalesce(pp.a_entregar, 0),
               -- SESSAO-47: o dia REAL da entrega (a projeção do card), quando ela
               -- foi REGISTRADA (o "desfazer do dia" conta por aqui) e quando o
               -- pedido chegou à plataforma (o limite do "entregue no dia...")
               'entregue_em', pc.entrega_em, 'entregue_por', ue.nome,
               'entregue_no_dia', plt_privado.fn_dia_da_entrega(pc.entrega_em),
               'entrega_registrada_em', ent.registrado_em,
               'chegou_em', pc.criado_em,
               -- SESSAO-41 (D-195): a entrega foi PARCIAL
               'entrega_parcial', coalesce((ent.dados ->> 'parcial')::boolean, false),
               'entregue_por_gente', ent.usuario_id is not null,
               'comprovantes', (select count(*) from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) a where a.card_id = pc.id and a.removido_em is null),
               'comentarios', coalesce((select jsonb_agg(jsonb_build_object('texto', cm.observacao, 'por', uc.nome, 'em', cm.ocorrido_em)
                                                         order by cm.id desc)
                                          from (select * from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ev
                                                 where ev.card_id = pc.id and ev.tipo = 'comentario_adicionado'
                                                 order by ev.id desc limit 5) cm
                                          left join public.plt_usuarios uc on uc.id = cm.usuario_id), '[]'::jsonb)
             )
             -- SESSAO-53: o pedido entregue em parte — "Entregue em parte (N de M)" e quantos seguem na
             -- fábrica (a chave só nasce quando há — E-237)
             || case when ep.card_id is null then '{}'::jsonb
                     else jsonb_build_object('entregue_em_parte', ep.selo) end
             as e
        from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
        join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pr.card_id and pc.tipo = 'pedido'
        join public.pedidos p on p.id = pc.pedido_id
        left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
        left join public.plt_geocache g
               on g.chave = md5(lower(plt_privado.fn_endereco_geocodificavel(ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep)))
        left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ent on ent.id = pc.entrega_evento_id
        left join public.plt_usuarios ue on ue.id = ent.usuario_id
        left join plt_privado.vw_pedido_prontidao pp on pp.card_id = pc.id
        -- SESSAO-53: a regra do selo, pela chave primária do card do pedido (só as linhas da página)
        left join plt_privado.vw_entregue_em_parte ep on ep.card_id = pc.id
        left join lateral (
          -- D-63: o frete não aparece; os volumes vêm do cadastro do Tiny (vazio ou 0 = 1 por móvel).
          select jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(v.descricao), ''), 'Item sem descrição'),
                                              'quantidade', v.unidades,
                                              'volumes', v.unidades * x.vol) order by v.seq) as itens,
                 sum(v.unidades)::int as unidades,
                 sum(v.unidades * x.vol)::int as volumes
            from plt_privado.vw_itens_producao v
            cross join lateral (
              select greatest(coalesce(nullif(regexp_replace(coalesce(pr2.raw ->> 'qtd_volumes', ''), '[^0-9]', '', 'g'), '')::int, 1), 1) as vol
                from (select plt_privado.fn_produto_do_item(v.codigo, v.descricao) as tiny_id) t
                left join public.produtos pr2 on pr2.tiny_id = t.tiny_id
            ) x
           where v.pedido_id = p.id and not v.eh_frete and v.unidades > 0
        ) i on true
       where pr.data_entrega = v_data and pr.caminhao_id = v_caminhao and pr.rota = v_rota
         -- SESSAO-38 (ajuste): a entrega do dia aparece mesmo quando o card saiu com ela
         and (pc.arquivado_em is null or pc.entrega_evento_id is not null)
    ) s;

  -- SESSAO-41 (D-196): as paradas avulsas da rota, na mesma ordem dos pedidos
  select coalesce(jsonb_agg(plt_privado.fn_parada_json(pa)
                            -- SESSAO-50 (bloco C): quem pode editar — a logística, ou quem pôs a
                            -- parada; só a pendente (a regra da porta de salvar) — o "Editar" da tela
                            || jsonb_build_object('pode_editar', pa.situacao = 'pendente'
                                                  and (v_logistica or pa.criada_por = v_usuario))
                            order by pa.ordem nulls last, pa.id), '[]'::jsonb)
    into v_paradas
    from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) pa
   where pa.data_entrega = v_data and pa.caminhao_id = v_caminhao and pa.rota = v_rota and pa.removida_em is null;

  -- SESSAO-47: os pedidos cujo dia REAL de entrega é este, programados para
  -- OUTRO dia (a logística vê todos; o entregador, os das rotas da equipe
  -- dele). A parada continua também na rota em que estava programada — é lá
  -- que quem registrou desfaz. Pelo índice do dia da entrega; teto de 100.
  v_ini := v_data::timestamp at time zone 'America/Fortaleza';
  v_fim := (v_data + 1)::timestamp at time zone 'America/Fortaleza';
  select coalesce(jsonb_agg(x.e order by x.em, x.numero), '[]'::jsonb) into v_outro_dia
    from (
      select pc.entrega_em as em, p.numero,
             jsonb_build_object(
               'card_id', pc.id, 'pedido_id', p.id, 'numero', p.numero,
               'cliente_nome', coalesce(c.nome, ''),
               'entregue_em', pc.entrega_em, 'entrega_registrada_em', ent.registrado_em,
               'entregue_por', ue.nome, 'entregue_por_gente', ent.usuario_id is not null,
               'entrega_parcial', coalesce((ent.dados ->> 'parcial')::boolean, false),
               'programado_para', pr.data_entrega, 'caminhao_nome', cam.nome, 'rota', pr.rota::int) as e
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
        join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.card_id = pc.id
        join public.pedidos p on p.id = pc.pedido_id
        left join public.clientes c on c.id = p.cliente_id
        left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
        left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ent on ent.id = pc.entrega_evento_id
        left join public.plt_usuarios ue on ue.id = ent.usuario_id
       where pc.tipo = 'pedido'
         and pc.entrega_em >= v_ini and pc.entrega_em < v_fim
         and pr.data_entrega <> v_data
         and (v_logistica
              or exists (select 1 from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq
                          where eq.data_entrega = pr.data_entrega and eq.caminhao_id = pr.caminhao_id
                            and eq.rota = pr.rota and eq.usuario_id = v_usuario))
       order by pc.entrega_em, p.numero
       limit 100
    ) x;

  return jsonb_build_object('data', v_data, 'caminhao_id', v_caminhao, 'rota', v_rota, 'caminhoes', v_caminhoes,
                            'entregas', v_entregas, 'paradas_avulsas', v_paradas, 'sou_logistica', v_logistica,
                            'entregues_de_outro_dia', v_outro_dia);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_entregas_parciais(p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_depois_em timestamp with time zone DEFAULT NULL::timestamp with time zone, p_depois_id bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_lim   integer     := least(greatest(coalesce(p_limite, 20), 1), 100);
  v_ate   timestamptz := coalesce(p_depois_em, 'infinity'::timestamptz);
  v_id    bigint      := coalesce(p_depois_id, 9223372036854775807);
  v_ativo boolean;
  v_num   text;
  v_nome  text;
  v_itens jsonb := '[]'::jsonb;
  v_n     integer := 0;
  v_mais  boolean := false;
  v_e     jsonb;
  r       record;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('rotas.entrega.parcial_ver') then
    raise exception 'Você não tem a permissão de ver as entregas parciais.' using errcode = 'insufficient_privilege';
  end if;
  select f.ativo, f.numero, f.nome into v_ativo, v_num, v_nome from plt_privado.fn_filtro_do_quadro(p_busca) f;
  v_ativo := coalesce(v_ativo, false);

  -- pelo índice da lista (a decisão mais recente primeiro); as regras baratas do
  -- próprio card cortam antes, e o estado (peças e vagas) só é lido para quem passa
  for r in
    select pc.id, pc.pedido_id, pc.parcial_decisao_em as em
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
     where pc.parcial_decisao is not null
       and (pc.parcial_decisao_em, pc.id) < (v_ate, v_id)
       and pc.tipo = 'pedido' and pc.arquivado_em is null and pc.cancelado_plataforma_em is null
       and (pc.entrega_evento_id is null or pc.entrega_evento_id = pc.parcial_evento_id)
       and pc.removido_pcp_motivo is distinct from 'oculto'
     order by pc.parcial_decisao_em desc, pc.id desc
  loop
    continue when v_ativo and not plt_privado.fn_pedido_bate_filtro(r.pedido_id, v_num, v_nome);
    v_e := plt_privado.fn_parcial_estado(r.id);
    continue when v_e is null or not coalesce((v_e ->> 'pode_revogar')::boolean, false);
    if v_n >= v_lim then
      v_mais := true;
      exit;
    end if;
    v_itens := v_itens || jsonb_build_array(v_e - 'na_producao' - 'prontas' - 'retiradas'
                                            || jsonb_build_object('cursor_em', r.em));
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('itens', v_itens, 'tem_mais', v_mais);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque(p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0, p_produto_tiny_id bigint DEFAULT NULL::bigint, p_dono text DEFAULT NULL::text)
 RETURNS TABLE(card_id bigint, dono text, pedido_id bigint, numero integer, item_codigo text, item_descricao text, indice_unidade integer, total_unidades integer, produto_tiny_id bigint, reposicao_card_id bigint, origem text, origem_numero integer, local text, id_producao text, qualidade_atual text, desde timestamp with time zone, reservada_numero integer, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- SESSAO-76c: a leitura principal da tela recusa com a frase
  select plt_privado.fn_exigir(array['logistica.estoque.ver'], 'Você não tem a permissão de ver o estoque.');
  with alvo as (
    select pr.tiny_id, pr.codigo from public.produtos pr where pr.tiny_id = p_produto_tiny_id
  )
  select c.id                                                          as card_id,
         case when c.pedido_id is null then 'livre' else 'pedido' end  as dono,
         c.pedido_id,
         p.numero,
         c.item_codigo,
         c.item_descricao,
         c.indice_unidade,
         c.total_unidades,
         c.produto_tiny_id,
         case when pai.tipo = 'reposicao' then pai.id end              as reposicao_card_id,
         case when c.pedido_id is not null then 'pedido'
              when pai.tipo = 'reposicao'  then 'reposicao'
              when pai.tipo = 'pedido'     then 'cancelamento'
              else 'manual' end                                        as origem,
         case when c.pedido_id is null and pai.tipo = 'pedido'
              then po.numero end                                       as origem_numero,
         s.codigo                                                      as local,
         c.id_producao,
         c.qualidade_atual,
         c.desde,
         pr_res.numero                                                 as reservada_numero,
         count(*) over ()                                              as contagem_total
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
    join public.plt_setores s on s.id = c.setor_atual_id
    left join public.pedidos p on p.id = c.pedido_id
    left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pai on pai.id = c.card_pai_id
    left join public.pedidos po on po.id = pai.pedido_id
    left join public.pedidos pr_res on pr_res.id = c.reservada_pedido_id
   where plt_privado.fn_pode('logistica.estoque.ver')
     and c.tipo = 'unidade'
     and c.arquivado_em is null
     and (s.codigo = 'estoque' or (s.codigo = 'aguardo' and c.pedido_id is not null))
     and (p_dono is null
          or (p_dono = 'livre'  and c.pedido_id is null)
          or (p_dono = 'pedido' and c.pedido_id is not null))
     and (p_produto_tiny_id is null
          or (c.produto_tiny_id = p_produto_tiny_id
              and not plt_privado.fn_eh_personalizado(c.item_descricao))
          or (c.pedido_id is not null
              and c.item_codigo = (select a.codigo from alvo a)
              and not plt_privado.fn_eh_personalizado(c.item_descricao)))
     and (p_busca is null or btrim(p_busca) = ''
          or c.id_producao ilike '%' || btrim(p_busca) || '%'
          or c.item_descricao ilike '%' || btrim(p_busca) || '%'
          or c.item_codigo ilike btrim(p_busca) || '%'
          or p.numero::text like btrim(p_busca) || '%'
          or po.numero::text like btrim(p_busca) || '%'
          or pr_res.numero::text like btrim(p_busca) || '%')
   order by c.desde asc nulls last, c.id
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_personalizadas(p_antes_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 20)
 RETURNS TABLE(card_id bigint, item_codigo text, item_descricao text, origem_numero integer, desde timestamp with time zone, tem_mais boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with pagina as (
    select c.id, c.item_codigo, c.item_descricao, c.desde, c.card_pai_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      join public.plt_setores s on s.id = c.setor_atual_id and s.codigo = 'estoque'
      left join public.plt_etapas e on e.id = c.etapa_atual_id
     where plt_privado.fn_pode('logistica.estoque.ver')
       and c.tipo = 'unidade' and c.pedido_id is null and c.arquivado_em is null
       and c.produto_tiny_id is null
       and not coalesce(e.eh_danificado, false)
       and (p_antes_id is null or c.id < p_antes_id)
     order by c.id desc
     limit least(greatest(coalesce(p_limite, 20), 1), 100) + 1
  )
  select p.id, p.item_codigo, p.item_descricao,
         (select pd.numero from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pai join public.pedidos pd on pd.id = pai.pedido_id
           where pai.id = p.card_pai_id),
         p.desde,
         (select count(*) from pagina) > least(greatest(coalesce(p_limite, 20), 1), 100)
    from pagina p
   order by p.id desc
   limit least(greatest(coalesce(p_limite, 20), 1), 100);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_produtos(p_grupo text DEFAULT 'acabados'::text, p_busca text DEFAULT NULL::text, p_filtro text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(tiny_id bigint, codigo text, descricao text, classe text, unidade text, imagem_caminho text, posicao integer, vendidos_90d numeric, cortes integer, no_top boolean, minimo numeric, minimo_tiny numeric, minimo_travado boolean, sugestao integer, em_estoque numeric, reservados_venda integer, reservadas_estoque integer, reservados_producao integer, em_necessidade boolean, repor_sugerido integer, pendente_card_id bigint, pendente_pedido_numero integer, saldo_tiny numeric, lido_em timestamp with time zone, origem_leitura text, reposicao_estado text, em_devolucao integer, tipo_estoque text, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with cfg as (
    select plt_privado.fn_estoque_top_x() as top_x
  ),
  -- A bolinha vermelha (D-86): a reserva mais antiga cujo pedido ainda espera
  -- a decisão do PCP (card do pedido vivo e não liberado por inteiro).
  pendentes as (
    select distinct on (c.produto_tiny_id)
           c.produto_tiny_id as tiny_id,
           cp.id             as card_id,
           p.numero          as pedido_numero
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      join public.plt_setores s on s.id = c.setor_atual_id and s.codigo = 'estoque'
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cp on cp.pedido_id = c.reservada_pedido_id
                              and cp.tipo = 'pedido' and cp.arquivado_em is null
                              and cp.liberado_completo_em is null
      join public.pedidos p on p.id = c.reservada_pedido_id
     where c.tipo = 'unidade' and c.pedido_id is null and c.arquivado_em is null
       and c.reservada_pedido_id is not null and c.produto_tiny_id is not null
     order by c.produto_tiny_id, c.reservada_em
  ),
  base as (
    select b.tiny_id, b.codigo, b.descricao, b.classe, b.unidade, b.minimo, b.disponivel,
           b.saldo_tiny, b.lido_em, b.origem_leitura, b.prontos_reservados, b.reposicao_estado,
           pr.imagem_caminho, pr.estoque_minimo as minimo_tiny, pr.minimo_travado,
           pr.tipo_estoque_efetivo as tipo_,
           n.posicao, n.vendidos_90d as vendidos,
           coalesce(n.cortes_90d, 0)                                                    as cortes_,
           sg.sugestao                                                                  as sugestao_,
           (n.posicao is not null and n.posicao <= cfg.top_x)                           as no_top_,
           coalesce(n.reservadas_estoque, 0)                                            as reservadas_estoque_,
           coalesce(n.em_devolucao, 0)                                                  as em_devolucao_,
           coalesce(rp.exibicao, 0)                                                     as reservados_producao_,
           coalesce(rp.para_estoque, 0)                                                 as para_estoque_,
           (coalesce(b.minimo, 0) > 0
              and coalesce(b.disponivel, 0) + coalesce(rp.para_estoque, 0) < b.minimo)  as em_necessidade_,
           case when coalesce(b.minimo, 0) > 0
                then greatest(ceil(b.minimo - greatest(coalesce(b.disponivel, 0), 0)
                                   - coalesce(rp.para_estoque, 0))::int, 0)
                else 0 end                                                              as repor_sugerido_,
           pd.card_id                                                                   as pendente_card_,
           pd.pedido_numero                                                             as pendente_numero_,
           case when b.disponivel is not null then greatest(b.disponivel, 0) end        as em_estoque_
      from plt_privado.fn_estoque_por_produto() b
      join public.produtos pr on pr.tiny_id = b.tiny_id
      cross join cfg
      left join public.plt_estoque_numeros n          on n.produto_tiny_id = b.tiny_id
      left join plt_privado.fn_sugestoes_minimo(null) sg on sg.tiny_id = b.tiny_id
      left join plt_privado.fn_reservados_producao() rp on rp.tiny_id = b.tiny_id
      left join pendentes   pd on pd.tiny_id = b.tiny_id
     where b.situacao = 'A'
       and case when coalesce(p_grupo, 'acabados') = 'insumos'
                then pr.tipo_estoque_efetivo <> 'movel'
                else pr.tipo_estoque_efetivo = 'movel'
           end
  ),
  visivel as (
    select b.*
      from base b
     where plt_privado.fn_pode('logistica.estoque.ver')
       and (p_busca is null or btrim(p_busca) = ''
            or b.descricao ilike '%' || btrim(p_busca) || '%'
            or b.codigo ilike btrim(p_busca) || '%')
  )
  select f.tiny_id,
         f.codigo,
         f.descricao,
         f.classe,
         f.unidade,
         f.imagem_caminho,
         f.posicao,
         coalesce(f.vendidos, 0),
         f.cortes_,
         coalesce(f.no_top_, false),
         f.minimo,
         f.minimo_tiny,
         f.minimo_travado,
         f.sugestao_,
         f.em_estoque_,
         f.prontos_reservados,
         f.reservadas_estoque_,
         f.reservados_producao_,
         f.em_necessidade_,
         f.repor_sugerido_,
         f.pendente_card_,
         f.pendente_numero_,
         f.saldo_tiny,
         f.lido_em,
         f.origem_leitura,
         f.reposicao_estado,
         f.em_devolucao_,
         f.tipo_,
         count(*) over ()
    from visivel f
   where case
           when coalesce(p_grupo, 'acabados') = 'insumos'
             then coalesce(p_filtro, '') <> 'sem_leitura' or f.saldo_tiny is null
           when p_busca is not null and btrim(p_busca) <> '' then true
           when p_filtro = 'necessidade'         then f.em_necessidade_
           when p_filtro = 'reservados_producao' then f.reservados_producao_ > 0
           when p_filtro = 'com_estoque'         then coalesce(f.em_estoque_, 0) > 0
           when p_filtro = 'em_devolucao'        then f.em_devolucao_ > 0
           else true
         end
   order by (coalesce(p_grupo, 'acabados') = 'insumos' and coalesce(f.em_estoque_, 0) > 0) desc,
            f.posicao nulls last,
            f.descricao,
            f.tiny_id
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_expedicao(p_filtro text DEFAULT 'todos'::text, p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_filtro text    := coalesce(nullif(btrim(p_filtro), ''), 'todos');
  v_busca  text    := nullif(btrim(coalesce(p_busca, '')), '');
  v_limite integer := least(greatest(coalesce(p_limite, 20), 1), 100);
  v_desloc integer := greatest(coalesce(p_deslocamento, 0), 0);
  v_saida  jsonb;
begin
  -- SESSAO-76c: a leitura principal da tela recusa com a frase
  perform plt_privado.fn_exigir(array['logistica.expedicao.ver'], 'Você não tem a permissão de ver a expedição.');
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('logistica.expedicao.ver') then
    raise exception 'Você não tem a permissão de ver a expedição.' using errcode = 'insufficient_privilege';
  end if;
  if v_filtro not in ('todos', 'com_rota', 'sem_rota', 'prontos', 'em_producao', 'saiu_do_pcp') then
    raise exception 'Filtro da Expedição desconhecido: %.', v_filtro using errcode = 'check_violation';
  end if;

  with base as materialized (
    select v.card_id, v.pedido_id, v.numero, v.data_prevista, v.situacao,
           v.total_unidades, v.a_entregar, v.unidades_liberadas, v.unidades_prontas,
           v.primeira_pronta_em, v.ultima_pronta_em, v.pronto, v.estado,
           v.lancado_rotas_em, v.devolucao_evento_id,
           v.programacao_data, v.caminhao_id, v.rota,
           coalesce(c.nome, '') as cliente_nome,
           -- SESSAO-38 (D-171): o stand-by fica na Expedição, com a marca
           sb.standby_desde, sb.standby_motivo,
           -- SESSAO-47: a marca de devolvido ao PCP e a regra "adiantado no Tiny com
           -- falta" (plt_privado.vw_pedidos_adiantados_falta, escrita aqui sobre a
           -- linha que já está na mão: o barato primeiro, a função do Tiny por último)
           sb.volta_pcp_em,
           (sb.liberado_completo_em is null and sb.volta_pcp_em is null and v.total_unidades > 0
            and plt_privado.fn_tiny_adiantou(v.situacao)) as saiu_do_pcp
      from plt_privado.vw_pedidos_vivos v
      left join public.clientes c on c.id = v.cliente_id
      left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) sb on sb.id = v.card_id
  ),
  filtrados as (
    select b.*
      from base b
     where (case v_filtro
              when 'todos'       then true
              when 'com_rota'    then b.programacao_data is not null
              when 'sem_rota'    then b.programacao_data is null
              when 'prontos'     then b.pronto
              when 'saiu_do_pcp' then b.saiu_do_pcp
              else                    not b.pronto
            end)
       and (v_busca is null
            or b.numero::text like v_busca || '%'
            or b.cliente_nome ilike '%' || v_busca || '%')
  ),
  pagina as (
    select f.*
      from filtrados f
     order by f.data_prevista asc nulls last, f.numero desc
     limit v_limite offset v_desloc
  )
  select jsonb_build_object(
           'filtro', v_filtro,
           -- SESSAO-47: a ida ao Tiny está ligada? (desligada, os botões de voltar ao PCP ficam apagados)
           'tiny_ligado', plt_privado.fn_tiny_entrega_desde() is not null,
           -- Os números dos filtros: o conjunto inteiro (sem a busca), no mesmo pedido.
           'contagens', (select jsonb_build_object(
                                  'todos',       count(*),
                                  'com_rota',    count(*) filter (where b.programacao_data is not null),
                                  'sem_rota',    count(*) filter (where b.programacao_data is null),
                                  'prontos',     count(*) filter (where b.pronto),
                                  'em_producao', count(*) filter (where not b.pronto),
                                  'saiu_do_pcp', count(*) filter (where b.saiu_do_pcp))
                           from base b),
           'total', (select count(*) from filtrados),
           'itens', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'card_id', pg.card_id, 'pedido_id', pg.pedido_id, 'numero', pg.numero,
                      'cliente_nome', pg.cliente_nome, 'data_prevista', pg.data_prevista,
                      'situacao', pg.situacao,
                      -- SESSAO-47: o Tiny levou o pedido adiante e a plataforma não o devolveu (a janela
                      -- de liberar peça pergunta o que fazer); com falta, o aviso e o que falta liberar
                      'tiny_adiantado', pg.volta_pcp_em is null and plt_privado.fn_tiny_adiantou(pg.situacao),
                      'saiu_do_pcp', case when pg.saiu_do_pcp
                                          then jsonb_build_object('situacao', pg.situacao,
                                                                  'faltam', plt_privado.fn_pedido_faltam(pg.pedido_id)) end,
                      'volta_pcp', case when pg.volta_pcp_em is null then null
                                        else plt_privado.fn_volta_pcp_resumo(pg.card_id) end,
                      'total_unidades', pg.total_unidades, 'a_entregar', pg.a_entregar,
                      'unidades_liberadas', pg.unidades_liberadas, 'unidades_prontas', pg.unidades_prontas,
                      'pronto', pg.pronto, 'estado', pg.estado,
                      'primeira_pronta_em', pg.primeira_pronta_em,
                      'completo_em', case when pg.pronto then pg.ultima_pronta_em end,
                      'lancado', pg.lancado_rotas_em is not null,
                      'em_devolucao', pg.devolucao_evento_id is not null,
                      'standby', case when pg.standby_desde is null then null
                                      else jsonb_build_object('desde', pg.standby_desde, 'motivo', pg.standby_motivo) end,
                      'alterado_apos_liberacao', exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                                                          where e.card_id = pg.card_id and e.tipo = 'pedido_atualizado'),
                      'programacao', case when pg.programacao_data is null then null
                                          else jsonb_build_object('data', pg.programacao_data,
                                                                  'caminhao_id', pg.caminhao_id,
                                                                  'caminhao_nome', cam.nome,
                                                                  'caminhao_placa', cam.placa,
                                                                  'rota', pg.rota) end)
                    -- SESSAO-53: o pedido entregue em parte — "Entregue em parte (N de M)" e quantos seguem na
                    -- fábrica (a chave só nasce quando há — E-237)
                    || case when ep.card_id is null then '{}'::jsonb
                            else jsonb_build_object('entregue_em_parte', ep.selo) end
                    order by pg.data_prevista asc nulls last, pg.numero desc)
               from pagina pg
               left join public.plt_caminhoes cam on cam.id = pg.caminhao_id
               -- SESSAO-53: a regra do selo, pela chave primária do card do pedido (só as linhas da página)
               left join plt_privado.vw_entregue_em_parte ep on ep.card_id = pg.card_id), '[]'::jsonb)
         )
    into v_saida;
  return v_saida;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_expedicao_kanban(p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(pedido_id bigint, numero integer, cliente_nome text, data_prevista date, situacao text, total_unidades integer, unidades_liberadas integer, unidades_no_terminal integer, alterado_apos_liberacao boolean, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p.id                          as pedido_id,
         p.numero,
         coalesce(c.nome, '')          as cliente_nome,
         plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
         p.situacao,
         coalesce(i.total_unidades, 0) as total_unidades,
         coalesce(u.liberadas, 0)      as unidades_liberadas,
         coalesce(u.no_terminal, 0)    as unidades_no_terminal,
         exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                  where e.card_id = pc.id and e.tipo = 'pedido_atualizado')
                                       as alterado_apos_liberacao,
         count(*) over ()              as contagem_total
    from public.pedidos p
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
      on pc.pedido_id = p.id and pc.tipo = 'pedido' and pc.arquivado_em is null
    left join public.clientes c on c.id = p.cliente_id
    left join lateral (
      -- D-63: frete não conta.
      select coalesce(sum(v.unidades), 0)::int as total_unidades
          from plt_privado.vw_itens_producao v where v.pedido_id = p.id
    ) i on true
    left join lateral (
      select count(*)::int as liberadas,
             count(*) filter (where cu.concluido_em is not null)::int as no_terminal
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
       where cu.pedido_id = p.id and cu.tipo = 'unidade'
         and cu.arquivado_em is null
    ) u on true
   where plt_privado.fn_pode('logistica.expedicao.ver')
     -- D-133 (14/10): só pedido VIVO — sem entrega registrada na plataforma,
     -- não encerrado no Tiny; o que o Tiny já levou adiante só fica se a
     -- fábrica ainda tem peça dele nas mãos.
     and pc.entrega_evento_id is null
     and plt_privado.fn_situacao_normalizada(p.situacao)
         not in ('entregue', 'nao_entregue', 'cancelado')
     and (not plt_privado.fn_tiny_tirou_do_pcp(p.situacao) or coalesce(u.liberadas, 0) > 0)
     and (p_busca is null or btrim(p_busca) = ''
          or p.numero::text like btrim(p_busca) || '%'
          or c.nome ilike '%' || btrim(p_busca) || '%')
   order by plt_privado.fn_data_entrega(p.id, p.data_prevista) asc nulls last, p.numero desc
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_fotos_tiny_pendentes(p_limite integer DEFAULT 3)
 RETURNS TABLE(produto_tiny_id bigint, pasta text, url_tiny text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p.tiny_id, plt_privado.fn_pasta_produto(p.codigo, p.tiny_id), u.url
    from public.produtos p
    cross join lateral (select plt_privado.fn_foto_tiny_url(p.raw) as url) u
   where u.url is not null
     and not exists (select 1 from public.plt_produtos_excluidos_tiny xp where xp.tiny_id = p.tiny_id)  -- migration 107 (D-148): não copia foto do que o Tiny apagou
     and (p.imagem_caminho is null
          or (p.imagem_tiny is not null and p.imagem_tiny <> u.url))
     and not exists (select 1 from (select * from public.plt_logs_atividade where (plt_logs_atividade.espiao is null or plt_logs_atividade.espiao = plt_privado.fn_espiao_atual())) l
                      where l.acao = 'estoque_foto_tiny_falhou'
                        and l.criado_em > now() - interval '1 day'
                        and l.contexto ->> 'produto_tiny_id' = p.tiny_id::text
                        and l.contexto ->> 'url' = u.url)
   order by (p.classe = 'F') desc, (p.situacao = 'A') desc, p.tiny_id
   limit greatest(1, least(coalesce(p_limite, 3), 20));
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_linha_tempo_card(p_card_id bigint)
 RETURNS TABLE(evento_id bigint, tipo text, ocorrido_em timestamp with time zone, usuario_id uuid, usuario_nome text, setor_origem_id bigint, setor_origem_nome text, etapa_origem_nome text, setor_destino_id bigint, setor_destino_nome text, etapa_destino_nome text, etapa_destino_eh_fila boolean, estado_qualidade text, observacao text, origem text, evento_referencia_id bigint, estornado boolean, dados jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select e.id                as evento_id,
         e.tipo,
         e.ocorrido_em,
         e.usuario_id,
         u.nome              as usuario_nome,
         e.setor_origem_id,
         so.nome             as setor_origem_nome,
         eo.nome             as etapa_origem_nome,
         e.setor_destino_id,
         sd.nome             as setor_destino_nome,
         ed.nome             as etapa_destino_nome,
         coalesce(ed.eh_fila, false) as etapa_destino_eh_fila,
         e.estado_qualidade,
         e.observacao,
         e.origem,
         e.evento_referencia_id,
         plt_privado.fn_evento_estornado(e.id) as estornado,
         e.dados
    from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
    left join public.plt_usuarios u  on u.id  = e.usuario_id
    left join public.plt_setores  so on so.id = e.setor_origem_id
    left join public.plt_etapas   eo on eo.id = e.etapa_origem_id
    left join public.plt_setores  sd on sd.id = e.setor_destino_id
    left join public.plt_etapas   ed on ed.id = e.etapa_destino_id
   where e.card_id = p_card_id
     and e.tipo not in ('comentario_adicionado', 'comentario_editado', 'comentario_apagado')
     and plt_privado.fn_pode_anexar(p_card_id)
   order by e.ocorrido_em, e.id;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_metas_painel(p_incluir_encerradas boolean DEFAULT false, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(meta_id bigint, titulo text, indicador text, periodo text, alvo numeric, usuario_id uuid, usuario_nome text, setor_id bigint, setor_nome text, etapa_id bigint, etapa_nome text, criada_por_id uuid, criada_por_nome text, encerrada_em timestamp with time zone, janela_inicio timestamp with time zone, janela_fim timestamp with time zone, progresso numeric, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with eu as (
    select plt_privado.fn_usuario_atual() as id
  ),
  visiveis as (
    select m.*
      from (select * from public.plt_metas where plt_metas.espiao is null) m
     where plt_privado.fn_pode('dashboards.metas.ver_todas')
        or m.usuario_id = (select id from eu)
        or m.setor_id in (select plt_privado.fn_setores_do_usuario())
        or m.criada_por_id = (select id from eu)
        or (m.usuario_id is not null and exists (
              select 1 from public.plt_usuario_setores us
               where us.usuario_id = m.usuario_id
                 and plt_privado.fn_pode_como_gestor('dashboards.metas.gerir', us.setor_id)))
  )
  select m.id                                   as meta_id,
         m.titulo,
         m.indicador,
         m.periodo,
         m.alvo,
         m.usuario_id,
         du.nome                                as usuario_nome,
         m.setor_id,
         ds.nome                                as setor_nome,
         m.etapa_id,
         de.nome                                as etapa_nome,
         m.criada_por_id,
         cr.nome                                as criada_por_nome,
         m.encerrada_em,
         j.inicio                               as janela_inicio,
         j.fim                                  as janela_fim,
         pr.progresso,
         count(*) over ()                       as contagem_total
    from visiveis m
    left join public.plt_usuarios du on du.id = m.usuario_id
    left join public.plt_setores  ds on ds.id = m.setor_id
    left join public.plt_etapas   de on de.id = m.etapa_id
    left join public.plt_usuarios cr on cr.id = m.criada_por_id
    cross join lateral (
      select case m.periodo
               when 'diaria'  then date_trunc('day',   now() at time zone 'America/Fortaleza')
               when 'semanal' then date_trunc('week',  now() at time zone 'America/Fortaleza')
               else                date_trunc('month', now() at time zone 'America/Fortaleza')
             end as ini_local
    ) jl
    cross join lateral (
      select jl.ini_local at time zone 'America/Fortaleza' as inicio,
             (jl.ini_local + case m.periodo
                               when 'diaria'  then interval '1 day'
                               when 'semanal' then interval '7 days'
                               else                interval '1 month'
                             end) at time zone 'America/Fortaleza' as fim
    ) j
    cross join lateral (
      select case m.indicador
        -- unidades = execuções ENCERRADAS na janela; com etapa mirada (D-45),
        -- só as daquela etapa
        when 'unidades' then coalesce((
          select count(*)::numeric
            from public.plt_vw_execucoes v
           where v.finalizou_em >= j.inicio and v.finalizou_em < j.fim
             and (m.etapa_id is null or v.etapa_id = m.etapa_id)
             -- SESSAO-31 (D-125): o card avulso não é unidade produzida.
             and not exists (select 1 from (select * from public.plt_cards where plt_cards.espiao is null) ca where ca.id = v.card_id and ca.tipo = 'avulso')
             and ((m.usuario_id is not null and v.usuario_inicio_id = m.usuario_id)
               or (m.setor_id   is not null and v.setor_id = m.setor_id))), 0)
        when 'tarefas' then coalesce((
          select count(*)::numeric
            from (select * from public.plt_tarefas where plt_tarefas.espiao is null) t
           where t.situacao = 'concluida'
             and t.concluida_em >= j.inicio and t.concluida_em < j.fim
             and ((m.usuario_id is not null and t.responsavel_id = m.usuario_id)
               or (m.setor_id   is not null and t.setor_id = m.setor_id))), 0)
        else coalesce((
          -- SESSAO-42: o esforço do cálculo único (trechos; o aberto até agora)
          select round((sum((case when t.fim is not null then t.segundos else plt_privado.fn_tempo_trecho_agora_s(t) end)) / 3600)::numeric, 2)
            from public.plt_tempo_trechos t
           where t.inicio >= j.inicio and t.inicio < j.fim and not t.descartado
             and ((m.usuario_id is not null and t.usuario_id = m.usuario_id)
               or (m.setor_id   is not null and t.setor_id = m.setor_id))), 0)
      end as progresso
    ) pr
   where (p_incluir_encerradas or m.encerrada_em is null)
   order by (m.encerrada_em is not null),
            case m.periodo when 'diaria' then 1 when 'semanal' then 2 else 3 end,
            m.criada_em desc
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_meu_desempenho(p_de timestamp with time zone, p_ate timestamp with time zone)
 RETURNS TABLE(execucoes integer, execucoes_finalizadas integer, tempo_execucao interval, media_execucao interval, cards_distintos integer, tarefas_concluidas integer, tempo_afazeres interval, pareceres_dados integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with eu as (
    select plt_privado.fn_usuario_atual() as id where plt_privado.fn_pode('dashboards.meu_desempenho.ver')
  ),
  exec as (
    select count(distinct t.passagem_id)::int as execucoes,
           count(distinct t.passagem_id) filter (where ps.desfecho = 'concluida')::int as finalizadas,
           make_interval(secs => coalesce(sum((case when t.fim is not null then t.segundos else plt_privado.fn_tempo_trecho_agora_s(t) end)), 0)::double precision) as tempo,
           count(distinct t.card_id)::int as cards
      from public.plt_tempo_trechos t
      join public.plt_tempo_passagens ps on ps.id = t.passagem_id, eu
     where eu.id is not null
       and t.usuario_id = eu.id and not t.descartado and ps.situacao <> 'descartada'
       and t.inicio >= p_de
       and t.inicio <  p_ate
  ),
  tar as (
    select count(*) filter (where t.concluida_em >= p_de and t.concluida_em < p_ate)::int as concluidas,
           coalesce(sum(
             t.tempo_acumulado
               + case when t.iniciada_em is not null
                      then coalesce(t.concluida_em, now()) - t.iniciada_em
                      else interval '0' end
           ) filter (where coalesce(t.iniciada_em, t.concluida_em, t.atualizado_em) >= p_de
                       and coalesce(t.iniciada_em, t.concluida_em, t.atualizado_em) <  p_ate
                       and (t.iniciada_em is not null or t.tempo_acumulado > interval '0')),
             interval '0') as tempo
      from (select * from public.plt_tarefas where plt_tarefas.espiao is null) t, eu
     where eu.id is not null
       and t.responsavel_id = eu.id
  ),
  par as (
    select count(*)::int as dados
      from (select * from public.plt_eventos where plt_eventos.espiao is null) e, eu
     where eu.id is not null
       and e.tipo = 'qualidade_parecer'
       and e.usuario_id = eu.id
       and e.ocorrido_em >= p_de
       and e.ocorrido_em <  p_ate
  )
  select exec.execucoes,
         exec.finalizadas,
         exec.tempo,
         case when exec.execucoes > 0 then exec.tempo / exec.execucoes end as media_execucao,
         exec.cards,
         tar.concluidas,
         tar.tempo,
         par.dados
    from exec, tar, par
   where (select id from eu) is not null;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_meu_tempo_dias(p_de timestamp with time zone, p_ate timestamp with time zone)
 RETURNS TABLE(dia date, tarefas integer, tempo_pessoal interval, tempo_delegado interval)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with minhas as (
    select t.*,
           coalesce(t.iniciada_em, t.concluida_em, t.atualizado_em) as referencia,
           t.tempo_acumulado
             + case when t.iniciada_em is not null
                    then coalesce(t.concluida_em, now()) - t.iniciada_em
                    else interval '0' end as duracao
      from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) t
     where t.responsavel_id is not null
       and t.responsavel_id = plt_privado.fn_usuario_atual()
       and (t.iniciada_em is not null or t.tempo_acumulado > interval '0')
  )
  select (m.referencia at time zone 'America/Fortaleza')::date as dia,
         count(*)::int as tarefas,
         coalesce(sum(m.duracao)
           filter (where m.criada_por_id is not distinct from m.responsavel_id
                     and m.origem = 'pessoa'), interval '0') as tempo_pessoal,
         coalesce(sum(m.duracao)
           filter (where m.criada_por_id is distinct from m.responsavel_id
                      or m.origem <> 'pessoa'), interval '0') as tempo_delegado
    from minhas m
   where m.referencia >= p_de
     and m.referencia <  p_ate
   group by 1
   order by 1;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_meu_tempo_tarefas(p_de timestamp with time zone, p_ate timestamp with time zone, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(tarefa_id bigint, titulo text, pessoal boolean, situacao text, iniciada_em timestamp with time zone, concluida_em timestamp with time zone, duracao interval, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with minhas as (
    select t.*,
           coalesce(t.iniciada_em, t.concluida_em, t.atualizado_em) as referencia,
           t.tempo_acumulado
             + case when t.iniciada_em is not null
                    then coalesce(t.concluida_em, now()) - t.iniciada_em
                    else interval '0' end as duracao_total
      from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) t
     where t.responsavel_id is not null
       and t.responsavel_id = plt_privado.fn_usuario_atual()
       and (t.iniciada_em is not null or t.tempo_acumulado > interval '0')
  )
  select m.id,
         m.titulo,
         (m.criada_por_id is not distinct from m.responsavel_id and m.origem = 'pessoa') as pessoal,
         m.situacao,
         m.iniciada_em,
         m.concluida_em,
         m.duracao_total as duracao,
         count(*) over ()::bigint as contagem_total
    from minhas m
   where m.referencia >= p_de
     and m.referencia <  p_ate
   order by m.duracao_total desc, m.id
   limit greatest(coalesce(p_limite, 20), 1)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_meu_trabalho(p_tela text DEFAULT 'bolha'::text, p_abrir boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_id      uuid;
  v_tela    text := case when p_tela in ('painel', 'afazeres') then p_tela else 'bolha' end;
  v_setores bigint[];
  v_tarefas jsonb;
  v_maes    bigint[];
  v_cards   jsonb;
  v_pedidos bigint[];
  v_ret     jsonb;
begin
  select u.id into v_id
    from public.plt_usuarios u
   where u.auth_user_id = (select auth.uid()) and u.ativo
   limit 1;

  v_ret := jsonb_build_object(
    'agora_ms', floor(extract(epoch from clock_timestamp()) * 1000)::bigint,
    'tela', v_tela);
  if v_id is null then
    return v_ret || jsonb_build_object('tarefas', '[]'::jsonb, 'execucoes', '[]'::jsonb);
  end if;

  -- as tarefas abertas da pessoa (a mesma leitura da abertura do app)
  select coalesce(jsonb_agg(to_jsonb(t) order by t.criada_em, t.id), '[]'::jsonb),
         coalesce(array_agg(t.id), '{}')
    into v_tarefas, v_maes
    from (select tt.id, tt.titulo, tt.descricao, tt.card_id, tt.setor_id, tt.responsavel_id, tt.criada_por_id,
                 tt.delegacao, tt.situacao, tt.prazo, tt.iniciada_em, tt.concluida_em, tt.criada_em,
                 tt.tarefa_mae_id, tt.origem, tt.evento_referencia_id, tt.privada, tt.tempo_acumulado
            from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) tt
           where tt.responsavel_id = v_id and tt.situacao <> 'concluida' and tt.tarefa_mae_id is null) t;

  v_ret := v_ret || jsonb_build_object(
    'tarefas', v_tarefas,
    'execucoes', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.iniciou_em, x.evento_inicio_id)
        from public.plt_fn_minhas_execucoes() x), '[]'::jsonb));

  if v_tela = 'bolha' then
    return v_ret;
  end if;

  -- os cards delegados à pessoa (Meu Painel e Meus afazeres mostram os mesmos)
  select coalesce(jsonb_agg(to_jsonb(c) order by c.desde nulls last, c.id), '[]'::jsonb),
         coalesce(array_agg(distinct c.pedido_id) filter (where c.pedido_id is not null), '{}')
    into v_cards, v_pedidos
    from (select cc.id, cc.tipo, cc.pedido_id, cc.card_pai_id, cc.item_seq, cc.item_codigo, cc.item_descricao,
                 cc.indice_unidade, cc.total_unidades, cc.setor_atual_id, cc.etapa_atual_id, cc.desde,
                 cc.executor_atual_id, cc.responsavel_id, cc.delegado_em, cc.qualidade_atual, cc.concluido_em,
                 cc.pausado_em, cc.liberado_completo_em, cc.produto_tiny_id, cc.etiquetas, cc.parecer_pendente_id
            from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cc
           where cc.responsavel_id = v_id and cc.concluido_em is null and cc.arquivado_em is null) c;
  v_ret := v_ret || jsonb_build_object('cards', v_cards);

  if v_tela = 'painel' then
    select coalesce(array_agg(us.setor_id order by us.setor_id), '{}') into v_setores
      from public.plt_usuario_setores us where us.usuario_id = v_id;
    v_ret := v_ret || jsonb_build_object(
      'setores_chave', array_to_string(v_setores, ','),
      'tarefas_sistema', case when cardinality(v_setores) = 0 then '[]'::jsonb else coalesce((
        select jsonb_agg(to_jsonb(t) order by t.criada_em, t.id)
          from (select tt.id, tt.titulo, tt.descricao, tt.card_id, tt.setor_id, tt.responsavel_id, tt.criada_por_id,
                       tt.delegacao, tt.situacao, tt.prazo, tt.iniciada_em, tt.concluida_em, tt.criada_em,
                       tt.tarefa_mae_id, tt.origem, tt.evento_referencia_id, tt.privada, tt.tempo_acumulado
                  from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) tt
                 where tt.origem = 'sistema' and tt.setor_id = any (v_setores) and tt.situacao <> 'concluida') t), '[]'::jsonb) end);
    -- a tela abrindo sem nada guardado: a ordem da fila e a 1ª página das metas
    -- (quem já tem os dois guardados não pede de novo — o aviso não os relê)
    if p_abrir then
      v_ret := v_ret || jsonb_build_object(
        'fila_prioridade', coalesce((select u.fila_prioridade from public.plt_usuarios u where u.id = v_id), '[]'::jsonb),
        'metas', coalesce((
          select jsonb_agg(to_jsonb(m) - 'ordinality' order by m.ordinality)
            from public.plt_fn_metas_painel(false, 20, 0) with ordinality as m), '[]'::jsonb));
    end if;
  else
    -- Meus afazeres: o "2/5" de cada tarefa, pronto (antes a tela baixava todas
    -- as subtarefas para contar), e o número do pedido de cada card (antes uma
    -- 2ª leitura em cascata, depois dos cards)
    v_ret := v_ret || jsonb_build_object(
      'subtarefas', case when cardinality(v_maes) = 0 then '[]'::jsonb else coalesce((
        select jsonb_agg(jsonb_build_object('mae_id', s.mae_id, 'total', s.total, 'feitas', s.feitas) order by s.mae_id)
          from (select st.tarefa_mae_id as mae_id, count(*) as total,
                       count(*) filter (where st.situacao = 'concluida') as feitas
                  from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) st
                 where st.tarefa_mae_id = any (v_maes)
                 group by st.tarefa_mae_id) s), '[]'::jsonb) end,
      'pedidos', case when cardinality(v_pedidos) = 0 then '[]'::jsonb else coalesce((
        select jsonb_agg(jsonb_build_object('pedido_id', p.pedido_id, 'numero', p.numero) order by p.pedido_id)
          from public.plt_fn_pedidos_kanban(null, false, v_pedidos, 100, 0) p), '[]'::jsonb) end);
  end if;

  return v_ret;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_minhas_execucoes()
 RETURNS TABLE(evento_inicio_id bigint, card_id bigint, usuario_inicio_id uuid, iniciou_em timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select m.id, c.id, m.usuario_id, m.ocorrido_em
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
    cross join lateral (
      select e.id, e.tipo, e.usuario_id, e.ocorrido_em
        from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
       where e.card_id = c.id
         and (e.tipo in ('card_criado', 'movimentacao_setor', 'movimentacao_etapa')
              or (e.tipo in ('execucao_iniciada', 'execucao_finalizada')
                  and not exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) x
                                   where x.tipo = 'estorno' and x.evento_referencia_id = e.id)))
       order by e.ocorrido_em desc, e.id desc
       limit 1
    ) m
   where c.executor_atual_id = (select plt_privado.fn_usuario_atual())
     and c.concluido_em is null
     and m.tipo = 'execucao_iniciada'
     and m.usuario_id = c.executor_atual_id
   order by m.ocorrido_em, m.id;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_paradas_avulsas(p_de date, p_ate date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_alguma(array['rotas.programacao.ver', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver']) then
    raise exception 'Você não tem a permissão de ver a programação.' using errcode = 'insufficient_privilege';
  end if;
  if p_ate - p_de > 62 then
    raise exception 'Até dois meses por vez.' using errcode = 'check_violation';
  end if;
  return coalesce((
    select jsonb_agg(plt_privado.fn_parada_json(pa)
                     -- SESSAO-50 (bloco C): só a logística lê esta porta — ela edita toda parada
                     -- PENDENTE (a regra da porta de salvar; a feita/não feita não se edita)
                     || jsonb_build_object('pode_editar', pa.situacao = 'pendente')
                     order by pa.data_entrega, pa.caminhao_id, pa.rota, pa.ordem nulls last, pa.id)
      from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) pa
     where pa.data_entrega between p_de and p_ate and pa.removida_em is null), '[]'::jsonb);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_aviso(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card     public.plt_cards%rowtype;
  v_pedido   public.pedidos%rowtype;
  v_cliente  text;
  v_vagas    integer;
  v_abertas  integer;
  v_lista    jsonb;
  v_total    integer;
  v_por      text;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_alguma(array['pcp.avisos.resolver', 'pcp.quadro.ver']) then
    raise exception 'Você não tem a permissão de resolver os avisos do PCP.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if v_card.id is null or v_card.tipo <> 'pedido' then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_pedido from public.pedidos where id = v_card.pedido_id;
  select c.nome into v_cliente from public.clientes c where c.id = v_pedido.cliente_id;

  -- as vagas do pedido (a regra de sempre — fn_vagas_pedido): abertas = sem peça
  select count(*)::int, (count(*) filter (where w.card_id is null))::int
    into v_vagas, v_abertas
    from plt_privado.fn_vagas_pedido(v_card.pedido_id) w;

  -- as peças com a fabricação cancelada que eram deste pedido (também as que a
  -- limpeza dos N dias já arquivou): de qual coluna, quem e quando — pelo último
  -- fato fabricacao_cancelada (a troca CANCELADO ↔ NÃO ENCONTRADO grava outro)
  select count(*)::int into v_total
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
   where u.cancelada_pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.cancelada_em is not null;
  select coalesce(jsonb_agg(x.linha order by x.quando desc, x.id desc), '[]'::jsonb) into v_lista
    from (
      select u.id, coalesce(f.ocorrido_em, u.cancelada_em) as quando,
             jsonb_build_object(
               'card_id',      u.id,
               'descricao',    u.item_descricao,
               'sku',          u.item_codigo,
               'indice',       u.indice_unidade,
               'total',        u.total_unidades,
               'motivo',       u.cancelada_motivo,
               'setor',        coalesce(f.dados ->> 'setor', s.nome),
               'etapa',        coalesce(f.dados ->> 'etapa', et.nome),
               'quem',         uq.nome,
               'quando',       coalesce(f.ocorrido_em, u.cancelada_em),
               'cancelada_em', u.cancelada_em,
               'arquivada',    u.arquivado_em is not null,
               -- a peça é do aviso de agora (cancelada depois que ele abriu)
               'nova',         v_card.pcp_aviso_em is not null and u.cancelada_em >= v_card.pcp_aviso_em) as linha
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
        left join public.plt_setores s on s.id = u.setor_atual_id
        left join public.plt_etapas et on et.id = u.etapa_atual_id
        left join lateral (
          select e.ocorrido_em, e.usuario_id, e.dados
            from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
           where e.card_id = u.id and e.tipo = 'fabricacao_cancelada'
           order by e.ocorrido_em desc, e.id desc
           limit 1
        ) f on true
        left join public.plt_usuarios uq on uq.id = f.usuario_id
       where u.cancelada_pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.cancelada_em is not null
       order by u.cancelada_em desc, u.id desc
       limit 100
    ) x;

  if v_card.removido_pcp_evento_id is not null then
    select uu.nome into v_por
      from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
      join public.plt_usuarios uu on uu.id = e.usuario_id
     where e.id = v_card.removido_pcp_evento_id;
  end if;

  return jsonb_build_object(
    'card_id',           v_card.id,
    'pedido_id',         v_card.pedido_id,
    'numero',            v_pedido.numero,
    'cliente',           v_cliente,
    'situacao',          v_pedido.situacao,
    'cancelado_no_tiny', plt_privado.fn_situacao_normalizada(v_pedido.situacao) = 'cancelado',
    -- o aviso aberto (desde quando, quantas peças, o motivo) — nulo quando já foi resolvido
    'aviso',             plt_privado.fn_pcp_aviso_resumo(v_card.id),
    'removido',          case when v_card.removido_pcp_em is null then null
                              else jsonb_build_object('em', v_card.removido_pcp_em,
                                                      'motivo', v_card.removido_pcp_motivo,
                                                      'texto', v_card.removido_pcp_texto,
                                                      'por', v_por) end,
    'liberado_completo', v_card.liberado_completo_em is not null,
    'vagas',             v_vagas,
    'vagas_abertas',     v_abertas,
    'canceladas',        v_lista,
    'canceladas_total',  v_total,
    'pecas',             plt_privado.fn_pcp_pecas_do_pedido(v_card.pedido_id),
    -- SESSAO-50: o laço (3 ou mais em 24 h) e o que "Cancelar pedido" / "Ocultar do PCP" precisam
    'canceladas_24h',    (select count(*)::int from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                           where u.cancelada_pedido_id = v_card.pedido_id and u.tipo = 'unidade'
                             and u.cancelada_em >= now() - interval '24 hours'),
    'tiny_ligado',       plt_privado.fn_tiny_entrega_desde() is not null,
    'cancelado_plataforma_em', v_card.cancelado_plataforma_em,
    'excluido_no_tiny',  exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = v_card.pedido_id),
    'ocultos_dias',      plt_privado.fn_ocultos_dias());
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_cancelados(p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_depois_em timestamp with time zone DEFAULT NULL::timestamp with time zone, p_depois_id bigint DEFAULT NULL::bigint)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, data_pedido date, situacao text, motivo text, saiu_em timestamp with time zone, cancelado_por text, tiny_estado text, tiny_erro text, total_unidades integer, em_producao integer, prontas integer, no_estoque integer, esperando_decisao integer, tem_mais boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_lim    integer     := least(greatest(coalesce(p_limite, 20), 1), 100);
  v_ate    timestamptz := coalesce(p_depois_em, 'infinity'::timestamptz);
  v_id     bigint      := coalesce(p_depois_id, 9223372036854775807);
  v_teto   constant integer := 150;  -- com filtro: quantas linhas cada parte lê antes do caminho do filtro raro
  v_txt    text        := nullif(btrim(coalesce(p_busca, '')), '');
  v_ativo  boolean;
  v_num    text;
  v_nome   text;
  v_numb   bigint;
  v_cabe   boolean;
  v_raro   boolean := false;
  v_lidas  integer;
  v_ped    bigint;
  r        record;
  v_ids    bigint[] := '{}';
  v_chaves timestamptz[] := '{}';
  v_a_ids  bigint[] := '{}';
  v_a_ch   timestamptz[] := '{}';
  v_cand   bigint[] := '{}';
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_alguma(array['pcp.quadro.ver', 'pedidos.cancelados.ver']) then
    return;
  end if;
  select f.ativo, f.numero, f.nome into v_ativo, v_num, v_nome from plt_privado.fn_filtro_do_quadro(p_busca) f;
  v_ativo := coalesce(v_ativo, false);
  v_numb  := case when v_num ~ '^[1-9][0-9]{0,8}$' then v_num::bigint end;
  if v_num is not null and v_numb is null then
    return;
  end if;
  v_raro := v_numb is not null;
  v_cabe := v_ativo and v_num is null and length(coalesce(v_txt, '')) >= 3;

  -- 1 · os cancelados pela plataforma, na ordem do cancelamento (o índice da lista)
  if not v_raro then
    v_lidas := 0;
    for r in select pc.id, pc.cancelado_plataforma_em as chave, pc.pedido_id as ped
               from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
              where pc.cancelado_plataforma_em is not null
                and (pc.cancelado_plataforma_em, pc.id) < (v_ate, v_id)
                and pc.tipo = 'pedido' and pc.arquivado_em is null
              order by pc.cancelado_plataforma_em desc, pc.id desc
    loop
      v_lidas := v_lidas + 1;
      if v_cabe and v_lidas > v_teto then
        v_raro := true;
        exit;
      end if;
      continue when v_ativo and not plt_privado.fn_pedido_bate_filtro(r.ped, v_num, v_nome);
      v_a_ids := v_a_ids || r.id;
      v_a_ch  := v_a_ch || r.chave;
      exit when cardinality(v_a_ids) > v_lim;
    end loop;
  end if;

  -- 2 · os cancelados no Tiny (sem a marca da plataforma — esses já vieram acima),
  --     pelo fato pedido_cancelado, do mais novo para trás; vale o último fato do card
  if not v_raro then
    v_lidas := 0;
    for r in select e.id as ev, e.card_id as id, e.ocorrido_em as chave
               from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
              where e.tipo = 'pedido_cancelado'
                and e.ocorrido_em <= v_ate
                and (e.ocorrido_em < v_ate or e.card_id < v_id)
              order by e.ocorrido_em desc, e.card_id desc
    loop
      v_lidas := v_lidas + 1;
      if v_cabe and v_lidas > v_teto * 2 then
        v_raro := true;
        exit;
      end if;
      v_ped := null;
      select pc.pedido_id into v_ped
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
        join public.pedidos p on p.id = pc.pedido_id
       where pc.id = r.id and pc.tipo = 'pedido' and pc.arquivado_em is null
         and pc.cancelado_plataforma_em is null
         and plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado';
      continue when v_ped is null;
      continue when exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e2
                             where e2.card_id = r.id and e2.tipo = 'pedido_cancelado'
                               and (e2.ocorrido_em, e2.id) > (r.chave, r.ev));
      continue when v_ativo and not plt_privado.fn_pedido_bate_filtro(v_ped, v_num, v_nome);
      v_a_ids := v_a_ids || r.id;
      v_a_ch  := v_a_ch || r.chave;
      -- as duas partes juntas passam do que a página pede: dá para cortar
      exit when cardinality(v_a_ids) > 2 * v_lim + 1;
    end loop;
  end if;

  -- 3 · os excluídos no Tiny (a lista é pequena — lê toda): o fato da entrada na
  --     lista, ou a data em que a conferência o achou (os de antes do fato)
  if not v_raro then
    for r in select pc.id, pc.pedido_id as ped,
                    coalesce((select max(e.ocorrido_em) from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                               where e.card_id = pc.id and e.tipo = 'pedido_excluido_tiny'),
                             x.detectado_em) as chave
               from public.plt_pedidos_excluidos_tiny x
               join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.pedido_id = x.pedido_id and pc.tipo = 'pedido' and pc.arquivado_em is null
              where pc.cancelado_plataforma_em is null
    loop
      continue when (r.chave, r.id) >= (v_ate, v_id);
      continue when v_ativo and not plt_privado.fn_pedido_bate_filtro(r.ped, v_num, v_nome);
      v_a_ids := v_a_ids || r.id;
      v_a_ch  := v_a_ch || r.chave;
    end loop;
  end if;

  if not v_raro then
    -- as três partes juntas: um card só uma vez (a saída mais recente), na ordem, até a página + 1
    select coalesce(array_agg(k.id order by k.chave desc, k.id desc), '{}'),
           coalesce(array_agg(k.chave order by k.chave desc, k.id desc), '{}')
      into v_ids, v_chaves
      from (select d.id, d.chave
              from (select distinct on (u.id) u.id, u.chave
                      from unnest(v_a_ids, v_a_ch) as u(id, chave)
                     order by u.id, u.chave desc) d
             order by d.chave desc, d.id desc
             limit v_lim + 1) k;
  else
    -- filtro raro: os candidatos vêm do filtro (o nº pelas faixas do índice do
    -- número; o nome pelos trigramas do cliente) — o molde da aba da 48 (A-216)
    if v_numb is not null and length(v_num) >= 4 then
      select coalesce(array_agg(p1.id), '{}') into v_cand
        from generate_series(0, greatest(0, 10 - length(v_num))) as g(e)
        join public.pedidos p1
          on p1.numero >= v_numb * (10::bigint ^ g.e)::bigint
         and p1.numero <  (v_numb + 1) * (10::bigint ^ g.e)::bigint;
    elsif v_numb is not null then
      select coalesce(array_agg(x.id), '{}') into v_cand
        from (select p1.id
                from generate_series(0, greatest(0, 10 - length(v_num))) as g(e)
                join public.pedidos p1
                  on p1.numero >= v_numb * (10::bigint ^ g.e)::bigint
                 and p1.numero <  (v_numb + 1) * (10::bigint ^ g.e)::bigint
                 and plt_privado.fn_situacao_normalizada(p1.situacao) = 'cancelado'
              union
              select pc.pedido_id
                from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
                join public.pedidos p3 on p3.id = pc.pedido_id
               where pc.cancelado_plataforma_em is not null and pc.tipo = 'pedido' and pc.arquivado_em is null
                 and p3.numero::text like v_num || '%'
              union
              select xx.pedido_id
                from public.plt_pedidos_excluidos_tiny xx
               where xx.numero::text like v_num || '%') x;
    else
      select coalesce(array_agg(p2.id), '{}') into v_cand
        from public.clientes c2
        join public.pedidos p2 on p2.cliente_id = c2.id
       where c2.nome ilike '%' || v_txt || '%'
         and plt_privado.fn_nome_comparavel(c2.nome) like '%' || v_nome || '%';
    end if;
    select coalesce(array_agg(x.id order by x.chave desc, x.id desc), '{}'),
           coalesce(array_agg(x.chave order by x.chave desc, x.id desc), '{}')
      into v_ids, v_chaves
      from (
        select k.id, k.chave
          from (
            select pc.id,
                   case when pc.cancelado_plataforma_em is not null then pc.cancelado_plataforma_em
                        when xe.pedido_id is not null
                          then coalesce((select max(e.ocorrido_em) from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                                          where e.card_id = pc.id and e.tipo = 'pedido_excluido_tiny'),
                                        xe.detectado_em)
                        when plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado'
                          then (select max(e.ocorrido_em) from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                                 where e.card_id = pc.id and e.tipo = 'pedido_cancelado') end as chave
              from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
              join public.pedidos p on p.id = pc.pedido_id
              left join public.plt_pedidos_excluidos_tiny xe on xe.pedido_id = pc.pedido_id
             where pc.pedido_id = any (v_cand) and pc.tipo = 'pedido' and pc.arquivado_em is null
          ) k
         where k.chave is not null and (k.chave, k.id) < (v_ate, v_id)
         order by k.chave desc, k.id desc
         limit v_lim + 1) x;
  end if;

  -- o que cada linha mostra (só as da página)
  return query
  select pc.id                                                          as card_id,
         p.id                                                           as pedido_id,
         p.numero                                                       as numero,
         coalesce(cl.nome, '')                                          as cliente_nome,
         p.data_pedido                                                  as data_pedido,
         p.situacao                                                     as situacao,
         case when pc.cancelado_plataforma_em is not null then 'plataforma'
              when xe.pedido_id is not null then 'excluido'
              else 'tiny' end                                           as motivo,
         pg.chave                                                       as saiu_em,
         ucp.nome                                                       as cancelado_por,
         case when pc.cancelado_plataforma_em is not null
              then plt_privado.fn_cancelamento_tiny_estado(p.id) end   as tiny_estado,
         case when pc.cancelado_plataforma_em is not null and f.motivo = 'cancelar'
              then f.ultimo_erro end                                    as tiny_erro,
         coalesce(i.total, 0)                                           as total_unidades,
         coalesce(u.em_producao, 0)                                     as em_producao,
         coalesce(u.prontas, 0)                                         as prontas,
         coalesce(d.no_estoque, 0)                                      as no_estoque,
         coalesce(u.esperando, 0)                                       as esperando_decisao,
         cardinality(v_ids) > v_lim                                     as tem_mais
    from unnest(v_ids, v_chaves) with ordinality as pg(id, chave, ord)
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pg.id
    join public.pedidos p on p.id = pc.pedido_id
    left join public.clientes cl on cl.id = p.cliente_id
    left join public.plt_pedidos_excluidos_tiny xe on xe.pedido_id = p.id
    left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ecp on ecp.id = pc.cancelado_plataforma_evento_id
    left join public.plt_usuarios ucp on ucp.id = ecp.usuario_id
    left join public.plt_tiny_pedido_fila f on f.pedido_id = p.id
    left join lateral (
      select coalesce(sum(v.unidades), 0)::int as total
        from plt_privado.vw_itens_producao v where v.pedido_id = p.id
    ) i on true
    left join lateral (
      select count(*) filter (where s.papel_no_fluxo <> 'terminal')::int as em_producao,
             count(*) filter (where s.papel_no_fluxo = 'terminal')::int  as prontas,
             count(*) filter (where cu.destino_pendente_em is not null)::int as esperando
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
        left join public.plt_setores s on s.id = cu.setor_atual_id
       where cu.pedido_id = p.id and cu.tipo = 'unidade' and cu.arquivado_em is null
    ) u on true
    left join lateral (
      select count(*)::int as no_estoque
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
        join public.plt_setores se on se.id = cu.setor_atual_id and se.codigo = 'estoque'
       where cu.card_pai_id = pc.id and cu.tipo = 'unidade'
         and cu.pedido_id is null and cu.arquivado_em is null and cu.cancelada_em is null
    ) d on true
   where pg.ord <= v_lim
   order by pg.ord;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_incluir_lista(p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 8, p_antes_numero integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_lim     integer := least(greatest(coalesce(p_limite, 8), 1), 50);
  v_busca   text    := nullif(btrim(coalesce(p_busca, '')), '');
  v_num     bigint;
  v_teto    bigint;
  v_ids     bigint[] := '{}';
  v_alvo    bigint[] := '{}';
  v_ocultos jsonb := '[]'::jsonb;
  v_sem     jsonb := '[]'::jsonb;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('pcp.pedido.incluir') then
    raise exception 'Você não tem a permissão de fazer lançamento manual.' using errcode = 'insufficient_privilege';
  end if;
  -- só dígitos, sem zero na frente: o "número que começa com" vira faixas
  v_num := case when v_busca ~ '^[1-9][0-9]{0,8}$' then v_busca::bigint end;

  if p_antes_numero is null then
    select coalesce(jsonb_agg(to_jsonb(o) - 'tem_mais' - 'dias' order by o.oculto_em desc, o.card_id desc), '[]'::jsonb)
      into v_ocultos
      from plt_privado.fn_pcp_ocultos_linhas(p_busca, 5, null, null, true) o;
  end if;

  -- 1 · a página (limite + 1, para saber se tem mais), por um caminho por caso
  if v_busca is null then
    select coalesce(array_agg(x.id order by x.numero desc), '{}') into v_ids from (
      select p.id, p.numero from public.pedidos p
       where (p_antes_numero is null or p.numero < p_antes_numero)
         and coalesce(plt_privado.fn_situacao_normalizada(p.situacao), '') not in
               ('faturado', 'pronto_para_envio', 'enviado', 'entregue', 'nao_entregue', 'cancelado')
         and not exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc where pc.pedido_id = p.id and pc.tipo = 'pedido')
         and not exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = p.id)
       order by p.numero desc limit v_lim + 1) x;
  else
    -- a janela dos 5.000 números mais recentes: termo COMUM acha a página aí e para cedo
    v_teto := coalesce(p_antes_numero, (select max(pm.numero) from public.pedidos pm) + 1);
    select coalesce(array_agg(x.id order by x.numero desc), '{}') into v_ids from (
      select p.id, p.numero
        from public.pedidos p
        left join public.clientes c on c.id = p.cliente_id
       where p.numero >= v_teto - 5000
         and p.numero < v_teto
         and (p.numero::text like v_busca || '%' or c.nome ilike '%' || v_busca || '%')
         and coalesce(plt_privado.fn_situacao_normalizada(p.situacao), '') not in
               ('faturado', 'pronto_para_envio', 'enviado', 'entregue', 'nao_entregue', 'cancelado')
         and not exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc where pc.pedido_id = p.id and pc.tipo = 'pedido')
         and not exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = p.id)
       order by p.numero desc limit v_lim + 1) x;
    -- termo RARO (a janela não encheu a página): os caminhos que os índices usam —
    -- primeiro os candidatos (as faixas do número, os trigramas do nome), depois a
    -- página só entre eles (em dois passos: numa consulta só, o planejador andava o
    -- índice parcial inteiro na ordem e cruzava — 700 ms no ensaio ×100)
    if cardinality(v_ids) <= v_lim then
      select coalesce(array_agg(alvo.id), '{}') into v_alvo
        from (select p1.id
                from generate_series(0, greatest(0, 10 - length(v_busca))) as k(e)
                join public.pedidos p1
                  on p1.numero >= v_num * (10::bigint ^ k.e)::bigint
                 and p1.numero <  (v_num + 1) * (10::bigint ^ k.e)::bigint
               where v_num is not null
              union
              select p2.id from public.clientes c2 join public.pedidos p2 on p2.cliente_id = c2.id
               where c2.nome ilike '%' || v_busca || '%') alvo;
      select coalesce(array_agg(x.id order by x.numero desc), '{}') into v_ids from (
        select p.id, p.numero
          from unnest(v_alvo) as u(id)
          join public.pedidos p on p.id = u.id
         where (p_antes_numero is null or p.numero < p_antes_numero)
           and coalesce(plt_privado.fn_situacao_normalizada(p.situacao), '') not in
               ('faturado', 'pronto_para_envio', 'enviado', 'entregue', 'nao_entregue', 'cancelado')
           and not exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc where pc.pedido_id = p.id and pc.tipo = 'pedido')
           and not exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = p.id)
         order by p.numero desc limit v_lim + 1) x;
    end if;
  end if;

  -- 2 · o que cada linha mostra — só as da página (o frete não conta: D-63)
  select coalesce(jsonb_agg(jsonb_build_object(
           'pedido_id',      p.id,
           'numero',         p.numero,
           'cliente_nome',   coalesce(c.nome, ''),
           'data_pedido',    p.data_pedido,
           'situacao',       p.situacao,
           'total_itens',    coalesce(i.total_itens, 0),
           'total_unidades', coalesce(i.total_unidades, 0)) order by u.ord), '[]'::jsonb)
    into v_sem
    from unnest(v_ids[1:v_lim]) with ordinality as u(id, ord)
    join public.pedidos p on p.id = u.id
    left join public.clientes c on c.id = p.cliente_id
    left join lateral (
      select count(*)::int as total_itens, coalesce(sum(v.unidades), 0)::int as total_unidades
        from plt_privado.vw_itens_producao v
       where v.pedido_id = p.id) i on true;

  return jsonb_build_object(
    'ocultos',  v_ocultos,
    'sem_card', v_sem,
    -- o cursor do "mais ao rolar": o número da última linha mostrada (null = acabou)
    'proximo',  case when cardinality(v_ids) > v_lim
                     then (select p.numero from public.pedidos p where p.id = v_ids[v_lim]) end);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_liberacao(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card public.plt_cards%rowtype;
  v_itens jsonb;
  v_ja    jsonb;
  v_sug   jsonb := '[]'::jsonb;
  v_prod  jsonb := '[]'::jsonb;
  v_mesma jsonb := '[]'::jsonb;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_alguma(array['pcp.quadro.ver', 'pcp.pedido.liberar']) then
    raise exception 'Você não tem a permissão de liberar pedido.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
   where c.id = p_card_id and c.tipo in ('pedido', 'reposicao');
  if not found then
    raise exception 'Este card não existe.' using errcode = 'no_data_found';
  end if;

  if v_card.tipo = 'reposicao' then
    v_itens := jsonb_build_array(jsonb_build_object(
      'seq', 1, 'codigo', v_card.item_codigo, 'descricao', v_card.item_descricao,
      'unidades', coalesce(v_card.total_unidades, 0)));
    -- D-201: a peça desta reposição que passou a ser de um pedido segue
    -- ocupando a vaga dela (a reposição só perde a peça).
    select coalesce(jsonb_agg(jsonb_build_object('item_seq', 1, 'indice_unidade', x.k) order by x.k), '[]'::jsonb)
      into v_ja
      from (
        select u.indice_unidade as k
          from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
         where u.card_pai_id = v_card.id and u.tipo = 'unidade' and u.pedido_id is null
        union
        select (e.dados ->> 'vaga_reposicao')::int
          from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
          join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e on e.card_id = u.id and e.tipo = 'peca_vinculada'
         where u.card_pai_id = v_card.id and u.tipo = 'unidade' and u.pedido_id is not null
           and e.dados ->> 'reposicao_card_id' = v_card.id::text
      ) x
     where x.k is not null;
  else
    -- D-63: frete não vira unidade (vw_itens_producao).
    select coalesce(jsonb_agg(jsonb_build_object('seq', v.seq, 'codigo', v.codigo,
                                                 'descricao', v.descricao, 'unidades', v.unidades,
                                                 -- SESSAO-50 (bloco A): a observação do item no Tiny
                                                 'observacao', (select o.texto from public.plt_itens_observacao o
                                                                 where o.pedido_id = v.pedido_id and o.seq = v.seq))
                              order by v.seq), '[]'::jsonb)
      into v_itens
      from plt_privado.vw_itens_producao v
     where v.pedido_id = v_card.pedido_id and v.unidades >= 1;
    -- SESSAO-44 (frente 3): a vaga é coberta pela peça do MESMO produto (a
    -- posição só desempata) — item inserido no meio da lista não troca nada.
    select coalesce(jsonb_agg(jsonb_build_object('item_seq', w.seq, 'indice_unidade', w.indice)
                              order by w.seq, w.indice), '[]'::jsonb)
      into v_ja
      from plt_privado.fn_vagas_pedido(v_card.pedido_id) w
     where w.card_id is not null;
    select coalesce(jsonb_agg(to_jsonb(s) order by s.item_seq, s.indice_unidade), '[]'::jsonb)
      into v_sug
      from public.plt_fn_sugestoes_alocacao(v_card.id) s;
    -- D-201: a peça igual sem dono que ainda está em produção, para o que o estoque não cobre.
    select coalesce(jsonb_agg(to_jsonb(s) order by s.item_seq, s.indice_unidade), '[]'::jsonb)
      into v_prod
      from plt_privado.fn_sugestoes_em_producao(v_card.id, v_sug) s;
  end if;

  -- SESSAO-51 (bloco B · D-333): a peça que voltou da produção ao PCP — "Usar a mesma
  -- peça" na vaga dela (marcada de início; a coluna sugerida é a etapa onde parou)
  select coalesce(jsonb_agg(m.j order by m.seq, m.indice), '[]'::jsonb)
    into v_mesma
    from plt_privado.fn_mesma_peca_vagas(v_card.id) m;

  return jsonb_build_object('itens', v_itens, 'ja_liberadas', v_ja, 'sugestoes', v_sug, 'em_producao', v_prod,
                            'mesma_peca', v_mesma);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_pedido_detalhe(p_pedido_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_p    public.pedidos%rowtype;
  v_c    public.clientes%rowtype;
  v_card public.plt_cards%rowtype;
  v_ent  public.plt_eventos%rowtype;
  v_prog public.plt_programacoes%rowtype;
  v_sit  text;
  v_tot  integer;
  v_lib  integer;
  v_pro  integer;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_alguma(array['pedidos.todos.ver', 'pcp.quadro.ver', 'logistica.expedicao.ver', 'rotas.entregas.ver', 'rotas.programacao.ver']) then
    raise exception 'Você não tem a permissão de ver todos os pedidos.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_p from public.pedidos where id = p_pedido_id;
  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_c from public.clientes where id = v_p.cliente_id;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_p.id and tipo = 'pedido';
  if v_card.entrega_evento_id is not null then
    select * into v_ent from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) plt_eventos where id = v_card.entrega_evento_id;
  end if;
  if v_card.id is not null then
    select * into v_prog from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) plt_programacoes where card_id = v_card.id;
  end if;

  -- A situação na plataforma — a mesma regra de "Todos os pedidos".
  select coalesce(sum(v.unidades), 0)::int into v_tot
    from plt_privado.vw_itens_producao v where v.pedido_id = v_p.id;
  select count(*)::int, count(*) filter (where s.papel_no_fluxo = 'terminal' or u.concluido_em is not null)::int
    into v_lib, v_pro
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
    left join public.plt_setores s on s.id = u.setor_atual_id
   where u.pedido_id = v_p.id and u.tipo = 'unidade' and u.arquivado_em is null;
  v_sit := case
             when v_card.id is null then 'sem_card'
             when v_card.devolucao_evento_id is not null then 'devolvido'  -- SESSAO-31 (D-129)
             when v_card.entrega_evento_id is not null then 'entregue'
             when v_card.arquivado_em is not null then 'arquivado'
             when v_card.lancado_rotas_em is not null then 'em_rota'
             when v_tot > 0 and v_pro >= v_tot then 'aguardo'
             when v_lib > 0 then 'producao'
             else 'pcp'
           end;

  return jsonb_build_object(
    -- SESSAO-31 (D-129): a devolução em decisão (o resto vem da porta da decisão).
    'devolucao', case when v_card.devolucao_evento_id is not null then (
      select jsonb_build_object('evento_id', d.id, 'quando', d.ocorrido_em,
               'quem', (select u.nome from public.plt_usuarios u where u.id = d.usuario_id),
               'motivo', d.dados ->> 'motivo', 'observacao', d.dados ->> 'observacao',
               'entregue', coalesce((d.dados ->> 'entregue')::boolean, false))
        from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) d where d.id = v_card.devolucao_evento_id) end,
    'pedido', jsonb_build_object(
      'id', v_p.id, 'numero', v_p.numero, 'situacao', v_p.situacao, 'origem', v_p.origem,
      'data_pedido', v_p.data_pedido, 'data_prevista', plt_privado.fn_data_entrega(v_p.id, v_p.data_prevista),
      -- SESSAO-41 (D-194): a data do Tiny e se a da plataforma está valendo
      'data_prevista_tiny', v_p.data_prevista,
      'data_alterada', plt_privado.fn_data_entrega(v_p.id, v_p.data_prevista) is distinct from v_p.data_prevista,
      'data_faturamento', nullif(v_p.raw ->> 'data_faturamento', ''),
      'data_envio', nullif(v_p.raw ->> 'data_envio', ''),
      'data_entrega_tiny', nullif(v_p.raw ->> 'data_entrega', ''),
      'total_produtos', v_p.total_produtos, 'valor_frete', v_p.valor_frete,
      'valor_desconto', nullif(v_p.raw ->> 'valor_desconto', ''),
      'outras_despesas', nullif(v_p.raw ->> 'outras_despesas', ''),
      'total_pedido', v_p.total_pedido,
      'forma_pagamento', v_p.forma_pagamento, 'meio_pagamento', v_p.meio_pagamento,
      'condicao_pagamento', nullif(v_p.raw ->> 'condicao_pagamento', ''),
      'qtd_parcelas', v_p.qtd_parcelas,
      'parcelas', coalesce((select jsonb_agg(jsonb_build_object(
                     'data', nullif(x -> 'parcela' ->> 'data', ''), 'dias', nullif(x -> 'parcela' ->> 'dias', ''),
                     'valor', nullif(x -> 'parcela' ->> 'valor', ''),
                     'forma', nullif(x -> 'parcela' ->> 'forma_pagamento', ''),
                     'meio', nullif(x -> 'parcela' ->> 'meio_pagamento', ''),
                     'obs', nullif(x -> 'parcela' ->> 'obs', '')) order by o)
                   from jsonb_array_elements(case when jsonb_typeof(v_p.parcelas) = 'array' then v_p.parcelas else '[]'::jsonb end)
                        with ordinality as t(x, o)), '[]'::jsonb),
      'obs', v_p.obs, 'obs_interna', v_p.obs_interna, 'marcadores', to_jsonb(coalesce(v_p.marcadores, '{}'::text[])),
      'vendedor', v_p.vendedor, 'ecommerce', v_p.ecommerce, 'numero_ecommerce', nullif(v_p.raw ->> 'numero_ecommerce', ''),
      'forma_envio', v_p.forma_envio, 'forma_frete', nullif(v_p.raw ->> 'forma_frete', ''),
      'transportador', nullif(v_p.raw ->> 'nome_transportador', ''),
      'codigo_rastreamento', v_p.codigo_rastreamento, 'url_rastreamento', v_p.url_rastreamento,
      'atualizado_em', v_p.atualizado_em),
    'cliente', jsonb_build_object(
      'nome', v_c.nome, 'fone', v_c.fone, 'email', v_c.email, 'documento', v_c.cpf_cnpj,
      'endereco', v_c.endereco, 'numero', v_c.numero, 'complemento', v_c.complemento,
      'bairro', v_c.bairro, 'cidade', v_c.cidade, 'uf', v_c.uf, 'cep', v_c.cep),
    -- SESSAO-41 (D-193): ONDE ENTREGAR (o endereço de entrega do Tiny, quando há)
    'endereco_entrega', (select to_jsonb(ee) - 'pedido_id' from plt_privado.vw_endereco_entrega ee
                          where ee.pedido_id = v_p.id),
    'plataforma', jsonb_build_object(
      'card_id', v_card.id, 'situacao', v_sit, 'total_unidades', v_tot,
      'lancado_rotas_em', v_card.lancado_rotas_em, 'arquivado_em', v_card.arquivado_em,
      'liberado_completo_em', v_card.liberado_completo_em,
      -- SESSAO-47: quando o pedido chegou à plataforma (o limite do dia da entrega)
      'chegou_em', v_card.criado_em),
    'programacao', case when v_prog.id is null then null else jsonb_build_object(
      'data', v_prog.data_entrega, 'rota', v_prog.rota, 'ordem', v_prog.ordem, 'detalhe', v_prog.detalhe,
      'caminhao', (select cam.nome || coalesce(' · ' || cam.placa, '') from public.plt_caminhoes cam where cam.id = v_prog.caminhao_id),
      'equipe', coalesce((select jsonb_agg(u.nome order by u.nome)
                            from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq join public.plt_usuarios u on u.id = eq.usuario_id
                           where eq.data_entrega = v_prog.data_entrega and eq.caminhao_id = v_prog.caminhao_id
                             and eq.rota = v_prog.rota), '[]'::jsonb)) end,
    'entrega', case when v_ent.id is null then null else jsonb_build_object(
      -- SESSAO-47: "em" = o dia REAL da entrega (a projeção do card — com a
      -- correção do administrador, se houve); "registrada_em" = quando ela foi
      -- registrada (o desfazer do dia conta por aqui)
      'em', v_card.entrega_em, 'por', (select u.nome from public.plt_usuarios u where u.id = v_ent.usuario_id),
      'registrada_em', v_ent.registrado_em,
      'correcao', (select jsonb_build_object(
                            'em', k.ocorrido_em,
                            'por', (select u.nome from public.plt_usuarios u where u.id = k.usuario_id),
                            'antes', k.dados ->> 'antes', 'depois', k.dados ->> 'depois',
                            'motivo', k.dados ->> 'motivo')
                     from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) k
                    where k.evento_referencia_id = v_ent.id and k.tipo = 'entrega_dia_corrigido'
                    order by k.id desc
                    limit 1),
      'por_gente', v_ent.usuario_id is not null, 'observacao', v_ent.observacao,
      'fonte', coalesce(v_ent.dados ->> 'fonte', case when v_ent.usuario_id is null then 'tiny' else 'plataforma' end),
      -- SESSAO-41 (D-195): a entrega parcial
      'parcial', coalesce((v_ent.dados ->> 'parcial')::boolean, false),
      'pecas_entregues', jsonb_array_length(coalesce(v_ent.dados -> 'entregues', '[]'::jsonb)),
      'pecas_voltaram', jsonb_array_length(coalesce(v_ent.dados -> 'voltaram', '[]'::jsonb))) end,
    'itens', coalesce((select jsonb_agg(jsonb_build_object(
                'seq', i.seq, 'codigo', i.codigo, 'descricao', i.descricao, 'unidade', i.unidade,
                'quantidade', i.quantidade, 'valor_unitario', i.valor_unitario,
                'valor_total', round(coalesce(i.quantidade, 0) * coalesce(i.valor_unitario, 0), 2),
                'unidades_producao', coalesce(v.unidades, 0), 'eh_frete', coalesce(v.eh_frete, false)) order by i.seq)
              from public.pedido_itens i
              left join plt_privado.vw_itens_producao v on v.pedido_id = i.pedido_id and v.seq = i.seq
             where i.pedido_id = v_p.id), '[]'::jsonb),
    'unidades', coalesce((select jsonb_agg(jsonb_build_object(
                'card_id', u.id, 'descricao', u.item_descricao, 'indice', u.indice_unidade, 'total', u.total_unidades,
                'setor', s.nome, 'etapa', e.nome, 'desde', u.desde, 'concluido_em', u.concluido_em,
                'qualidade', u.qualidade_atual, 'arquivado_em', u.arquivado_em,
                'motivo_saida', (select a.dados ->> 'motivo' from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) a
                                  where a.card_id = u.id and a.tipo = 'card_arquivado' order by a.id desc limit 1))
                order by u.item_seq, u.indice_unidade)
              from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
              left join public.plt_setores s on s.id = u.setor_atual_id
              left join public.plt_etapas e on e.id = u.etapa_atual_id
             where u.tipo = 'unidade' and u.pedido_id = v_p.id), '[]'::jsonb),
    'contas_receber', coalesce((select jsonb_agg(jsonb_build_object(
                'vencimento', cr.data_vencimento, 'valor', cr.valor, 'saldo', cr.saldo, 'situacao', cr.situacao,
                'liquidacao', cr.data_liquidacao, 'forma', cr.forma_recebimento, 'meio', cr.meio_recebimento,
                'historico', cr.historico) order by cr.data_vencimento)
              from public.contas_receber cr where cr.pedido_id = v_p.id), '[]'::jsonb),
    -- ↪️ D-122: "conferidas em" = a última busca das contas no Tiny (a conferência
    -- diária; antes dela, a carga do histórico) — pelo índice da fila (recurso,
    -- chave): a 1ª página da busca, uma linha; só sem ela (antes da 1ª rodada ou
    -- no meio de uma) as poucas linhas da busca — nunca a tabela de contas (Lei §6)
    'contas_receber_ate', coalesce(
       (select f.processado_em from public.tiny_fila f
         where f.recurso = 'cr_pesquisa' and f.chave = 'pente-fino-cr:p1' and f.status = 'ok'),
       (select max(f.processado_em) from public.tiny_fila f
         where f.recurso = 'cr_pesquisa' and f.status = 'ok')),
    'notas_fiscais', coalesce((select jsonb_agg(jsonb_build_object(
                'numero', nf.numero, 'serie', nf.serie, 'emissao', nf.data_emissao,
                'situacao', coalesce(nf.descricao_situacao, nf.situacao), 'valor', nf.valor_nota) order by nf.data_emissao)
              from public.notas_fiscais nf where nf.pedido_id = v_p.id), '[]'::jsonb),
    'anexos', case when v_card.id is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object(
                'id', a.id, 'tipo', a.tipo, 'nome', a.nome_arquivo, 'mime', a.mime, 'tamanho', a.tamanho,
                'caminho', a.caminho, 'por', u.nome, 'em', a.enviado_em) order by a.enviado_em desc)
              from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) a left join public.plt_usuarios u on u.id = a.enviado_por
             where a.card_id = v_card.id and a.removido_em is null), '[]'::jsonb) end,
    'historico', case when v_card.id is null then '[]'::jsonb else coalesce((select jsonb_agg(h order by (h ->> 'id')::bigint desc) from (
                select jsonb_build_object(
                  'id', ev.id, 'tipo', ev.tipo, 'em', ev.ocorrido_em, 'por', u.nome, 'origem', ev.origem,
                  -- SESSAO-47: quando o fato foi gravado (a entrega marcada num dia passado)
                  'registrado_em', ev.registrado_em,
                  'observacao', ev.observacao, 'motivo', ev.dados ->> 'motivo',
                  'setor', (select s.nome from public.plt_setores s where s.id = ev.setor_destino_id)) as h
                  from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ev
                  left join public.plt_usuarios u on u.id = ev.usuario_id
                 where ev.card_id = v_card.id
                 order by ev.id desc
                 limit 80) z), '[]'::jsonb) end
  )
  -- SESSAO-50 (bloco C): o endereço alterado na plataforma — o selo da ficha, com o
  -- original do Tiny ao lado (a chave só nasce quando há — E-237)
  || coalesce((select jsonb_build_object('endereco_plataforma', jsonb_build_object(
                        'em', pe.definido_em,
                        'por', (select u.nome from public.plt_usuarios u where u.id = pe.definido_por),
                        'escolha', pe.escolha, 'tiny_confirmado_em', pe.tiny_confirmado_em,
                        'original', pe.tiny_original))
                 from public.plt_pedido_enderecos pe where pe.pedido_id = v_p.id), '{}'::jsonb)
  -- SESSAO-51 (bloco A): a entrega PARCIAL — quantas saíram, o que ainda está na
  -- fábrica, a decisão que vale agora e o botão contrário (a chave só nasce quando há)
  || case when v_card.parcial_evento_id is null then '{}'::jsonb
          else jsonb_build_object('entrega_parcial', plt_privado.fn_parcial_estado(v_card.id)) end;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_quadro(p_limite integer DEFAULT 10, p_deslocamento integer DEFAULT 0, p_grupo text DEFAULT NULL::text, p_ordem text DEFAULT NULL::text, p_filtro text DEFAULT NULL::text)
 RETURNS TABLE(id bigint, tipo text, pedido_id bigint, card_pai_id bigint, item_seq integer, item_codigo text, item_descricao text, indice_unidade integer, total_unidades integer, setor_atual_id bigint, etapa_atual_id bigint, desde timestamp with time zone, executor_atual_id uuid, responsavel_id uuid, delegado_em timestamp with time zone, qualidade_atual text, concluido_em timestamp with time zone, pausado_em timestamp with time zone, liberado_completo_em timestamp with time zone, pecas_estoque integer, contagem_total bigint, etiquetas bigint[], pedido_resumo jsonb, prioridade text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- SESSAO-76c: a leitura principal da tela recusa com a frase
  select plt_privado.fn_exigir(array['pcp.quadro.ver'], 'Você não tem a permissão de ver o PCP.');
  with m as (select plt_privado.fn_ordem_do_quadro(p_ordem) as modo),
  f as (select * from plt_privado.fn_filtro_do_quadro(p_filtro)),
  base as (
    select c.id, c.desde, c.prioridade, p.numero, plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           lower(translate(btrim(coalesce(case when c.tipo = 'pedido' then cl.nome else c.item_descricao end, '')),
                           'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
                           'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')) as nome
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      join public.plt_setores s on s.id = c.setor_atual_id and s.papel_no_fluxo = 'entrada'
      left join public.pedidos p on p.id = c.pedido_id
      left join public.clientes cl on cl.id = p.cliente_id
     -- o MESMO filtro de plt_fn_cards_pedido_pcp (D-75: painel = quadro)
     where (select plt_privado.fn_usuario_atual()) is not null
       and (select plt_privado.fn_pode('pcp.quadro.ver'))
       and c.tipo in ('pedido', 'reposicao')
       -- SESSAO-38 (D-169): o MESMO filtro de plt_fn_cards_pedido_pcp (o grupo 'standby')
       and (case when p_grupo = 'standby' then c.tipo = 'pedido' and c.standby_desde is not null
                 else (p_grupo is null or c.tipo = p_grupo) and c.standby_desde is null end)
       and c.arquivado_em is null
       and c.liberado_completo_em is null
       and (c.tipo = 'reposicao'
            or (p.id is not null
                -- SESSAO-47: D-132 + a marca de devolvido ao PCP (a regra única)
                and not plt_privado.fn_fora_do_pcp(p.situacao, c.volta_pcp_em, c.removido_pcp_em, c.pedido_id in (select xexc.pedido_id from public.plt_pedidos_excluidos_tiny xexc), c.cancelado_plataforma_em)
                and exists (select 1 from plt_privado.vw_itens_producao v
                             where v.pedido_id = p.id and v.unidades > 0)))
  ),
  chaves as (
    select b.id,
           case (select modo from m)
             when 'prioridade' then case b.prioridade when 'urgente' then 0 when 'atencao' then 1 else 2 end
             else case when b.prioridade = 'urgente' then 0 else 1 end
           end as k1,
           (case (select modo from m)
              when 'entrega' then to_char(coalesce(b.data_prevista, date '9999-12-31'), 'YYYYMMDD')
              when 'alfabetica' then (case when b.nome ~ '^[a-z]' then '0' when b.nome ~ '^[0-9]' then '1' else '2' end) || b.nome
              else '' end) collate "C" as k2,
           case (select modo from m) when 'entrega' then coalesce(b.numero, 2147483647) else 0 end as k3,
           coalesce(b.desde, 'infinity'::timestamptz) as k4,
           count(*) over () as total
      from base b
     -- SESSAO-40 (D-187): o filtro do PCP — o nº do pedido que começa com o
     -- texto, ou o nome que o contém (o cliente no card do pedido; o móvel na
     -- reposição — o mesmo nome da ordem alfabética). O total conta só os que batem.
     where (not (select ativo from f)
            or case when (select numero from f) is not null
                    then b.numero::text like (select numero from f) || '%'
                    else translate(b.nome, ' ' || chr(9) || chr(10) || chr(13), '')
                           like '%' || (select nome from f) || '%' end)
  ),
  pagina as (
    select k.id, k.total, row_number() over (order by k.k1, k.k2, k.k3, k.k4, k.id) as ord
      from chaves k
     order by k.k1, k.k2, k.k3, k.k4, k.id
     limit least(greatest(coalesce(p_limite, 10), 1), 100)
    offset greatest(coalesce(p_deslocamento, 0), 0)
  ),
  resumos as (
    select r.pedido_id, to_jsonb(r) - 'contagem_total' as resumo
      from public.plt_fn_pedidos_kanban(
             null, false,
             coalesce((select array_agg(distinct c.pedido_id)
                         from pagina pg join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = pg.id
                        where c.pedido_id is not null), '{}'),
             100, 0) r
  )
  select c.id, c.tipo, c.pedido_id, c.card_pai_id, c.item_seq, c.item_codigo,
         c.item_descricao, c.indice_unidade, c.total_unidades, c.setor_atual_id,
         c.etapa_atual_id, c.desde, c.executor_atual_id, c.responsavel_id,
         c.delegado_em, c.qualidade_atual, c.concluido_em, c.pausado_em,
         c.liberado_completo_em,
         pe.n as pecas_estoque,
         pg.total as contagem_total,
         coalesce(c.etiquetas, '{}'),
         -- SESSAO-38 (D-167/D-169): o stand-by do pedido no resumo (o relógio do
         -- PCP desconta; a aba Stand-by mostra o motivo, desde quando e quem pôs)
         case when c.tipo = 'pedido' then coalesce(r.resumo, '{}'::jsonb) || jsonb_build_object(
                'standby_desde', c.standby_desde, 'standby_motivo', c.standby_motivo,
                'standby_periodos', c.standby_periodos,
                -- SESSAO-45: quantas das peças do estoque já estão RESERVADAS para este pedido
                'pecas_reservadas', pe.r,
                'standby_por', (select u.nome from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                                  join public.plt_usuarios u on u.id = e.usuario_id
                                 where e.id = c.standby_evento_id))
                -- SESSAO-47: o pedido que a logística devolveu ao PCP e o Tiny ainda não mostrou a situação nova
                || case when c.volta_pcp_em is null then '{}'::jsonb
                        else jsonb_build_object('volta_pcp', plt_privado.fn_volta_pcp_resumo(c.id)) end
                -- SESSAO-48 (frente 2): a peça cancelada na produção — o selo e a janela "O que aconteceu?"
                || case when c.pcp_aviso_em is null then '{}'::jsonb
                        else jsonb_build_object('aviso_cancelada', plt_privado.fn_pcp_aviso_resumo(c.id)) end
                -- SESSAO-51 (bloco A): o pedido entregue em parte que segue vivo — "Entregue em parte (N de M)"
                || case when c.parcial_evento_id is null then '{}'::jsonb
                        else jsonb_build_object('entrega_parcial', jsonb_build_object(
                               'entregues', c.parcial_entregues, 'total', c.parcial_total, 'em', c.parcial_em)) end
                -- SESSAO-51 (bloco B): peça deste pedido devolvida ao PCP — "1 voltou da produção" /
                -- "1 virou reposição de estoque" (a chave só nasce quando há — E-237)
                || case when not exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) v
                                          where v.voltou_pcp_pedido_id = c.pedido_id and v.voltou_pcp_em is not null)
                        then '{}'::jsonb
                        else jsonb_build_object('voltou_producao', plt_privado.fn_voltou_producao_resumo(c.pedido_id)) end
              -- SESSAO-51 (bloco B): a reposição que veio da produção diz de onde veio
              when c.reposicao_origem_card_id is not null then coalesce(r.resumo, '{}'::jsonb) || jsonb_build_object(
                'origem_producao', (select e.dados -> 'origem' from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                                     where e.card_id = c.id and e.tipo = 'card_criado' order by e.id limit 1))
              else r.resumo end,
         c.prioridade
    from pagina pg
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = pg.id
    left join resumos r on r.pedido_id = c.pedido_id
    -- as peças do galpão que atendem o pedido (a mesma conta de
    -- plt_fn_cards_pedido_pcp), só para os cards da página
    -- SESSAO-45 (o PCP "mentindo" sobre o estoque — vídeo do dono, 04/11): a conta
    -- antiga somava TODA peça livre do mesmo SKU a TODO pedido que tinha o item, sem
    -- limite — 5 livres apareciam como "5 no estoque" em cada um dos pedidos, mesmo o
    -- que precisa de 1. Agora, por item: no máximo o que ainda FALTA liberar dele, e
    -- as reservadas para ESTE pedido vêm à parte (r) — a tela diz "reservada(s)" e
    -- "livre(s)", as mesmas palavras do cartão do Estoque.
    cross join lateral (
      select case when c.tipo <> 'pedido' then 0
                  else coalesce(sum(least(nec.falta, nec.reservadas + nec.livres)), 0)::int end as n,
             case when c.tipo <> 'pedido' then 0
                  else coalesce(sum(least(nec.falta, nec.reservadas)), 0)::int end as r
        from (
          select greatest(it.unidades - (select count(*) from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                                          where u.pedido_id = c.pedido_id and u.tipo = 'unidade'
                                            and u.item_codigo = it.codigo), 0)::int as falta,
                 (select count(*)::int
                    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                    join public.plt_setores se on se.id = u.setor_atual_id and se.codigo = 'estoque'
                   where u.tipo = 'unidade' and u.pedido_id is null and u.arquivado_em is null
                     and u.reservada_pedido_id = c.pedido_id and u.item_codigo = it.codigo) as reservadas,
                 (select count(*)::int
                    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                    join public.plt_setores se on se.id = u.setor_atual_id and se.codigo = 'estoque'
                   where u.tipo = 'unidade' and u.pedido_id is null and u.arquivado_em is null
                     and u.reservada_pedido_id is null and u.item_codigo = it.codigo
                     and not plt_privado.fn_eh_personalizado(u.item_descricao)) as livres
            from (select v.codigo, sum(v.unidades)::int as unidades
                    from plt_privado.vw_itens_producao v
                   where c.tipo = 'pedido' and v.pedido_id = c.pedido_id and v.unidades > 0
                     and v.codigo is not null and not plt_privado.fn_eh_personalizado(v.descricao)
                   group by v.codigo) it
        ) nec
    ) pe
   order by pg.ord;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_saida_previa(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card public.plt_cards%rowtype;
  v_p    public.pedidos%rowtype;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_alguma(array['pcp.pedido.ocultar', 'pcp.pedido.cancelar', 'pcp.pedido.remover']) then
    raise exception 'Você não tem a permissão de ocultar do PCP.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if v_card.id is null or v_card.tipo <> 'pedido' then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_p from public.pedidos where id = v_card.pedido_id;
  return jsonb_build_object(
    'card_id',            v_card.id,
    'pedido_id',          v_p.id,
    'numero',             v_p.numero,
    'cliente',            (select c.nome from public.clientes c where c.id = v_p.cliente_id),
    'situacao',           v_p.situacao,
    'cancelado_no_tiny',  plt_privado.fn_situacao_normalizada(v_p.situacao) = 'cancelado',
    'tiny_ligado',        plt_privado.fn_tiny_entrega_desde() is not null,
    'cancelado_plataforma_em', v_card.cancelado_plataforma_em,
    'tiny_estado',        case when v_card.cancelado_plataforma_em is not null
                               then plt_privado.fn_cancelamento_tiny_estado(v_p.id) end,
    'oculto_em',          v_card.removido_pcp_em,
    'entregue',           v_card.entrega_evento_id is not null,
    'arquivado',          v_card.arquivado_em is not null,
    'ocultos_dias',       plt_privado.fn_ocultos_dias(),
    'pecas',              plt_privado.fn_pcp_pecas_do_pedido(v_p.id),
    'ocultar',            plt_privado.fn_pcp_pecas_ocultar(v_card.id),
    'reservas',           (select count(*)::int from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
                            where c.reservada_pedido_id = v_p.id and c.arquivado_em is null));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_todos_pedidos(p_busca text DEFAULT NULL::text, p_antes_numero integer DEFAULT NULL::integer, p_limite integer DEFAULT 20)
 RETURNS TABLE(pedido_id bigint, numero integer, cliente_nome text, data_pedido date, data_prevista date, situacao text, total_unidades integer, unidades_liberadas integer, alterado_apos_liberacao boolean, card_id bigint, situacao_plataforma text, tem_mais boolean, contagem_total integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with cfg as (
    select least(greatest(coalesce(p_limite, 20), 1), 100) as limite,
           nullif(btrim(coalesce(p_busca, '')), '')       as busca
  ),
  pagina as (
    select p.id, p.numero, p.cliente_id, p.data_pedido, plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista, p.situacao,
           c.nome as cliente_nome
      from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p
      left join public.clientes c on c.id = p.cliente_id
      cross join cfg
     where plt_privado.fn_pode('pcp.quadro.ver')
       and (p_antes_numero is null or p.numero < p_antes_numero)
       and (cfg.busca is null
            or p.numero::text like cfg.busca || '%'
            or c.nome ilike '%' || cfg.busca || '%')
     order by p.numero desc
     limit (select limite + 1 from cfg)
  ),
  numerada as (
    select pg.*, row_number() over (order by pg.numero desc) as n from pagina pg
  )
  select nu.id                                   as pedido_id,
         nu.numero,
         coalesce(nu.cliente_nome, '')           as cliente_nome,
         nu.data_pedido,
         nu.data_prevista,
         nu.situacao,
         coalesce(i.total_unidades, 0)           as total_unidades,
         coalesce(u.liberadas, 0)                as unidades_liberadas,
         exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                  where e.card_id = pc.id and e.tipo = 'pedido_atualizado')
                                                 as alterado_apos_liberacao,
         pc.id                                   as card_id,
         case
           when pc.id is null then 'sem_card'
           when pc.devolucao_evento_id is not null then 'devolvido'  -- SESSAO-31 (D-129)
           when pc.entrega_evento_id is not null then 'entregue'
           when pc.arquivado_em is not null then 'arquivado'
           when pc.lancado_rotas_em is not null then 'em_rota'
           when coalesce(i.total_unidades, 0) > 0 and coalesce(u.prontas, 0) >= i.total_unidades then 'aguardo'
           when coalesce(u.liberadas, 0) > 0 then 'producao'
           else 'pcp'
         end                                     as situacao_plataforma,
         (select count(*) from pagina) > (select limite from cfg) as tem_mais,
         case when p_antes_numero is null then (
           select count(*)::int from (
             select 1
               from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p2
               left join public.clientes c2 on c2.id = p2.cliente_id
               cross join cfg
              where cfg.busca is null
                 or p2.numero::text like cfg.busca || '%'
                 or c2.nome ilike '%' || cfg.busca || '%'
              limit 10001) x
         ) end                                   as contagem_total
    from numerada nu
    left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.pedido_id = nu.id and pc.tipo = 'pedido'
    left join lateral (
      -- D-63: o frete não conta como unidade (vw_itens_producao).
      select coalesce(sum(v.unidades), 0)::int as total_unidades
        from plt_privado.vw_itens_producao v
       where v.pedido_id = nu.id
    ) i on true
    left join lateral (
      select count(*) filter (where not plt_privado.fn_eh_frete(cu.item_descricao))::int
               as liberadas,
             count(*) filter (where cu.arquivado_em is null and s.papel_no_fluxo = 'terminal')::int
               as prontas
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
        left join public.plt_setores s on s.id = cu.setor_atual_id
       where cu.pedido_id = nu.id and cu.tipo = 'unidade'
    ) u on true
   where nu.n <= (select limite from cfg)
   order by nu.numero desc;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedido_endereco(p_pedido_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_p      public.pedidos%rowtype;
  v_card   public.plt_cards%rowtype;
  v_pe     public.plt_pedido_enderecos%rowtype;
  v_tiny   jsonb;
  v_fonte  text;
  v_atual  jsonb;
  v_geo    text;
  v_g      public.plt_geocache%rowtype;
  v_motivo text;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('pedidos.endereco.editar') then
    raise exception 'Você não tem a permissão de editar o endereço.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_p from public.pedidos where id = p_pedido_id;
  if v_p.id is null then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
   where pc.pedido_id = v_p.id and pc.tipo = 'pedido'
   order by pc.arquivado_em nulls first, pc.id desc
   limit 1;
  select jsonb_build_object('endereco', t.endereco, 'numero', t.numero, 'complemento', t.complemento,
                            'bairro', t.bairro, 'cidade', t.cidade, 'uf', t.uf, 'cep', t.cep),
         case when t.de_entrega then 'entrega' else 'cadastro' end
    into v_tiny, v_fonte
    from plt_privado.vw_endereco_tiny t where t.pedido_id = v_p.id;
  select * into v_pe from public.plt_pedido_enderecos where pedido_id = v_p.id;
  v_atual := case when v_pe.pedido_id is null then v_tiny
                  else jsonb_build_object('endereco', v_pe.endereco, 'numero', v_pe.numero,
                                          'complemento', v_pe.complemento, 'bairro', v_pe.bairro,
                                          'cidade', v_pe.cidade, 'uf', v_pe.uf, 'cep', v_pe.cep) end;
  v_geo := plt_privado.fn_endereco_geocodificavel(v_atual ->> 'endereco', v_atual ->> 'numero',
             v_atual ->> 'bairro', v_atual ->> 'cidade', v_atual ->> 'uf', v_atual ->> 'cep');
  if v_geo is not null then
    select * into v_g from public.plt_geocache where chave = md5(lower(v_geo));
  end if;
  v_motivo := case
                when v_card.id is null
                  then 'Este pedido ainda não tem card na plataforma — o endereço dele só muda pelo Tiny.'
                when v_card.entrega_evento_id is not null and not plt_privado.fn_pode('pedidos.endereco.editar_entregue')
                  then 'O pedido já foi entregue — só um administrador muda o endereço.'
              end;
  return jsonb_build_object(
    'pedido_id', v_p.id, 'numero', v_p.numero, 'situacao', v_p.situacao, 'card_id', v_card.id,
    'entregue', v_card.entrega_evento_id is not null,
    'pode_editar', v_motivo is null, 'motivo', v_motivo,
    'fonte', case when v_pe.pedido_id is not null then 'plataforma' else v_fonte end,
    'atual', v_atual,
    'tiny', v_tiny || jsonb_build_object('fonte', v_fonte),
    'plataforma', case when v_pe.pedido_id is null then null else jsonb_build_object(
                    'em', v_pe.definido_em,
                    'por', (select u.nome from public.plt_usuarios u where u.id = v_pe.definido_por),
                    'escolha', v_pe.escolha, 'tiny_confirmado_em', v_pe.tiny_confirmado_em,
                    'original', v_pe.tiny_original) end,
    'geo', jsonb_build_object(
             'chave', case when v_geo is null then null else md5(lower(v_geo)) end,
             'endereco_geocodificavel', v_geo,
             'latitude', v_g.latitude, 'longitude', v_g.longitude,
             'resolvido', v_g.resolvido, 'manual', coalesce(v_g.fonte = 'manual', false)),
    -- "Salvar na plataforma e no Tiny": desligado esta noite, sempre com o porquê
    'tiny_salvar', jsonb_build_object('pode', false, 'motivo', plt_privado.fn_endereco_tiny_motivo(v_p.situacao)),
    'tiny_restaurar', jsonb_build_object('pode', false, 'motivo',
                        case when v_pe.pedido_id is not null and v_pe.tiny_confirmado_em is null
                             then 'O Tiny já está com o endereço original — só a plataforma volta.'
                             else plt_privado.fn_endereco_tiny_motivo(v_p.situacao) end));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedido_producao(p_pedido_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card_pedido bigint;
  v_ids         bigint[];
  v_resultado   jsonb;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_alguma(array['pedidos.todos.ver', 'pcp.quadro.ver', 'logistica.expedicao.ver', 'rotas.entregas.ver', 'rotas.programacao.ver']) then
    raise exception 'Você não tem a permissão de ver todos os pedidos.'
      using errcode = 'insufficient_privilege';
  end if;

  select c.id into v_card_pedido from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.pedido_id = p_pedido_id and c.tipo = 'pedido';
  -- As peças do pedido — também as que o cancelamento deixou sem dono (card_pai).
  select coalesce(array_agg(c.id order by c.item_seq, c.indice_unidade, c.id), '{}')
    into v_ids
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
   where c.tipo = 'unidade'
     and (c.pedido_id = p_pedido_id or (v_card_pedido is not null and c.card_pai_id = v_card_pedido));

  with execucoes as (
    select x.card_id, x.iniciou_em, x.finalizou_em, x.em_andamento,
           extract(epoch from coalesce(x.duracao, interval '0'))::bigint     as segundos,
           extract(epoch from coalesce(x.pausa_total, interval '0'))::bigint as pausa_segundos,
           s.nome as setor, e.nome as etapa,
           coalesce(ui.nome, uf.nome) as pessoa,
           -- SESSAO-36: a foto de quem trabalhou (D-146)
           coalesce(ui.foto_caminho, uf.foto_caminho) as foto,
           coalesce(x.usuario_inicio_id, x.usuario_fim_id) as pessoa_id
      from public.plt_vw_execucoes x
      left join public.plt_setores s on s.id = x.setor_id
      left join public.plt_etapas  e on e.id = x.etapa_id
      left join public.plt_usuarios ui on ui.id = x.usuario_inicio_id
      left join public.plt_usuarios uf on uf.id = x.usuario_fim_id
     where x.card_id = any(v_ids)
  ),
  saidas as (
    select distinct on (ev.card_id) ev.card_id, ev.dados ->> 'motivo' as motivo
      from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ev
     where ev.card_id = any(v_ids) and ev.tipo = 'card_arquivado'
     order by ev.card_id, ev.id desc
  ),
  pecas as (
    select c.id, c.item_seq, c.item_codigo, c.item_descricao, c.indice_unidade, c.total_unidades,
           c.concluido_em, c.arquivado_em, c.qualidade_atual, c.pedido_id is null as perdeu_pedido,
           s.nome as setor, s.papel_no_fluxo, e.nome as etapa, c.desde, sa.motivo as motivo_saida,
           coalesce((select jsonb_agg(jsonb_build_object(
                       'setor', x.setor, 'etapa', x.etapa, 'pessoa', x.pessoa, 'foto', x.foto,
                       'iniciou_em', x.iniciou_em, 'finalizou_em', x.finalizou_em,
                       'em_andamento', x.em_andamento, 'segundos', x.segundos,
                       'pausa_segundos', x.pausa_segundos) order by x.iniciou_em)
                       from execucoes x where x.card_id = c.id), '[]'::jsonb) as execucoes,
           coalesce((select sum(x.segundos) from execucoes x where x.card_id = c.id), 0)::bigint as segundos
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      left join public.plt_setores s on s.id = c.setor_atual_id
      left join public.plt_etapas  e on e.id = c.etapa_atual_id
      left join saidas sa on sa.card_id = c.id
     where c.id = any(v_ids)
  )
  select jsonb_build_object(
    'pecas', coalesce((select jsonb_agg(jsonb_build_object(
                'card_id', p.id, 'item_seq', p.item_seq, 'codigo', p.item_codigo,
                'descricao', p.item_descricao, 'indice', p.indice_unidade, 'total', p.total_unidades,
                'setor', p.setor, 'etapa', p.etapa, 'no_fim_de_linha', p.papel_no_fluxo = 'terminal',
                'desde', p.desde, 'concluido_em', p.concluido_em, 'arquivado_em', p.arquivado_em,
                'motivo_saida', p.motivo_saida, 'qualidade', p.qualidade_atual,
                'perdeu_pedido', p.perdeu_pedido, 'segundos', p.segundos, 'execucoes', p.execucoes)
              order by p.item_seq, p.indice_unidade, p.id) from pecas p), '[]'::jsonb),
    'pessoas', coalesce((select jsonb_agg(jsonb_build_object('nome', t.pessoa, 'foto', t.foto,
                                                             'segundos', t.segundos,
                                                             'execucoes', t.execucoes)
                                          order by t.segundos desc)
                           from (select x.pessoa, max(x.foto) as foto,
                                        sum(x.segundos)::bigint as segundos, count(*)::int as execucoes
                                   from execucoes x where x.pessoa is not null group by x.pessoa) t), '[]'::jsonb),
    'segundos', coalesce((select sum(x.segundos) from execucoes x), 0)::bigint
  ) into v_resultado;
  return v_resultado;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedido_unidades(p_pedido_id bigint)
 RETURNS TABLE(card_id bigint, item_seq integer, item_codigo text, item_descricao text, indice_unidade integer, total_unidades integer, setor_id bigint, setor_nome text, setor_terminal boolean, etapa_nome text, desde timestamp with time zone, concluido_em timestamp with time zone, qualidade_atual text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select cu.id            as card_id,
         cu.item_seq,
         cu.item_codigo,
         cu.item_descricao,
         cu.indice_unidade,
         cu.total_unidades,
         s.id             as setor_id,
         s.nome           as setor_nome,
         (s.papel_no_fluxo = 'terminal') as setor_terminal,
         e.nome           as etapa_nome,
         cu.desde,
         cu.concluido_em,
         cu.qualidade_atual
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
    left join public.plt_setores s on s.id = cu.setor_atual_id
    left join public.plt_etapas  e on e.id = cu.etapa_atual_id
   where plt_privado.fn_pode_alguma(array['pedidos.todos.ver', 'pcp.quadro.ver', 'logistica.expedicao.ver', 'rotas.entregas.ver', 'rotas.programacao.ver'])
     and cu.pedido_id = p_pedido_id
     and cu.tipo = 'unidade'
     and cu.arquivado_em is null
   order by cu.item_seq, cu.indice_unidade;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedidos_aguardo(p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, data_prevista date, situacao text, total_unidades integer, unidades_liberadas integer, unidades_prontas integer, completo boolean, alterado_apos_liberacao boolean, primeira_pronta_em timestamp with time zone, completo_em timestamp with time zone, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with prontas as materialized (
    select a.card_pedido_id,
           count(*)::int       as prontas,
           min(u.concluido_em) as primeira,
           max(u.concluido_em) as ultima,
           false               as sem_producao
      from plt_privado.fn_unidades_em_aguardo() a
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u on u.id = a.unidade_id
     group by a.card_pedido_id
    union all
    -- D-63: pedido sem nada a produzir (só frete) — completo desde que nasceu.
    select s.card_pedido_id, 0, null::timestamptz, s.desde, true
      from plt_privado.fn_pedidos_sem_producao() s
  ),
  linhas as (
    select pc.id                          as card_id,
           p.id                           as pedido_id,
           p.numero,
           coalesce(c.nome, '')           as cliente_nome,
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           p.situacao,
           coalesce(i.total_unidades, 0)  as total_unidades,
           coalesce(l.liberadas, 0)       as unidades_liberadas,
           pr.prontas                     as unidades_prontas,
           ((coalesce(i.total_unidades, 0) > 0 or pr.sem_producao)
            and pr.prontas >= coalesce(i.total_unidades, 0) - coalesce(ja.entregues, 0)) as completo,
           exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                    where e.card_id = pc.id and e.tipo = 'pedido_atualizado')
                                          as alterado_apos_liberacao,
           pr.primeira                    as primeira_pronta_em,
           pr.ultima                      as ultima_pronta
      from prontas pr
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pr.card_pedido_id
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join lateral (
        select coalesce(sum(v.unidades), 0)::int as total_unidades
          from plt_privado.vw_itens_producao v where v.pedido_id = p.id
      ) i on true
      left join lateral (
        select count(*)::int as liberadas
          from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
         where cu.pedido_id = p.id and cu.tipo = 'unidade' and cu.arquivado_em is null
      ) l on true
      -- SESSAO-31 (D-130): na reentrega, o que já foi entregue não falta.
      left join lateral (
        select plt_privado.fn_unidades_ja_entregues(p.id) as entregues
      ) ja on true
     where plt_privado.fn_pode('logistica.expedicao.ver')
       and (p_busca is null or btrim(p_busca) = ''
            or p.numero::text like btrim(p_busca) || '%'
            or c.nome ilike '%' || btrim(p_busca) || '%')
  )
  select l.card_id, l.pedido_id, l.numero, l.cliente_nome, l.data_prevista, l.situacao,
         l.total_unidades, l.unidades_liberadas, l.unidades_prontas, l.completo,
         l.alterado_apos_liberacao, l.primeira_pronta_em,
         case when l.completo then l.ultima_pronta end as completo_em,
         count(*) over ()                              as contagem_total
    from linhas l
   order by l.completo desc, l.data_prevista asc nulls last, l.numero
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedidos_cancelados(p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_depois_em timestamp with time zone DEFAULT NULL::timestamp with time zone, p_depois_id bigint DEFAULT NULL::bigint)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, data_pedido date, situacao text, cancelado_no_tiny boolean, cancelado_em timestamp with time zone, removido_em timestamp with time zone, removido_motivo text, removido_texto text, removido_por text, saiu_em timestamp with time zone, total_unidades integer, em_producao integer, prontas integer, no_estoque integer, esperando_decisao integer, pode_devolver boolean, tem_mais boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_lim    integer     := least(greatest(coalesce(p_limite, 20), 1), 100);
  v_ate    timestamptz := coalesce(p_depois_em, 'infinity'::timestamptz);
  v_id     bigint      := coalesce(p_depois_id, 9223372036854775807);
  v_teto   constant integer := 150;  -- com filtro: quantas linhas cada metade lê antes do caminho do filtro raro
  v_txt    text        := nullif(btrim(coalesce(p_busca, '')), '');
  v_ativo  boolean;
  v_num    text;
  v_nome   text;
  v_numb   bigint;
  v_cabe   boolean;                  -- o nome com 3 letras ou mais: tem o caminho dos trigramas se for raro
  v_raro   boolean := false;         -- vai pelos candidatos do filtro (o nº sempre; o nome raro)
  v_lidas  integer;
  v_ped    bigint;
  r        record;
  v_r_ids  bigint[] := '{}';
  v_r_ch   timestamptz[] := '{}';
  v_c_ids  bigint[] := '{}';
  v_c_ch   timestamptz[] := '{}';
  v_ids    bigint[] := '{}';
  v_chaves timestamptz[] := '{}';
  v_cand   bigint[] := '{}';
begin
  -- como a de antes: sem acesso, lista vazia (a régua de liberar)
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('pedidos.cancelados.ver') then
    return;
  end if;
  -- o mesmo filtro dos quadros (D-187): o nº do pedido que começa com o texto,
  -- ou o nome do cliente que o contém (sem acento)
  select f.ativo, f.numero, f.nome into v_ativo, v_num, v_nome from plt_privado.fn_filtro_do_quadro(p_busca) f;
  v_ativo := coalesce(v_ativo, false);
  v_numb  := case when v_num ~ '^[1-9][0-9]{0,8}$' then v_num::bigint end;
  -- nº com mais de 9 dígitos: nenhum pedido tem
  if v_num is not null and v_numb is null then
    return;
  end if;
  -- o nº vai sempre direto aos candidatos (o índice do número); o nome com 3
  -- letras ou mais tenta antes a lista na ordem (o nome comum enche logo)
  v_raro  := v_numb is not null;
  v_cabe  := v_ativo and v_num is null and length(coalesce(v_txt, '')) >= 3;

  -- 1 · os removidos do PCP, na ordem da remoção, até encher a página
  if not v_raro then
    v_lidas := 0;
    for r in select pc.id, pc.removido_pcp_em as chave, pc.pedido_id as ped
               from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
              where pc.removido_pcp_em is not null
                and (pc.removido_pcp_em, pc.id) < (v_ate, v_id)
                and pc.tipo = 'pedido' and pc.arquivado_em is null
              order by pc.removido_pcp_em desc, pc.id desc
    loop
      v_lidas := v_lidas + 1;
      if v_cabe and v_lidas > v_teto then
        v_raro := true;
        exit;
      end if;
      continue when v_ativo and not plt_privado.fn_pedido_bate_filtro(r.ped, v_num, v_nome);
      v_r_ids := v_r_ids || r.id;
      v_r_ch  := v_r_ch || r.chave;
      exit when cardinality(v_r_ids) > v_lim;
    end loop;
  end if;

  -- 1 · os cancelados no Tiny (e não removidos), pelo fato pedido_cancelado, do
  -- mais novo para trás — vale o último fato do card (o pedido pode ter voltado
  -- no Tiny e sido cancelado de novo)
  if not v_raro then
    v_lidas := 0;
    for r in select e.id as ev, e.card_id as id, e.ocorrido_em as chave
               from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
              where e.tipo = 'pedido_cancelado'
                and e.ocorrido_em <= v_ate
                and (e.ocorrido_em < v_ate or e.card_id < v_id)
              order by e.ocorrido_em desc, e.card_id desc
    loop
      v_lidas := v_lidas + 1;
      if v_cabe and v_lidas > v_teto then
        v_raro := true;
        exit;
      end if;
      v_ped := null;
      select pc.pedido_id into v_ped
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
        join public.pedidos p on p.id = pc.pedido_id
       where pc.id = r.id and pc.tipo = 'pedido' and pc.arquivado_em is null and pc.removido_pcp_em is null
         and plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado';
      continue when v_ped is null;
      continue when exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e2
                             where e2.card_id = r.id and e2.tipo = 'pedido_cancelado'
                               and (e2.ocorrido_em, e2.id) > (r.chave, r.ev));
      continue when v_ativo and not plt_privado.fn_pedido_bate_filtro(v_ped, v_num, v_nome);
      v_c_ids := v_c_ids || r.id;
      v_c_ch  := v_c_ch || r.chave;
      exit when cardinality(v_c_ids) > v_lim;
    end loop;
  end if;

  if not v_raro then
    select coalesce(array_agg(j.id order by j.chave desc, j.id desc), '{}'),
           coalesce(array_agg(j.chave order by j.chave desc, j.id desc), '{}')
      into v_ids, v_chaves
      from (select u.id, u.chave
              from unnest(v_r_ids || v_c_ids, v_r_ch || v_c_ch) as u(id, chave)
             order by u.chave desc, u.id desc
             limit v_lim + 1) j;
  else
    -- 2 · filtro raro: os candidatos vêm do filtro — o nº pelas faixas do índice
    -- do número [x·10^k, (x+1)·10^k); o nome pelos trigramas do nome do cliente
    -- (conferido também sem acento) — e cada um ganha a sua "saída do PCP".
    -- Primeiro os pedidos candidatos (uma lista), depois os cards deles pela
    -- chave (= any): o planejador não sabe quantos números as faixas trazem e,
    -- numa consulta só, juntava TODOS os cards de pedido (ensaio ×100: 1,1 a 4 s)
    if v_numb is not null and length(v_num) >= 4 then
      -- 4 dígitos ou mais: poucos números começam com ele — todos os das faixas
      select coalesce(array_agg(p1.id), '{}') into v_cand
        from generate_series(0, greatest(0, 10 - length(v_num))) as g(e)
        join public.pedidos p1
          on p1.numero >= v_numb * (10::bigint ^ g.e)::bigint
         and p1.numero <  (v_numb + 1) * (10::bigint ^ g.e)::bigint;
    elsif v_numb is not null then
      -- 2–3 dígitos: muitos números — só os cancelados das faixas (o índice
      -- parcial dos cancelados por número) e os removidos do PCP (poucos)
      select coalesce(array_agg(x.id), '{}') into v_cand
        from (select p1.id
                from generate_series(0, greatest(0, 10 - length(v_num))) as g(e)
                join public.pedidos p1
                  on p1.numero >= v_numb * (10::bigint ^ g.e)::bigint
                 and p1.numero <  (v_numb + 1) * (10::bigint ^ g.e)::bigint
                 and plt_privado.fn_situacao_normalizada(p1.situacao) = 'cancelado'
              union
              select pc.pedido_id
                from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
                join public.pedidos p3 on p3.id = pc.pedido_id
               where pc.removido_pcp_em is not null and pc.tipo = 'pedido' and pc.arquivado_em is null
                 and p3.numero::text like v_num || '%') x;
    else
      -- o nome: os trigramas do nome do cliente, conferido também sem acento
      select coalesce(array_agg(p2.id), '{}') into v_cand
        from public.clientes c2
        join public.pedidos p2 on p2.cliente_id = c2.id
       where c2.nome ilike '%' || v_txt || '%'
         and plt_privado.fn_nome_comparavel(c2.nome) like '%' || v_nome || '%';
    end if;
    select coalesce(array_agg(x.id order by x.chave desc, x.id desc), '{}'),
           coalesce(array_agg(x.chave order by x.chave desc, x.id desc), '{}')
      into v_ids, v_chaves
      from (
        select k.id, k.chave
          from (
            select pc.id,
                   case when pc.removido_pcp_em is not null then pc.removido_pcp_em
                        when plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado'
                          then (select max(e.ocorrido_em) from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                                 where e.card_id = pc.id and e.tipo = 'pedido_cancelado') end as chave
              from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
              join public.pedidos p on p.id = pc.pedido_id
             where pc.pedido_id = any (v_cand) and pc.tipo = 'pedido' and pc.arquivado_em is null
          ) k
         where k.chave is not null and (k.chave, k.id) < (v_ate, v_id)
         order by k.chave desc, k.id desc
         limit v_lim + 1) x;
  end if;

  -- 3 · o que cada linha mostra (só as da página)
  return query
  select pc.id                                                          as card_id,
         p.id                                                           as pedido_id,
         p.numero                                                       as numero,
         coalesce(cl.nome, '')                                          as cliente_nome,
         p.data_pedido                                                  as data_pedido,
         p.situacao                                                     as situacao,
         plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado'  as cancelado_no_tiny,
         case when plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado'
              then canc.em end                                          as cancelado_em,
         pc.removido_pcp_em                                             as removido_em,
         pc.removido_pcp_motivo                                         as removido_motivo,
         pc.removido_pcp_texto                                          as removido_texto,
         ur.nome                                                        as removido_por,
         pg.chave                                                       as saiu_em,
         coalesce(i.total, 0)                                           as total_unidades,
         coalesce(u.em_producao, 0)                                     as em_producao,
         coalesce(u.prontas, 0)                                         as prontas,
         coalesce(d.no_estoque, 0)                                      as no_estoque,
         coalesce(u.esperando, 0)                                       as esperando_decisao,
         -- "Devolver ao PCP" só quando ele volta de verdade: removido, e o Tiny
         -- não o mantém fora (cancelado, faturado, entregue… — D-132)
         pc.removido_pcp_em is not null
           and not plt_privado.fn_fora_do_pcp(p.situacao, pc.volta_pcp_em, null, pc.pedido_id in (select xexc.pedido_id from public.plt_pedidos_excluidos_tiny xexc), pc.cancelado_plataforma_em) as pode_devolver,
         cardinality(v_ids) > v_lim                                     as tem_mais
    from unnest(v_ids, v_chaves) with ordinality as pg(id, chave, ord)
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pg.id
    join public.pedidos p on p.id = pc.pedido_id
    left join public.clientes cl on cl.id = p.cliente_id
    left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) er on er.id = pc.removido_pcp_evento_id
    left join public.plt_usuarios ur on ur.id = er.usuario_id
    left join lateral (
      select max(e.ocorrido_em) as em
        from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
       where e.card_id = pc.id and e.tipo = 'pedido_cancelado'
    ) canc on true
    left join lateral (
      -- D-63: frete não conta.
      select coalesce(sum(v.unidades), 0)::int as total
        from plt_privado.vw_itens_producao v where v.pedido_id = p.id
    ) i on true
    left join lateral (
      -- peças que ainda carregam o pedido: na produção ou num fim de linha; e as
      -- que esperam a logística decidir o destino (pedido cancelado no Tiny)
      select count(*) filter (where s.papel_no_fluxo <> 'terminal')::int as em_producao,
             count(*) filter (where s.papel_no_fluxo = 'terminal')::int  as prontas,
             count(*) filter (where cu.destino_pendente_em is not null)::int as esperando
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
        left join public.plt_setores s on s.id = cu.setor_atual_id
       where cu.pedido_id = p.id and cu.tipo = 'unidade' and cu.arquivado_em is null
    ) u on true
    left join lateral (
      -- peças que perderam o pedido e ficaram sem dono NO ESTOQUE (SESSAO-48: a
      -- peça com a fabricação cancelada perde o pedido e não está no estoque)
      select count(*)::int as no_estoque
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
        join public.plt_setores se on se.id = cu.setor_atual_id and se.codigo = 'estoque'
       where cu.card_pai_id = pc.id and cu.tipo = 'unidade'
         and cu.pedido_id is null and cu.arquivado_em is null and cu.cancelada_em is null
    ) d on true
   where pg.ord <= v_lim
   order by pg.ord;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedidos_kanban(p_busca text DEFAULT NULL::text, p_somente_sem_card boolean DEFAULT false, p_ids bigint[] DEFAULT NULL::bigint[], p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(pedido_id bigint, numero integer, cliente_nome text, data_pedido date, data_prevista date, situacao text, total_itens integer, total_unidades integer, tem_card boolean, unidades_liberadas integer, alterado_apos_liberacao boolean, entrou_pcp_em timestamp with time zone, liberado_completo_em timestamp with time zone, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p.id                                as pedido_id,
         p.numero,
         coalesce(c.nome, '')                as cliente_nome,
         p.data_pedido,
         plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
         p.situacao,
         coalesce(i.total_itens, 0)          as total_itens,
         coalesce(i.total_unidades, 0)       as total_unidades,
         (pc.id is not null)                 as tem_card,
         coalesce(u.liberadas, 0)            as unidades_liberadas,
         -- SESSAO-09: o Tiny mudou o pedido DEPOIS de unidades irem à produção.
         exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                  where e.card_id = pc.id and e.tipo = 'pedido_atualizado')
                                             as alterado_apos_liberacao,
         -- SESSAO-22 (D-48): o tempo em PCP é do pedido — entrada → liberação completa.
         ev.entrou_pcp_em,
         pc.liberado_completo_em,
         count(*) over ()                    as contagem_total
    from public.pedidos p
    left join public.clientes c on c.id = p.cliente_id
    left join lateral (
      -- D-63: o frete não conta como unidade (vw_itens_producao).
      select count(*)::int as total_itens,
             coalesce(sum(v.unidades), 0)::int as total_unidades
        from plt_privado.vw_itens_producao v
       where v.pedido_id = p.id
    ) i on true
    left join lateral (
      -- D-63: card de frete nascido antes da regra não conta como liberado.
      select count(*)::int as liberadas
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
       where cu.pedido_id = p.id and cu.tipo = 'unidade'
         and not plt_privado.fn_eh_frete(cu.item_descricao)  -- SESSAO-44: o frete é do próprio card
    ) u on true
    left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.pedido_id = p.id and pc.tipo = 'pedido'
    left join lateral (
      select min(e.ocorrido_em) as entrou_pcp_em
        from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
       where e.card_id = pc.id and e.tipo = 'card_criado'
    ) ev on true
   where plt_privado.fn_usuario_atual() is not null
     and (p_ids is null or p.id = any (p_ids))
     and (not coalesce(p_somente_sem_card, false) or pc.id is null)
     and (p_busca is null or btrim(p_busca) = ''
          or p.numero::text like btrim(p_busca) || '%'
          or c.nome ilike '%' || btrim(p_busca) || '%')
   order by p.data_pedido desc nulls last, p.numero desc
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedidos_lista(p_busca text DEFAULT NULL::text, p_antes_numero integer DEFAULT NULL::integer, p_limite integer DEFAULT 20, p_cancelados boolean DEFAULT false)
 RETURNS TABLE(pedido_id bigint, numero integer, cliente_nome text, data_pedido date, data_prevista date, situacao text, total_pedido numeric, vendedor text, marcadores text[], total_unidades integer, unidades_liberadas integer, unidades_prontas integer, card_id bigint, situacao_plataforma text, entregue_em timestamp with time zone, entregue_por text, entregue_fonte text, entregue_tiny text, cancelado_em timestamp with time zone, tem_mais boolean, contagem_total integer, programacao_data date, caminhao_nome text, rota integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_lim   integer := least(greatest(coalesce(p_limite, 20), 1), 100);
  v_busca text    := nullif(btrim(coalesce(p_busca, '')), '');
  v_canc  boolean := coalesce(p_cancelados, false);
  -- só dígitos, sem zero na frente: o "número que começa com" vira faixas
  v_num   bigint  := case when nullif(btrim(coalesce(p_busca, '')), '') ~ '^[1-9][0-9]{0,8}$'
                          then btrim(p_busca)::bigint end;
  v_ids   bigint[];
  v_total integer;
  v_teto  bigint;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('pedidos.todos.ver') then
    return;  -- como antes: sem acesso, lista vazia
  end if;

  -- 1 · a página (limite + 1, para saber se tem mais), por um caminho por caso
  if v_busca is null and not v_canc then
    select coalesce(array_agg(x.id order by x.numero desc), '{}') into v_ids from (
      select p.id, p.numero from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p
       where (p_antes_numero is null or p.numero < p_antes_numero)
       order by p.numero desc limit v_lim + 1) x;
  elsif v_busca is null then
    select coalesce(array_agg(x.id order by x.numero desc), '{}') into v_ids from (
      select p.id, p.numero from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p
       where plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado'
         and (p_antes_numero is null or p.numero < p_antes_numero)
       order by p.numero desc limit v_lim + 1) x;
  else
    -- 1ª tentativa: só os 5.000 números mais recentes, do jeito de sempre (o
    -- filtro com OU, parando na página cheia) — termo COMUM acha a página aí e
    -- para cedo. Achou a página inteira (limite + 1) → é exatamente a de antes:
    -- qualquer outro pedido que case tem número menor que todos da janela.
    v_teto := coalesce(p_antes_numero, (select max(pm.numero) from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) pm) + 1);
    select coalesce(array_agg(x.id order by x.numero desc), '{}') into v_ids from (
      select p.id, p.numero
        from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p
        left join public.clientes c on c.id = p.cliente_id
       where p.numero >= v_teto - 5000
         and p.numero < v_teto
         and (p.numero::text like v_busca || '%'
              or c.nome ilike '%' || v_busca || '%'
              or p.vendedor ilike '%' || v_busca || '%')
         and (not v_canc or plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado')
       order by p.numero desc limit v_lim + 1) x;
  end if;
  -- termo RARO (a janela não encheu a página): os caminhos que os índices usam
  if v_busca is not null and cardinality(v_ids) <= v_lim then
    select coalesce(array_agg(x.id order by x.numero desc), '{}') into v_ids from (
      select p.id, p.numero
        from (-- o número que começa com o texto: só dígitos (sem zero na frente) viram
              -- faixas [x·10^k, (x+1)·10^k) — o índice do número anda em cada uma
              select p1.id
                from generate_series(0, greatest(0, 10 - length(v_busca))) as k(e)
                join (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p1
                  on p1.numero >= v_num * (10::bigint ^ k.e)::bigint
                 and p1.numero <  (v_num + 1) * (10::bigint ^ k.e)::bigint
               where v_num is not null
              union
              select p2.id from public.clientes c2 join (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p2 on p2.cliente_id = c2.id
               where c2.nome ilike '%' || v_busca || '%'
              union
              select p3.id from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p3 where p3.vendedor ilike '%' || v_busca || '%') alvo
        join (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p on p.id = alvo.id
       where (not v_canc or plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado')
         and (p_antes_numero is null or p.numero < p_antes_numero)
       order by p.numero desc limit v_lim + 1) x;
  end if;

  -- 2 · o total, só na 1ª página (até 10.001), pelo mesmo caminho
  if p_antes_numero is null then
    if v_busca is null and not v_canc then
      select count(*)::int into v_total from (select 1 from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p limit 10001) x;
    elsif v_busca is null then
      select count(*)::int into v_total from (
        select 1 from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p
         where plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado' limit 10001) x;
    else
      select count(*)::int into v_total from (
        select 1
          from (select p1.id
                  from generate_series(0, greatest(0, 10 - length(v_busca))) as k(e)
                  join (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p1
                    on p1.numero >= v_num * (10::bigint ^ k.e)::bigint
                   and p1.numero <  (v_num + 1) * (10::bigint ^ k.e)::bigint
                 where v_num is not null
                union
                select p2.id from public.clientes c2 join (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p2 on p2.cliente_id = c2.id
                 where c2.nome ilike '%' || v_busca || '%'
                union
                select p3.id from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p3 where p3.vendedor ilike '%' || v_busca || '%') alvo
          join (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p on p.id = alvo.id
         where (not v_canc or plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado')
         limit 10001) x;
    end if;
  end if;

  -- 3 · o que cada linha mostra — a projeção de sempre, sobre a página achada
  return query
  with pagina as (
    select p.id, p.numero, p.cliente_id, p.data_pedido, plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista, p.situacao,
           p.total_pedido, p.vendedor, p.marcadores, nullif(p.raw ->> 'data_entrega', '') as entregue_tiny,
           c.nome as cliente_nome
      from unnest(v_ids) with ordinality as u(id, ord)
      join (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p on p.id = u.id
      left join public.clientes c on c.id = p.cliente_id
     order by u.ord
  ),
  numerada as (
    select pg.*, row_number() over (order by pg.numero desc) as n from pagina pg
  )
  select nu.id                                   as pedido_id,
         nu.numero,
         coalesce(nu.cliente_nome, '')           as cliente_nome,
         nu.data_pedido,
         nu.data_prevista,
         nu.situacao,
         nu.total_pedido,
         nullif(btrim(coalesce(nu.vendedor, '')), '') as vendedor,
         coalesce(nu.marcadores, '{}')           as marcadores,
         coalesce(i.total_unidades, 0)           as total_unidades,
         coalesce(u.liberadas, 0)                as unidades_liberadas,
         coalesce(u.prontas, 0)                  as unidades_prontas,
         pc.id                                   as card_id,
         case
           when plt_privado.fn_situacao_normalizada(nu.situacao) = 'cancelado' then 'cancelado'
           -- SESSAO-50: cancelado pela plataforma (o Tiny confirma depois)
           when pc.cancelado_plataforma_em is not null then 'cancelado'
           when pc.id is null then 'sem_card'
           when pc.devolucao_evento_id is not null then 'devolvido'
           when pc.entrega_evento_id is not null then 'entregue'
           when pc.arquivado_em is not null then 'arquivado'
           -- SESSAO-38 (↪️ D-156): o PROGRAMADO também está "Em rota" (lançado ou não)
           when pc.lancado_rotas_em is not null or pr.card_id is not null then 'em_rota'
           -- ↪️ SESSAO-48 (frente 2): o PCP tirou o pedido da linha de produção — vale antes de
           -- "aguardando"/"em produção": as peças que seguem não desfazem a remoção
           -- ↪️ SESSAO-51: o "Limpar da produção" da entrega parcial usa a mesma marca (o
           -- motivo 'entrega_parcial') — o pedido segue com o estado de verdade (pronto, em rota…)
           when pc.removido_pcp_em is not null and pc.removido_pcp_motivo is distinct from 'entrega_parcial' then 'removido_pcp'
           when coalesce(i.total_unidades, 0) > 0 and coalesce(u.prontas, 0) >= i.total_unidades then 'aguardo'
           when coalesce(u.liberadas, 0) > 0 then 'producao'
           -- D-132: o Tiny já levou adiante e nada foi liberado — segue o Tiny.
           -- ↪️ SESSAO-47: … a não ser que a logística o tenha devolvido ao PCP
           when plt_privado.fn_fora_do_pcp(nu.situacao, pc.volta_pcp_em, pc.removido_pcp_em, pc.pedido_id in (select xexc.pedido_id from public.plt_pedidos_excluidos_tiny xexc), pc.cancelado_plataforma_em) then 'tiny'
           else 'pcp'
         end                                     as situacao_plataforma,
         -- SESSAO-47: o dia REAL da entrega (a projeção do card)
         -- SESSAO-51: a entrega PARCIAL também aparece — a fechada e a que deixou o resto
         -- em produção (o pedido segue vivo; a fonte diz 'parcial')
         coalesce(pc.entrega_em, case when pc.entrega_evento_id is null then pc.parcial_em end) as entregue_em,
         coalesce(ue.nome, uep.nome)             as entregue_por,
         case when ent.id is null then case when entp.id is not null then 'parcial' end
              when coalesce((ent.dados ->> 'parcial')::boolean, false) then 'parcial'
              else coalesce(ent.dados ->> 'fonte', case when ent.usuario_id is null then 'tiny' else 'plataforma' end)
         end                                     as entregue_fonte,
         nu.entregue_tiny,
         coalesce(canc.ocorrido_em, pc.cancelado_plataforma_em) as cancelado_em,
         (select count(*) from pagina) > v_lim       as tem_mais,
         v_total                                 as contagem_total,
         pr.data_entrega                         as programacao_data,
         cam.nome                                as caminhao_nome,
         pr.rota::int                            as rota
    from numerada nu
    left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.pedido_id = nu.id and pc.tipo = 'pedido'
    left join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.card_id = pc.id
    left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
    left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ent on ent.id = pc.entrega_evento_id
    left join public.plt_usuarios ue on ue.id = ent.usuario_id
    left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) entp on entp.id = pc.parcial_evento_id and pc.entrega_evento_id is null
    left join public.plt_usuarios uep on uep.id = entp.usuario_id
    left join lateral (
      select min(e.ocorrido_em) as ocorrido_em
        from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
       where pc.id is not null and e.card_id = pc.id and e.tipo = 'pedido_cancelado'
    ) canc on true
    left join lateral (
      -- D-63: o frete não conta como unidade.
      select coalesce(sum(v.unidades), 0)::int as total_unidades
        from plt_privado.vw_itens_producao v
       where v.pedido_id = nu.id
    ) i on true
    left join lateral (
      select count(*)::int as liberadas,
             count(*) filter (where cu.concluido_em is not null)::int as prontas
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
       where cu.tipo = 'unidade'
         and (cu.pedido_id = nu.id or (pc.id is not null and cu.card_pai_id = pc.id))
         and cu.cancelada_em is null   -- SESSAO-48: a peça cancelada perdeu o pedido (a vaga voltou)
    ) u on true
   where nu.n <= v_lim
   order by nu.numero desc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedidos_pagina(p_busca text DEFAULT NULL::text, p_antes_numero integer DEFAULT NULL::integer, p_limite integer DEFAULT 20, p_cancelados boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- a hora do registro por subconsulta (chave primária a chave primária): o plano não
  -- depende de quantas linhas o banco acha que a lista devolve
  select coalesce(jsonb_agg(
           to_jsonb(l) || jsonb_build_object('entrega_registrada_em',
             (select ev.registrado_em
                from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
                join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ev on ev.id = coalesce(pc.entrega_evento_id, pc.parcial_evento_id)
               where pc.id = l.card_id))
           order by l.numero desc), '[]'::jsonb)
    from public.plt_fn_pedidos_lista(p_busca, p_antes_numero, p_limite, p_cancelados) l;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_produtos_reservados(p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(card_id bigint, card_pedido_id bigint, pedido_id bigint, numero integer, cliente_nome text, situacao text, item_codigo text, item_descricao text, indice_unidade integer, total_unidades integer, local text, qualidade_atual text, pronta_em timestamp with time zone, veio_do_estoque boolean, pedido_completo boolean, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with base as materialized (
    select a.unidade_id, a.card_pedido_id, a.pedido_id
      from plt_privado.fn_unidades_em_aguardo() a
  ),
  por_pedido as (
    select b.card_pedido_id, b.pedido_id, count(*)::int as prontas,
           (select coalesce(sum(v.unidades), 0)::int
              from plt_privado.vw_itens_producao v where v.pedido_id = b.pedido_id) as total
      from base b
     group by b.card_pedido_id, b.pedido_id
  )
  select u.id,
         b.card_pedido_id,
         p.id,
         p.numero,
         coalesce(c.nome, ''),
         p.situacao,
         u.item_codigo,
         u.item_descricao,
         u.indice_unidade,
         u.total_unidades,
         s.codigo,
         u.qualidade_atual,
         u.concluido_em,
         exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                  where e.card_id = u.id and e.tipo = 'card_criado' and e.dados ? 'alocada_de'),
         (pp.total > 0 and pp.prontas >= pp.total),
         count(*) over ()
    from base b
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u on u.id = b.unidade_id
    join public.pedidos p on p.id = b.pedido_id
    join por_pedido pp on pp.card_pedido_id = b.card_pedido_id
    left join public.clientes c on c.id = p.cliente_id
    left join public.plt_setores s on s.id = u.setor_atual_id
   where plt_privado.fn_pode('logistica.estoque.ver')
     and (p_busca is null or btrim(p_busca) = ''
          or p.numero::text like btrim(p_busca) || '%'
          or c.nome ilike '%' || btrim(p_busca) || '%'
          or u.item_descricao ilike '%' || btrim(p_busca) || '%'
          or u.item_codigo ilike btrim(p_busca) || '%')
   order by u.concluido_em asc nulls last, u.id
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_programacao_candidatos(p_busca text DEFAULT NULL::text, p_estado text DEFAULT NULL::text, p_cidade text DEFAULT NULL::text, p_bairro text DEFAULT NULL::text, p_previsao text DEFAULT NULL::text, p_ordem text DEFAULT NULL::text, p_limite integer DEFAULT 200)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with base as (
    -- o MESMO conjunto de plt_fn_programacao(…, p_so_sem_programacao => true)
    select v.card_id,
           v.pedido_id,
           v.numero,
           coalesce(c.nome, '')         as cliente_nome,
           ee.endereco,
           ee.numero                     as numero_endereco,
           ee.complemento,
           ee.bairro,
           ee.cidade,
           ee.uf,
           ee.cep,
           plt_privado.fn_endereco_geocodificavel(
             ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep) as endereco_geocodificavel,
           v.total_unidades,
           coalesce(i.itens, '[]'::jsonb) as itens,
           i.descricoes,
           v.data_prevista,
           p.data_pedido,
           v.lancado_rotas_em            as lancado_em,
           v.estado,
           v.unidades_prontas,
           v.unidades_liberadas,
           -- SESSAO-79: o transportador do Tiny (o selo quando não é entrega própria)
           -- e quando a última peça ficou pronta (o selo "Pronto há N dias")
           plt_privado.fn_transporte_selo(p.raw ->> 'nome_transportador') as transporte,
           v.ultima_pronta_em,
           -- as chaves dos filtros e da ordem (sem acento, minúscula)
           plt_privado.fn_nome_comparavel(ee.cidade) as cidade_chave,
           plt_privado.fn_nome_comparavel(ee.bairro) as bairro_chave,
           lower(translate(coalesce(c.nome, ''),
                           'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
                           'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')) as cliente_ordem
      from plt_privado.vw_pedidos_para_rota v
      join public.pedidos p on p.id = v.pedido_id
      left join public.clientes c on c.id = v.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = v.pedido_id
      left join lateral (
        -- D-63: frete não conta nem aparece; os móveis com a quantidade.
        select jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(it.descricao), ''), 'Item sem descrição'),
                                            'quantidade', it.unidades) order by it.seq)
                 filter (where not it.eh_frete and it.unidades > 0) as itens,
               string_agg(it.descricao, '|') filter (where not it.eh_frete and it.unidades > 0) as descricoes
          from plt_privado.vw_itens_producao it where it.pedido_id = v.pedido_id
      ) i on true
     where v.programacao_data is null
       -- SESSAO-79 (frente 1): o pedido que o cliente RETIRA não espera caminhão —
       -- fora desta lista, das contagens, das cidades e dos bairros (a regra única:
       -- fn_eh_retirada, lida do pedido a cada chamada — trocou no Tiny, entra/sai)
       and not plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador')
       and plt_privado.fn_pode('rotas.programacao.ver')
  ),
  -- o dia de hoje na fábrica (Natal, sem horário de verão); a semana é a do
  -- calendário da Programação: domingo a sábado
  dia as (
    select d.hoje,
           d.hoje - extract(dow from d.hoje)::int as domingo
      from (select (now() at time zone 'America/Fortaleza')::date as hoje) d
  ),
  -- o texto da busca como nos quadros (SESSAO-40): só dígitos (ou "pedido N",
  -- "#N") = o número que começa com; senão o nome que contém, sem acento
  f as (select * from plt_privado.fn_filtro_do_quadro(p_busca)),
  filtro as (
    select nullif(plt_privado.fn_nome_comparavel(p_cidade), '') as cidade,
           nullif(plt_privado.fn_nome_comparavel(p_bairro), '') as bairro
  ),
  filtrados as (
    select b.*
      from base b, dia, f, filtro fl
     where (p_estado is null or b.estado = p_estado)
       and (fl.cidade is null or b.cidade_chave = fl.cidade)
       and (fl.bairro is null or b.bairro_chave = fl.bairro)
       and (case p_previsao
              when 'atrasados' then b.data_prevista < dia.hoje
              when 'hoje'      then b.data_prevista = dia.hoje
              when 'semana'    then b.data_prevista between dia.domingo and dia.domingo + 6
              when 'quinze'    then b.data_prevista between dia.hoje and dia.hoje + 14
              when 'sem'       then b.data_prevista is null
              else true
            end)
       and (not f.ativo
            or (f.numero is not null and b.numero::text like f.numero || '%')
            or (f.nome is not null
                and plt_privado.fn_nome_comparavel(
                      concat_ws('|', b.cliente_nome, b.endereco, b.bairro, b.cidade, b.descricoes))
                    like '%' || f.nome || '%'))
  ),
  pagina as (
    select x.*, row_number() over (order by
             -- cliente de A a Z / de Z a A (o pedido sem cliente vai para o fim)
             case when p_ordem in ('cliente_az', 'cliente_za') then x.cliente_ordem = '' end,
             case when p_ordem = 'cliente_az' then x.cliente_ordem end asc,
             case when p_ordem = 'cliente_za' then x.cliente_ordem end desc,
             -- mais peças primeiro
             case when p_ordem = 'pecas' then x.total_unidades end desc,
             -- pela data do pedido (sem data, no fim)
             case when p_ordem = 'mais_novo' then x.data_pedido end desc nulls last,
             case when p_ordem = 'mais_novo' then x.numero end desc,
             case when p_ordem = 'mais_antigo' then x.data_pedido end asc nulls last,
             case when p_ordem = 'numero' then x.numero end asc,
             -- o de sempre (e o desempate): o dia de entrega mais perto
             x.data_prevista asc nulls last,
             x.numero) as posicao
      from filtrados x
     order by posicao
     limit least(greatest(coalesce(p_limite, 200), 1), 200)
  )
  select jsonb_build_object(
    'itens', coalesce((
      select jsonb_agg(jsonb_build_object(
               'card_id', pg.card_id,
               'pedido_id', pg.pedido_id,
               'numero', pg.numero,
               'cliente_nome', pg.cliente_nome,
               'endereco', pg.endereco,
               'numero_endereco', pg.numero_endereco,
               'complemento', pg.complemento,
               'bairro', pg.bairro,
               'cidade', pg.cidade,
               'uf', pg.uf,
               'endereco_geocodificavel', pg.endereco_geocodificavel,
               'geo_chave', case when pg.endereco_geocodificavel is null then null
                                 else md5(lower(pg.endereco_geocodificavel)) end,
               'latitude', g.latitude,
               'longitude', g.longitude,
               'geo_resolvido', g.resolvido,
               'geo_consultado_em', g.consultado_em,
               -- ajuste 24/11: o CEP, o ponto marcado à mão e o ponto aproximado
               -- (pelo bairro ou pela cidade) — a mesma regra de "Já programadas"
               'cep', pg.cep,
               'geo_manual', coalesce(g.fonte = 'manual', false),
               'geo_aproximado', case when left(g.fonte, 6) = 'aprox_' then substr(g.fonte, 7) end,
               'total_unidades', pg.total_unidades,
               'itens', pg.itens,
               'data_prevista', pg.data_prevista,
               'data_pedido', pg.data_pedido,
               'lancado_em', pg.lancado_em,
               'programacao_data', null,
               'caminhao_id', null,
               'caminhao_nome', null,
               'ordem', null,
               'estado', pg.estado,
               'unidades_prontas', pg.unidades_prontas,
               'unidades_liberadas', pg.unidades_liberadas
             )
             -- SESSAO-50 (bloco C): o endereço alterado na plataforma — o selo do cartão,
             -- com o original do Tiny ao lado (a chave só nasce quando há — E-237)
             || case when pe.pedido_id is null then '{}'::jsonb
                     else jsonb_build_object('endereco_plataforma', jsonb_build_object(
                            'original', pe.tiny_original, 'tiny_confirmado_em', pe.tiny_confirmado_em)) end
             -- SESSAO-53: o pedido entregue em parte — "Entregue em parte (N de M)" e quantos seguem na
             -- fábrica (a chave só nasce quando há — E-237)
             || case when ep.card_id is null then '{}'::jsonb
                     else jsonb_build_object('entregue_em_parte', ep.selo) end
             -- SESSAO-79: o transporte que não é entrega própria (a chave só nasce quando há — E-237)
             || case when pg.transporte is null then '{}'::jsonb
                     else jsonb_build_object('transporte', pg.transporte) end
             -- SESSAO-79: "Pronto há N dias" (só o pronto; os dias contam pelo calendário de Natal)
             || case when pg.estado = 'pronto' and pg.ultima_pronta_em is not null
                     then jsonb_build_object('pronto_ha_dias',
                            (now() at time zone 'America/Fortaleza')::date
                            - (pg.ultima_pronta_em at time zone 'America/Fortaleza')::date)
                     else '{}'::jsonb end
             -- SESSAO-79 (frente 3): a última volta de rota ("Não entregue em …"), enquanto
             -- o pedido está fora da rota e não foi entregue (é o que esta lista é)
             || case when ne.id is null then '{}'::jsonb
                     else jsonb_build_object('nao_entregue', jsonb_strip_nulls(jsonb_build_object(
                            'dia', coalesce((ne.dados ->> 'data_entrega')::date,
                                            (ne.ocorrido_em at time zone 'America/Fortaleza')::date),
                            'motivo', coalesce(ne.dados ->> 'motivo', ne.observacao),
                            'observacao', coalesce(
                              nullif(btrim(ne.dados ->> 'observacao'), ''),
                              case when ne.dados ->> 'motivo' is not null
                                    and ne.observacao like (ne.dados ->> 'motivo') || ' — %'
                                   then nullif(btrim(substr(ne.observacao, length(ne.dados ->> 'motivo') + 4)), '') end),
                            'combinado', (ne.dados ->> 'data_combinada')::date))) end
             -- SESSAO-80: o cliente que saiu da rota por não confirmar a mensagem da véspera — até ser
             -- programado de novo ou entregue (a chave só nasce quando há — E-237)
             || coalesce((select jsonb_build_object('aviso_cliente', jsonb_strip_nulls(jsonb_build_object(
                                   'dia', a.dia_entrega, 'respondido_em', a.removido_da_rota_em,
                                   'conversa_id', a.conversa_id)))
                            from public.plt_avisos_entrega a
                           where a.card_ids @> array[pg.card_id] and a.removido_da_rota_em is not null
                             and a.reprogramado_em is null and a.modo <> 'amostra'
                           order by a.removido_da_rota_em desc limit 1), '{}'::jsonb)
             order by pg.posicao)
        from pagina pg
        left join public.plt_geocache g
               on pg.endereco_geocodificavel is not null
              and g.chave = md5(lower(pg.endereco_geocodificavel))
        -- SESSAO-50 (bloco C): só as linhas da página (até 200), pela chave
        left join public.plt_pedido_enderecos pe on pe.pedido_id = pg.pedido_id
        -- SESSAO-53: a regra do selo, pela chave primária do card do pedido (só as linhas da página)
        left join plt_privado.vw_entregue_em_parte ep on ep.card_id = pg.card_id
        -- SESSAO-79: o último "não entregue" do pedido (índice parcial por card — só as linhas da página)
        left join lateral (
          select e.id, e.dados, e.observacao, e.ocorrido_em
            from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
           where e.card_id = pg.card_id and e.tipo = 'entrega_nao_realizada'
           order by e.ocorrido_em desc, e.id desc
           limit 1
        ) ne on true
    ), '[]'::jsonb),
    'total', (select count(*) from filtrados),
    'total_geral', (select count(*) from base),
    -- quantos há de cada (sobre TODOS os sem programação — as opções não somem)
    'contagens', (
      select jsonb_build_object(
               'pronto',      count(*) filter (where b.estado = 'pronto'),
               'em_producao', count(*) filter (where b.estado = 'em_producao'),
               'no_pcp',      count(*) filter (where b.estado = 'no_pcp'),
               'atrasados',   count(*) filter (where b.data_prevista < dia.hoje),
               'hoje',        count(*) filter (where b.data_prevista = dia.hoje),
               'semana',      count(*) filter (where b.data_prevista between dia.domingo and dia.domingo + 6),
               'quinze',      count(*) filter (where b.data_prevista between dia.hoje and dia.hoje + 14),
               'sem',         count(*) filter (where b.data_prevista is null))
        from base b, dia
    ),
    -- as cidades dos pedidos (a grafia mais comum de cada uma)
    'cidades', coalesce((
      select jsonb_agg(jsonb_build_object('cidade', c.cidade, 'uf', c.uf, 'n', c.n)
                       order by c.n desc, c.cidade)
        from (select mode() within group (order by b.cidade) as cidade,
                     mode() within group (order by b.uf) as uf,
                     count(*) as n
                from base b
               where b.cidade_chave <> ''
               group by b.cidade_chave) c
    ), '[]'::jsonb),
    -- os bairros (da cidade escolhida, ou de todas — cada um com a sua cidade)
    'bairros', coalesce((
      select jsonb_agg(jsonb_build_object('bairro', x.bairro, 'cidade', x.cidade, 'n', x.n)
                       order by x.bairro_ordem, x.cidade)
        from (select mode() within group (order by b.bairro) as bairro,
                     mode() within group (order by b.cidade) as cidade,
                     min(b.bairro_chave) as bairro_ordem,
                     count(*) as n
                from base b, filtro fl
               where b.bairro_chave <> ''
                 and (fl.cidade is null or b.cidade_chave = fl.cidade)
               group by b.cidade_chave, b.bairro_chave
               order by min(b.bairro_chave)
               limit 300) x
    ), '[]'::jsonb)
  );
$function$;

-- SESSAO-100 (E-17): a porta ganhou a coluna "setores" depois desta atualização — ao rodar tudo de novo
-- (na bateria), o "create or replace" com a forma antiga quebraria; apaga e cria, com quem executa igual.
drop function if exists public.plt_fn_programadas(boolean, date, bigint, integer, integer, text);
CREATE OR REPLACE FUNCTION public.plt_fn_programadas(p_entregues boolean DEFAULT false, p_data date DEFAULT NULL::date, p_caminhao_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 50, p_deslocamento integer DEFAULT 0, p_busca text DEFAULT NULL::text)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, endereco text, numero_endereco text, complemento text, bairro text, cidade text, uf text, geo_chave text, latitude double precision, longitude double precision, geo_resolvido boolean, endereco_geocodificavel text, geo_consultado_em timestamp with time zone, cep text, geo_manual boolean, geo_aproximado text, total_unidades integer, itens jsonb, data_prevista date, programacao_data date, caminhao_id bigint, caminhao_nome text, caminhao_placa text, rota integer, ordem integer, entregue_em timestamp with time zone, detalhe text, equipe text[], estado text, unidades_prontas integer, unidades_liberadas integer, contagem_total bigint, entregue_em_parte jsonb, nao_avisar boolean, aviso jsonb, rota_aviso jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with base as (
    select pc.id                         as card_id,
           p.id                          as pedido_id,
           p.numero,
           coalesce(c.nome, '')          as cliente_nome,
           ee.endereco,
           ee.numero                      as numero_endereco,
           ee.complemento,
           ee.bairro,
           ee.cidade,
           ee.uf,
           ee.cep,
           plt_privado.fn_endereco_geocodificavel(
             ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep) as endereco_geocodificavel,
           coalesce(i.total_unidades, 0) as total_unidades,
           coalesce(i.itens, '[]'::jsonb) as itens,
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           pr.data_entrega               as programacao_data,
           cam.id                        as caminhao_id,
           cam.nome                      as caminhao_nome,
           cam.placa                     as caminhao_placa,
           pr.rota::int                  as rota,
           pr.ordem,
           -- SESSAO-47: o dia REAL da entrega (a projeção do card)
           pc.entrega_em                 as entregue_em,
           pr.detalhe,
           eq.nomes                      as equipe,
           pp.estado,
           pp.unidades_prontas,
           pp.unidades_liberadas,
           -- SESSAO-53: a marca da entrega parcial (a conta só é feita para quem tem)
           pc.parcial_evento_id,
           -- SESSAO-80: o "Não avisar" do pedido
           pr.nao_avisar
      from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pr.card_id
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
      left join plt_privado.vw_pedido_prontidao pp on pp.card_id = pc.id
      left join lateral (
        select coalesce(sum(v.unidades), 0)::int as total_unidades,
               jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(v.descricao), ''), 'Item sem descrição'),
                                            'quantidade', v.unidades) order by v.seq)
                 filter (where not v.eh_frete and v.unidades > 0) as itens
          from plt_privado.vw_itens_producao v where v.pedido_id = p.id
      ) i on true
      -- SESSAO-37 (pedido do dono, 19/10): a equipe da rota aparece no card
      left join lateral (
        select array_agg(u.nome order by u.nome) as nomes
          from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) pe
          join public.plt_usuarios u on u.id = pe.usuario_id
         where pe.data_entrega = pr.data_entrega
           and pe.caminhao_id = pr.caminhao_id
           and pe.rota = pr.rota
      ) eq on true
     where pc.tipo = 'pedido'
       -- SESSAO-38: o card que saiu com a entrega (pedido nunca lançado) ainda
       -- conta no histórico das entregues
       and (pc.arquivado_em is null
            or (coalesce(p_entregues, false) and pc.entrega_evento_id is not null))
       and (p_data is null or pr.data_entrega = p_data)
       and (p_caminhao_id is null or pr.caminhao_id = p_caminhao_id)
       -- SESSAO-47: entregue = tem entrega vigente (a projeção do card)
       and (case when coalesce(p_entregues, false) then pc.entrega_evento_id is not null
                 else pc.entrega_evento_id is null end)
  ),
  -- SESSAO-41 · D-199: a busca (como nos quadros — nº do pedido que começa com,
  -- ou o nome que contém, sem acento) acha a ROTA: o pedido que bate (cliente,
  -- endereço, bairro, cidade, móvel) ou a parada avulsa dela (título, endereço,
  -- observação) — e a rota aparece INTEIRA (mapa e ordem não se quebram).
  f as (select * from plt_privado.fn_filtro_do_quadro(p_busca)),
  rotas_que_batem as (
    select b.programacao_data, b.caminhao_id, b.rota
      from base b, f
     where f.ativo
       and ((f.numero is not null and b.numero::text like f.numero || '%')
            or (f.nome is not null
                and plt_privado.fn_nome_comparavel(concat_ws('|',
                      b.cliente_nome, b.endereco, b.bairro, b.cidade,
                      (select string_agg(x.item->>'descricao', '|')
                         from jsonb_array_elements(b.itens) as x(item))))
                    like '%' || f.nome || '%'))
    union
    select pa.data_entrega, pa.caminhao_id, pa.rota::int
      from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) pa, f
     where f.nome is not null
       and pa.removida_em is null
       and (p_data is null or pa.data_entrega = p_data)
       and (p_caminhao_id is null or pa.caminhao_id = p_caminhao_id)
       and plt_privado.fn_nome_comparavel(concat_ws('|', pa.titulo, pa.endereco, pa.observacao))
           like '%' || f.nome || '%'
  )
  select b.card_id, b.pedido_id, b.numero, b.cliente_nome,
         b.endereco, b.numero_endereco, b.complemento, b.bairro, b.cidade, b.uf,
         case when b.endereco_geocodificavel is null then null
              else md5(lower(b.endereco_geocodificavel)) end as geo_chave,
         g.latitude, g.longitude, g.resolvido as geo_resolvido,
         b.endereco_geocodificavel, g.consultado_em as geo_consultado_em,
         -- SESSAO-45: o CEP vai junto ao Google Maps (a navegação é SEMPRE pelo endereço);
         -- o ponto marcado à mão e o ponto APROXIMADO (pelo CEP, bairro ou cidade) aparecem no cartão
         b.cep, coalesce(g.fonte = 'manual', false) as geo_manual,
         case when left(g.fonte, 6) = 'aprox_' then substr(g.fonte, 7) end as geo_aproximado,
         b.total_unidades, b.itens, b.data_prevista,
         b.programacao_data, b.caminhao_id, b.caminhao_nome, b.caminhao_placa,
         b.rota, b.ordem, b.entregue_em, b.detalhe,
         coalesce(b.equipe, '{}'::text[]) as equipe,
         b.estado, b.unidades_prontas, b.unidades_liberadas,
         count(*) over () as contagem_total,
         -- SESSAO-53: "Entregue em parte (N de M)" e quantos seguem na fábrica (nulo = não há).
         -- Subconsulta na lista de saída: o banco só a calcula para as linhas que SAEM (depois
         -- da ordem e do limite), e só para o pedido que tem entrega parcial.
         case when b.parcial_evento_id is not null
              then (select ep.selo from plt_privado.vw_entregue_em_parte ep where ep.card_id = b.card_id) end as entregue_em_parte,
         -- SESSAO-80: o "Não avisar", o selo da mensagem da véspera e a rota (o "Sai às",
         -- a janela, os removidos) — só para as linhas que SAEM, pelos índices novos
         b.nao_avisar,
         case when not coalesce(p_entregues, false)
              then plt_privado.fn_aviso_selo(b.card_id, b.programacao_data, b.nao_avisar) end as aviso,
         case when not coalesce(p_entregues, false)
              then plt_privado.fn_aviso_rota(b.programacao_data, b.caminhao_id, b.rota) end as rota_aviso
    from base b
    left join public.plt_geocache g
           on b.endereco_geocodificavel is not null
          and g.chave = md5(lower(b.endereco_geocodificavel))
   where plt_privado.fn_pode_alguma(array['rotas.programacao.ver', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver'])
     and (not (select f.ativo from f)
          or (b.programacao_data, b.caminhao_id, b.rota) in (select * from rotas_que_batem))
   order by case when coalesce(p_entregues, false) then null else b.programacao_data end asc,
            case when coalesce(p_entregues, false) then b.programacao_data end desc,
            b.caminhao_nome, b.caminhao_id, b.rota, b.ordem nulls last, b.numero
   limit least(greatest(coalesce(p_limite, 50), 1), 200)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;
revoke all on function public.plt_fn_programadas(boolean, date, bigint, integer, integer, text) from public, anon;
grant execute on function public.plt_fn_programadas(boolean, date, bigint, integer, integer, text) to authenticated, service_role;

CREATE OR REPLACE FUNCTION public.plt_fn_quadro_setor(p_setor_id bigint, p_por_coluna integer DEFAULT 10, p_ordem text DEFAULT NULL::text, p_filtro text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_n       integer := least(greatest(coalesce(p_por_coluna, 10), 1), 50);
  v_ordem   text := plt_privado.fn_ordem_do_quadro(p_ordem);
  v_colunas jsonb := '[]'::jsonb;
  v_ids     bigint[] := '{}';
  v_pagina  bigint[];
  v_total   integer;
  r         record;
  v_so      bigint[];
begin
  if not plt_privado.fn_pode_ver_quadro(p_setor_id) then
    raise exception 'Você não vê o quadro deste setor.' using errcode = 'insufficient_privilege';
  end if;
  -- SESSAO-40 (D-187): os cards do setor que batem com o filtro — UMA vez
  -- (nulo = sem filtro; vazio = nada bate)
  v_so := plt_privado.fn_quadro_filtrados(p_setor_id, p_filtro);

  for r in
    select null::bigint as etapa_id, -1 as ordem, 0::bigint as id
    union all
    select e.id, e.ordem, e.id from public.plt_etapas e where e.setor_id = p_setor_id and (e.ativa
             -- SESSAO-79: a etapa desativada com peça dentro continua no quadro (a peça não some)
             or exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
                         where c.setor_atual_id = p_setor_id and c.etapa_atual_id = e.id
                           and c.arquivado_em is null and c.tipo in ('unidade', 'avulso')))
    order by 2, 3
  loop
    v_pagina := plt_privado.fn_quadro_pagina(p_setor_id, r.etapa_id, null, null, v_n, v_ordem, v_so);
    v_total := plt_privado.fn_quadro_total(p_setor_id, r.etapa_id, v_so);
    v_colunas := v_colunas || jsonb_build_array(jsonb_build_object(
                   'etapa_id', r.etapa_id, 'total', v_total, 'cards', plt_privado.fn_quadro_cards(v_pagina)));
    v_ids := v_ids || v_pagina;
  end loop;

  return jsonb_build_object(
    'setor_id', p_setor_id,
    'por_coluna', v_n,
    'ordem', v_ordem,
    -- SESSAO-40 (D-187): o filtro que valeu (nulo = o quadro inteiro)
    'filtro', (select case when x.ativo then coalesce(x.numero, x.nome) end
                 from plt_privado.fn_filtro_do_quadro(p_filtro) x),
    'etapas', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'setor_id', e.setor_id, 'nome', e.nome, 'ordem', e.ordem,
                                          'eh_fila', e.eh_fila, 'eh_danificado', e.eh_danificado, 'ativa', e.ativa,
                                          'setor_destino_id', e.setor_destino_id, 'conclui_producao', e.conclui_producao,
                                          'pede_motivo', e.pede_motivo)
                       -- SESSAO-48: a etapa que cancela a fabricação (só quando cancela — E-237)
                       || case when e.cancela_fabricacao
                               then jsonb_build_object('cancela_fabricacao', true, 'cancela_motivo', e.cancela_motivo,
                                                       'cancela_dias', e.cancela_dias)
                               else '{}'::jsonb end
                       order by e.ordem, e.id)
        from public.plt_etapas e where e.setor_id = p_setor_id and (e.ativa
             -- SESSAO-79: a etapa desativada com peça dentro continua no quadro (a peça não some)
             or exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
                         where c.setor_atual_id = p_setor_id and c.etapa_atual_id = e.id
                           and c.arquivado_em is null and c.tipo in ('unidade', 'avulso')))), '[]'::jsonb),
    'colunas', v_colunas,
    'etiquetas', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nome', t.nome, 'cor', t.cor,
                                                               'arquivada_em', t.arquivada_em) order by t.nome)
                             from public.plt_etiquetas t), '[]'::jsonb),
    'campos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome, 'tipo', f.tipo, 'opcoes', f.opcoes,
                                                            'em_pecas', f.em_pecas, 'em_pedidos', f.em_pedidos,
                                                            'em_avulsos', f.em_avulsos, 'arquivado_em', f.arquivado_em)
                                         order by f.nome)
                          from public.plt_campos f), '[]'::jsonb),
    'presencas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'usuario_id', u.id, 'nome', u.nome, 'foto', u.foto_caminho,
               'estado', ef.estado, 'desde', s.inicio, 'carencia', s.carencia)
             order by u.nome)
        from public.plt_presenca_segmentos s
        join public.plt_usuarios u on u.id = s.usuario_id
        cross join lateral (select plt_privado.fn_presenca_estado_efetivo(s.estado, s.carencia, s.inicio, now()) as estado) ef
       where s.fim is null and s.setor_id = p_setor_id and ef.estado is not null), '[]'::jsonb),
    -- SESSAO-41 · ajuste (D-198): os cards esquecidos do setor (a pergunta
    -- "ainda tem alguém?" no tablet) — pelo índice parcial, mesmo fora da 1ª página
    'esquecidos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'card_id', c.id,
               'nome', coalesce(nullif(btrim(c.titulo), ''), nullif(btrim(c.item_descricao), ''), 'Card ' || c.id),
               'pedido', p.numero, 'aviso_em', c.esquecido_aviso_em,
               'executor_id', c.executor_atual_id, 'executor', u.nome)
             order by c.esquecido_aviso_em, c.id)
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
        left join public.pedidos p on p.id = c.pedido_id
        left join public.plt_usuarios u on u.id = c.executor_atual_id
       where c.setor_atual_id = p_setor_id and c.esquecido_aviso_em is not null), '[]'::jsonb)
  ) || plt_privado.fn_quadro_junto(v_ids);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_reposicao_unidades(p_card_id bigint)
 RETURNS TABLE(card_id bigint, item_seq integer, indice_unidade integer, total_unidades integer, setor_nome text, setor_terminal boolean, concluido_em timestamp with time zone, qualidade_atual text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select cu.id, cu.item_seq, cu.indice_unidade, cu.total_unidades,
         s.nome, (s.papel_no_fluxo = 'terminal'), cu.concluido_em, cu.qualidade_atual
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
    left join public.plt_setores s on s.id = cu.setor_atual_id
   where plt_privado.fn_pode_alguma(array['logistica.estoque.ver', 'pcp.quadro.ver'])
     and cu.card_pai_id = p_card_id
     and cu.tipo = 'unidade'
     and cu.pedido_id is null
   order by cu.indice_unidade;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_reposicoes_resumo(p_card_ids bigint[])
 RETURNS TABLE(card_id bigint, produto_tiny_id bigint, codigo text, descricao text, quantidade integer, liberadas integer, concluidas integer, minimo numeric, disponivel_na_criacao numeric, extrema_na_criacao numeric, em_estoque_agora numeric, extrema_agora numeric, criado_em timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select rc.id,
         rc.produto_tiny_id,
         rc.item_codigo,
         rc.item_descricao,
         rc.total_unidades,
         coalesce(u.liberadas, 0),
         coalesce(u.concluidas, 0),
         b.minimo,
         nullif(ev.dados ->> 'disponivel', '')::numeric,
         coalesce(nullif(ev.dados ->> 'necessidade_extrema', '')::numeric, 0),
         case when b.disponivel is not null then greatest(b.disponivel, 0) end,
         case when b.disponivel is not null then greatest(-b.disponivel, 0) else 0 end,
         ev.ocorrido_em
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) rc
    left join lateral (
      select count(*)::int as liberadas,
             count(*) filter (where cu.concluido_em is not null)::int as concluidas
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
       where cu.card_pai_id = rc.id and cu.tipo = 'unidade'
    ) u on true
    left join lateral (
      select e.dados, e.ocorrido_em from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
       where e.card_id = rc.id and e.tipo = 'card_criado'
       order by e.id limit 1
    ) ev on true
    left join plt_privado.fn_estoque_por_produto() b on b.tiny_id = rc.produto_tiny_id
   where plt_privado.fn_pode_alguma(array['logistica.estoque.ver', 'pcp.quadro.ver'])
     and rc.tipo = 'reposicao'
     and rc.id = any (p_card_ids);
$function$;

-- SESSAO-100 (E-17): a porta ganhou a coluna "setores" depois desta atualização — ao rodar tudo de novo
-- (na bateria), o "create or replace" com a forma antiga quebraria; apaga e cria, com quem executa igual.
drop function if exists public.plt_fn_rotas(text, text, integer, integer);
CREATE OR REPLACE FUNCTION public.plt_fn_rotas(p_situacao text DEFAULT NULL::text, p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, telefone text, endereco text, numero_endereco text, complemento text, bairro text, cidade text, uf text, obs text, data_prevista date, total_unidades integer, unidades_em_rotas integer, situacao_entrega text, entregue_em timestamp with time zone, entregue_por text, lancado_em timestamp with time zone, programacao_data date, caminhao_id bigint, caminhao_nome text, caminhao_placa text, caminhao_foto text, estado text, unidades_prontas integer, unidades_liberadas integer, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- SESSAO-76c: a leitura principal da tela recusa com a frase
  select plt_privado.fn_exigir(array['rotas.entregas.ver'], 'Você não tem a permissão de ver as entregas.');
  with rotas as (
    select s.id from public.plt_setores s where s.codigo = 'rotas'
  ),
  base as (
    select pc.id                        as card_id,
           p.id                         as pedido_id,
           p.numero,
           coalesce(c.nome, '')         as cliente_nome,
           c.fone                       as telefone,
           ee.endereco,
           ee.numero                     as numero_endereco,
           ee.complemento,
           ee.bairro,
           ee.cidade,
           ee.uf,
           p.obs,
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           coalesce(pp.total_unidades, 0) as total_unidades,
           coalesce(u.em_rotas, 0)       as unidades_em_rotas,
           -- SESSAO-47: o dia REAL da entrega (a projeção do card)
           pc.entrega_em                 as entregue_em,
           ent_nome.nome                 as entregue_por,
           pc.lancado_rotas_em           as lancado_em,
           pr.data_entrega               as programacao_data,
           cam.id                        as caminhao_id,
           cam.nome                      as caminhao_nome,
           cam.placa                     as caminhao_placa,
           cam.foto_caminho              as caminhao_foto,
           pp.estado,
           coalesce(pp.unidades_prontas, 0)   as unidades_prontas,
           coalesce(pp.unidades_liberadas, 0) as unidades_liberadas
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join plt_privado.vw_pedido_prontidao pp on pp.card_id = pc.id
      left join plt_privado.vw_pedidos_para_rota cand on cand.card_id = pc.id
      left join lateral (
        select count(*)::int as em_rotas
          from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
         where cu.pedido_id = p.id and cu.tipo = 'unidade'
           and cu.arquivado_em is null
           and cu.setor_atual_id in (select id from rotas)
      ) u on true
      left join lateral (
        select e.ocorrido_em, e.usuario_id
          from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
         where e.id = pc.entrega_evento_id
         order by e.ocorrido_em desc limit 1
      ) ent on true
      left join public.plt_usuarios ent_nome on ent_nome.id = ent.usuario_id
      left join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.card_id = pc.id
      left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
     where pc.tipo = 'pedido' and pc.arquivado_em is null
       -- só a situação pedida (o entregue não varre o "a entregar" e vice-versa)
       and (p_situacao is null
            or (p_situacao = 'entregue') = (pc.entrega_evento_id is not null))
       -- D-45 (o lançado) + SESSAO-38 (D-156): o programado e o candidato pronto
       and (pc.lancado_rotas_em is not null
            or pr.card_id is not null
            or (cand.card_id is not null and cand.pronto))
       -- ↪️ 06/11/2026 (D-267): o "a entregar" é de pedido que ainda existe no
       -- Tiny — o cancelado (ou excluído) lá sai daqui na hora, mesmo lançado ou
       -- programado (a entrega dele é recusada; a Programação e a Expedição já
       -- o tiram pela regra do vivo). O que já foi entregue fica no histórico.
       -- (o "começa com canc" na frente poupa a função por linha — E-166)
       and (pc.entrega_evento_id is not null
            or (not (lower(coalesce(p.situacao, '')) like 'canc%'
                     and plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado')
                and not exists (select 1 from public.plt_pedidos_excluidos_tiny x
                                 where x.pedido_id = p.id)
                -- SESSAO-50: o cancelado pela plataforma sai na hora (o Tiny confirma depois)
                and pc.cancelado_plataforma_em is null))
  )
  select b.card_id, b.pedido_id, b.numero, b.cliente_nome, b.telefone,
         b.endereco, b.numero_endereco, b.complemento, b.bairro, b.cidade, b.uf,
         b.obs, b.data_prevista, b.total_unidades, b.unidades_em_rotas,
         case when b.entregue_em is not null then 'entregue' else 'pronta' end as situacao_entrega,
         b.entregue_em, b.entregue_por, b.lancado_em,
         b.programacao_data, b.caminhao_id, b.caminhao_nome, b.caminhao_placa, b.caminhao_foto,
         case when b.entregue_em is not null then 'entregue' else b.estado end as estado,
         b.unidades_prontas, b.unidades_liberadas,
         count(*) over () as contagem_total
    from base b
   where plt_privado.fn_pode('rotas.entregas.ver')
     and (p_situacao is null
          or (case when b.entregue_em is not null then 'entregue' else 'pronta' end) = p_situacao)
     and (p_busca is null or btrim(p_busca) = ''
          or b.numero::text like btrim(p_busca) || '%'
          or b.cliente_nome ilike '%' || btrim(p_busca) || '%')
   order by (b.entregue_em is not null),
            coalesce(b.programacao_data, b.data_prevista) asc nulls last,
            b.numero
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;
revoke all on function public.plt_fn_rotas(text, text, integer, integer) from public, anon;
grant execute on function public.plt_fn_rotas(text, text, integer, integer) to authenticated;

CREATE OR REPLACE FUNCTION public.plt_fn_rotas_calendario(p_de date, p_ate date, p_por_dia integer DEFAULT 30, p_deslocamento integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_por_dia integer := least(greatest(coalesce(p_por_dia, 30), 1), 100);
  v_desloc  integer := greatest(coalesce(p_deslocamento, 0), 0);
  v_hoje    date := (now() at time zone 'America/Fortaleza')::date;
  v_dias    jsonb;
  v_resumo  jsonb;
begin
  if not plt_privado.fn_pode('rotas.programacao.ver') then
    raise exception 'Você não tem a permissão de ver a programação.' using errcode = 'insufficient_privilege';
  end if;
  if p_de is null or p_ate is null or p_ate < p_de then
    raise exception 'Diga o período do calendário (do dia … ao dia …).' using errcode = 'check_violation';
  end if;
  if p_ate - p_de > 41 then
    raise exception 'O calendário mostra no máximo 6 semanas por vez.' using errcode = 'check_violation';
  end if;

  with itens as (
    -- 1) programados que ainda estão NA ROTA: no dia programado
    --    (↪️ SESSAO-47: o entregue saiu daqui — mora no dia REAL, na parte 1b)
    select pr.data_entrega                                   as dia,
           'na_rota'::text                                   as situacao,
           pc.id                                             as card_id,
           p.id                                              as pedido_id,
           p.numero,
           coalesce(nullif(btrim(ee.bairro), ''), nullif(btrim(ee.cidade), '')) as bairro,
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           pr.detalhe,
           pr.caminhao_id,
           cam.nome                                          as caminhao_nome,
           pr.rota::int                                      as rota,
           pr.ordem,
           null::text                                        as motivo,
           null::date                                        as programado_para
      from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pr.card_id and pc.tipo = 'pedido'
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
     where pr.data_entrega between p_de and p_ate
       and pc.entrega_evento_id is null and pc.arquivado_em is null
    union all
    -- 1b) SESSAO-47: o ENTREGUE (e programado) no dia em que a entrega aconteceu
    --     de fato — pelo índice do dia da entrega. O dia programado vai junto
    --     (a tela escreve "programado para dd/mm" quando difere). O entregue
    --     sem programação continua fora do calendário, como antes.
    select plt_privado.fn_dia_da_entrega(pc.entrega_em),
           'entregue',
           pc.id,
           p.id,
           p.numero,
           coalesce(nullif(btrim(ee.bairro), ''), nullif(btrim(ee.cidade), '')),
           plt_privado.fn_data_entrega(p.id, p.data_prevista),
           pr.detalhe,
           pr.caminhao_id,
           cam.nome,
           pr.rota::int,
           pr.ordem,
           null,
           pr.data_entrega
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
      join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.card_id = pc.id
      join public.pedidos p on p.id = pc.pedido_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
     where pc.tipo = 'pedido'
       and pc.entrega_em >= (p_de::timestamp at time zone 'America/Fortaleza')
       and pc.entrega_em <  ((p_ate + 1)::timestamp at time zone 'America/Fortaleza')
    union all
    -- 2) não entregue: o fato do dia da rota (índice próprio pelo dia — a
    --    marcação pode acontecer antes ou depois do dia programado)
    select (e.dados ->> 'data_entrega')::date,
           'nao_entregue',
           e.card_id,
           p.id,
           p.numero,
           coalesce(nullif(btrim(ee.bairro), ''), nullif(btrim(ee.cidade), '')),
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           null,
           (e.dados ->> 'caminhao_id')::bigint,
           cam.nome,
           null,
           null,
           coalesce(e.dados ->> 'motivo', e.observacao),
           null
      from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = e.card_id
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join public.plt_caminhoes cam on cam.id = (e.dados ->> 'caminhao_id')::bigint
     where e.tipo = 'entrega_nao_realizada'
       and e.dados ->> 'data_entrega' between p_de::text and p_ate::text
    union all
    -- 3) sem rota e stand-by: os vivos sem programação, no dia da previsão
    select v.data_prevista,
           case when pc.standby_desde is not null then 'standby' else 'sem_rota' end,
           v.card_id,
           v.pedido_id,
           v.numero,
           coalesce(nullif(btrim(ee.bairro), ''), nullif(btrim(ee.cidade), '')),
           v.data_prevista,
           null,
           null,
           null,
           null,
           null,
           pc.standby_motivo,
           null
      -- a REGRA do vivo, sem a prontidão (o calendário não mostra peça pronta — 1b)
      from plt_privado.vw_pedidos_vivos_regra v
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = v.card_id
      left join public.clientes c on c.id = v.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = v.pedido_id
     where v.programacao_data is null
       and v.devolucao_evento_id is null
       -- SESSAO-79 (frente 1): a retirada sem programação não espera caminhão
       and not plt_privado.fn_eh_retirada((select px.raw ->> 'nome_transportador'
                                             from public.pedidos px where px.id = v.pedido_id))
       -- ↪️ SESSAO-47 (ensaio ×100): saiu daqui o pré-filtro "o pedido está entre os do período
       -- ou entre os de data mudada na plataforma" (`v.pedido_id in (...)`). Ele não tirava
       -- linha nenhuma — quem passa na data que vale, logo abaixo, já está num dos dois —
       -- e era dele o plano ruim: com o período maior que a semana (o mês), ou no plano
       -- genérico da 6ª chamada, o banco relia a lista dos pedidos do período para CADA
       -- pedido vivo. No volume ×100 (a mesma resposta, letra por letra): três semanas de
       -- mais de 5 minutos → ~1,0 s; seis semanas → ~1,2 s; a semana ~0,75 s.
       and v.data_prevista between p_de and p_ate
  ), numerados as (
    select i.*,
           row_number() over (
             partition by i.dia
             order by case i.situacao when 'na_rota' then 1 when 'entregue' then 1
                                      when 'nao_entregue' then 2 when 'sem_rota' then 3 else 4 end,
                      i.caminhao_nome nulls last, i.caminhao_id, i.rota, i.ordem nulls last, i.numero
           ) as n
      from itens i
  ), por_dia as (
    select n.dia,
           count(*)::int as total,
           jsonb_build_object(
             'na_rota',      count(*) filter (where n.situacao = 'na_rota'),
             'entregue',     count(*) filter (where n.situacao = 'entregue'),
             'nao_entregue', count(*) filter (where n.situacao = 'nao_entregue'),
             'sem_rota',     count(*) filter (where n.situacao = 'sem_rota'),
             'standby',      count(*) filter (where n.situacao = 'standby')
           ) as contagem,
           coalesce(jsonb_agg(jsonb_build_object(
                      'situacao', n.situacao, 'card_id', n.card_id, 'pedido_id', n.pedido_id,
                      'numero', n.numero,
                      'bairro', n.bairro, 'previsao', n.data_prevista, 'detalhe', n.detalhe,
                      'caminhao_id', n.caminhao_id, 'caminhao_nome', n.caminhao_nome,
                      'rota', n.rota, 'ordem', n.ordem, 'motivo', n.motivo,
                      -- SESSAO-47: só no entregue — o dia para o qual estava programado
                      'programado_para', n.programado_para)
                    order by n.n)
                    filter (where n.n > v_desloc and n.n <= v_desloc + v_por_dia), '[]'::jsonb) as itens
      from numerados n
     group by n.dia
  )
  select coalesce(jsonb_agg(jsonb_build_object('dia', d.dia, 'total', d.total,
                                               'contagem', d.contagem, 'itens', d.itens)
                            order by d.dia), '[]'::jsonb)
    into v_dias
    from por_dia d;

  -- O que não cabe em dia nenhum da tela: sem rota com a previsão vencida e sem
  -- previsão. O "+N" de um dia (deslocamento > 0) não mostra o aviso — não conta.
  -- ↪️ 06/11/2026 (D-270): a previsão vencida que cai DENTRO do período mostrado
  -- já está na grade (a parte 3 dos itens, com a mesma regra) — não é "fora".
  if v_desloc > 0 then
    v_resumo := jsonb_build_object('atrasados_sem_rota', 0, 'sem_previsao', 0);
  else
    select jsonb_build_object(
             'atrasados_sem_rota', count(*) filter (where v.data_prevista < v_hoje
                                                      and not (v.data_prevista between p_de and p_ate)),
             'sem_previsao',       count(*) filter (where v.data_prevista is null))
      into v_resumo
      from plt_privado.vw_pedidos_vivos_regra v
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = v.card_id
     where v.programacao_data is null
       and v.devolucao_evento_id is null
       and pc.standby_desde is null
       -- SESSAO-79 (frente 1): a retirada sem programação não espera caminhão
       and not plt_privado.fn_eh_retirada((select px.raw ->> 'nome_transportador'
                                             from public.pedidos px where px.id = v.pedido_id))
       -- só os que contam (o filtro desce até os pedidos)
       and v.pedido_id in (select px.id from public.pedidos px where px.data_prevista < v_hoje or px.data_prevista is null
                           union all select d.pedido_id from public.plt_pedido_datas d)
       and (v.data_prevista < v_hoje or v.data_prevista is null);
  end if;

  return jsonb_build_object('de', p_de, 'ate', p_ate, 'hoje', v_hoje,
                            'por_dia', v_por_dia, 'dias', v_dias, 'fora', v_resumo);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_rotas_do_dia(p_data date)
 RETURNS TABLE(caminhao_id bigint, rota integer, entregas integer, entregues integer, equipe jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select r.caminhao_id, r.rota::int, r.entregas, r.entregues,
         coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'nome', u.nome) order by u.nome)
                     from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq join public.plt_usuarios u on u.id = eq.usuario_id
                    where eq.data_entrega = p_data and eq.caminhao_id = r.caminhao_id and eq.rota = r.rota), '[]'::jsonb)
    from (select pr.caminhao_id, pr.rota, count(*)::int as entregas,
                 count(*) filter (where pc.entrega_evento_id is not null)::int as entregues
            from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
            join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pr.card_id and pc.tipo = 'pedido' and pc.arquivado_em is null
           where pr.data_entrega = p_data
           group by pr.caminhao_id, pr.rota) r
   where plt_privado.fn_pode_alguma(array['rotas.programacao.ver', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver'])
   order by r.caminhao_id, r.rota
   limit 200;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_sugestao_detalhe(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_s   public.plt_sugestoes%rowtype;
  v_ret jsonb;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para ver a sugestão.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_s from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) plt_sugestoes where id = p_id;
  if not found then
    raise exception 'Esta sugestão não existe.' using errcode = 'no_data_found';
  end if;

  select jsonb_build_object(
           'id', v_s.id,
           'tipo', v_s.tipo,
           'texto', v_s.texto,
           'nivel', v_s.nivel,
           'coluna', v_s.coluna,
           'criada_em', v_s.criada_em,
           'movida_em', v_s.movida_em,
           'motivo_recusa', v_s.motivo_recusa,
           'teste', v_s.teste,
           'testada_em', v_s.testada_em,
           'anexos', v_s.anexos,
           'autor', jsonb_build_object('id', u.id, 'nome', u.nome, 'foto_caminho', u.foto_caminho),
           'minha', v_s.autor_id = v_eu,
           'eu_movo', plt_privado.fn_pode('inicio.sugestoes.mover'),
           'posso_testar', v_s.autor_id = v_eu and v_s.coluna = 'finalizada' and v_s.teste = 'aguardando',
           'origem', (select jsonb_build_object('id', o.id, 'resumo', plt_privado.fn_sugestao_resumo(o.texto, 140),
                                                'coluna', o.coluna, 'tipo', o.tipo, 'nivel', o.nivel)
                        from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) o where o.id = v_s.origem_id),
           'devolvida_para', (select jsonb_build_object('id', d.id, 'resumo', plt_privado.fn_sugestao_resumo(d.texto, 140),
                                                        'coluna', d.coluna)
                                from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) d where d.id = v_s.devolvida_para_id),
           'historico', (select coalesce(jsonb_agg(jsonb_build_object(
                                   'tipo', f.tipo, 'de', f.de, 'para', f.para, 'motivo', f.motivo,
                                   'relacionada_id', f.relacionada_id, 'autor_nome', fu.nome, 'quando', f.criado_em)
                                 order by f.id), '[]'::jsonb)
                           from (select * from public.plt_sugestao_fatos where (plt_sugestao_fatos.espiao is null or plt_sugestao_fatos.espiao = plt_privado.fn_espiao_atual())) f
                           left join public.plt_usuarios fu on fu.id = f.autor_id
                          where f.sugestao_id = v_s.id))
    into v_ret
    from public.plt_usuarios u
   where u.id = v_s.autor_id;

  return v_ret;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_sugestoes_alocacao(p_card_id bigint)
 RETURNS TABLE(item_seq integer, indice_unidade integer, total_unidades integer, peca_card_id bigint, peca_origem text, peca_origem_numero integer, pecas_iguais integer, reservada boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with alvo as (
    select pc.id, pc.pedido_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
     where pc.id = p_card_id
       and pc.tipo = 'pedido'
       and pc.arquivado_em is null
       and (pc.lancado_rotas_em is null or pc.liberado_completo_em is null)
       and plt_privado.fn_pode_alguma(array['logistica.peca.alocar', 'pcp.quadro.ver', 'pcp.pedido.liberar'])
       and not plt_privado.fn_pedido_cancelado(pc.pedido_id)
  ),
  itens as (
    -- D-63: frete não é vaga (vw_itens_producao: unidades = 0).
    select v.seq, v.unidades as n,
           plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(v.codigo, v.descricao),
                                     v.codigo, v.descricao) as chave
      from plt_privado.vw_itens_producao v
      join alvo a on a.pedido_id = v.pedido_id
     where v.unidades >= 1
  ),
  -- SESSAO-44 (frente 3): cobertura e reserva pelo produto (a posição desempata).
  casadas as materialized (
    select w.seq, w.indice, w.card_id, w.reserva_card_id
      from alvo a cross join lateral plt_privado.fn_vagas_pedido(a.pedido_id) w
  ),
  vagas as (
    select i.seq, k.k, i.n, i.chave
      from itens i
      cross join lateral generate_series(1, i.n) as k(k)
     where not exists (
       select 1 from casadas cs
        where cs.seq = i.seq and cs.indice = k.k and cs.card_id is not null)
  ),
  -- D-78: a peça que a venda reservou para ESTA vaga.
  reservas as (
    select c.id, c.card_pai_id, cs.seq, cs.indice as k
      from casadas cs
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = cs.reserva_card_id
     where cs.card_id is null
       and c.tipo = 'unidade' and c.pedido_id is null and c.arquivado_em is null
  ),
  vagas_livres as (
    select v.*, row_number() over (partition by v.chave order by v.seq, v.k) as ordem
      from vagas v
     where not exists (select 1 from reservas r where r.seq = v.seq and r.k = v.k)
  ),
  -- SESSAO-30: só as peças CANDIDATAS — do produto dos itens (índice das
  -- livres por produto) e as sem produto do catálogo (índice delas; a chave
  -- delas é SKU + descrição). A chave e a contagem por chave não mudam.
  produtos_itens as (
    select distinct plt_privado.fn_produto_do_item(v.codigo, v.descricao) as produto
      from plt_privado.vw_itens_producao v
      join alvo a on a.pedido_id = v.pedido_id
     where v.unidades >= 1
  ),
  candidatas as (
    select c.* from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.tipo = 'unidade' and c.arquivado_em is null and c.pedido_id is null
       and c.produto_tiny_id in (select pi.produto from produtos_itens pi where pi.produto is not null)
    union all
    select c.* from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.tipo = 'unidade' and c.arquivado_em is null and c.pedido_id is null
       and c.produto_tiny_id is null
  ),
  livres as (
    select c.id, c.desde, c.card_pai_id,
           plt_privado.fn_chave_peca(c.produto_tiny_id, c.item_codigo, c.item_descricao) as chave
      from candidatas c
      join public.plt_setores s on s.id = c.setor_atual_id and s.codigo = 'estoque'
     where exists (select 1 from alvo)
       and c.reservada_pedido_id is null
       and coalesce(c.qualidade_atual, 'perfeito') = 'perfeito'
  ),
  pecas as (
    select l.*,
           row_number() over (partition by l.chave order by l.desde, l.id) as ordem,
           count(*) over (partition by l.chave)                             as iguais
      from livres l
  ),
  escolhas as (
    select v.seq, v.k, v.n, r.id as peca, r.card_pai_id,
           (select count(*) from reservas) + coalesce((select max(p.iguais) from pecas p where p.chave = v.chave), 0) as iguais,
           true as reservada
      from vagas v
      join reservas r on r.seq = v.seq and r.k = v.k
    union all
    select v.seq, v.k, v.n, p.id, p.card_pai_id, p.iguais, false
      from vagas_livres v
      join pecas p on p.chave = v.chave and p.ordem = v.ordem
  )
  select e.seq,
         e.k,
         e.n,
         e.peca,
         case when pai.tipo = 'reposicao' then 'reposicao'
              when pai.tipo = 'pedido'    then 'cancelamento'
              else 'manual' end,
         case when pai.tipo = 'pedido' then ped.numero end,
         e.iguais::int,
         e.reservada
    from escolhas e
    left join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pai on pai.id = e.card_pai_id
    left join public.pedidos ped on ped.id = pai.pedido_id
   order by e.seq, e.k;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempos_conferir(p_setor_id bigint, p_de date, p_ate date, p_usuario_id uuid DEFAULT NULL::uuid, p_trello boolean DEFAULT true, p_grupo text DEFAULT NULL::text, p_depois_fim timestamp with time zone DEFAULT NULL::timestamp with time zone, p_depois_origem text DEFAULT NULL::text, p_depois_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
declare
  v_ac     record;
  v_tr     boolean := coalesce(p_trello, true);
  v_lim    integer := least(greatest(coalesce(p_limite, 30), 1), 100);
  v_grupos jsonb;
  v_grupo  text := p_grupo;
  v_itens  jsonb;
  v_n      integer;
  v_ids    uuid[];
  v_ordem  constant text[] := array['rapida', 'longa', 'cortado', 'clique_errado', 'retrabalho', 'sem_registro',
                                    'admin', 'lote', 'decididas'];
  v_painel jsonb := plt_privado.fn_tempos_painel();   -- SESSAO-47 (Bloco C): a configuração do painel
begin
  select * into v_ac from plt_privado.fn_tempos_acesso(p_setor_id, p_usuario_id);
  if not v_ac.o_lider then
    raise exception 'A conferência dos tempos é do líder do setor ou de um administrador.' using errcode = 'insufficient_privilege';
  end if;
  if v_grupo is not null and not (v_grupo = any (v_ordem)) then
    raise exception 'Grupo de conferência desconhecido.' using errcode = 'invalid_parameter_value';
  end if;

  with b as (
    select m.* from plt_privado.vw_tempo_montagens m
     where m.setor_id = p_setor_id and m.dia between p_de and p_ate
       and (m.origem = 'plataforma' or v_tr)
       and (v_ac.o_pessoa is null or v_ac.o_pessoa = any (m.montadores))
  )
  select jsonb_build_object(
           'rapida', count(*) filter (where b.situacao = 'conferir' and b.motivo = 'Rápida demais'),
           'longa', count(*) filter (where b.situacao = 'conferir' and b.motivo in ('Longa para o modelo', 'Acima do teto do setor')),
           'cortado', count(*) filter (where b.cortado),
           'clique_errado', count(*) filter (where b.clique_errado),
           'retrabalho', count(*) filter (where b.situacao = 'retrabalho'),
           'sem_registro', count(*) filter (where b.situacao = 'sem_registro'),
           'admin', count(*) filter (where b.situacao = 'admin'),
           'lote', count(*) filter (where b.lote),
           'decididas', count(*) filter (where b.decidida),
           'a_conferir', count(*) filter (where b.situacao = 'conferir'))
    into v_grupos
    from b;
  if v_grupo is null then
    select g into v_grupo from unnest(v_ordem) with ordinality as o(g, i)
     where (v_grupos ->> g)::int > 0 order by i limit 1;
    v_grupo := coalesce(v_grupo, 'rapida');
  end if;

  with b as (
    select m.* from plt_privado.vw_tempo_montagens m
     where m.setor_id = p_setor_id and m.dia between p_de and p_ate
       and (m.origem = 'plataforma' or v_tr)
       and (v_ac.o_pessoa is null or v_ac.o_pessoa = any (m.montadores))
       and case v_grupo
             when 'rapida' then m.situacao = 'conferir' and m.motivo = 'Rápida demais'
             when 'longa' then m.situacao = 'conferir' and m.motivo in ('Longa para o modelo', 'Acima do teto do setor')
             when 'cortado' then m.cortado
             when 'clique_errado' then m.clique_errado
             when 'retrabalho' then m.situacao = 'retrabalho'
             when 'sem_registro' then m.situacao = 'sem_registro'
             when 'admin' then m.situacao = 'admin'
             when 'lote' then m.lote
             else m.decidida
           end
       and (p_depois_fim is null or (m.fim, m.origem, m.id) < (p_depois_fim, coalesce(p_depois_origem, ''), coalesce(p_depois_id, 0)))
     order by m.fim desc, m.origem desc, m.id desc
     limit v_lim + 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'origem', b.origem, 'id', b.id, 'card_id', b.card_id, 'dia', b.dia, 'inicio', b.inicio, 'fim', b.fim,
           'movel', coalesce(nullif(btrim(c.titulo), ''), nullif(btrim(c.item_descricao), ''), t.cartao_nome),
           'pedido', coalesce(pd.numero, t.pedido_numero), 'modelo', mo.nome,
           'montadores', to_jsonb(b.montadores), 'ajudantes', to_jsonb(b.ajudantes),
           'execucao_s', round(b.execucao_s), 'padrao_s', round(pa.mediana_s),
           'situacao', b.situacao, 'motivo', b.motivo, 'lote', b.lote, 'cortado', b.cortado,
           'clique_errado', b.clique_errado, 'retrabalho', b.retrabalho, 'decidida', b.decidida,
           'decisao', case
             when b.origem = 'trello' and t.decisao is not null then jsonb_build_object(
               'decisao', t.decisao, 'motivo', t.decisao_motivo, 'quem', t.decidido_por, 'em', t.decidido_em)
             when b.origem = 'plataforma' and ev.id is not null then jsonb_build_object(
               'decisao', ev.dados ->> 'decisao', 'motivo', ev.dados ->> 'motivo', 'quem', ev.usuario_id, 'em', ev.ocorrido_em)
           end)
           order by b.fim desc, b.origem desc, b.id desc), '[]'::jsonb), count(*)
    into v_itens, v_n
    from b
    left join (select * from public.plt_cards where plt_cards.espiao is null) c on b.origem = 'plataforma' and c.id = b.card_id
    left join public.pedidos pd on pd.id = c.pedido_id
    left join public.plt_tempo_trello t on b.origem = 'trello' and t.id = b.id
    left join public.plt_tempo_passagens ps on b.origem = 'plataforma' and ps.id = b.id
    left join (select * from public.plt_eventos where plt_eventos.espiao is null) ev on ev.id = ps.decisao_evento_id
    left join public.plt_tempo_modelos mo on mo.id = b.modelo_id
    left join plt_privado.fn_tempos_padroes(p_setor_id, v_tr) pa on pa.modelo_id = b.modelo_id;
  if v_n > v_lim then
    v_itens := v_itens - v_lim;
  end if;
  select array_agg(distinct x::uuid) into v_ids
    from (select jsonb_array_elements_text((r -> 'montadores') || (r -> 'ajudantes')) as x from jsonb_array_elements(v_itens) r
          union all select r -> 'decisao' ->> 'quem' from jsonb_array_elements(v_itens) r) q
   where x is not null;
  return jsonb_build_object(
    'setor', jsonb_build_object('id', p_setor_id, 'nome', v_ac.o_setor_nome),
    'painel', v_painel,
    'grupos', v_grupos, 'grupo', v_grupo,
    'faixa_pct', (plt_privado.fn_tempo_regra(p_setor_id)).faixa_media_pct,
    'itens', v_itens, 'tem_mais', v_n > v_lim,
    'pode_decidir', true,
    'pessoas', plt_privado.fn_tempos_pessoas(v_ids),
    'conferir_n', (v_grupos ->> 'a_conferir')::int);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempos_dia(p_setor_id bigint, p_dia date, p_de date, p_ate date, p_usuario_id uuid DEFAULT NULL::uuid, p_modelo_id bigint DEFAULT NULL::bigint, p_trello boolean DEFAULT true, p_depois_fim timestamp with time zone DEFAULT NULL::timestamp with time zone, p_depois_origem text DEFAULT NULL::text, p_depois_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 50)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
declare
  v_ac     record;
  v_tr     boolean := coalesce(p_trello, true);
  v_dia    date := coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date);
  v_lim    integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_faixa  numeric := (plt_privado.fn_tempo_regra(p_setor_id)).faixa_media_pct / 100.0;
  v_mais   boolean := p_depois_fim is not null;
  v_num    jsonb;
  v_tab    jsonb;
  v_n      integer;
  v_linha  jsonb;
  v_ids    uuid[];
  -- SESSAO-47 (Bloco C): a configuração do painel e quem está desligado dele
  v_painel jsonb := plt_privado.fn_tempos_painel();
  v_marca  boolean := coalesce((v_painel ->> 'linha_padrao')::boolean, false);   -- a marca do padrão na linha do dia
  v_outros constant uuid := '00000000-0000-0000-0000-000000000000';
  v_fora   uuid[];      -- quem está desligado do painel neste setor
  v_tem_fora boolean;   -- há alguém desligado?
begin
  select * into v_ac from plt_privado.fn_tempos_acesso(p_setor_id, p_usuario_id);
  -- SESSAO-47 (Bloco C): quem está desligado do painel aparece como "Outros"; o funcionário,
  -- olhando os tempos dele (é só o que ele vê), continua com o próprio nome. Com ninguém
  -- desligado (v_tem_fora falso), o plano sob medida tira essas contas da consulta: custo zero.
  v_fora := plt_privado.fn_tempos_desligados(p_setor_id, case when v_ac.o_lider then null else v_ac.o_pessoa end);
  v_tem_fora := cardinality(v_fora) > 0;

  -- a tabela do dia (por cursor — fim, origem, id)
  with b as (
    select m.* from plt_privado.vw_tempo_montagens m
     where m.setor_id = p_setor_id and m.dia = v_dia
       and (m.origem = 'plataforma' or v_tr)
       and (v_ac.o_pessoa is null or v_ac.o_pessoa = any (m.montadores))
       and (p_modelo_id is null or m.modelo_id = p_modelo_id)
       and (not v_mais or (m.fim, m.origem, m.id) > (p_depois_fim, coalesce(p_depois_origem, ''), coalesce(p_depois_id, 0)))
     order by m.fim, m.origem, m.id
     limit v_lim + 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'origem', b.origem, 'id', b.id, 'card_id', b.card_id, 'inicio', b.inicio, 'fim', b.fim,
           'movel', coalesce(nullif(btrim(c.titulo), ''), nullif(btrim(c.item_descricao), ''), t.cartao_nome),
           'pedido', coalesce(pd.numero, t.pedido_numero), 'modelo_id', b.modelo_id, 'modelo', mo.nome,
           'montadores', to_jsonb(case when v_tem_fora and b.montadores && v_fora
                                       then plt_privado.fn_tempos_visiveis(b.montadores, v_fora) else b.montadores end),
           'ajudantes', to_jsonb(case when v_tem_fora and b.ajudantes && v_fora
                                      then plt_privado.fn_tempos_visiveis(b.ajudantes, v_fora) else b.ajudantes end),
           'execucao_s', round(b.execucao_s), 'padrao_s', round(pa.mediana_s),
           'situacao', b.situacao, 'motivo', b.motivo, 'lote', b.lote, 'retrabalho', b.retrabalho,
           'cortado', b.cortado, 'decidida', b.decidida, 'desfecho', b.desfecho)
           order by b.fim, b.origem, b.id), '[]'::jsonb),
         count(*)
    into v_tab, v_n
    from b
    left join (select * from public.plt_cards where plt_cards.espiao is null) c on b.origem = 'plataforma' and c.id = b.card_id
    left join public.pedidos pd on pd.id = c.pedido_id
    left join public.plt_tempo_trello t on b.origem = 'trello' and t.id = b.id
    left join public.plt_tempo_modelos mo on mo.id = b.modelo_id
    left join plt_privado.fn_tempos_padroes(p_setor_id, v_tr) pa on pa.modelo_id = b.modelo_id;
  if v_n > v_lim then
    v_tab := v_tab - v_lim;
  end if;
  if v_mais then
    select array_agg(distinct x::uuid) into v_ids
      from jsonb_array_elements(v_tab) r,
           lateral jsonb_array_elements_text((r -> 'montadores') || (r -> 'ajudantes')) x;
    return jsonb_build_object('tabela', jsonb_build_object('itens', v_tab, 'tem_mais', v_n > v_lim),
                              'pessoas', plt_privado.fn_tempos_pessoas(v_ids));
  end if;

  -- os números do dia (todas as linhas do dia, não só a página)
  with b as (
    select m.*, pa.mediana_s as padrao_s
      from plt_privado.vw_tempo_montagens m
      left join plt_privado.fn_tempos_padroes(p_setor_id, v_tr) pa on pa.modelo_id = m.modelo_id
     where m.setor_id = p_setor_id and m.dia = v_dia
       and (m.origem = 'plataforma' or v_tr)
       and (v_ac.o_pessoa is null or v_ac.o_pessoa = any (m.montadores))
       and (p_modelo_id is null or m.modelo_id = p_modelo_id)
  )
  select jsonb_build_object(
           'montados', count(*) filter (where b.desfecho = 'concluida' and b.situacao <> 'descartada'),
           'validas', count(*) filter (where b.situacao = 'valida'),
           'conferir', count(*) filter (where b.situacao = 'conferir'),
           'sem_registro', count(*) filter (where b.situacao = 'sem_registro' and b.desfecho = 'concluida'),
           'montadores', (select count(distinct p) from b b2 cross join lateral unnest(b2.montadores) p
                           where b2.desfecho = 'concluida' and b2.situacao <> 'descartada'),
           'tempo_total_s', round(coalesce(sum(b.execucao_s) filter (where b.situacao = 'valida'), 0)),
           'mediana_s', round((percentile_cont(0.5) within group (order by b.execucao_s) filter (where b.situacao = 'valida'))::numeric),
           'media_s', round(avg(b.execucao_s) filter (where b.situacao = 'valida')),
           'com_padrao', count(*) filter (where b.situacao = 'valida' and b.padrao_s is not null),
           'abaixo', count(*) filter (where b.situacao = 'valida' and b.padrao_s is not null
                                        and b.execucao_s < b.padrao_s * (1 - v_faixa)),
           'cobertura_total', count(*) filter (where b.desfecho = 'concluida' and b.situacao <> 'descartada'),
           'cobertura_com_tempo', count(*) filter (where b.desfecho = 'concluida' and b.situacao not in ('descartada', 'sem_registro')))
    into v_num
    from b;

  -- a linha do dia por pessoa: os trechos do dia (plataforma) e as montagens
  -- do histórico que começaram no dia; o expediente do dia para sombrear
  with tr as (
    select case when v_tem_fora and t.usuario_id = any (v_fora) then v_outros else t.usuario_id end as usuario_id,
           t.inicio, t.fim_conta as fim, t.card_id, t.papel, t.descartado,
           (t.fim is not null and (t.fim_tipo in ('fim_expediente', 'sem_resposta', 'esquecido')
                                   or (t.corte is not null and t.fim > t.corte))) as cortado,
           coalesce(nullif(btrim(c.titulo), ''), nullif(btrim(c.item_descricao), '')) as movel,
           'plataforma'::text as origem,
           -- SESSAO-47 (Bloco C): de qual móvel é o trecho (a passagem) e, só com a marca do padrão
           -- ligada, o tempo padrão do modelo e o tempo do móvel — a tela desenha onde ele terminaria
           t.passagem_id as ref, pa.mediana_s as padrao_s, ps.execucao_s as movel_s
      from public.plt_tempo_trechos t
      -- SESSAO-47 (ensaio ×100): o card e a passagem de cada trecho vêm por BUSCA NA CHAVE, um
      -- trecho de cada vez (o "offset 0" impede o banco de trocar a busca por uma junção que lê
      -- a tabela inteira dos cards — num dia cheio, era o que mais pesava: 47 → 17 ms). A
      -- resposta é a mesma; com a marca desligada, a busca da passagem nem acontece.
      left join lateral (select c.titulo, c.item_descricao from (select * from public.plt_cards where plt_cards.espiao is null) c
                          where c.id = t.card_id offset 0) c on true
      left join lateral (select ps.modelo_id, ps.execucao_s from public.plt_tempo_passagens ps
                          where v_marca and ps.id = t.passagem_id offset 0) ps on true
      left join plt_privado.fn_tempos_padroes(p_setor_id, v_tr) pa on v_marca and pa.modelo_id = ps.modelo_id
     where t.setor_id = p_setor_id and t.dia = v_dia
       and (v_ac.o_pessoa is null or t.usuario_id = v_ac.o_pessoa)
    union all
    select case when v_tem_fora and p = any (v_fora) then v_outros else p end,
           t.inicio, least(t.fim, coalesce(plt_privado.fn_tempo_corte(t.setor_id, t.inicio, null), t.fim)),
           null, 'execucao', false, t.cortado, t.cartao_nome, 'trello',
           t.id, pa.mediana_s, case when v_marca then t.execucao_s end
      from public.plt_tempo_trello t
      cross join lateral unnest(t.pessoas) p
      left join plt_privado.fn_tempos_padroes(p_setor_id, v_tr) pa on v_marca and pa.modelo_id = t.modelo_id
     where v_tr and t.setor_id = p_setor_id
       and t.inicio >= v_dia::timestamp at time zone 'America/Fortaleza'
       and t.inicio < (v_dia + 1)::timestamp at time zone 'America/Fortaleza'
       and (v_ac.o_pessoa is null or p = v_ac.o_pessoa)
    order by 2
    limit 2000
  )
  select jsonb_build_object(
           'janelas', coalesce((select jsonb_agg(jsonb_build_array(lower(j), upper(j)) order by lower(j))
                                  from unnest(plt_privado.fn_tempo_janelas(p_setor_id,
                                         v_dia::timestamp at time zone 'America/Fortaleza',
                                         (v_dia + 1)::timestamp at time zone 'America/Fortaleza', null)) j), '[]'::jsonb),
           'trechos', coalesce(jsonb_agg(jsonb_build_object(
                         'pessoa', tr.usuario_id, 'inicio', tr.inicio, 'fim', tr.fim, 'card_id', tr.card_id,
                         'movel', tr.movel, 'papel', tr.papel, 'descartado', tr.descartado, 'cortado', tr.cortado,
                         'origem', tr.origem, 'ref', tr.ref, 'padrao_s', round(tr.padrao_s),
                         'movel_s', round(tr.movel_s))
                         order by (tr.usuario_id = v_outros), tr.usuario_id, tr.inicio), '[]'::jsonb))
    into v_linha
    from tr;

  select array_agg(distinct x::uuid) into v_ids
    from (select jsonb_array_elements_text((r -> 'montadores') || (r -> 'ajudantes')) as x
            from jsonb_array_elements(v_tab) r
          union all
          select tt ->> 'pessoa' from jsonb_array_elements(v_linha -> 'trechos') tt) q
   where x is not null;

  return jsonb_build_object(
    'setor', jsonb_build_object('id', p_setor_id, 'nome', v_ac.o_setor_nome),
    'painel', v_painel,
    'dia', v_dia, 'pode_decidir', v_ac.o_lider, 'pessoa_travada', not v_ac.o_lider,
    'faixa_pct', round(v_faixa * 100),
    'numeros', v_num,
    'linha', v_linha,
    'tabela', jsonb_build_object('itens', v_tab, 'tem_mais', v_n > v_lim),
    'pessoas', plt_privado.fn_tempos_pessoas(v_ids),
    'conferir_n', case when v_ac.o_lider and p_de is not null and p_ate is not null
                       then plt_privado.fn_tempos_conferir_n(p_setor_id, p_de, p_ate, v_ac.o_pessoa, v_tr) end);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempos_modelo_passagens(p_setor_id bigint, p_modelo_id bigint, p_de date, p_ate date, p_usuario_id uuid DEFAULT NULL::uuid, p_trello boolean DEFAULT true, p_sem_modelo boolean DEFAULT false, p_depois_fim timestamp with time zone DEFAULT NULL::timestamp with time zone, p_depois_origem text DEFAULT NULL::text, p_depois_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
declare
  v_ac   record;
  v_tr   boolean := coalesce(p_trello, true);
  v_lim  integer := least(greatest(coalesce(p_limite, 30), 1), 100);
  v_itens jsonb;
  v_n    integer;
  v_ids  uuid[];
  v_fora   uuid[];      -- quem está desligado do painel neste setor
  v_tem_fora boolean;   -- há alguém desligado?
begin
  select * into v_ac from plt_privado.fn_tempos_acesso(p_setor_id, p_usuario_id);
  -- SESSAO-47 (Bloco C): quem está desligado do painel aparece como "Outros"; o funcionário,
  -- olhando os tempos dele (é só o que ele vê), continua com o próprio nome. Com ninguém
  -- desligado (v_tem_fora falso), o plano sob medida tira essas contas da consulta: custo zero.
  v_fora := plt_privado.fn_tempos_desligados(p_setor_id, case when v_ac.o_lider then null else v_ac.o_pessoa end);
  v_tem_fora := cardinality(v_fora) > 0;
  with b as (
    select m.* from plt_privado.vw_tempo_montagens m
     where m.setor_id = p_setor_id and m.dia between p_de and p_ate
       and (m.origem = 'plataforma' or v_tr)
       and (case when coalesce(p_sem_modelo, false) then m.modelo_id is null else m.modelo_id = p_modelo_id end)
       and (v_ac.o_pessoa is null or v_ac.o_pessoa = any (m.montadores))
       and (p_depois_fim is null or (m.fim, m.origem, m.id) < (p_depois_fim, coalesce(p_depois_origem, ''), coalesce(p_depois_id, 0)))
     order by m.fim desc, m.origem desc, m.id desc
     limit v_lim + 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'origem', b.origem, 'id', b.id, 'card_id', b.card_id, 'dia', b.dia, 'fim', b.fim,
           'movel', coalesce(nullif(btrim(c.titulo), ''), nullif(btrim(c.item_descricao), ''), t.cartao_nome),
           'pedido', coalesce(pd.numero, t.pedido_numero),
           'montadores', to_jsonb(case when v_tem_fora and b.montadores && v_fora
                                       then plt_privado.fn_tempos_visiveis(b.montadores, v_fora) else b.montadores end),
           'execucao_s', round(b.execucao_s), 'padrao_s', round(pa.mediana_s),
           'situacao', b.situacao, 'motivo', b.motivo, 'lote', b.lote, 'cortado', b.cortado, 'decidida', b.decidida)
           order by b.fim desc, b.origem desc, b.id desc), '[]'::jsonb), count(*)
    into v_itens, v_n
    from b
    left join (select * from public.plt_cards where plt_cards.espiao is null) c on b.origem = 'plataforma' and c.id = b.card_id
    left join public.pedidos pd on pd.id = c.pedido_id
    left join public.plt_tempo_trello t on b.origem = 'trello' and t.id = b.id
    left join plt_privado.fn_tempos_padroes(p_setor_id, v_tr) pa on pa.modelo_id = b.modelo_id;
  if v_n > v_lim then
    v_itens := v_itens - v_lim;
  end if;
  select array_agg(distinct x::uuid) into v_ids
    from jsonb_array_elements(v_itens) r, lateral jsonb_array_elements_text(r -> 'montadores') x;
  return jsonb_build_object('itens', v_itens, 'tem_mais', v_n > v_lim, 'pode_decidir', v_ac.o_lider,
                            'pessoas', plt_privado.fn_tempos_pessoas(v_ids));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempos_procurar(p_setor_id bigint, p_texto text, p_trello boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_ac    record;
  v_txt   text := btrim(coalesce(p_texto, ''));
  v_num   integer := case when btrim(coalesce(p_texto, '')) ~ '^[0-9]{1,9}$' then btrim(p_texto)::integer end;
  v_nome  text;
  v_itens jsonb;
  v_ids   uuid[];
begin
  select * into v_ac from plt_privado.fn_tempos_acesso(p_setor_id, null);
  if not v_ac.o_lider then
    raise exception 'A conferência dos tempos é do líder do setor ou de um administrador.' using errcode = 'insufficient_privilege';
  end if;
  if v_num is null and length(v_txt) < 3 then
    raise exception 'Digite o número do pedido ou 3 letras do nome do móvel.' using errcode = 'invalid_parameter_value';
  end if;
  v_nome := case when v_num is null then plt_privado.fn_nome_comparavel(v_txt) end;

  with cards as (
    select c.id from (select * from public.plt_cards where plt_cards.espiao is null) c
      join public.pedidos pd on pd.id = c.pedido_id
     where v_num is not null and pd.numero = v_num
    union
    select c.id from (select * from public.plt_cards where plt_cards.espiao is null) c
     where v_nome is not null and c.nome_busca like '%' || v_nome || '%'
     limit 200
  ),
  achados as (
    select 'plataforma'::text as origem, ps.id, ps.card_id, ps.entrada_em as inicio, ps.saida_em as fim
      from public.plt_tempo_passagens ps
     where ps.card_id = any (array(select id from cards)) and ps.setor_id = p_setor_id   -- pelo índice do card
    union all
    -- o Trello em dois caminhos (cada um pelo índice dele: o número ou os trigramas do nome)
    select 'trello', t.id, null, t.inicio, t.fim
      from public.plt_tempo_trello t
     where coalesce(p_trello, true) and v_num is not null and t.pedido_numero = v_num and t.setor_id = p_setor_id
    union all
    select 'trello', t.id, null, t.inicio, t.fim
      from public.plt_tempo_trello t
     where coalesce(p_trello, true) and v_nome is not null and t.setor_id = p_setor_id
       and t.nome_busca like '%' || v_nome || '%'
    order by 4 desc
    limit 30
  )
  select coalesce(jsonb_agg(case when a.origem = 'plataforma' then jsonb_build_object(
             'origem', a.origem, 'id', ps.id, 'card_id', ps.card_id,
             'movel', coalesce(nullif(btrim(c.titulo), ''), nullif(btrim(c.item_descricao), '')),
             'pedido', pd.numero, 'modelo', mo.nome,
             'entrada_em', ps.entrada_em, 'saida_em', ps.saida_em, 'dia', ps.dia,
             'fila_s', round(ps.fila_s), 'execucao_s', round(ps.execucao_s), 'parado_s', round(ps.parado_s),
             'situacao', ps.situacao, 'motivo', ps.motivo, 'desfecho', ps.desfecho, 'lote', ps.lote,
             'montadores', to_jsonb(coalesce(eq.montadores, '{}')), 'ajudantes', to_jsonb(coalesce(eq.ajudantes, '{}')),
             'trechos', coalesce((select jsonb_agg(jsonb_build_object(
                            'pessoa', tt.usuario_id, 'papel', tt.papel, 'inicio', tt.inicio, 'fim', tt.fim,
                            'fim_tipo', tt.fim_tipo, 'corte', tt.corte, 'descartado', tt.descartado,
                            'segundos', round(tt.segundos)) order by tt.inicio)
                                   from public.plt_tempo_trechos tt where tt.passagem_id = ps.id), '[]'::jsonb))
           else jsonb_build_object(
             'origem', a.origem, 'id', t.id, 'movel', t.cartao_nome, 'pedido', t.pedido_numero, 'modelo', mo.nome,
             'entrada_em', t.inicio, 'saida_em', t.fim, 'dia', t.dia, 'execucao_s', round(t.execucao_s),
             'bruto_s', round(t.bruto_s), 'situacao', t.situacao, 'motivo', t.motivo, 'lote', t.lote_n > 1,
             'cortado', t.cortado, 'etiquetas', to_jsonb(t.etiquetas), 'montadores', to_jsonb(t.pessoas),
             'url', t.cartao_url) end
           order by a.inicio desc), '[]'::jsonb)
    into v_itens
    from achados a
    left join public.plt_tempo_passagens ps on a.origem = 'plataforma' and ps.id = a.id
    left join public.plt_tempo_passagem_equipe eq on eq.passagem_id = ps.id
    left join (select * from public.plt_cards where plt_cards.espiao is null) c on c.id = ps.card_id
    left join public.pedidos pd on pd.id = c.pedido_id
    left join public.plt_tempo_trello t on a.origem = 'trello' and t.id = a.id
    left join public.plt_tempo_modelos mo on mo.id = coalesce(ps.modelo_id, t.modelo_id);

  select array_agg(distinct x::uuid) into v_ids
    from (select jsonb_array_elements_text((r -> 'montadores') || coalesce(r -> 'ajudantes', '[]'::jsonb)) as x
            from jsonb_array_elements(v_itens) r
          union all
          select tt ->> 'pessoa' from jsonb_array_elements(v_itens) r, jsonb_array_elements(coalesce(r -> 'trechos', '[]'::jsonb)) tt) q
   where x is not null;
  return jsonb_build_object('itens', v_itens, 'pessoas', plt_privado.fn_tempos_pessoas(v_ids));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tiny_estoque_situacao()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when not plt_privado.fn_pode_alguma(array['logistica.estoque.ver', 'configuracoes.estoque.gerir']) then null else
    jsonb_build_object(
      'ligado_desde', plt_privado.fn_tiny_estoque_desde(),
      'na_fila', (select count(*) from public.plt_tiny_estoque_fila f where f.parado_em is null),
      'parados', coalesce((
        select jsonb_agg(jsonb_build_object('sku', pr.codigo, 'descricao', pr.descricao,
                                            'erro', f.ultimo_erro, 'desde', f.parado_em)
                         order by f.parado_em desc)
          from public.plt_tiny_estoque_fila f
          join public.produtos pr on pr.tiny_id = f.produto_tiny_id
         where f.parado_em is not null), '[]'::jsonb),
      'ultima_leitura_em', (select max(e.recebido_em) from public.eventos e
                             where e.tipo = 'estoque_fabrica' and e.payload ->> 'origem' = 'leitura'),
      'ultimos_ajustes', coalesce((
        select jsonb_agg(x.j order by x.criado_em desc)
          from (select l.criado_em,
                       l.contexto || jsonb_build_object('em', l.criado_em) as j
                  from (select * from public.plt_logs_atividade where (plt_logs_atividade.espiao is null or plt_logs_atividade.espiao = plt_privado.fn_espiao_atual())) l
                 where l.acao = 'estoque_tiny_ajustado'
                 order by l.criado_em desc
                 limit 5) x), '[]'::jsonb))
  end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_vinculo_buscar(p_tipo text, p_busca text, p_para_ajuste boolean DEFAULT false, p_limite integer DEFAULT 10)
 RETURNS TABLE(id bigint, rotulo text, detalhe text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with b as (select btrim(coalesce(p_busca, '')) as t, least(greatest(coalesce(p_limite, 10), 1), 20) as n),
  ok as (select plt_privado.fn_pode_criar_avulso() and char_length((select t from b)) >= 2 as v)
  select x.id, x.rotulo, x.detalhe from (
    select p.id, 'Pedido ' || p.numero as rotulo, coalesce(cl.nome, '') as detalhe, p.numero::bigint as ordem
      from (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p left join public.clientes cl on cl.id = p.cliente_id
     where p_tipo = 'pedido' and (select v from ok)
       and (p.numero::text like (select t from b) || '%' or cl.nome ilike '%' || (select t from b) || '%')
     order by p.numero desc
     limit (select n from b)
  ) x where p_tipo = 'pedido'
  union all
  select y.id, y.rotulo, y.detalhe from (
    select pr.tiny_id as id, coalesce('SKU ' || nullif(btrim(pr.codigo), '') || ' · ', '') || coalesce(pr.descricao, 'Produto') as rotulo,
           coalesce(pr.unidade, '') as detalhe
      from public.produtos pr
     where p_tipo = 'produto' and (select v from ok) and pr.situacao = 'A'
       and not exists (select 1 from public.plt_produtos_excluidos_tiny xp where xp.tiny_id = pr.tiny_id)  -- migration 107 (D-148)
       and (pr.codigo ilike (select t from b) || '%' or pr.descricao ilike '%' || (select t from b) || '%')
     order by pr.descricao
     limit (select n from b)
  ) y where p_tipo = 'produto'
  union all
  select z.id, z.rotulo, z.detalhe from (
    select c.id, plt_privado.fn_vinculo_rotulo('peca', c.id) as rotulo,
           case when c.arquivado_em is not null then 'Já entregue' else coalesce(s.nome, '') end as detalhe
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      left join public.plt_setores s on s.id = c.setor_atual_id
      left join (select * from public.pedidos where not exists (select 1 from public.plt_pedidos_excluidos_tiny xx where xx.pedido_id = pedidos.id)) p on p.id = c.pedido_id
     where p_tipo = 'peca' and (select v from ok) and c.tipo = 'unidade'
       and (p.numero::text like (select t from b) || '%' or c.item_codigo ilike (select t from b) || '%'
            or c.item_descricao ilike '%' || (select t from b) || '%')
       and case when coalesce(p_para_ajuste, false) then
                  c.ajuste_destino is null
                  and ((c.arquivado_em is null and s.codigo in ('devolucao', 'estoque', 'aguardo')
                        and c.reservada_pedido_id is null)
                       or (c.arquivado_em is not null
                           and (select a.dados ->> 'motivo' from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) a
                                 where a.card_id = c.id and a.tipo = 'card_arquivado' order by a.id desc limit 1) = 'entregue'))
                else c.arquivado_em is null end
     order by c.id desc
     limit (select n from b)
  ) z where p_tipo = 'peca';
$function$;
