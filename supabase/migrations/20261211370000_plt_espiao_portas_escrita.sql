-- ============================================================================
-- SESSAO-76 · A DÍVIDA DO ESPIÃO ZERADA: O FILTRO E A RECUSA NAS PORTAS QUE GRAVAM
-- GERADO por scripts/permissoes/espiao-filtro.mjs. NÃO EDITE À MÃO.
-- Só o corpo muda: cada leitura de tabela marcada passa a ver o real e o teste de
-- quem pergunta (de fora, a linha do teste não existe para a porta); as portas
-- que mexem no que não tem marca (cadastro, configuração, a pessoa real) recusam
-- de dentro de um teste, com a frase de sempre. Assinatura, dono e quem executa
-- ficam como estão. 170 funções (79 com a recusa, o "não grava" ou a troca).
-- ============================================================================

do $trava$
declare
  v_f record;
  v_hoje text;
begin
  for v_f in select * from (values
    ('plt_fn_ajuste_abrir(bigint,bigint,text,text)', 'cc3b62f73ee88d6f2624149239b63e9a', '79f635f7926ac35a8e3d070c09bc873e'),
    ('plt_fn_alocar_peca(bigint,integer,integer,bigint)', 'da8f7559f9d20ede0b384a9d9a7007ae', 'f8dd51fc6dafa1deec785634a957fe95'),
    ('plt_fn_anexo_miniatura(bigint,text,text,integer,integer)', '2eada4e2f2a676b7de35d2de27815690', '8521e8dec1b93c80d06a01db8c7573a6'),
    ('plt_fn_anexo_registrar(bigint,text,text,text,integer,text,integer,uuid,text,text,integer,integer)', 'f4d6ee1b6c31ba6bf668aaba85459a23', '647740e64f2a8f128f7dc477c3c66c0a'),
    ('plt_fn_anexo_remover(bigint,uuid)', '4cb351922487c79480001586427b8ac5', 'a474d02ca9583e4351e3b3d91a4ebf69'),
    ('plt_fn_area_salvar(bigint,text,boolean)', '8c78f91d57232982d421b97d27197247', 'bcc6f955c08a1d628663819c1949996f'),
    ('plt_fn_arquivar_card(bigint,text)', '704bf1066464fd1d97ba7721108ebc2a', '661c83ec5ff8b13440b59f402a6ba8f6'),
    ('plt_fn_arquivar_usuario(uuid)', '6b5082a975f98bd91b4a33d70a88f045', 'bfea4de29c06c6158b6a50165fc69eae'),
    ('plt_fn_automacao_arquivar(bigint,boolean)', '35518e2cb026110544b02bbb7353cf60', '6e9f5f66cdfd25940a36a9ce8ffc6ddd'),
    ('plt_fn_automacao_excluir(bigint)', '8c4e856fb88469a4efd17b9f53d338c7', '264213014456dda3f5fdb1998f200b53'),
    ('plt_fn_automacao_ligar(bigint,boolean)', '3d87fa3d8c6b9e424547226506e55780', '6042fb5081e3f91b527e24e75cbdaca3'),
    ('plt_fn_automacao_salvar(bigint,text,text,jsonb,jsonb,jsonb)', 'd0ab7d2796b3cb4d60da7faaff8a18c5', '29ccc31e12528cf3d22cc9af3522141c'),
    ('plt_fn_aviso_definir(text,boolean,uuid)', '765a71c8a09beb694d36a9e8fa4c3dd8', 'f5c3f4888aac67d24b11fb0e778cace2'),
    ('plt_fn_aviso_entrega_salvar(jsonb)', '27eada393b995e712d23d323b330d8eb', 'b4c8e920cb0fe8b98b18dd5e82457ef8'),
    ('plt_fn_avulso_concluir(bigint,text,uuid)', '3a9a88a889858854abfc1f688fa638d4', '2d9810d10f188fdf622d3e283489cc43'),
    ('plt_fn_avulso_criar(text,text,date,date,uuid[],bigint[],text,bigint,bigint,uuid,text)', 'ba277e8564be542c928e1b3f65111dfe', '31483d7798d99f8da59caa144aa94243'),
    ('plt_fn_campo_arquivar(bigint,boolean)', 'c5ebdd86f0aa22de03305486f12c5a44', '515d65ccd0132b08d2f0e9c34dba1518'),
    ('plt_fn_campo_excluir(bigint)', '3834f362794a709acca7bbb4db295e5f', '2466af8be06678a51d621a506ce25f8d'),
    ('plt_fn_campo_salvar(bigint,text,text,text[],boolean,boolean,boolean)', '80e26a71b315ea0cd038bcc826a6d013', '89c08bd29778e7a7d973c1e77dfd230c'),
    ('plt_fn_card_capa(bigint,bigint,uuid)', '0313599e342a196adab1f90610ad9047', '53b9ad761aa1c7b5263ff23e5b8a365f'),
    ('plt_fn_card_comentar(bigint,text,uuid[],uuid,uuid)', '9c2be90c42232cfb285898ccb5854d7f', '16d28e418dce74308fd794468a1a9cd8'),
    ('plt_fn_card_editar(bigint,jsonb)', '7b061c1d4a18d4060b0e54fce3de7d71', 'dc6634eb10f103527faf426f71bce33c'),
    ('plt_fn_card_esquecido_responder(bigint,boolean,uuid)', 'ef2d5a14be0e986153a0119239a8512e', '2dd56d432fb44812b53b44453f57691e'),
    ('plt_fn_card_etiqueta(bigint,bigint,boolean)', '5d0dadd79f128fee6545c168499e1761', '2317ab676df0648abbe7170dbb630f44'),
    ('plt_fn_card_mensagem_apagar(bigint)', '1205ce11d30fad5939461496a05da051', 'c72504a9b55832c8086a67fa04527d9c'),
    ('plt_fn_card_mensagem_editar(bigint,text)', '8163def2a451c495eae92b9508c61a1a', 'dea0e43240eb88c173fe85345842094f'),
    ('plt_fn_card_mover_para_fila(bigint,bigint,bigint,text,text,uuid)', '07d2193e8a267fdd0629b495bdf1387b', '0e9f103b411d3c803f08cac3c15b5d7e'),
    ('plt_fn_card_parar(bigint,bigint,bigint,text,uuid)', '208907b9a4cedf623a5e490ba72df01f', '8a32b04eced23b673bedb22b9ced994d'),
    ('plt_fn_card_pausar(bigint,bigint,text,uuid)', 'c0dece6a0caf278f8e469bf5cbfbdcc3', 'eac562bb843ba3ce7f6bbf1769b51674'),
    ('plt_fn_card_prioridade(bigint,text)', '1b4683e30580c052e2399f25d9382657', 'a6482f5c135bfc9c037988228696d47d'),
    ('plt_fn_card_responsavel(bigint,uuid,boolean)', '94c0497ab1f33af3e99fb22c85e6e4fe', 'a5b3202f21c3df191113674ba41f1cdd'),
    ('plt_fn_card_responsavel_setor(bigint,bigint,uuid,boolean)', 'daa12e4555dc782018fc2e43a62cef5e', 'c59a766796b13e8cbd4ac0a3190d7180'),
    ('plt_fn_card_retomar(bigint,uuid)', '5bdbcc3d6bf7d145a95cf4d5f4e0f840', '3724317764884d8f7dedfec71c095831'),
    ('plt_fn_card_voltar_pcp(bigint,text,bigint,text,text)', 'ba756353faeea973ca6c9028c71b554d', 'ce590bae10f52a78884f389076d65aba'),
    ('plt_fn_cargo_arquivar(bigint,bigint)', 'd2fd185d4a396a490d8aed3b619abfdd', 'ad237f239e3dff2f5009e98f52c024de'),
    ('plt_fn_cargo_salvar(bigint,text,text,text,text[],text)', 'ceff5ad0d657886f3bd30c0dacba7952', '8995fc73c6c8c9600089a179f5d589ce'),
    ('plt_fn_chat_abrir_particular(uuid)', '9cc723bbccdb18784941e02710959d68', '56fa8d26a98f0a1b4e3d630a43ba17f3'),
    ('plt_fn_chat_adicionar_membros(bigint,uuid[])', '79eac3685ff997009cb58acb0ee78845', '5fc875dcd8646c454cc8cfd1fc5189dc'),
    ('plt_fn_chat_apagar_v2(bigint)', '1ef11ea2fabe2ec7ba6cc68c1d08a113', '07e61d24f59f00ca983143f80567ffb3'),
    ('plt_fn_chat_cancelar_evento(bigint)', 'e69e23337e4a6259d057fb8ad9acb770', 'bc62e01d9c449bcf3d63006d7c0d91a8'),
    ('plt_fn_chat_ciente(bigint)', '3776e486f6903bb2cb9779e84298a95f', '01aae30edaa7f5fc206c5eda237d5601'),
    ('plt_fn_chat_definir_config(text)', '6271750bf1117c8c4b0fe578bca23653', '9830b4a0d7a1f7aa0bfff978ef0c102f'),
    ('plt_fn_chat_definir_papel(bigint,uuid,text)', '9ec46e6e92f86b74de60e4633a0a038a', 'fbd885070e7b7634b1056ac3f02fabfc'),
    ('plt_fn_chat_editar(bigint,text)', '4a8111eaa61122984b1ac3691cf1e5d4', '49aff33cdcd54d3c57da2b504542e5cf'),
    ('plt_fn_chat_editar_conversa(bigint,jsonb)', '986ef8a02d7946db8c6316242e44576a', '1d400f71ffb419128cecbcedd324244e'),
    ('plt_fn_chat_editar_evento(bigint,text,jsonb)', '99c2775fab26f488f35969646a11bf25', 'ca7c621a61608f181cdc8c8aaef2d353'),
    ('plt_fn_chat_encaminhar(bigint,bigint[],uuid)', 'c1b84779aa0210c077bfff3e1a4f30f2', 'd1eae999768e4c0b306f456c830c9b04'),
    ('plt_fn_chat_encerrar_enquete(bigint)', '7856463b19b297f213f52f018b55584f', '920ee6856f586b14f7623fabf99581ae'),
    ('plt_fn_chat_entrar(bigint)', 'e74f425e1ef25eee23f93a94b955bc90', '1bed36a973ec00a3c81377c22497b5ef'),
    ('plt_fn_chat_enviar_v2(bigint,text,text,jsonb,bigint,uuid,boolean)', '21e30759989588bd82e1774bcedf3b38', '2e706d5dfab4efa87a66483835eeb2a6'),
    ('plt_fn_chat_excluir_grupo(bigint)', '4c879b229e7681f6a69d83a4243ba3d6', '52eea92b441b707157747f0990e7ea16'),
    ('plt_fn_chat_favoritar(bigint,boolean)', '6dea1b1615dd1e765b82501dca133cca', '671b6ed8ac12ff12aa6f949a9329bd5a'),
    ('plt_fn_chat_figurinha_acao(bigint,text,bigint,bigint)', '726d82d19cfe05c81b27d14696fa5a0f', '65f6423b5b2947da5b67191667765c93'),
    ('plt_fn_chat_figurinha_importar(text,boolean,integer,integer,integer,bigint)', 'a66282aaec1246d249624d08265374e3', '54e57f70ead2cd1f92d1db5070bb6863'),
    ('plt_fn_chat_figurinha_pacote(text,bigint,text,boolean,bigint[])', 'e6097bc3f3f2a7f68be526737aa5c0ec', '5d65105f1b46cbf897fd6a61458a51e4'),
    ('plt_fn_chat_fixar_mensagem(bigint,boolean)', '482fa2c46266a17573c1f1fec08005e4', 'd92aeb6224fa1e18bf5bab12b6944aad'),
    ('plt_fn_chat_gravacao_config_salvar(text,boolean)', 'b1d2381f00e7f2271eb8c3a6ee0cfa6a', '244cac7d95865a1aaa63116b4678f68c'),
    ('plt_fn_chat_lembrar_ciencia(bigint)', '60c0aca5c63c7eaa9c9ea1a11ad5f135', '129a167cb0bc4ca3303c5f702dbb9046'),
    ('plt_fn_chat_marcar_lida(bigint,bigint)', '159eec9e26c8bf79cab644cee5dbb527', 'c4625fd2205281de2c070289d1075bd7'),
    ('plt_fn_chat_marcar_ouvido(bigint)', '6393019e805980d27faa6bd796e885df', '252e5fccef4c6eae4e159c3461bdcafc'),
    ('plt_fn_chat_preferir(bigint,text,timestamp with time zone)', 'a48ea47df4f24e317b810a7c72fcdcf4', '05c9aa227577941c8c2994902e1f26ed'),
    ('plt_fn_chat_push_assinar(text,text,text,text)', '59c9ccb406a5bb373434d51adf9d2796', 'fe22b6d67fd16c23891192d544c15b2b'),
    ('plt_fn_chat_push_cancelar(text,bigint)', '12ae2a5dd6fcf9d09ac2b3f90594cf27', 'dfffad34d1b99ff26874489d4bb90704'),
    ('plt_fn_chat_reagir(bigint,text)', '6f9183842f72d13f464224f83f3a0403', '7666a52b3c3c7e168084e1a9b971b001'),
    ('plt_fn_chat_recurso_desligar(text)', '7e515ceca2848adc31aa5b2748291f9e', '84c1da08bf3a61f98d7f939573982840'),
    ('plt_fn_chat_remover_membro(bigint,uuid)', '0e1fa8b6dda178a0515156c7ab3967d2', 'e52256bff955b3743c1020a37aa82828'),
    ('plt_fn_chat_renomear_canal(bigint,text)', 'f94b8efcf7b92eb384367bbadb2b6fa6', 'b4c6f46b9f38c7729fa44c65a7db7582'),
    ('plt_fn_chat_responder_evento(bigint,smallint)', 'be81f700c5f0125d3bc837afbf491478', '2638c86fb0ac9627f0ebd5a66135519f'),
    ('plt_fn_chat_sair(bigint)', '25fd96c51ff31d43738120ce1dd78845', '0e49f899e3000cfa27f16c392fd2b0a2'),
    ('plt_fn_chat_votar(bigint,smallint[])', 'cadaca37f7589677ed5a702c1be78ddd', '88d2824cd02017444760c0b45971e6c4'),
    ('plt_fn_concluir_producao(bigint,text,text,uuid)', '1c051ae477bfc62f6ef2114d0fa5cfec', '882aa63e4a3106d10672394929c3b81e'),
    ('plt_fn_definir_id_producao(bigint,text)', 'fcf932ab9bcbc9823bedfffd1ea88ac5', '860206bf0d882c4bb6898ca820986c5e'),
    ('plt_fn_definir_limite_execucoes(bigint,integer)', 'b02d6c4c13a98515afd8876a3d1d3e03', '41ec9aec21543755977a66a6bed91ed7'),
    ('plt_fn_definir_nascimento(uuid,date)', '2c10f9a02c837652cf47afaa1367ecae', 'bd848c393727c64b54f30a77eae16dce'),
    ('plt_fn_desarquivar_card(bigint,text)', '8e95102633a9646e1302201ac36ee563', '19cdbe5e639a0885b7af33d05be45b5e'),
    ('plt_fn_desarquivar_usuario(uuid)', '724904e2e0ea69a4daa355765a0ac621', 'd82cbcf4692c517114b4da6f07a1c9ac'),
    ('plt_fn_destino_decidir(bigint,jsonb)', 'd579cc65b8e51bd9c384a3239faec98d', 'ebcd2f3c52bcb2cccf12c8a7647ad044'),
    ('plt_fn_devolucao_decidir(bigint[],text,jsonb,text)', '71e7b6a683c8903f3dfe3765b210c295', '62177562d4e4d081b8f25091786e76dc'),
    ('plt_fn_disparo_corrigir_nome(uuid,text)', '5a19144610eb31da8f0fe0bc4e554205', 'b490a7e1fc3edc335e3b8bd63659786f'),
    ('plt_fn_entrega_corrigir_dia(bigint,date,text)', 'c45c839d2da0e8e3d1bfeca12f65c740', 'c7e908f58533ad784110f0ee1cc11ef6'),
    ('plt_fn_entrega_desfazer(bigint,bigint,text)', 'dc5acbc2eb7c4ffbc34808d7d9f6bf7e', 'c069e2d33bbfaf401a86e7c2a4879ce6'),
    ('plt_fn_entrega_nao_realizada(bigint,bigint,text,date,boolean)', 'b063ea774c56f112727dd80db5de0c18', '3832bcca29c95db670c7ee8ccecc1d19'),
    ('plt_fn_entrega_parcial(bigint,bigint[],bigint,text,boolean,text)', 'a231e7668a92f36a96c4e0d79f90b841', 'b7527327bf5c8eaffe4b44526fb1adf0'),
    ('plt_fn_entrega_parcial_revogar(bigint,text)', '28c80e779da7e016277a88761e07a68f', '7e3a2d852fe34237b474ddd0a00bdf09'),
    ('plt_fn_equipe_definir(date,bigint,uuid[],integer)', '184f744859375d3848a7507bf3558912', 'ee033e7e83cc970ecaaa82c7ea818740'),
    ('plt_fn_estoque_baixar_personalizada(bigint,text)', 'c0c679f57a08751be14305393fe8b37f', 'bc29508cdb1ef0f0d9fc690aa8cd7b84'),
    ('plt_fn_estoque_definir_cobertura(integer)', 'bf489ea0dafced7c160a39fe00b7c04d', '26c82ff69f414a67df633be79ebc07fd'),
    ('plt_fn_estoque_definir_corte(integer)', 'a5ce6c9eb7b3a2b1d4cc8e147a4c07fc', '7ffd6657a2697bdd3aaff7a36ee02cef'),
    ('plt_fn_estoque_definir_imagem(bigint,text)', '44295fa3eb9f6ddef455d4b92d77c724', '0f250183770cd362336e4073cfc85871'),
    ('plt_fn_estoque_definir_minimo(bigint,numeric)', '24f0635ed75a3c154b7b7d81da12d076', '43728630c880d6c0680efb226ca33689'),
    ('plt_fn_estoque_definir_top_x(integer)', 'b6beb44bb88d49b4a1d2c7e92de56c21', '428d9f62857e1218a5aeca781131fbaf'),
    ('plt_fn_estoque_lancar_reposicao(bigint,integer,uuid)', '178d2e253ffd59190214e00d6335c0e1', '8b95088e26c1415c5f0ccf45b46fab18'),
    ('plt_fn_estoque_minimo_automatico(bigint)', '5612e19c55e44a7e537e7b6414f41e6e', 'd88ab188a5d32f9462bb6e6d57adc359'),
    ('plt_fn_estoque_movimentar(bigint,text,integer,text)', '253b618c8783eac7136aa0f1bd77622d', 'df460e2476229db2c3cddc9bc8e9b8c3'),
    ('plt_fn_estornar_evento(bigint,text)', '1c73756f5b99e9384d4951b648340b19', '9566c26bdf66bf4f5d441544bab822d9'),
    ('plt_fn_etiqueta_arquivar(bigint,boolean)', '90f6e0c083008fd0a446e9f90d416494', '901295decf0f77e4a8e9bdc55989bf64'),
    ('plt_fn_etiqueta_excluir(bigint)', 'cc307e2374ff7ef3f749de3b7e3a0c5d', 'd84eff7fe0514835ff6067f9df2c4307'),
    ('plt_fn_etiqueta_salvar(bigint,text,text)', '7c3fd5d1d76a2a6db2eb72faf90ca580', '98a5899c76494ce691b33dc7463066bf'),
    ('plt_fn_excluir_usuario(uuid)', '6a6b9b55e409ce0a5411161f21772fd3', '9ae6cdef8c273803801bbf3c885771db'),
    ('plt_fn_geo_marcar(text,text,double precision,double precision)', '113baa725a6cf4977d43cea0d92904b6', 'e38b9582370f9e70aea007f55927ca70'),
    ('plt_fn_lancar_rotas(bigint)', 'bd7126adcd0b6cdf6ef9a479397ff63d', '0b8464bbe2ea2a632f0af91428a31261'),
    ('plt_fn_liberar_peca(bigint,integer,text,boolean,text,text)', '6fa8cf0a538c5c1bfc4526661ab4bd30', '26e577019026002a9690675f54ce6289'),
    ('plt_fn_lote_soltar(bigint,bigint,text,text,uuid)', '5dd8b8c7b0eb361a6b7d1dd6d91894d8', 'e7de919c1dfc24d79cc93c8cb4c06e36'),
    ('plt_fn_medir_tela(uuid,text,text,boolean,integer,integer,numeric,integer,integer,integer,text,text)', '43fbce2328406d36f48d86e19c2eeb25', '2b53ef5dce2f549bb2341ea48c844bca'),
    ('plt_fn_montar_juntos(bigint[],uuid)', '712adfb1a292c334a0d2d6796a551ab9', '7e289dfc7b695bc5029e7c04a1807e2b'),
    ('plt_fn_motivo_salvar(bigint,text,text,integer,boolean,boolean)', 'aa796e83468ba3ee193bbfe65ecda449', 'f49cf3d7a3bfbaf4a25c3778b1721b89'),
    ('plt_fn_mover_card(bigint,bigint,bigint,text,text,uuid)', '3417bde28b89e75ad20ce6d26df5785c', 'b6864890ab4861d5739a75acf5eb5c2f'),
    ('plt_fn_ordenar_rota(date,bigint,bigint[],integer)', '042c408947c278340eb28cd4df01face', 'b369f104e55c8329749aec763020e71c'),
    ('plt_fn_parada_avulsa_concluir(bigint,boolean,text)', '98eb35e1d74a67622ef1aed6e1234962', 'cd0d64f3b8f601f3b9e7eadd7713255d'),
    ('plt_fn_parada_avulsa_remover(bigint,jsonb)', 'c1fa0819d42c92d596d359b11844c2aa', '10cc2ca39b55b5dd7bd4e8e1cdfdc935'),
    ('plt_fn_parada_avulsa_salvar(bigint,date,bigint,integer,text,text,double precision,double precision,text,jsonb,uuid)', '0d123b695c3acbd322975fd924f8cdc9', '8604bfef14fa34429703fb7c6a5a62d3'),
    ('plt_fn_pcp_ajustar_pedidos(bigint[],text,text)', 'e599c8527ba1a2b150f3a69b6e67366f', '383a87a4a5ed54f950a52eb771b47350'),
    ('plt_fn_pcp_aviso_resolver(bigint)', 'ee99d783510f0c2d0256f694e8e80053', '57004e59b3190b902c7e712d3b1506b4'),
    ('plt_fn_pcp_cancelar(bigint,text)', '9cf6bc389702a22f47daaf516591d74b', '5d066d086fea1046eabfee752996fdf5'),
    ('plt_fn_pcp_devolver(bigint)', 'f6b7b6f6721a915f1d9fdc838fdae776', '392074b9eebef2ed3b2a6e90471f0019'),
    ('plt_fn_pcp_liberar(bigint,jsonb)', 'a1453d9e8ca44e52e0e90ece744e81c6', 'ab0ba0c10f3af4fffe1dc22599af3aee'),
    ('plt_fn_pcp_ocultar(bigint,boolean,text)', '7c1370d25969b34849909e6798e2f5a6', 'd3299ba90c00540903e6bd66ffa325be'),
    ('plt_fn_pcp_ocultos_dias(integer)', '8855b12c9bc29aa39efa1623568242c5', '44df033b4cf275363ef3dd806e20ec08'),
    ('plt_fn_pcp_standby(bigint,bigint,text)', 'cb10b0c159725a794055d8fd548fc697', '03664e94544d875fffc923dbc4147954'),
    ('plt_fn_pcp_standby_sair(bigint,text,text)', '38039c018d42e78fa697690c9bc85b97', '5e2cebcdb788c562eb9e0a66a99c88f1'),
    ('plt_fn_peca_cancelada_recuperar(bigint)', 'f404f1f7f7377289ae6efdd20574758a', 'f5872a17e589675005cb9a1c6bfe7ea9'),
    ('plt_fn_pedido_data_entrega(bigint,date,boolean)', '56aa77eeb07b32ecfc23a18e179f40c0', 'f95e58a03cdcad1ef75ef46da1babb10'),
    ('plt_fn_pedido_devolver(bigint,bigint,text,bigint[])', 'ab6043dddc1b7a5725e4c902b51eb37f', '0a3c77ee4eeea3d3ed40881c8d9dce22'),
    ('plt_fn_pedido_endereco_restaurar(bigint,boolean)', 'a257e1436ee0aab44747d73cb7b7baba', '42c8047a967fe55d0263b01da6b59a92'),
    ('plt_fn_pedido_endereco_salvar(bigint,jsonb,double precision,double precision,boolean)', 'f8b70c2dca253fd536916ee4bb3cd798', 'ce5c305c138a2682a23a1f244379d7d2'),
    ('plt_fn_pessoa_ajustar(uuid,text[],text[])', '06c9f66b90b6b2bcd5bc427bf69ac31c', 'cba4e883ac851107f75d16cc6b4043f2'),
    ('plt_fn_pessoa_cargo(uuid,bigint,text[])', 'dc08c75d86acc0b94c3ccf6cf2337a5d', 'b1c7786ee47f0e2767e57d14ce605d42'),
    ('plt_fn_pessoa_entrar(bigint,uuid)', '73f01bba342bf3cd01037bfb162a403f', 'd53d773711203e9b86e66c8e0d061c39'),
    ('plt_fn_pessoa_pausar(bigint,text,uuid)', '8f66f28a2412d018ca00a62eb7dd4b6c', 'ae5a5751b1c7355f4b13e6eb7aaa7673'),
    ('plt_fn_pessoa_sair(bigint,text,uuid)', '8b113255bae5c0ac78c25bfc796ba5af', '8f8ae51d2617156ece3e1cbb92d68e3d'),
    ('plt_fn_produto_definir_tipo(bigint,text)', 'a6e301a7c0b72b5cc9471c177b07ec8e', '7336b22c8470712c9be28f5041aacd6b'),
    ('plt_fn_programacao_nao_avisar(bigint,boolean)', '558861c7318c41c15454f3668992c200', 'bb6fc665e51b99930246b376af36990d'),
    ('plt_fn_programar_entrega(bigint,date,bigint,integer,jsonb)', 'cc4dd5c68f94d503d0273334a8a557a6', '7c59d2aee930d5a5d22c191a1732a20e'),
    ('plt_fn_programar_rota_paradas(date,bigint,integer,bigint[],jsonb,jsonb)', '99f317a8f9d80e35ebf1ce3004e594fb', 'cdf772398c52587e9ae6893632a32892'),
    ('plt_fn_registrar_entrega(bigint,text,boolean,date)', '936a88f391011dc6e577b5708ead34bf', '43f840d8c08d578ab2ebf0e95781da8a'),
    ('plt_fn_registrar_log(text,text,jsonb)', '7752a09b26f4096be603feca9da22b21', '5c46654b659353d0a10de771826ad3ae'),
    ('plt_fn_registrar_parecer(bigint,text,text,uuid)', '88e16f2327b75c3cb19b55c4c40f056a', 'd3cbd3cac85f1b054330b3536f464b67'),
    ('plt_fn_resolver_danificado(bigint,bigint,bigint,text,text)', '25ef0c03df88f3865e50263c10c368c5', 'eebd060b781cc86813199bce8043aac8'),
    ('plt_fn_rota_sai_as(date,bigint,integer,time without time zone)', '10afd1374bb9567e20f3510eb9d28e2f', '9a6c700b69056e9f57a85934f88e2181'),
    ('plt_fn_senha_decidir(bigint,boolean)', 'a654fcaac6e23046fb54829021c55d99', 'f5700f026cd90134e8a9a7d63f0c20c5'),
    ('plt_fn_setor_auxiliar_todos(bigint,uuid)', 'e7d6da131d97662fcbaac89615738d1f', '3e4a05439c3f65f66b39dc3759b5af57'),
    ('plt_fn_setor_qualidade_definir(bigint,text[],text[])', '86daddb3c75b9856b29cdf2c5d377a51', '15ab98a5bae0b28e92bd8b5ac30aa318'),
    ('plt_fn_soltar_card(bigint,bigint,text,text,uuid)', '6e09be3eb2d09b5182471343a4a4a7db', 'f93a1024592280df8d018688e73d39d0'),
    ('plt_fn_sugestao_aprovar(bigint)', 'ceeb93d039c66c2f462e07074da1a5d5', '15e4c523b4e24916429cf1d8580400c6'),
    ('plt_fn_sugestao_criar(text,text,integer,jsonb,bigint,text)', 'b2ee73c9455ed4da650785c77d3fa7fc', '860f472ed9923241f5adde4dd7e5e4be'),
    ('plt_fn_sugestao_mover(bigint,text,text)', 'e189a7b45cef707b8b135c275587ea38', '23cfd425af3aa4a0131c27d7fd9d8d8a'),
    ('plt_fn_tarefa_pausar(bigint)', '4955610aa9b92a60cbbbabe7e3598bba', 'e62cc8b994f8aaad1a2a2e72478fcfbd'),
    ('plt_fn_tempo_config_salvar(date)', 'dfb255895c07a0d04e973e31fbd5ffe2', '0e6f537e5c8721e2de15ad064167b5cf'),
    ('plt_fn_tempo_decidir(bigint,text,text)', '8b34952c73bc6626f78aebf678c2273f', '45dfd33bb258a119e65b6a6f23a9e7aa'),
    ('plt_fn_tempo_equipe_salvar(bigint,uuid,text,text)', 'dcf82a92b31dbcb1bec0194a7840a21e', 'aeb11cafbdeaebd2b30b17beed56fb9f'),
    ('plt_fn_tempo_excecao_remover(bigint)', '9338bcf3d83b2297bbade0e222e819ec', '956e17af76f193149dcab8e443544125'),
    ('plt_fn_tempo_excecao_salvar(bigint,bigint,date,text,text,jsonb)', '85085df6486cfba6f3ca0d22215fddbb', '438f5b49d0126617caa06b6eadebd908'),
    ('plt_fn_tempo_expediente_salvar(bigint,jsonb,boolean)', 'da0331ca0f8b9eccb809fdff1aee2e72', '196fab11073d43d3b4e447d2893f6ddc'),
    ('plt_fn_tempo_hora_extra_cancelar(bigint)', '0df97d723d8fc99aba7e46c1852fbec4', 'bb23309b4522c6c98e57e16483bff791'),
    ('plt_fn_tempo_hora_extra_salvar(bigint,uuid,timestamp with time zone,timestamp with time zone,text)', '773431a899338546700679e1dfe4b5c7', 'db4571249f9e2dfeab35c957f4397d77'),
    ('plt_fn_tempo_modelo_confirmar(bigint,text)', '233ff8ee35b16fa7a7223862949707c3', 'c61aaacf988d7e701868a54552e2931c'),
    ('plt_fn_tempo_modelo_juntar(bigint,bigint[])', '9cb4d8c39bfc4ea8841693b94cc21bfe', 'ca46b8eaef9a907359ccf89671584d69'),
    ('plt_fn_tempo_modelo_separar(text,text)', '38fd24379a89a7195a9924198dac743b', '2a736a49ba4ca8036c27dd30a859fc85'),
    ('plt_fn_tempo_recalcular(date,date,bigint)', 'a57f100d6bd9f8e8b189422fd1139ca0', 'a392094c2e59850195380f29dc508cc0'),
    ('plt_fn_tempo_regras_salvar(bigint,jsonb)', 'd89a748219a171190df962408d81c2be', '495c0c11b508ef0c3e3a882d0e585337'),
    ('plt_fn_tempo_trello_decidir(bigint,text,text)', '6f752a87f9bb36a55edc9e15b0e9f2a2', '2423cf3520dc394c46b59a51af5adbc9'),
    ('plt_fn_tempo_trello_ligar(text,bigint,text)', 'bff78b74c14da640a14c9ac0caae248a', '17b9b05055a2566954d4a798b1f91b6d'),
    ('plt_fn_tempos_painel_salvar(jsonb,jsonb)', '4beb6be8a4b08cfe1028a6adfec162f0', 'c3f328a75101b08b2bd29f02a0fdb01f'),
    ('plt_fn_tiny_carga(text)', '42951219489aa0f2d2bf13a4eaff0ce3', '19aa3c37a1a40f9e92610286170d1503'),
    ('plt_fn_tiny_entrega_ligar(boolean)', '45d7cf2decabff1e4be77613f32a0461', 'dc491f8e2ef6341765fe54e341e06684'),
    ('plt_fn_tiny_entrega_reenviar(bigint)', 'd5901cc0379f34e8ecb352498602d95a', '2d1fcb72448dc8d2bc695899336e85f1'),
    ('plt_fn_tiny_estoque_desligar()', 'beb1fbc9bdd1415b2f8a2173eae9d8c9', '2364070a7fddab16055de548b19b1a66'),
    ('plt_fn_tiny_estoque_ligar()', 'f6a9874ac2e0e24ba103653b67de3579', '3e9df062abf3d57a7ab221a070d813cb'),
    ('plt_fn_tiny_mudancas_ligar(boolean)', 'fff0645ce799f5fceff1dcbfcf6744d6', '425d370ce86996bdb772a44d00cbf156'),
    ('plt_fn_trocar_pecas(bigint,bigint,text,text,text,integer,integer)', '33eae480d3fac907d1800b8784b71ae7', 'd202eda07c11c989563b65fa43b36154')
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

CREATE OR REPLACE FUNCTION public.plt_fn_ajuste_abrir(p_peca_id bigint, p_setor_id bigint, p_destino_final text, p_descricao text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_peca    public.plt_cards%rowtype;
  v_onde    text;
  v_setor   public.plt_setores%rowtype;
  v_evento  bigint;
  v_numero  integer;
  v_marca_d text;
  v_marca_e text;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode_alguma(array['pcp.ajuste.abrir', 'logistica.devolucao.decidir']) then
    raise exception 'Você não tem a permissão de abrir ajuste de peça.' using errcode = 'insufficient_privilege';
  end if;
  if p_destino_final not in ('estoque', 'pedido', 'terceirizado', 'loja', 'danificados') then
    raise exception 'Escolha o destino final do ajuste.' using errcode = 'check_violation';
  end if;
  select * into v_setor from public.plt_setores where id = p_setor_id and ativo;
  if not found or v_setor.papel_no_fluxo <> 'producao' then
    raise exception 'O ajuste vai para um setor de produção.' using errcode = 'check_violation';
  end if;
  select * into v_peca from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_peca_id and tipo = 'unidade' for update;
  if not found then
    raise exception 'Peça % não existe.', p_peca_id using errcode = 'no_data_found';
  end if;
  if v_peca.ajuste_evento_id is not null then
    raise exception 'Esta peça já está em ajuste.' using errcode = 'check_violation';
  end if;
  if p_destino_final = 'pedido' and (v_peca.pedido_id is null or plt_privado.fn_pedido_cancelado(v_peca.pedido_id)) then
    raise exception 'Voltar ao pedido só vale para peça de pedido vivo.' using errcode = 'check_violation';
  end if;
  select s.codigo into v_onde from public.plt_setores s where s.id = v_peca.setor_atual_id;
  if v_peca.arquivado_em is not null then
    -- Já entregue: a peça volta (só a que saiu com uma entrega).
    if (select a.dados ->> 'motivo' from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) a
         where a.card_id = v_peca.id and a.tipo = 'card_arquivado' order by a.id desc limit 1) is distinct from 'entregue' then
      raise exception 'Só peça já entregue, em decisão pós devolução, no ESTOQUE ou na Expedição vai para ajuste.'
        using errcode = 'check_violation';
    end if;
  elsif coalesce(v_onde, '') not in ('devolucao', 'estoque', 'aguardo') then
    raise exception 'Só peça já entregue, em decisão pós devolução, no ESTOQUE ou na Expedição vai para ajuste.'
      using errcode = 'check_violation';
  end if;
  if v_onde = 'estoque' and v_peca.arquivado_em is null and v_peca.reservada_pedido_id is not null then
    raise exception 'Esta peça do estoque está reservada para um pedido.' using errcode = 'check_violation';
  end if;
  select p.numero into v_numero from public.pedidos p where p.id = v_peca.pedido_id;

  v_marca_d := current_setting('plt.devolucao_maquinaria', true);
  v_marca_e := current_setting('plt.entrega_maquinaria', true);
  perform set_config('plt.devolucao_maquinaria', 'on', true);
  perform set_config('plt.entrega_maquinaria', 'on', true);

  if v_peca.arquivado_em is not null then
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, observacao, dados)
      values (v_peca.id, 'card_desarquivado', v_usuario, 'interface', v_peca.setor_atual_id, v_peca.etapa_atual_id,
              'A peça entregue voltou para ajuste.', jsonb_build_object('motivo', 'ajuste'));
  end if;
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (v_peca.id, 'ajuste_aberto', v_usuario, 'interface',
            coalesce(nullif(btrim(p_descricao), ''), 'Ajuste de peça.'),
            jsonb_build_object('destino_final', p_destino_final, 'setor_id', p_setor_id, 'setor', v_setor.nome,
                               'descricao', nullif(btrim(p_descricao), ''), 'de', coalesce(v_onde, 'entregue'),
                               'numero', v_numero))
    returning id into v_evento;
  insert into public.plt_eventos
      (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, setor_destino_id, observacao, dados)
    values (v_peca.id, 'movimentacao_setor', v_usuario, 'interface',
            (select c.setor_atual_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_peca.id),
            (select c.etapa_atual_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_peca.id),
            p_setor_id, 'Ajuste de peça: voltou para ' || v_setor.nome || '.',
            jsonb_build_object('ajuste_evento_id', v_evento));

  perform set_config('plt.devolucao_maquinaria', coalesce(v_marca_d, ''), true);
  perform set_config('plt.entrega_maquinaria', coalesce(v_marca_e, ''), true);
  return v_evento;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_alocar_peca(p_card_pedido_id bigint, p_item_seq integer, p_indice_unidade integer, p_peca_card_id bigint)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario  uuid;
  v_pc       public.plt_cards%rowtype;
  v_peca     public.plt_cards%rowtype;
  v_codigo   text;
  v_descricao text;
  v_n        integer;
  v_estoque  bigint;
  v_aguardo  bigint;
  v_numero   integer;
  v_origem   text;
  v_novo     bigint;
  v_reservada boolean;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma usa peça do estoque.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode_alguma(array['logistica.peca.alocar', 'pcp.pedido.liberar', 'logistica.devolucao.decidir']) then
    raise exception 'Você não tem a permissão de dar uma peça a um pedido.'
      using errcode = 'insufficient_privilege';
  end if;

  select * into v_pc from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards
   where id = p_card_pedido_id and tipo = 'pedido' and arquivado_em is null
   for update;
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_pedido_id using errcode = 'no_data_found';
  end if;
  if v_pc.lancado_rotas_em is not null then
    raise exception 'Este pedido já foi lançado para ROTAS.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_pedido_cancelado(v_pc.pedido_id) then
    raise exception 'O pedido foi cancelado no Tiny — não recebe peça do estoque.' using errcode = 'check_violation';
  end if;

  -- D-63: item de frete não tem unidade (vw_itens_producao: unidades = 0).
  select v.codigo, v.descricao, v.unidades
    into v_codigo, v_descricao, v_n
    from plt_privado.vw_itens_producao v
   where v.pedido_id = v_pc.pedido_id and v.seq = p_item_seq
     and v.unidades >= 1;
  if v_n is null or p_indice_unidade is null or p_indice_unidade < 1 or p_indice_unidade > v_n then
    raise exception 'Esta unidade não existe no pedido.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_vaga_coberta(v_pc.pedido_id, p_item_seq, p_indice_unidade) then
    raise exception 'Esta unidade do pedido já foi liberada.' using errcode = 'check_violation';
  end if;

  select s.id into v_estoque from public.plt_setores s where s.codigo = 'estoque';
  select s.id into v_aguardo from public.plt_setores s where s.codigo = 'aguardo' and s.ativo;
  if v_aguardo is null then
    raise exception 'Pedidos em aguardo não está cadastrado — fale com o admin.' using errcode = 'no_data_found';
  end if;

  select * into v_peca from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_peca_card_id for update;
  if not found or v_peca.tipo <> 'unidade' or v_peca.pedido_id is not null
     or v_peca.arquivado_em is not null or v_peca.setor_atual_id is distinct from v_estoque then
    raise exception 'Esta peça não está livre no ESTOQUE (alguém pode ter usado antes).'
      using errcode = 'check_violation';
  end if;
  -- D-78: a peça reservada para OUTRO pedido não serve; a deste, sim.
  if v_peca.reservada_pedido_id is not null and v_peca.reservada_pedido_id <> v_pc.pedido_id then
    raise exception 'Esta peça está reservada para outro pedido.' using errcode = 'check_violation';
  end if;
  v_reservada := v_peca.reservada_pedido_id is not null;
  if coalesce(v_peca.qualidade_atual, 'perfeito') <> 'perfeito' then
    raise exception 'Só peça em perfeito estado vai para um pedido.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_chave_peca(v_peca.produto_tiny_id, v_peca.item_codigo, v_peca.item_descricao)
     <> plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(v_codigo, v_descricao), v_codigo, v_descricao) then
    raise exception 'A peça do estoque não é igual ao item do pedido (produto, cor e medidas).'
      using errcode = 'check_violation';
  end if;

  select p.numero into v_numero from public.pedidos p where p.id = v_pc.pedido_id;
  select case when pai.tipo = 'reposicao' then 'reposicao' else 'cancelamento' end
    into v_origem
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pai where pai.id = v_peca.card_pai_id;

  -- A unidade do pedido nasce PRONTA, direto no aguardo (não volta à produção).
  insert into public.plt_cards
      (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao,
       indice_unidade, total_unidades, produto_tiny_id, setor_atual_id)
    values
      ('unidade', v_pc.pedido_id, v_pc.id, p_item_seq, v_codigo, v_descricao,
       p_indice_unidade, v_n, v_peca.produto_tiny_id, v_aguardo)
    returning id into v_novo;

  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_destino_id, observacao, dados)
    values (v_novo, 'card_criado', v_usuario, 'interface', v_aguardo,
            'Veio do estoque: peça pronta sem dono usada pelo pedido.',
            jsonb_build_object('alocada_de', v_peca.id,
                               'origem_peca', coalesce(v_origem, 'manual'),
                               'pedido_id', v_pc.pedido_id,
                               'numero', v_numero,
                               'reservada', v_reservada));

  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (v_peca.id, 'peca_alocada', v_usuario, 'interface', v_peca.setor_atual_id,
            'Usada pelo pedido ' || coalesce(v_numero::text, '')
              || format(' (%s/%s)', p_indice_unidade, v_n) || '.',
            jsonb_build_object('pedido_id', v_pc.pedido_id,
                               'numero', v_numero,
                               'card_pedido_id', v_pc.id,
                               'unidade_card_id', v_novo,
                               'item_seq', p_item_seq,
                               'indice_unidade', p_indice_unidade,
                               'reservada', v_reservada));
  return v_novo;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_anexo_miniatura(p_anexo_id bigint, p_miniatura text, p_thumbhash text DEFAULT NULL::text, p_largura integer DEFAULT NULL::integer, p_altura integer DEFAULT NULL::integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_anexo public.plt_anexos%rowtype;
begin
  select * into v_anexo from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) plt_anexos where id = p_anexo_id for update;
  if not found or not plt_privado.fn_pode_anexar(v_anexo.card_id) then
    raise exception 'Você não vê este anexo.' using errcode = 'insufficient_privilege';
  end if;
  if v_anexo.miniatura is not null then
    return 'ja_tinha';
  end if;
  if v_anexo.removido_em is not null then
    raise exception 'Este anexo foi tirado do card.' using errcode = 'check_violation';
  end if;
  if p_miniatura is distinct from plt_privado.fn_caminho_da_miniatura(v_anexo.caminho) then
    raise exception 'A prévia não é deste anexo.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_anexo_guardar_miniatura(p_anexo_id, p_miniatura, p_thumbhash, p_largura, p_altura) then
    raise exception 'A prévia não chegou — tente de novo.' using errcode = 'no_data_found';
  end if;
  -- quem está com o quadro aberto vê a página 1 no lugar do quadro de PDF
  perform plt_privado.fn_avisar_setor((select c.setor_atual_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_anexo.card_id));
  return 'posta';
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_anexo_registrar(p_card_id bigint, p_caminho text, p_nome_arquivo text, p_mime text, p_tamanho integer, p_tipo text DEFAULT NULL::text, p_duracao_s integer DEFAULT NULL::integer, p_operador_id uuid DEFAULT NULL::uuid, p_miniatura text DEFAULT NULL::text, p_thumbhash text DEFAULT NULL::text, p_largura integer DEFAULT NULL::integer, p_altura integer DEFAULT NULL::integer)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_id      bigint;
  v_existe  boolean;
  v_tipo    text;
  v_setor   bigint;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_usuario_pode(coalesce(p_operador_id, v_usuario), 'producao.anexo.enviar') or not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Você não tem a permissão de anexar.'
      using errcode = 'insufficient_privilege';
  end if;
  -- Tablet (D-06): o gesto sai no nome de quem digitou o PIN.
  if p_operador_id is not null then
    select c.setor_atual_id into v_setor from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_card_id;
    v_usuario := plt_privado.fn_autor_do_gesto(v_setor, p_operador_id);
  end if;
  -- SESSAO-73: a pasta das miniaturas não guarda anexo
  if p_caminho is null or split_part(p_caminho, '/', 1) <> p_card_id::text or split_part(p_caminho, '/', 2) = 'mini' then
    raise exception 'O arquivo não é deste card.' using errcode = 'check_violation';
  end if;
  if coalesce(p_tamanho, 0) not between 1 and 26214400 then
    raise exception 'O arquivo tem no máximo 25 MB.' using errcode = 'check_violation';
  end if;
  v_tipo := coalesce(nullif(p_tipo, ''),
                     case when p_mime like 'image/%' then 'foto'
                          when p_mime like 'audio/%' then 'audio'
                          else 'documento' end);
  if v_tipo not in ('comprovante', 'foto', 'documento', 'audio') then
    raise exception 'Tipo de anexo desconhecido.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'audio' and coalesce(p_duracao_s, 0) > 300 then
    raise exception 'O áudio tem no máximo 5 minutos.' using errcode = 'check_violation';
  end if;
  if to_regclass('storage.objects') is not null then
    -- dinâmico: onde não há armário (o teste), a consulta nem é montada
    execute 'select exists (select 1 from storage.objects o where o.bucket_id = $1 and o.name = $2)'
      into v_existe using 'plt-anexos', p_caminho;
    if not v_existe then
      raise exception 'O arquivo não chegou ao armário — envie de novo.' using errcode = 'no_data_found';
    end if;
  end if;
  insert into public.plt_anexos (card_id, tipo, caminho, nome_arquivo, mime, tamanho, enviado_por, duracao_s)
    values (p_card_id, v_tipo, p_caminho, left(coalesce(nullif(btrim(p_nome_arquivo), ''), 'arquivo'), 200),
            left(coalesce(p_mime, 'application/octet-stream'), 100), p_tamanho, v_usuario,
            case when v_tipo = 'audio' then p_duracao_s end)
  on conflict (caminho) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) plt_anexos where caminho = p_caminho;   -- o toque repetido
    return v_id;
  end if;
  -- SESSAO-73: a miniatura nunca impede o anexo (fora da regra = fica sem)
  if p_miniatura is not null then
    perform plt_privado.fn_anexo_guardar_miniatura(v_id, p_miniatura, p_thumbhash, p_largura, p_altura);
  end if;
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (p_card_id, 'anexo_adicionado', v_usuario, 'interface',
            left(coalesce(nullif(btrim(p_nome_arquivo), ''), 'arquivo'), 200),
            jsonb_build_object('anexo_id', v_id, 'tipo', v_tipo, 'mime', p_mime, 'tamanho', p_tamanho,
                               'duracao_s', p_duracao_s));
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_anexo_remover(p_anexo_id bigint, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_anexo public.plt_anexos%rowtype;
  v_setor bigint;
begin
  select * into v_anexo from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) plt_anexos where id = p_anexo_id for update;
  if not found then
    raise exception 'Anexo não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_anexo.removido_em is not null then
    return 'ja_estava';
  end if;
  if p_operador_id is not null then
    select c.setor_atual_id into v_setor from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_anexo.card_id;
    v_eu := plt_privado.fn_autor_do_gesto(v_setor, p_operador_id);
  end if;
  if v_eu is null or not plt_privado.fn_usuario_pode(v_eu, 'producao.anexo.tirar')
     or not (v_anexo.enviado_por = v_eu or plt_privado.fn_alcanca_card(v_anexo.card_id)) then
    raise exception 'Você não tem a permissão de tirar anexo.' using errcode = 'insufficient_privilege';
  end if;
  update public.plt_anexos set removido_em = now(), removido_por = v_eu where id = p_anexo_id;
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (v_anexo.card_id, 'anexo_removido', v_eu, 'interface', v_anexo.nome_arquivo,
            jsonb_build_object('anexo_id', p_anexo_id, 'tipo', v_anexo.tipo));
  return 'tirado';
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_area_salvar(p_id bigint, p_nome text, p_arquivar boolean DEFAULT false)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_id    bigint := p_id;
  v_antes public.plt_cargos%rowtype;
  v_chave text;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('super.areas') then
    raise exception 'Você não tem a permissão de mudar as áreas.' using errcode = 'insufficient_privilege';
  end if;
  if nullif(btrim(p_nome), '') is null then
    raise exception 'Dê um nome à área.' using errcode = 'check_violation';
  end if;
  if p_id is null then
    v_chave := btrim(regexp_replace(translate(lower(btrim(p_nome)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '[^a-z0-9]+', '_', 'g'), '_');
    insert into public.plt_cargos (tipo, chave, nome, criado_por)
      values ('area', v_chave, btrim(p_nome), plt_privado.fn_usuario_atual()) returning id into v_id;
  else
    select * into v_antes from public.plt_cargos a where a.id = p_id and a.tipo = 'area' for update;
    if v_antes.id is null then
      raise exception 'Área não encontrada.' using errcode = 'no_data_found';
    end if;
    if coalesce(p_arquivar, false) and exists (select 1 from public.plt_cargos c where c.tipo = 'cargo' and c.area = v_antes.chave and c.arquivado_em is null) then
      raise exception 'Ainda há cargos nesta área. Mude a área deles antes.' using errcode = 'check_violation';
    end if;
    update public.plt_cargos set nome = btrim(p_nome), arquivado_em = case when p_arquivar then now() end where id = p_id;
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (plt_privado.fn_usuario_atual(), 'area_salva', jsonb_build_object('area_id', v_id, 'antes', v_antes.nome, 'depois', btrim(p_nome), 'arquivada', coalesce(p_arquivar, false)));
  return v_id;
exception when unique_violation then
  raise exception 'Já existe uma área com este nome.' using errcode = 'unique_violation';
end $function$;

CREATE OR REPLACE FUNCTION public.plt_fn_arquivar_card(p_card_id bigint, p_observacao text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario   uuid;
  v_card      public.plt_cards%rowtype;
  v_evento_id bigint;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma arquiva cards.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if v_card.arquivado_em is not null then
    raise exception 'Este card já está arquivado.' using errcode = 'check_violation';
  end if;

  -- Quem pode é regra do trigger (fn_validar_api): admin, ou logística em DANIFICADO.
  insert into public.plt_eventos
      (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, observacao)
    values
      (p_card_id, 'card_arquivado', v_usuario, 'interface',
       v_card.setor_atual_id, v_card.etapa_atual_id, nullif(btrim(p_observacao), ''))
    returning id into v_evento_id;
  return v_evento_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_arquivar_usuario(p_usuario_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_autor       uuid;
  v_alvo        public.plt_usuarios%rowtype;
  v_card        record;
  v_tarefa      record;
  v_destino     uuid;
  v_fallback    uuid;
  v_execucoes   integer := 0;
  v_delegados   integer := 0;
  v_tarefas     integer := 0;
begin
  -- SESSAO-76: mexe no cadastro de uma pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_autor := plt_privado.fn_usuario_atual();
  if v_autor is null or not plt_privado.fn_pode('configuracoes.equipe.arquivar') then
    raise exception 'Você não tem a permissão de arquivar e reativar.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_alvo from public.plt_usuarios where id = p_usuario_id;
  if not found then
    raise exception 'Usuário não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_alvo.id = v_autor then
    raise exception 'Você não pode arquivar a si mesmo — peça a outro admin.'
      using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_eh_do_meu_time(v_alvo.id) then
    raise exception 'Você só arquiva quem está abaixo do seu nível.' using errcode = 'insufficient_privilege';
  end if;
  if v_alvo.arquivado_em is not null then
    raise exception 'Este usuário já está arquivado.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_ultimo_que_administra(v_alvo.id) then
    raise exception 'Este é o último admin ativo — a plataforma não pode ficar sem admin.'
      using errcode = 'check_violation';
  end if;

  -- Fallback das pendências sem líder possível: o admin que arquivou.
  v_fallback := v_autor;

  -- 2a · Execução aberta é ENCERRADA no ato (evento, nunca edição — RNF-05):
  -- o tempo até aqui fica no nome do arquivado; o card volta a ficar livre.
  for v_card in
    select c.id, c.setor_atual_id, c.etapa_atual_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.executor_atual_id = v_alvo.id
       and c.arquivado_em is null
  loop
    insert into public.plt_eventos
        (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, observacao)
      values
        (v_card.id, 'execucao_finalizada', v_autor, 'automacao',
         v_card.setor_atual_id, v_card.etapa_atual_id,
         'Encerrada ao arquivar ' || v_alvo.nome || ' — o tempo até aqui fica no nome de quem executou.');
    v_execucoes := v_execucoes + 1;
  end loop;

  -- 2b · Cards delegados a ele → o líder do setor do card realoca.
  for v_card in
    select c.id, c.setor_atual_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.responsavel_id = v_alvo.id
       and c.arquivado_em is null
  loop
    v_destino := coalesce(
      plt_privado.fn_lider_do_setor(v_card.setor_atual_id, v_alvo.id), v_fallback);
    insert into public.plt_eventos
        (card_id, tipo, usuario_id, origem, setor_origem_id, dados, observacao)
      values
        (v_card.id, 'delegacao', v_autor, 'automacao', v_card.setor_atual_id,
         jsonb_build_object('responsavel_id', v_destino, 'modo', 'direta'),
         'Realocado ao arquivar ' || v_alvo.nome || '.');
    v_delegados := v_delegados + 1;
  end loop;

  -- 2c · Tarefas abertas dele → o líder do setor da tarefa (sem setor: o líder
  -- de um setor do arquivado; sem líder nenhum: o admin do gesto).
  for v_tarefa in
    select t.id, t.setor_id
      from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) t
     where t.responsavel_id = v_alvo.id
       and t.situacao <> 'concluida'
  loop
    v_destino := null;
    if v_tarefa.setor_id is not null then
      v_destino := plt_privado.fn_lider_do_setor(v_tarefa.setor_id, v_alvo.id);
    end if;
    if v_destino is null then
      select plt_privado.fn_lider_do_setor(us.setor_id, v_alvo.id) into v_destino
        from public.plt_usuario_setores us
       where us.usuario_id = v_alvo.id
         and plt_privado.fn_lider_do_setor(us.setor_id, v_alvo.id) is not null
       limit 1;
    end if;
    update public.plt_tarefas
       set responsavel_id = coalesce(v_destino, v_fallback)
     where id = v_tarefa.id;
    v_tarefas := v_tarefas + 1;
  end loop;

  update public.plt_usuarios
     set ativo = false,
         arquivado_em = now()
   where id = v_alvo.id;

  -- D-40: toda ação vira log.
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_autor, 'usuario_arquivado', jsonb_build_object(
      'usuario_id', v_alvo.id,
      'matricula', v_alvo.matricula,
      'execucoes_encerradas', v_execucoes,
      'cards_realocados', v_delegados,
      'tarefas_realocadas', v_tarefas));

  return jsonb_build_object(
    'execucoes_encerradas', v_execucoes,
    'cards_realocados', v_delegados,
    'tarefas_realocadas', v_tarefas);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_automacao_arquivar(p_id bigint, p_arquivar boolean DEFAULT true)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_auto public.plt_automacoes%rowtype;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('super.automacoes') then
    raise exception 'Você não tem acesso às automações.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_auto from public.plt_automacoes where id = p_id for update;
  if not found then
    raise exception 'Automação não encontrada.' using errcode = 'no_data_found';
  end if;
  if not p_arquivar and exists (select 1 from public.plt_automacoes
                                 where lower(btrim(nome)) = lower(btrim(v_auto.nome)) and arquivada_em is null and id <> p_id) then
    raise exception 'Já existe outra automação "%" ativa.', v_auto.nome using errcode = 'unique_violation';
  end if;
  update public.plt_automacoes
     set arquivada_em = case when p_arquivar then coalesce(arquivada_em, now()) end,
         ligada = case when p_arquivar then false else ligada end,
         ligada_em = case when p_arquivar then null else ligada_em end,
         atualizada_em = now()
   where id = p_id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, case when p_arquivar then 'automacao_arquivada' else 'automacao_reativada' end,
          jsonb_build_object('automacao_id', p_id, 'automacao', v_auto.nome));
  perform plt_privado.fn_automacoes_relogio_ajustar();
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_automacao_excluir(p_id bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu        uuid := plt_privado.fn_usuario_atual();
  v_auto      public.plt_automacoes%rowtype;
  v_esperando integer;
  v_execucoes integer;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('super.automacoes') then
    raise exception 'Você não tem acesso às automações.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_auto from public.plt_automacoes where id = p_id for update;
  if not found then
    raise exception 'Essa automação não existe (ou já foi excluída).' using errcode = 'no_data_found';
  end if;

  -- quem estava esperando para continuar PARA aqui (sem a automação, não volta a rodar)
  update public.plt_automacao_execucoes
     set situacao = 'parou', proximo_passo = null, executar_em = null, atualizada_em = now(),
         avaliacao = coalesce(avaliacao || ' · ', '') || 'a automação foi excluída durante a espera'
   where automacao_id = p_id and situacao = 'esperando';
  get diagnostics v_esperando = row_count;
  select count(*)::integer into v_execucoes from public.plt_automacao_execucoes where automacao_id = p_id;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'automacao_excluida', jsonb_strip_nulls(jsonb_build_object(
    'automacao_id', v_auto.id,
    'automacao', v_auto.nome,
    'gatilho', v_auto.gatilho,
    'passos', plt_privado.fn_automacao_contar_passos(v_auto.passos),
    'estava_ligada', v_auto.ligada,
    'execucoes', v_execucoes,
    'esperas_paradas', nullif(v_esperando, 0),
    'motivo', 'Automação "' || v_auto.nome || '" excluída')));

  delete from public.plt_automacoes where id = p_id;
  perform plt_privado.fn_automacoes_relogio_ajustar();
  return v_auto.nome;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_automacao_ligar(p_id bigint, p_ligar boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_auto public.plt_automacoes%rowtype;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('super.automacoes') then
    raise exception 'Você não tem acesso às automações.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_auto from public.plt_automacoes where id = p_id for update;
  if not found then
    raise exception 'Automação não encontrada.' using errcode = 'no_data_found';
  end if;
  if p_ligar then
    if v_auto.arquivada_em is not null then
      raise exception 'A automação está arquivada — reative antes de ligar.' using errcode = 'check_violation';
    end if;
    if jsonb_array_length(v_auto.passos) = 0 then
      raise exception 'A automação ainda não tem nenhum passo — monte pelo menos um FAÇA antes de ligar.' using errcode = 'check_violation';
    end if;
    perform plt_privado.fn_automacao_validar(v_auto.gatilho, v_auto.gatilho_config, v_auto.passos);
  end if;
  if v_auto.ligada is distinct from p_ligar then
    update public.plt_automacoes
       set ligada = p_ligar, ligada_em = case when p_ligar then now() end, atualizada_em = now()
     where id = p_id;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, case when p_ligar then 'automacao_ligada' else 'automacao_desligada' end,
            jsonb_build_object('automacao_id', p_id, 'automacao', v_auto.nome));
  end if;
  return jsonb_build_object('ligada', p_ligar, 'relogio', plt_privado.fn_automacoes_relogio_ajustar());
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_automacao_salvar(p_id bigint, p_nome text, p_gatilho text, p_gatilho_config jsonb, p_passos jsonb, p_desenho jsonb DEFAULT '{}'::jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_id bigint;
  v_auto public.plt_automacoes%rowtype;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('super.automacoes') then
    raise exception 'Você não tem acesso às automações.' using errcode = 'insufficient_privilege';
  end if;
  if char_length(btrim(coalesce(p_nome, ''))) not between 1 and 80 then
    raise exception 'Dê um nome à automação (até 80 letras).' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.plt_automacoes
              where lower(btrim(nome)) = lower(btrim(p_nome)) and arquivada_em is null and id is distinct from p_id) then
    raise exception 'Já existe uma automação "%".', btrim(p_nome) using errcode = 'unique_violation';
  end if;
  perform plt_privado.fn_automacao_validar(p_gatilho, coalesce(p_gatilho_config, '{}'::jsonb), coalesce(p_passos, '[]'::jsonb));

  if p_id is null then
    insert into public.plt_automacoes (nome, gatilho, gatilho_config, passos, desenho, criada_por)
    values (btrim(p_nome), p_gatilho, coalesce(p_gatilho_config, '{}'::jsonb), coalesce(p_passos, '[]'::jsonb),
            coalesce(p_desenho, '{}'::jsonb), v_eu)
    returning id into v_id;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'automacao_criada', jsonb_build_object('automacao_id', v_id, 'automacao', btrim(p_nome), 'gatilho', p_gatilho));
  else
    select * into v_auto from public.plt_automacoes where id = p_id for update;
    if not found then
      raise exception 'Automação não encontrada.' using errcode = 'no_data_found';
    end if;
    if v_auto.ligada and jsonb_array_length(coalesce(p_passos, '[]'::jsonb)) = 0 then
      raise exception 'Automação ligada precisa de pelo menos um passo — desligue antes de esvaziar.' using errcode = 'check_violation';
    end if;
    update public.plt_automacoes
       set nome = btrim(p_nome), gatilho = p_gatilho, gatilho_config = coalesce(p_gatilho_config, '{}'::jsonb),
           passos = coalesce(p_passos, '[]'::jsonb), desenho = coalesce(p_desenho, '{}'::jsonb), atualizada_em = now()
     where id = p_id
     returning id into v_id;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'automacao_editada', jsonb_build_object('automacao_id', v_id, 'automacao', btrim(p_nome), 'gatilho', p_gatilho,
                                                         'ligada', v_auto.ligada));
  end if;
  perform plt_privado.fn_automacoes_relogio_ajustar();
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_aviso_definir(p_tipo text, p_ligado boolean, p_usuario_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_alvo    public.plt_usuarios%rowtype;
  v_cat     record;
  v_padrao  boolean;
  v_avisos  jsonb;
begin
  -- SESSAO-76: muda os avisos que a pessoa real recebe — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null then
    raise exception 'Entre na plataforma para escolher os avisos.' using errcode = 'insufficient_privilege';
  end if;
  if p_usuario_id is not null and p_usuario_id <> v_eu and not (plt_privado.fn_pode('configuracoes.avisos.dos_outros') and plt_privado.fn_eh_do_meu_time(p_usuario_id)) then
    raise exception 'Você não tem a permissão de escolher os avisos dos outros.' using errcode = 'insufficient_privilege';
  end if;
  if p_ligado is null then
    raise exception 'Diga se liga ou desliga.' using errcode = 'check_violation';
  end if;
  select * into v_cat from plt_privado.fn_avisos_catalogo() c where c.tipo = p_tipo;
  if v_cat.tipo is null then
    raise exception 'Aviso desconhecido.' using errcode = 'check_violation';
  end if;
  if v_cat.obrigatorio and not p_ligado then
    raise exception 'Este aviso é urgente e fica sempre ligado.' using errcode = 'check_violation';
  end if;

  select * into v_alvo from public.plt_usuarios
   where id = coalesce(p_usuario_id, v_eu) and ativo and arquivado_em is null and not conta_tablet
   for update;
  if v_alvo.id is null then
    raise exception 'Pessoa não encontrada (ou desativada).' using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_aviso_publico_de(v_cat.publico, v_alvo.id) then
    raise exception 'Este aviso não chega para esta pessoa.' using errcode = 'check_violation';
  end if;

  -- igual ao padrão = some da escolha (a pessoa volta a seguir o padrão)
  v_padrao := case when v_cat.erro then plt_privado.fn_usuario_pode(v_alvo.id, 'avisos.sistema') else true end;
  v_avisos := coalesce(v_alvo.avisos, '{}'::jsonb) - p_tipo;
  if p_ligado is distinct from v_padrao then
    v_avisos := v_avisos || jsonb_build_object(p_tipo, p_ligado);
  end if;
  update public.plt_usuarios
     set avisos = nullif(v_avisos, '{}'::jsonb)
   where id = v_alvo.id and avisos is distinct from nullif(v_avisos, '{}'::jsonb);

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'aviso_escolhido',
            jsonb_build_object('tipo', p_tipo, 'ligado', p_ligado, 'alvo_id', v_alvo.id));

  return jsonb_build_object('tipo', p_tipo, 'ligado', p_ligado);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_aviso_entrega_salvar(p_config jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu        uuid := plt_privado.fn_usuario_atual();
  v_antes     public.plt_avisos_entrega_config%rowtype;
  v_situacao  text := coalesce(p_config ->> 'situacao', 'desligada');
  v_horario   time;
  v_modelo    jsonb := p_config -> 'modelo';
  v_contatos  jsonb := coalesce(p_config -> 'contatos_teste', '[]'::jsonb);
  v_mudou     text[] := '{}';
  v_botao     jsonb;
  v_contato   jsonb;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.mensagens_entrega.gerir') then
    raise exception 'Você não tem a permissão de cuidar das mensagens de entrega.' using errcode = 'insufficient_privilege';
  end if;
  if v_situacao not in ('desligada', 'teste', 'producao') then
    raise exception 'Situação desconhecida.' using errcode = 'check_violation';
  end if;
  begin
    v_horario := (p_config ->> 'horario')::time;
  exception when others then
    raise exception 'O horário do envio precisa ser como 18:15.' using errcode = 'check_violation';
  end;
  if v_horario is null then
    raise exception 'Diga o horário do envio.' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(v_contatos) <> 'array' or jsonb_array_length(v_contatos) > 3 then
    raise exception 'O teste aceita até 3 contatos.' using errcode = 'check_violation';
  end if;
  for v_contato in select * from jsonb_array_elements(v_contatos) loop
    if plt_privado.fn_celular_valido(v_contato ->> 'telefone') is null then
      raise exception 'O número % não é de celular (DDD + número).', coalesce(v_contato ->> 'telefone', '')
        using errcode = 'check_violation';
    end if;
  end loop;
  -- o WhatsApp corta botão de conversa em 20 letras (o lembrete repete os botões do modelo)
  if v_modelo is not null and jsonb_typeof(v_modelo) = 'object' then
    for v_botao in select * from jsonb_array_elements(coalesce(v_modelo -> 'botoes', '[]'::jsonb)) loop
      if char_length(coalesce(v_botao ->> 'titulo', '')) > 20 then
        raise exception 'O botão "%" passa de 20 letras: o WhatsApp não aceita.', v_botao ->> 'titulo'
          using errcode = 'check_violation';
      end if;
    end loop;
  end if;
  if char_length(coalesce(p_config #>> '{mensagens,outro_assunto,botao_loja}', '')) > 20
     or char_length(coalesce(p_config #>> '{mensagens,outro_assunto,botao_logistica}', '')) > 20 then
    raise exception 'O nome de cada botão tem no máximo 20 letras.' using errcode = 'check_violation';
  end if;
  if v_situacao <> 'desligada' then
    if v_modelo is null or jsonb_typeof(v_modelo) <> 'object' or coalesce(v_modelo ->> 'nome', '') = '' then
      raise exception 'Escolha o modelo antes de ligar.' using errcode = 'check_violation';
    end if;
    if not exists (select 1 from jsonb_array_elements(coalesce(v_modelo -> 'botoes', '[]'::jsonb)) b
                    where b ->> 'acao' in ('confirma', 'nao_confirma', 'outro_assunto')) then
      raise exception 'O modelo precisa de um botão de resposta rápida com uma ação.' using errcode = 'check_violation';
    end if;
    if not exists (select 1 from public.plt_interleads_config i
                    where i.id = 1 and i.segredo_webhook is not null and i.webhook_id is not null) then
      raise exception 'Ligue as respostas da Interleads (Configurações › Interleads) antes: sem elas os botões não funcionam.'
        using errcode = 'check_violation';
    end if;
  end if;
  if v_situacao = 'teste' and jsonb_array_length(v_contatos) = 0 then
    raise exception 'Escolha pelo menos um contato para o teste.' using errcode = 'check_violation';
  end if;

  select * into v_antes from public.plt_avisos_entrega_config where id = 1 for update;
  if v_antes.situacao is distinct from v_situacao then v_mudou := array_append(v_mudou, 'situacao'); end if;
  if v_antes.horario is distinct from v_horario then v_mudou := array_append(v_mudou, 'horario'); end if;
  if v_antes.modelo is distinct from v_modelo then v_mudou := array_append(v_mudou, 'modelo'); end if;
  if v_antes.mensagens is distinct from coalesce(p_config -> 'mensagens', '{}'::jsonb) then v_mudou := array_append(v_mudou, 'mensagens'); end if;
  if v_antes.janelas is distinct from coalesce(p_config -> 'janelas', v_antes.janelas) then v_mudou := array_append(v_mudou, 'janelas'); end if;
  if v_antes.conversa is distinct from coalesce(p_config -> 'conversa', v_antes.conversa) then v_mudou := array_append(v_mudou, 'conversa'); end if;
  if v_antes.contatos_teste is distinct from v_contatos then v_mudou := array_append(v_mudou, 'contatos_teste'); end if;

  update public.plt_avisos_entrega_config
     set situacao = v_situacao,
         horario = v_horario,
         modelo = v_modelo,
         mensagens = coalesce(p_config -> 'mensagens', '{}'::jsonb),
         janelas = coalesce(p_config -> 'janelas', janelas),
         conversa = coalesce(p_config -> 'conversa', conversa),
         contatos_teste = v_contatos,
         atualizado_em = now(),
         atualizado_por = v_eu
   where id = 1;

  if 'horario' = any(v_mudou) then
    perform plt_privado.fn_aviso_entrega_agendar();
  end if;
  if cardinality(v_mudou) > 0 then
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, 'mensagens_entrega_configuradas', '/configuracoes/mensagens-entrega',
            jsonb_build_object('mudou', to_jsonb(v_mudou), 'situacao_antes', v_antes.situacao,
                               'situacao', v_situacao, 'horario', to_char(v_horario, 'HH24:MI')));
  end if;
  return public.plt_fn_aviso_entrega_config();
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_avulso_concluir(p_card_id bigint, p_observacao text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card    public.plt_cards%rowtype;
  v_usuario uuid;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  -- Quem edita o card conclui de onde estiver; quem trabalha no setor também
  -- (no tablet, com o PIN — p_operador_id).
  if p_operador_id is null and plt_privado.fn_alcanca_card(p_card_id) then
    v_usuario := plt_privado.fn_usuario_atual();
  else
    v_usuario := plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id);
  end if;
  if not plt_privado.fn_usuario_pode(v_usuario, 'producao.avulso.concluir') then
    raise exception 'Você não tem a permissão de concluir avulso.' using errcode = 'insufficient_privilege';
  end if;
  return plt_privado.fn_avulso_concluir(p_card_id, v_usuario, p_observacao);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_avulso_criar(p_titulo text, p_descricao text DEFAULT NULL::text, p_inicio date DEFAULT NULL::date, p_vence date DEFAULT NULL::date, p_responsaveis uuid[] DEFAULT NULL::uuid[], p_etiquetas bigint[] DEFAULT NULL::bigint[], p_vinculo_tipo text DEFAULT NULL::text, p_vinculo_id bigint DEFAULT NULL::bigint, p_setor_id bigint DEFAULT NULL::bigint, p_chave uuid DEFAULT NULL::uuid, p_prioridade text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_pcp     bigint;
  v_card    bigint;
  v_marca   text;
  v_nome    text;
  v_r       uuid;
  v_e       bigint;
  v_titulo  text := btrim(coalesce(p_titulo, ''));
  v_prio    text := lower(btrim(coalesce(p_prioridade, 'comum')));
begin
  if not plt_privado.fn_pode_criar_avulso() then
    raise exception 'Card avulso é criado pelo PCP/logística, pelos líderes e pelo admin.' using errcode = 'insufficient_privilege';
  end if;
  if p_chave is not null then
    select c.id into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.chave_criacao = p_chave;
    if v_card is not null then
      return jsonb_build_object('card_id', v_card, 'repetido', true);
    end if;
  end if;
  if char_length(v_titulo) = 0 then
    raise exception 'Dê um nome ao card.' using errcode = 'check_violation';
  end if;
  if char_length(v_titulo) > 200 then
    raise exception 'O nome do card tem no máximo 200 letras.' using errcode = 'check_violation';
  end if;
  if char_length(coalesce(p_descricao, '')) > 5000 then
    raise exception 'A descrição tem no máximo 5.000 letras.' using errcode = 'check_violation';
  end if;
  if p_inicio is not null and p_vence is not null and p_inicio > p_vence then
    raise exception 'O início vem antes do vencimento.' using errcode = 'check_violation';
  end if;
  if v_prio = 'normal' then v_prio := 'comum'; end if;
  if v_prio not in ('urgente', 'atencao', 'comum') then
    raise exception 'A prioridade é urgente, atenção ou comum.' using errcode = 'check_violation';
  end if;
  if (p_vinculo_tipo is null) <> (p_vinculo_id is null) or not plt_privado.fn_vinculo_valido(p_vinculo_tipo, p_vinculo_id) then
    raise exception 'O vínculo escolhido não existe — escolha de novo (ou deixe sem vínculo).' using errcode = 'check_violation';
  end if;
  if coalesce(array_length(p_responsaveis, 1), 0) > 10 then
    raise exception 'No máximo 10 responsáveis por card.' using errcode = 'check_violation';
  end if;
  if exists (select 1 from unnest(coalesce(p_responsaveis, '{}'::uuid[])) x
              where not exists (select 1 from public.plt_usuarios u where u.id = x and u.ativo)) then
    raise exception 'Algum responsável escolhido não está ativo na plataforma.' using errcode = 'check_violation';
  end if;
  select s.id into v_pcp from public.plt_setores s where s.papel_no_fluxo = 'entrada' and s.ativo order by s.ordem, s.id limit 1;
  if v_pcp is null then
    raise exception 'O PCP não está cadastrado — fale com o admin.' using errcode = 'no_data_found';
  end if;

  insert into public.plt_cards (tipo, titulo, descricao, inicio_em, vence_em, vinculo_tipo, vinculo_id, chave_criacao)
    values ('avulso', v_titulo, nullif(btrim(coalesce(p_descricao, '')), ''), p_inicio, p_vence,
            p_vinculo_tipo, p_vinculo_id, p_chave)
    returning id into v_card;
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_destino_id, observacao, dados)
    values (v_card, 'card_criado', v_eu, 'interface', v_pcp, 'Card avulso criado no Lançamento manual.',
            jsonb_build_object('avulso', true, 'titulo', v_titulo,
                               'vinculo', case when p_vinculo_tipo is null then null
                                               else jsonb_build_object('tipo', p_vinculo_tipo, 'id', p_vinculo_id) end));

  v_marca := current_setting('plt.card_maquinaria', true);
  perform set_config('plt.card_maquinaria', 'on', true);
  select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
  foreach v_r in array coalesce((select array_agg(distinct x) from unnest(coalesce(p_responsaveis, '{}'::uuid[])) x), '{}'::uuid[]) loop
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, dados)
      values (v_card, 'responsavel_adicionado', v_eu, 'interface', v_pcp, jsonb_build_object('responsavel_id', v_r));
    if v_r <> v_eu then
      insert into public.plt_notificacoes (destinatario_id, card_id, tipo, titulo, corpo)
        values (v_r, v_card, 'card_responsavel', 'Você é responsável pelo card "' || left(v_titulo, 80) || '"',
                coalesce(v_nome, 'Alguém') || ' pôs você como responsável por este card.');
    end if;
  end loop;
  foreach v_e in array coalesce((select array_agg(distinct x) from unnest(coalesce(p_etiquetas, '{}'::bigint[])) x), '{}'::bigint[]) loop
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, dados)
      values (v_card, 'etiqueta_adicionada', v_eu, 'interface', v_pcp, jsonb_build_object('etiqueta_id', v_e));
  end loop;
  -- SESSAO-38 (D-150): a prioridade já na criação
  if v_prio <> 'comum' then
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, dados)
      values (v_card, 'prioridade_definida', v_eu, 'interface', v_pcp,
              jsonb_build_object('antes', 'comum', 'depois', v_prio));
  end if;
  perform set_config('plt.card_maquinaria', coalesce(v_marca, ''), true);

  if p_setor_id is not null then
    perform plt_privado.fn_avulso_lancar(v_card, p_setor_id, v_eu);
  end if;
  return jsonb_build_object('card_id', v_card, 'repetido', false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_campo_arquivar(p_id bigint, p_arquivar boolean DEFAULT true)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_nome text;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.campos.gerir') then
    raise exception 'Você não tem a permissão de cuidar dos campos.' using errcode = 'insufficient_privilege';
  end if;
  select nome into v_nome from public.plt_campos where id = p_id;
  if v_nome is null then
    raise exception 'Campo não encontrado.' using errcode = 'no_data_found';
  end if;
  if not p_arquivar and exists (select 1 from public.plt_campos
                                 where lower(btrim(nome)) = lower(btrim(v_nome)) and arquivado_em is null and id <> p_id) then
    raise exception 'Já existe outro campo "%" ativo.', v_nome using errcode = 'unique_violation';
  end if;
  update public.plt_campos
     set arquivado_em = case when p_arquivar then coalesce(arquivado_em, now()) end, atualizado_em = now()
   where id = p_id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, case when p_arquivar then 'campo_arquivado' else 'campo_reativado' end,
          jsonb_build_object('campo_id', p_id, 'campo', v_nome));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_campo_excluir(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_nome text;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.campos.gerir') then
    raise exception 'Você não tem a permissão de cuidar dos campos.' using errcode = 'insufficient_privilege';
  end if;
  select nome into v_nome from public.plt_campos where id = p_id;
  if v_nome is null then
    raise exception 'Campo não encontrado.' using errcode = 'no_data_found';
  end if;
  if exists (select 1 from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) plt_campos_valores where campo_id = p_id)
     or exists (select 1 from (select * from public.plt_logs_atividade where (plt_logs_atividade.espiao is null or plt_logs_atividade.espiao = plt_privado.fn_espiao_atual())) plt_logs_atividade
                 where acao in ('campo_preenchido', 'campo_limpo') and contexto ->> 'campo_id' = p_id::text)
     or exists (select 1 from public.plt_automacoes a   -- em qualquer nível (caminhos também)
                 where jsonb_path_exists(a.passos, '$.**.campo_id ? (@ == $n || @ == $t)',
                                         jsonb_build_object('n', p_id, 't', p_id::text))) then
    raise exception 'O campo "%" já foi usado — arquive em vez de excluir (a história fica).', v_nome
      using errcode = 'foreign_key_violation';
  end if;
  delete from public.plt_campos where id = p_id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'campo_excluido', jsonb_build_object('campo_id', p_id, 'campo', v_nome));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_campo_salvar(p_id bigint, p_nome text, p_tipo text, p_opcoes text[], p_em_pecas boolean, p_em_pedidos boolean, p_em_avulsos boolean DEFAULT false)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_id    bigint;
  v_campo public.plt_campos%rowtype;
  v_opcoes text[];
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.campos.gerir') then
    raise exception 'Você não tem a permissão de cuidar dos campos.' using errcode = 'insufficient_privilege';
  end if;
  if not (coalesce(p_em_pecas, false) or coalesce(p_em_pedidos, false) or coalesce(p_em_avulsos, false)) then
    raise exception 'Diga onde o campo vale: nas peças, nos pedidos ou nos cards avulsos.' using errcode = 'check_violation';
  end if;
  -- sem repetidas e sem vazias, na ORDEM em que o admin escreveu
  select coalesce(array_agg(s.o order by s.primeira), '{}') into v_opcoes
    from (select btrim(t.o) as o, min(t.ord) as primeira
            from unnest(coalesce(p_opcoes, '{}')) with ordinality t(o, ord)
           where btrim(t.o) <> ''
           group by btrim(t.o)) s;
  if p_tipo <> 'lista' then
    v_opcoes := '{}';
  end if;
  if exists (select 1 from public.plt_campos
              where lower(btrim(nome)) = lower(btrim(p_nome)) and arquivado_em is null and id is distinct from p_id) then
    raise exception 'Já existe um campo "%".', btrim(p_nome) using errcode = 'unique_violation';
  end if;
  if p_id is null then
    insert into public.plt_campos (nome, tipo, opcoes, em_pecas, em_pedidos, em_avulsos, criado_por)
    values (btrim(p_nome), p_tipo, v_opcoes, coalesce(p_em_pecas, false), coalesce(p_em_pedidos, false),
            coalesce(p_em_avulsos, false), v_eu)
    returning id into v_id;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'campo_criado', jsonb_build_object('campo_id', v_id, 'campo', btrim(p_nome), 'tipo', p_tipo));
    return v_id;
  end if;

  select * into v_campo from public.plt_campos where id = p_id;
  if not found then
    raise exception 'Campo não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_campo.tipo <> p_tipo and exists (select 1 from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) plt_campos_valores where campo_id = p_id) then
    raise exception 'O campo "%" já tem valores — o tipo não muda mais (crie outro campo).', v_campo.nome
      using errcode = 'check_violation';
  end if;
  if v_campo.tipo = 'lista' and p_tipo = 'lista' and exists (
       select 1 from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) plt_campos_valores
        where campo_id = p_id and not ((valor #>> '{}') = any (v_opcoes))) then
    raise exception 'Há cards/pedidos com uma opção que você tirou — mantenha a opção ou limpe esses valores antes.'
      using errcode = 'check_violation';
  end if;
  if not coalesce(p_em_pecas, false) and exists (
       select 1 from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) v join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = v.card_id
        where v.campo_id = p_id and c.tipo <> 'avulso') then
    raise exception 'O campo "%" já tem valor em peças — não dá para tirar das peças.', v_campo.nome using errcode = 'check_violation';
  end if;
  if not coalesce(p_em_avulsos, false) and exists (
       select 1 from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) v join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = v.card_id
        where v.campo_id = p_id and c.tipo = 'avulso') then
    raise exception 'O campo "%" já tem valor em cards avulsos — não dá para tirar dos avulsos.', v_campo.nome using errcode = 'check_violation';
  end if;
  if not coalesce(p_em_pedidos, false) and exists (select 1 from (select * from public.plt_campos_valores where (plt_campos_valores.espiao is null or plt_campos_valores.espiao = plt_privado.fn_espiao_atual())) plt_campos_valores where campo_id = p_id and pedido_id is not null) then
    raise exception 'O campo "%" já tem valor em pedidos — não dá para tirar dos pedidos.', v_campo.nome using errcode = 'check_violation';
  end if;
  update public.plt_campos
     set nome = btrim(p_nome), tipo = p_tipo, opcoes = v_opcoes,
         em_pecas = coalesce(p_em_pecas, false), em_pedidos = coalesce(p_em_pedidos, false),
         em_avulsos = coalesce(p_em_avulsos, false), atualizado_em = now()
   where id = p_id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'campo_editado', jsonb_build_object('campo_id', p_id, 'campo', btrim(p_nome), 'tipo', p_tipo));
  return p_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_capa(p_card_id bigint, p_anexo_id bigint DEFAULT NULL::bigint, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_card  public.plt_cards%rowtype;
  v_anexo public.plt_anexos%rowtype;
begin
  if v_eu is null or not plt_privado.fn_usuario_pode(coalesce(p_operador_id, v_eu), 'producao.card.capa') or not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Mudar a capa é de quem pode anexar no card.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  -- Tablet (D-06): o gesto sai no nome de quem digitou o PIN, como no anexar.
  if p_operador_id is not null then
    v_eu := plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id);
  end if;
  if v_card.arquivado_em is not null then
    raise exception 'Este card está arquivado — a capa não muda mais.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_card_aceita_capa(p_card_id) then
    raise exception 'Os cards do PCP não têm capa.' using errcode = 'check_violation';
  end if;

  if p_anexo_id is null then
    if v_card.capa_tirada_em is not null then
      return 'ja_estava';
    end if;
    -- o anexo que era a capa (o escolhido ou o automático) vai no fato
    select a.* into v_anexo from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) a
     where a.id = (select (k.capa ->> 'anexo_id')::bigint from plt_privado.fn_capas_dos_cards(array[p_card_id]) k);
    if v_anexo.id is null then
      return 'ja_estava';   -- não há capa para tirar
    end if;
  else
    select * into v_anexo from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) plt_anexos where id = p_anexo_id and card_id = p_card_id;
    if not found or v_anexo.removido_em is not null then
      raise exception 'Este anexo não está mais no card.' using errcode = 'no_data_found';
    end if;
    if v_anexo.tipo = 'audio' or v_anexo.mime like 'audio/%' then
      raise exception 'Áudio não vira capa — escolha uma imagem ou um documento.' using errcode = 'check_violation';
    end if;
    if v_card.capa_anexo_id = p_anexo_id and v_card.capa_tirada_em is null then
      return 'ja_estava';
    end if;
  end if;

  perform set_config('plt.capa_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (p_card_id, case when p_anexo_id is null then 'capa_tirada' else 'capa_escolhida' end, v_eu, 'interface',
            v_anexo.nome_arquivo, jsonb_build_object('anexo_id', v_anexo.id, 'anterior_id', v_card.capa_anexo_id));
  perform set_config('plt.capa_maquinaria', '', true);
  return case when p_anexo_id is null then 'tirada' else 'escolhida' end;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_comentar(p_card_id bigint, p_texto text, p_mencoes uuid[] DEFAULT NULL::uuid[], p_chave uuid DEFAULT NULL::uuid, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid := plt_privado.fn_usuario_atual();
  v_texto   text := btrim(coalesce(p_texto, ''));
  v_card    public.plt_cards%rowtype;
  v_mencoes uuid[];
  v_evento  bigint;
  v_marca   text;
  v_m       uuid;
  v_nome    text;
  v_rotulo  text;
  v_conversa bigint;
  v_msg     bigint;
begin
  if v_usuario is null or not plt_privado.fn_usuario_pode(coalesce(p_operador_id, v_usuario), 'producao.card.comentar') or not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Você não tem a permissão de comentar.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if p_operador_id is not null then
    v_usuario := plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id);
  end if;
  if char_length(v_texto) = 0 or char_length(v_texto) > 1000 then
    raise exception 'A mensagem tem de 1 a 1.000 letras.' using errcode = 'check_violation';
  end if;
  -- Lei §10: o mesmo toque (clique duplo, rede que volta) = a mesma mensagem.
  if p_chave is not null then
    select e.id into v_evento
      from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
     where e.card_id = p_card_id and e.tipo = 'comentario_adicionado' and e.usuario_id = v_usuario
       and e.dados ->> 'chave' = p_chave::text
     limit 1;
    if v_evento is not null then
      return v_evento;
    end if;
  end if;
  -- Os mencionados: ativos, sem repetir, sem a própria pessoa (não se avisa).
  select coalesce(array_agg(distinct x), '{}') into v_mencoes
    from unnest(coalesce(p_mencoes, '{}'::uuid[])) x
   where x <> v_usuario and exists (select 1 from public.plt_usuarios u where u.id = x and u.ativo);
  if coalesce(array_length(v_mencoes, 1), 0) > 10 then
    raise exception 'No máximo 10 pessoas mencionadas por mensagem.' using errcode = 'check_violation';
  end if;

  v_marca := current_setting('plt.card_maquinaria', true);
  perform set_config('plt.card_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (p_card_id, 'comentario_adicionado', v_usuario, 'interface', v_card.setor_atual_id, v_texto,
            jsonb_build_object('chave', p_chave, 'mencoes', to_jsonb(v_mencoes)))
    returning id into v_evento;
  perform set_config('plt.card_maquinaria', coalesce(v_marca, ''), true);

  -- §3: a menção vira aviso no sino E o cartão na particular entre os dois.
  if coalesce(array_length(v_mencoes, 1), 0) > 0 then
    select u.nome into v_nome from public.plt_usuarios u where u.id = v_usuario;
    v_rotulo := left(coalesce(plt_privado.fn_card_rotulo(p_card_id), 'card'), 80);
    foreach v_m in array v_mencoes loop
      insert into public.plt_notificacoes (destinatario_id, evento_id, card_id, tipo, titulo, corpo)
        values (v_m, v_evento, p_card_id, 'card_mencao',
                coalesce(v_nome, 'Alguém') || ' mencionou você no card "' || v_rotulo || '"',
                left(v_texto, 200));
      v_conversa := plt_privado.fn_chat_particular(v_usuario, v_m);
      insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, card_id)
        values (v_conversa, v_usuario, 'mencao', left('📌 mencionou você no card "' || v_rotulo || '": ' || v_texto, 2000), p_card_id)
        returning id into v_msg;
      -- para quem mencionou, o cartão já nasce lido
      update public.plt_chat_participantes x
         set ultima_lida_id = greatest(x.ultima_lida_id, v_msg)
       where x.conversa_id = v_conversa and x.usuario_id = v_usuario;
    end loop;
  end if;
  return v_evento;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_editar(p_card_id bigint, p_mudancas jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_card  public.plt_cards%rowtype;
  v_m     jsonb := coalesce(p_mudancas, '{}'::jsonb);
  v_dif   jsonb := '{}'::jsonb;
  v_txt   text;
  v_data  date;
  v_ini   date;
  v_ven   date;
  v_vt    text;
  v_vi    bigint;
  v_marca text;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_no_card('producao.card.editar', p_card_id) then
    raise exception 'Você não tem a permissão de editar o card.' using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from jsonb_object_keys(v_m) k where k not in ('titulo', 'descricao', 'inicio_em', 'vence_em', 'vinculo')) then
    raise exception 'Só nome, descrição, datas e vínculo se editam por aqui.' using errcode = 'check_violation';
  end if;
  if (v_m ? 'titulo' or v_m ? 'vinculo') and v_card.tipo <> 'avulso' then
    raise exception 'Nome e vínculo só mudam no card avulso.' using errcode = 'check_violation';
  end if;

  if v_m ? 'titulo' then
    v_txt := btrim(coalesce(v_m ->> 'titulo', ''));
    if char_length(v_txt) = 0 or char_length(v_txt) > 200 then
      raise exception 'O nome do card tem de 1 a 200 letras.' using errcode = 'check_violation';
    end if;
    if v_txt is distinct from v_card.titulo then
      v_dif := v_dif || jsonb_build_object('titulo', jsonb_build_object('antes', v_card.titulo, 'depois', v_txt));
    end if;
  end if;
  if v_m ? 'descricao' then
    v_txt := nullif(btrim(coalesce(v_m ->> 'descricao', '')), '');
    if char_length(coalesce(v_txt, '')) > 5000 then
      raise exception 'A descrição tem no máximo 5.000 letras.' using errcode = 'check_violation';
    end if;
    if v_txt is distinct from v_card.descricao then
      v_dif := v_dif || jsonb_build_object('descricao', jsonb_build_object('antes', v_card.descricao, 'depois', v_txt));
    end if;
  end if;
  v_ini := case when v_m ? 'inicio_em' then nullif(v_m ->> 'inicio_em', '')::date else v_card.inicio_em end;
  v_ven := case when v_m ? 'vence_em' then nullif(v_m ->> 'vence_em', '')::date else v_card.vence_em end;
  if v_ini is not null and v_ven is not null and v_ini > v_ven then
    raise exception 'O início vem antes do vencimento.' using errcode = 'check_violation';
  end if;
  if v_ini is distinct from v_card.inicio_em then
    v_dif := v_dif || jsonb_build_object('inicio_em', jsonb_build_object('antes', v_card.inicio_em, 'depois', v_ini));
  end if;
  if v_ven is distinct from v_card.vence_em then
    v_dif := v_dif || jsonb_build_object('vence_em', jsonb_build_object('antes', v_card.vence_em, 'depois', v_ven));
  end if;
  if v_m ? 'vinculo' then
    v_vt := nullif(v_m -> 'vinculo' ->> 'tipo', '');
    v_vi := nullif(v_m -> 'vinculo' ->> 'id', '')::bigint;
    if jsonb_typeof(v_m -> 'vinculo') = 'null' then
      v_vt := null; v_vi := null;
    end if;
    if (v_vt is null) <> (v_vi is null) or not plt_privado.fn_vinculo_valido(v_vt, v_vi) then
      raise exception 'O vínculo escolhido não existe — escolha de novo.' using errcode = 'check_violation';
    end if;
    if v_vt is distinct from v_card.vinculo_tipo or v_vi is distinct from v_card.vinculo_id then
      v_dif := v_dif || jsonb_build_object('vinculo', jsonb_build_object(
                 'antes', case when v_card.vinculo_tipo is null then null
                               else jsonb_build_object('tipo', v_card.vinculo_tipo, 'id', v_card.vinculo_id) end,
                 'depois', case when v_vt is null then null else jsonb_build_object('tipo', v_vt, 'id', v_vi) end));
    end if;
  end if;

  if v_dif = '{}'::jsonb then
    return 0;                       -- nada mudou: nenhum fato (o mesmo toque de novo)
  end if;
  v_marca := current_setting('plt.card_maquinaria', true);
  perform set_config('plt.card_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, dados)
    values (p_card_id, 'card_editado', v_eu, 'interface', v_card.setor_atual_id, jsonb_build_object('mudancas', v_dif));
  perform set_config('plt.card_maquinaria', coalesce(v_marca, ''), true);
  return (select count(*)::int from jsonb_object_keys(v_dif));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_esquecido_responder(p_card_id bigint, p_ainda_tem boolean, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card    public.plt_cards%rowtype;
  v_usuario uuid;
  v_papel   text;
  v_lider   boolean;
  v_min     integer;
  v_aviso   timestamptz;
  v_quem    uuid[];
  v_u       uuid;
  v_motivo  text := 'Ninguém no card — aviso de card esquecido';
begin
  -- SESSAO-76: mexe na presença e no tempo da pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if p_ainda_tem is null then
    raise exception 'Diga se ainda tem alguém no card.' using errcode = 'invalid_parameter_value';
  end if;
  if plt_privado.fn_usuario_atual() is null then
    raise exception 'Entre na plataforma para responder.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  -- no tablet, quem digitou o PIN (e é do setor); no computador, quem está logado
  v_usuario := case when p_operador_id is null then plt_privado.fn_usuario_atual()
                    else plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id) end;

  -- quem responde: quem está no card, o líder do setor ou um administrador
  v_lider := plt_privado.fn_usuario_pode_como_gestor(v_usuario, 'producao.card.pausar_outros', v_card.setor_atual_id);
  if not v_lider
     and v_usuario is distinct from v_card.executor_atual_id
     and not exists (select 1 from (select * from public.plt_auxilios where (plt_auxilios.espiao is null or plt_auxilios.espiao = plt_privado.fn_espiao_atual())) a
                      where a.card_id = p_card_id and a.usuario_id = v_usuario and a.encerrado_em is null) then
    raise exception 'Você não tem a permissão de pausar e retomar o trabalho dos outros.'
      using errcode = 'insufficient_privilege';
  end if;

  -- já respondida (por outra pessoa) ou o card parou de rodar: nada a fazer
  if v_card.esquecido_aviso_em is null then
    return jsonb_build_object('situacao', 'respondido');
  end if;
  v_aviso := v_card.esquecido_aviso_em;

  if p_ainda_tem then
    -- "Sim": segue rodando; se passar mais um prazo sem parar, pergunta de novo
    select s.aviso_esquecido_min into v_min from public.plt_setores s where s.id = v_card.setor_atual_id;
    update public.plt_cards
       set esquecido_aviso_em = null,
           esquecido_vence_em = now() + make_interval(mins => coalesce(v_min, 120))
     where id = p_card_id;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_usuario, 'card_esquecido_sim',
              jsonb_build_object('card_id', p_card_id, 'avisado_em', v_aviso));
    return jsonb_build_object('situacao', 'seguiu',
                              'proximo_aviso', now() + make_interval(mins => coalesce(v_min, 120)));
  end if;

  -- "Não": a pausa vale NO INSTANTE DO AVISO (o fato é gravado agora, com o
  -- instante em que valeu — eventos só se acrescentam). O trecho de quem estava
  -- no card fecha ali (fn_presenca_recalcular lê as duas marcas abaixo).
  select array_agg(distinct q.x) into v_quem
    from (select v_card.executor_atual_id as x
          union all
          select a.usuario_id from (select * from public.plt_auxilios where (plt_auxilios.espiao is null or plt_auxilios.espiao = plt_privado.fn_espiao_atual())) a
           where a.card_id = p_card_id and a.encerrado_em is null) q
   where q.x is not null;
  perform set_config('plt.presenca_agora', v_aviso::text, true);
  perform set_config('plt.presenca_quem', array_to_string(coalesce(v_quem, '{}'::uuid[]), ','), true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados, ocorrido_em)
    values (p_card_id, 'execucao_pausada', v_usuario, 'interface', v_motivo,
            jsonb_build_object('motivo', v_motivo, 'motivo_id', null, 'card_esquecido', true,
                               'avisado_em', v_aviso, 'respondido_em', now()),
            v_aviso);
  perform set_config('plt.presenca_agora', '', true);
  perform set_config('plt.presenca_quem', '', true);
  -- avisado há mais de 1 h: a saída do setor no instante certo (D-189)
  foreach v_u in array coalesce(v_quem, '{}'::uuid[]) loop
    perform plt_privado.fn_presenca_expirar(v_u, now());
  end loop;
  return jsonb_build_object('situacao', 'pausado', 'pausado_em', v_aviso);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_etiqueta(p_card_id bigint, p_etiqueta_id bigint, p_por boolean DEFAULT true)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_card  public.plt_cards%rowtype;
  v_marca text;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_no_card('producao.card.etiquetar', p_card_id) then
    raise exception 'Você não tem a permissão de pôr e tirar etiquetas.' using errcode = 'insufficient_privilege';
  end if;
  -- O mesmo toque duas vezes = um efeito só (Lei §10).
  if coalesce(p_por, true) = (p_etiqueta_id = any (v_card.etiquetas)) then
    return 'ja_estava';
  end if;
  v_marca := current_setting('plt.card_maquinaria', true);
  perform set_config('plt.card_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, dados)
    values (p_card_id, case when coalesce(p_por, true) then 'etiqueta_adicionada' else 'etiqueta_removida' end,
            v_eu, 'interface', v_card.setor_atual_id, jsonb_build_object('etiqueta_id', p_etiqueta_id));
  perform set_config('plt.card_maquinaria', coalesce(v_marca, ''), true);
  return case when coalesce(p_por, true) then 'posta' else 'tirada' end;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_mensagem_apagar(p_mensagem_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_card_mensagens%rowtype;
  v_marca text;
begin
  select * into v_msg from (select * from public.plt_card_mensagens where (plt_card_mensagens.espiao is null or plt_card_mensagens.espiao = plt_privado.fn_espiao_atual())) plt_card_mensagens where evento_id = p_mensagem_id;
  if not found or not plt_privado.fn_pode_anexar(v_msg.card_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu or not plt_privado.fn_pode('producao.card.mensagem_propria') then
    raise exception 'Você não tem a permissão de editar e apagar a própria mensagem.' using errcode = 'insufficient_privilege';
  end if;
  if v_msg.apagada_em is not null then
    return;
  end if;
  v_marca := current_setting('plt.card_maquinaria', true);
  perform set_config('plt.card_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, evento_referencia_id)
    values (v_msg.card_id, 'comentario_apagado', v_eu, 'interface', p_mensagem_id);
  perform set_config('plt.card_maquinaria', coalesce(v_marca, ''), true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_mensagem_editar(p_mensagem_id bigint, p_texto text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_card_mensagens%rowtype;
  v_texto text := btrim(coalesce(p_texto, ''));
  v_marca text;
begin
  select * into v_msg from (select * from public.plt_card_mensagens where (plt_card_mensagens.espiao is null or plt_card_mensagens.espiao = plt_privado.fn_espiao_atual())) plt_card_mensagens where evento_id = p_mensagem_id;
  if not found or not plt_privado.fn_pode_anexar(v_msg.card_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu or not plt_privado.fn_pode('producao.card.mensagem_propria') then
    raise exception 'Você não tem a permissão de editar e apagar a própria mensagem.' using errcode = 'insufficient_privilege';
  end if;
  if v_msg.apagada_em is not null then
    raise exception 'Mensagem apagada não se edita.' using errcode = 'check_violation';
  end if;
  if char_length(v_texto) = 0 or char_length(v_texto) > 1000 then
    raise exception 'A mensagem tem de 1 a 1.000 letras.' using errcode = 'check_violation';
  end if;
  if v_texto = v_msg.texto then
    return;
  end if;
  v_marca := current_setting('plt.card_maquinaria', true);
  perform set_config('plt.card_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, evento_referencia_id, observacao, dados)
    values (v_msg.card_id, 'comentario_editado', v_eu, 'interface', p_mensagem_id, v_texto,
            jsonb_build_object('antes', v_msg.texto));
  perform set_config('plt.card_maquinaria', coalesce(v_marca, ''), true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_mover_para_fila(p_card_id bigint, p_setor_id bigint, p_motivo_id bigint, p_texto text DEFAULT NULL::text, p_estado_qualidade text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_sessao   uuid;
  v_autor    uuid;
  v_card     public.plt_cards%rowtype;
  v_origem   public.plt_setores%rowtype;
  v_destino  public.plt_setores%rowtype;
  v_fila     bigint;
  v_motivo   text;
  v_dados    jsonb;
  v_marcacao bigint;
  v_evento   bigint;
begin
  v_sessao := plt_privado.fn_usuario_atual();
  if v_sessao is null then
    raise exception 'Só usuário ativo da plataforma move cards.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Este card não está mais na produção.' using errcode = 'no_data_found';
  end if;
  if v_card.tipo not in ('unidade', 'avulso') then
    raise exception 'Só a peça e o card avulso se movem por aqui — o pedido segue pelo PCP.'
      using errcode = 'check_violation';
  end if;

  select * into v_origem from public.plt_setores where id = v_card.setor_atual_id;
  if not found or v_origem.papel_no_fluxo <> 'producao' then
    raise exception 'Este card não está num setor de produção — o Mover vale só para os cards da produção.'
      using errcode = 'check_violation';
  end if;

  -- Quem age: a pessoa logada — ou, no tablet do setor, quem digitou o PIN.
  if p_operador_id is null or p_operador_id = v_sessao then
    v_autor := v_sessao;
  else
    if not plt_privado.fn_aparelho_no_setor(v_card.setor_atual_id) then
      raise exception 'Você não tem a permissão de mover para a fila de outro setor.' using errcode = 'insufficient_privilege';
    end if;
    if not exists (select 1 from public.plt_usuarios u where u.id = p_operador_id and u.ativo) then
      raise exception 'Operador não encontrado ou inativo — confira a identificação.'
        using errcode = 'check_violation';
    end if;
    v_autor := p_operador_id;
  end if;
  if not plt_privado.fn_pode_mover_para_fila(v_autor) then
    raise exception 'Você não tem a permissão de mover para a fila de outro setor.'
      using errcode = 'insufficient_privilege';
  end if;

  select * into v_destino from public.plt_setores where id = p_setor_id;
  if not found or not v_destino.ativo or v_destino.papel_no_fluxo <> 'producao' then
    raise exception 'Escolha um setor de produção.' using errcode = 'check_violation';
  end if;
  select e.id into v_fila
    from public.plt_etapas e
   where e.setor_id = p_setor_id and e.eh_fila and e.ativa
   order by e.ordem, e.id
   limit 1;
  if v_fila is null then
    raise exception 'O setor % ainda não tem uma etapa de fila — cadastre em Setores e etapas.', v_destino.nome
      using errcode = 'check_violation';
  end if;
  if v_card.setor_atual_id = p_setor_id and v_card.etapa_atual_id is not distinct from v_fila then
    raise exception 'O card já está na fila de %.', v_destino.nome using errcode = 'check_violation';
  end if;

  -- O motivo é obrigatório (da lista "mover" ou "Outro", escrito).
  v_motivo := plt_privado.fn_motivo_da_lista('mover', p_motivo_id, p_texto);
  v_dados := jsonb_build_object('motivo', v_motivo, 'motivo_id', p_motivo_id, 'como', 'mover_para_fila');

  if v_card.setor_atual_id = p_setor_id then
    -- De volta para a fila do próprio setor (D-25: sem qualidade).
    insert into public.plt_eventos
        (card_id, tipo, usuario_id, origem,
         setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
         observacao, dados)
      values
        (p_card_id, 'movimentacao_etapa', v_autor, 'interface',
         v_card.setor_atual_id, v_card.etapa_atual_id, p_setor_id, v_fila,
         v_motivo, v_dados)
      returning id into v_evento;
  else
    -- Para outro setor: a marcação do estado como no arrasto (D-126).
    if p_estado_qualidade is null
       and plt_privado.fn_pede_estado(v_card.setor_atual_id, 'envio', v_card.tipo, v_card.pedido_id) then
      raise exception 'Este setor pede para marcar o estado da peça ao mandar adiante: 🟢 perfeito estado · 🟡 estado de atenção · 🔴 danificado.'
        using errcode = 'check_violation';
    end if;
    if p_estado_qualidade is not null then
      insert into public.plt_eventos
          (card_id, tipo, usuario_id, origem,
           setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
           estado_qualidade)
        values
          (p_card_id, 'qualidade_marcada', v_autor, 'interface',
           v_card.setor_atual_id, v_card.etapa_atual_id, p_setor_id, v_fila,
           p_estado_qualidade)
        returning id into v_marcacao;
    end if;
    insert into public.plt_eventos
        (card_id, tipo, usuario_id, origem,
         setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
         evento_referencia_id, observacao, dados)
      values
        (p_card_id, 'movimentacao_setor', v_autor, 'interface',
         v_card.setor_atual_id, v_card.etapa_atual_id, p_setor_id, v_fila,
         v_marcacao, v_motivo, v_dados)
      returning id into v_evento;
  end if;

  return jsonb_build_object('evento_id', v_evento, 'setor_id', p_setor_id,
                            'setor_nome', v_destino.nome, 'etapa_id', v_fila);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_parar(p_card_id bigint, p_etapa_id bigint, p_motivo_id bigint DEFAULT NULL::bigint, p_texto text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card    public.plt_cards%rowtype;
  v_etapa   public.plt_etapas%rowtype;
  v_usuario uuid;
  v_motivo  text;
  v_evento  bigint;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  select * into v_etapa from public.plt_etapas where id = p_etapa_id and ativa;
  if not found or v_etapa.setor_id is distinct from v_card.setor_atual_id or not v_etapa.pede_motivo then
    raise exception 'Solte o card na etapa de parada do próprio quadro.' using errcode = 'check_violation';
  end if;
  if v_etapa.id = v_card.etapa_atual_id then
    raise exception 'O card já está aí.' using errcode = 'check_violation';
  end if;
  v_usuario := plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id);
  v_motivo := plt_privado.fn_motivo_de_pausa(p_motivo_id, p_texto);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id,
                                  setor_destino_id, etapa_destino_id, observacao, dados)
    values (p_card_id, 'movimentacao_etapa', v_usuario, 'interface', v_card.setor_atual_id, v_card.etapa_atual_id,
            v_card.setor_atual_id, p_etapa_id, v_motivo,
            jsonb_build_object('motivo_parada', v_motivo, 'motivo_id', p_motivo_id))
    returning id into v_evento;
  return v_evento;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_pausar(p_card_id bigint, p_motivo_id bigint DEFAULT NULL::bigint, p_texto text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card    public.plt_cards%rowtype;
  v_usuario uuid;
  v_motivo  text;
  v_evento  bigint;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if plt_privado.fn_usuario_atual() is null then
    raise exception 'Entre na plataforma para pausar.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := case when p_operador_id is null then plt_privado.fn_usuario_atual()
                    else plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id) end;
  -- o mesmo toque duas vezes = uma pausa só (Lei §10)
  if v_card.pausado_em is not null then
    return null;
  end if;
  v_motivo := plt_privado.fn_motivo_de_pausa(p_motivo_id, p_texto);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (p_card_id, 'execucao_pausada', v_usuario, 'interface', v_motivo,
            jsonb_build_object('motivo', v_motivo, 'motivo_id', p_motivo_id))
    returning id into v_evento;
  return v_evento;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_prioridade(p_card_id bigint, p_prioridade text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_card  public.plt_cards%rowtype;
  v_alvo  public.plt_cards%rowtype;
  v_nova  text := lower(btrim(coalesce(p_prioridade, 'comum')));
  v_antes text;
  v_marca text;
begin
  if v_nova = 'normal' then v_nova := 'comum'; end if;
  if v_nova not in ('urgente', 'atencao', 'comum') then
    raise exception 'A prioridade é urgente, atenção ou comum.' using errcode = 'check_violation';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_priorizar(p_card_id) then
    raise exception 'Mudar a prioridade é do PCP, da liderança e do admin.' using errcode = 'insufficient_privilege';
  end if;
  -- A peça não guarda prioridade: ela é do pedido (ou da reposição que a gerou).
  if v_card.tipo = 'unidade' then
    if v_card.pedido_id is not null then
      select * into v_alvo from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_card.pedido_id and tipo = 'pedido';
    else
      select * into v_alvo from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = v_card.card_pai_id and tipo = 'reposicao';
    end if;
    if v_alvo.id is null then
      raise exception 'Esta peça não tem um pedido nem uma reposição para dar a prioridade.' using errcode = 'check_violation';
    end if;
  else
    v_alvo := v_card;
  end if;
  v_antes := coalesce(v_alvo.prioridade, 'comum');
  -- O mesmo toque duas vezes = um efeito só (Lei §10).
  if v_antes = v_nova then
    return jsonb_build_object('card_id', v_alvo.id, 'prioridade', v_nova, 'mudou', false,
                              'do_pedido', v_alvo.tipo = 'pedido' and v_card.tipo = 'unidade');
  end if;
  v_marca := current_setting('plt.card_maquinaria', true);
  perform set_config('plt.card_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, dados)
    values (v_alvo.id, 'prioridade_definida', v_eu, 'interface', v_alvo.setor_atual_id,
            jsonb_build_object('antes', v_antes, 'depois', v_nova,
                               'pelo_card', case when v_alvo.id <> v_card.id then v_card.id end));
  perform set_config('plt.card_maquinaria', coalesce(v_marca, ''), true);
  return jsonb_build_object('card_id', v_alvo.id, 'prioridade', v_nova, 'mudou', true,
                            'do_pedido', v_alvo.tipo = 'pedido' and v_card.tipo = 'unidade');
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_responsavel(p_card_id bigint, p_usuario_id uuid, p_por boolean DEFAULT true)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_card  public.plt_cards%rowtype;
  v_marca text;
  v_ev    bigint;
  v_nome  text;
  v_rot   text;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_no_card('producao.card.responsavel', p_card_id) then
    raise exception 'Você não tem a permissão de definir o responsável do setor.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.plt_usuarios u where u.id = p_usuario_id and u.ativo) then
    raise exception 'Esta pessoa não está ativa na plataforma.' using errcode = 'check_violation';
  end if;
  if coalesce(p_por, true) = (p_usuario_id = any (v_card.responsaveis)) then
    return 'ja_estava';
  end if;
  if coalesce(p_por, true) and coalesce(array_length(v_card.responsaveis, 1), 0) >= 10 then
    raise exception 'No máximo 10 responsáveis por card.' using errcode = 'check_violation';
  end if;
  v_marca := current_setting('plt.card_maquinaria', true);
  perform set_config('plt.card_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, dados)
    values (p_card_id, case when coalesce(p_por, true) then 'responsavel_adicionado' else 'responsavel_removido' end,
            v_eu, 'interface', v_card.setor_atual_id, jsonb_build_object('responsavel_id', p_usuario_id))
    returning id into v_ev;
  perform set_config('plt.card_maquinaria', coalesce(v_marca, ''), true);
  if coalesce(p_por, true) and p_usuario_id <> v_eu then
    select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
    v_rot := plt_privado.fn_card_rotulo(p_card_id);
    insert into public.plt_notificacoes (destinatario_id, evento_id, card_id, tipo, titulo, corpo)
      values (p_usuario_id, v_ev, p_card_id, 'card_responsavel', 'Você é responsável pelo card "' || left(v_rot, 80) || '"',
              coalesce(v_nome, 'Alguém') || ' pôs você como responsável por este card.');
  end if;
  return case when coalesce(p_por, true) then 'posto' else 'tirado' end;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_responsavel_setor(p_card_id bigint, p_setor_id bigint, p_usuario_id uuid, p_por boolean DEFAULT true)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_card   public.plt_cards%rowtype;
  v_pessoa public.plt_usuarios%rowtype;
  v_setor  public.plt_setores%rowtype;
  v_ja     boolean;
  v_marca  text;
  v_ev     bigint;
  v_nome   text;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if v_card.tipo not in ('unidade', 'avulso') then
    raise exception 'O responsável por setor se define na peça (ou no card avulso), que é quem anda pelos setores.'
      using errcode = 'check_violation';
  end if;
  select * into v_setor from public.plt_setores where id = p_setor_id and ativo and papel_no_fluxo = 'producao';
  if v_setor.id is null then
    raise exception 'Escolha um setor de produção.' using errcode = 'check_violation';
  end if;
  -- Quem define (D-152): admin, PCP/logística, o líder do setor onde o card
  -- está ou o líder do setor escolhido.
  if not (v_eu is not null
          and plt_privado.fn_pode('producao.card.responsavel')
          and (plt_privado.fn_pode('producao.card.editar_todos')
               or (v_card.setor_atual_id is not null and plt_privado.fn_pode_como_gestor('producao.card.responsavel', v_card.setor_atual_id))
               or plt_privado.fn_pode_como_gestor('producao.card.responsavel', p_setor_id))) then
    raise exception 'Você não tem a permissão de definir o responsável do setor.'
      using errcode = 'insufficient_privilege';
  end if;
  -- O que já foi executado ninguém muda.
  if p_setor_id = any (plt_privado.fn_setores_executados(p_card_id)) then
    raise exception 'O card já foi trabalhado em % — quem pegou fica registrado e não se muda.', v_setor.nome
      using errcode = 'check_violation';
  end if;
  select * into v_pessoa from public.plt_usuarios where id = p_usuario_id and ativo;
  if v_pessoa.id is null or v_pessoa.conta_tablet then
    raise exception 'Esta pessoa não está ativa na plataforma.' using errcode = 'check_violation';
  end if;
  if coalesce(p_por, true) and not plt_privado.fn_usuario_pode(v_pessoa.id, 'producao.card.executar') then
    raise exception 'A logística acompanha a produção só olhando — escolha alguém da produção.'
      using errcode = 'check_violation';
  end if;
  if coalesce(p_por, true) and not plt_privado.fn_usuario_pode(v_pessoa.id, 'producao.setor.qualquer') and not plt_privado.fn_usuario_pode(v_pessoa.id, 'producao.auxiliar')
     and not exists (select 1 from public.plt_usuario_setores us where us.usuario_id = p_usuario_id and us.setor_id = p_setor_id) then
    raise exception '% não trabalha em % e o cadastro não permite ajudar em outros setores.', v_pessoa.nome, v_setor.nome
      using errcode = 'check_violation';
  end if;
  v_ja := coalesce(v_card.responsaveis_setor -> p_setor_id::text, '[]'::jsonb) ? p_usuario_id::text;
  if coalesce(p_por, true) = v_ja then
    return 'ja_estava';
  end if;
  if coalesce(p_por, true) and jsonb_array_length(coalesce(v_card.responsaveis_setor -> p_setor_id::text, '[]'::jsonb)) >= 5 then
    raise exception 'No máximo 5 responsáveis por setor.' using errcode = 'check_violation';
  end if;
  v_marca := current_setting('plt.card_maquinaria', true);
  perform set_config('plt.card_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, dados)
    values (p_card_id, 'responsavel_setor_definido', v_eu, 'interface', v_card.setor_atual_id,
            jsonb_build_object('setor_id', p_setor_id, 'responsavel_id', p_usuario_id, 'por', coalesce(p_por, true)))
    returning id into v_ev;
  perform set_config('plt.card_maquinaria', coalesce(v_marca, ''), true);
  if coalesce(p_por, true) and p_usuario_id <> v_eu then
    select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
    insert into public.plt_notificacoes (destinatario_id, evento_id, card_id, tipo, titulo, corpo)
      values (p_usuario_id, v_ev, p_card_id, 'card_responsavel',
              'Você é o responsável pelo card "' || left(plt_privado.fn_card_rotulo(p_card_id), 70) || '" em ' || v_setor.nome,
              coalesce(v_nome, 'Alguém') || ' pôs você como responsável quando o card chegar a ' || v_setor.nome || '.');
  end if;
  return case when coalesce(p_por, true) then 'posto' else 'tirado' end;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_retomar(p_card_id bigint, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card    public.plt_cards%rowtype;
  v_usuario uuid;
  v_evento  bigint;
begin
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if plt_privado.fn_usuario_atual() is null then
    raise exception 'Entre na plataforma para retomar.' using errcode = 'insufficient_privilege';
  end if;
  if v_card.pausado_em is null then
    return null;                                   -- já está correndo
  end if;
  v_usuario := case when p_operador_id is null then plt_privado.fn_usuario_atual()
                    else plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id) end;
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem)
    values (p_card_id, 'execucao_retomada', v_usuario, 'interface')
    returning id into v_evento;
  return v_evento;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_card_voltar_pcp(p_card_id bigint, p_escolha text, p_motivo_id bigint DEFAULT NULL::bigint, p_observacao text DEFAULT NULL::text, p_chave text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_card    public.plt_cards%rowtype;
  v_e       jsonb;
  v_escolha text := lower(btrim(coalesce(p_escolha, '')));
  v_motivo  text;
  v_obs     text;
  v_chave   text := nullif(btrim(coalesce(p_chave, '')), '');
  v_ev      bigint;
  v_rep     bigint;
  v_rep_nova boolean := false;
  v_prod    record;
  v_pcp     bigint;
  v_pos     integer;
  v_nome    text;
  v_quem    text;
  v_m_v     text;
  v_m_c     text;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('producao.card.voltar_pcp') then
    raise exception 'Você não tem a permissão de mover a peça para o PCP.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  if v_card.id is null then
    raise exception 'Peça não encontrada.' using errcode = 'no_data_found';
  end if;
  -- o mesmo toque repetido (a rede que volta): um efeito só
  if v_chave is not null then
    select e.id into v_ev from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
     where e.card_id = v_card.id and e.tipo = 'card_voltou_pcp' and e.dados ->> 'chave' = v_chave
     limit 1;
    if v_ev is not null then
      return jsonb_build_object('feito', false, 'repetido', true, 'evento_id', v_ev);
    end if;
  end if;
  if v_escolha not in ('voltar', 'reposicao') then
    raise exception 'Escolha: voltar para o PCP ou virar reposição de estoque.' using errcode = 'check_violation';
  end if;
  v_e := plt_privado.fn_voltar_pcp_estado(v_card.id);
  if not coalesce((v_e ->> 'pode')::boolean, false) then
    raise exception '%', v_e ->> 'porque_nao' using errcode = 'check_violation';
  end if;
  if not coalesce((v_e -> v_escolha ->> 'pode')::boolean, false) then
    raise exception '%', v_e -> v_escolha ->> 'porque_nao' using errcode = 'check_violation';
  end if;
  if p_motivo_id is not null then
    select m.texto into v_motivo from public.plt_motivos m
     where m.id = p_motivo_id and m.tipo = 'volta_pcp' and m.ativo;
    if v_motivo is null then
      raise exception 'Esse motivo não vale para a volta ao PCP.' using errcode = 'check_violation';
    end if;
  end if;
  v_obs := nullif(btrim(coalesce(p_observacao, '')), '');
  if v_escolha = 'voltar' and v_motivo is null and v_obs is null then
    raise exception 'Diga por que a peça volta ao PCP: escolha um motivo ou escreva uma observação.'
      using errcode = 'check_violation';
  end if;

  select count(*)::int + 1 into v_pos
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) o
   where o.etapa_atual_id = v_card.etapa_atual_id and o.arquivado_em is null and o.id <> v_card.id
     and o.desde < v_card.desde;
  select u.nome into v_quem from public.plt_usuarios u where u.id = v_usuario;
  v_nome := coalesce(nullif(btrim(v_card.item_descricao), ''), 'A peça')
            || case when coalesce(v_card.total_unidades, 1) > 1
                    then format(' (%s/%s)', v_card.indice_unidade, v_card.total_unidades) else '' end;

  v_m_v := current_setting('plt.volta_pcp_maquinaria', true);
  v_m_c := current_setting('plt.cancelados_maquinaria', true);
  perform set_config('plt.volta_pcp_maquinaria', 'on', true);
  perform set_config('plt.cancelados_maquinaria', 'on', true);

  -- a reposição de destino: a nova (escolha "reposição", ou a de origem que não existe
  -- mais) — UM card à parte, com a chave do gesto (D-186: a trava "uma aberta por
  -- produto" é só da maquinaria) e a origem guardada
  v_rep := nullif(v_e ->> 'reposicao_id', '')::bigint;
  if v_escolha = 'reposicao' or (v_card.pedido_id is null and not coalesce((v_e ->> 'reposicao_viva')::boolean, false)) then
    select pr.tiny_id, pr.codigo, pr.descricao into v_prod
      from public.produtos pr where pr.tiny_id = nullif(v_e ->> 'produto_tiny_id', '')::bigint;
    select s.id into v_pcp from public.plt_setores s where s.papel_no_fluxo = 'entrada' and s.ativo order by s.id limit 1;
    insert into public.plt_cards
        (tipo, produto_tiny_id, item_codigo, item_descricao, total_unidades, setor_atual_id, chave_criacao,
         reposicao_origem_card_id)
      values
        ('reposicao', v_prod.tiny_id, coalesce(v_prod.codigo, v_card.item_codigo),
         coalesce(v_prod.descricao, v_card.item_descricao), 1, v_pcp, gen_random_uuid(), v_card.id)
      returning id into v_rep;
    insert into public.plt_eventos (card_id, tipo, origem, usuario_id, setor_destino_id, observacao, dados)
      values (v_rep, 'card_criado', 'interface', v_usuario, v_pcp,
              'Veio da produção — ' || case when v_card.pedido_id is not null
                                            then 'era do pedido ' || coalesce(v_e ->> 'numero', '') || ', '
                                            else '' end
                || 'estava em ' || concat_ws(' · ', v_e ->> 'setor', v_e ->> 'etapa') || '.',
              jsonb_build_object('motivo', 'reposicao_da_producao', 'produto_tiny_id', v_prod.tiny_id,
                                 'sku', v_prod.codigo, 'quantidade', 1,
                                 'origem', jsonb_build_object('card_id', v_card.id, 'pedido_id', v_card.pedido_id,
                                                              'numero', (v_e ->> 'numero')::int,
                                                              'setor', v_e ->> 'setor', 'etapa', v_e ->> 'etapa',
                                                              'motivo', v_motivo, 'observacao', v_obs)));
    v_rep_nova := true;
  end if;

  -- o fato ANTES de fechar o tempo (fechar move a peça para a fila — A-237)
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, observacao, dados)
    values (v_card.id, 'card_voltou_pcp', v_usuario, 'interface', v_card.setor_atual_id, v_card.etapa_atual_id,
            format('%s devolveu ao PCP — estava em %s%s.', coalesce(v_quem, 'Alguém'),
                   concat_ws(' · ', v_e ->> 'setor', v_e ->> 'etapa'),
                   case when v_escolha = 'reposicao' then '; virou reposição de estoque'
                        else coalesce(' (' || coalesce(v_motivo, v_obs) || ')', '') end),
            jsonb_build_object(
              'escolha', v_escolha, 'chave', v_chave, 'motivo_id', p_motivo_id, 'motivo', v_motivo, 'observacao', v_obs,
              'pedido_id', v_card.pedido_id, 'numero', (v_e ->> 'numero')::int,
              'card_pedido_id', nullif(v_e ->> 'card_pedido_id', '')::bigint,
              'item_seq', v_card.item_seq, 'indice_unidade', v_card.indice_unidade,
              'total_unidades', v_card.total_unidades,
              'setor_id', v_card.setor_atual_id, 'setor', v_e ->> 'setor',
              'etapa_id', v_card.etapa_atual_id, 'etapa', v_e ->> 'etapa', 'posicao', v_pos, 'desde', v_card.desde,
              'executor_id', v_card.executor_atual_id, 'executor', v_e ->> 'executor',
              'reposicao_card_id', v_rep, 'reposicao_nova', v_rep_nova))
    returning id into v_ev;
  perform plt_privado.fn_fechar_tempo_aberto(v_card.id, 'A peça voltou ao PCP: o tempo aberto fecha antes.');

  -- a peça perde o pedido (ou a vaga na reposição de origem): a vaga reabre no PCP
  -- (a conta de sempre — fn_vagas_pedido / a da reposição)
  if v_card.pedido_id is not null or v_card.card_pai_id is not null then
    insert into public.plt_eventos (card_id, tipo, origem, evento_referencia_id, observacao, dados)
      values (v_card.id, 'unidade_desvinculada', 'automacao', v_ev,
              case when v_card.pedido_id is not null
                   then 'Voltou ao PCP — a peça saiu do pedido ' || coalesce(v_e ->> 'numero', '') || ' e a vaga reabriu.'
                   else 'Voltou ao PCP — a vaga dela reabriu na reposição de estoque.' end,
              jsonb_build_object('motivo', 'voltou_pcp', 'pedido_id', v_card.pedido_id,
                                 'numero', (v_e ->> 'numero')::int,
                                 'card_pedido_id', nullif(v_e ->> 'card_pedido_id', '')::bigint,
                                 'produto_tiny_id', nullif(v_e ->> 'produto_tiny_id', '')::bigint,
                                 -- E-254/E-256: a do catálogo fica sem pai; a de fora dele guarda o do pedido
                                 'sem_pai', nullif(v_e ->> 'produto_tiny_id', '') is not null,
                                 'card_pai_id', case when nullif(v_e ->> 'produto_tiny_id', '') is null and v_card.card_pai_id is null
                                                     then nullif(v_e ->> 'card_pedido_id', '')::bigint end));
  end if;
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, evento_referencia_id, observacao, dados)
    values (v_card.id, 'card_arquivado', v_usuario, 'interface', v_ev,
            'Voltou ao PCP — saiu do quadro (nada é apagado; o PCP pode liberar a mesma peça de novo).',
            jsonb_build_object('motivo', 'voltou_pcp', 'escolha', v_escolha, 'pedido_id', v_card.pedido_id,
                               'numero', (v_e ->> 'numero')::int, 'reposicao_card_id', v_rep));
  -- a reposição de origem (peça sem pedido) volta a ter a vaga aberta
  if v_card.pedido_id is null and nullif(v_e ->> 'reposicao_id', '') is not null then
    perform plt_privado.fn_recalcular_liberacao_reposicao((v_e ->> 'reposicao_id')::bigint);
  end if;

  perform set_config('plt.volta_pcp_maquinaria', coalesce(v_m_v, ''), true);
  perform set_config('plt.cancelados_maquinaria', coalesce(v_m_c, ''), true);

  -- o sino do PCP (logística, PCP e admin) e o aviso ao vivo das telas
  perform plt_privado.fn_avisar_publico(
    'card_voltou_pcp', 'pcp', v_ev, coalesce(nullif(v_e ->> 'card_pedido_id', '')::bigint, v_rep),
    'Peça devolvida ao PCP' || coalesce(' · pedido ' || (v_e ->> 'numero'), ''),
    coalesce(v_quem, 'Alguém') || ' devolveu ao PCP ' || v_nome
      || coalesce(' do pedido ' || (v_e ->> 'numero'), '')
      || coalesce(' (' || coalesce(v_motivo, v_obs) || ')', '')
      || ' — estava em ' || concat_ws(' · ', v_e ->> 'setor', v_e ->> 'etapa') || '.'
      || case when v_escolha = 'reposicao' then ' Virou reposição de estoque; a vaga do pedido reabriu.'
              when v_card.pedido_id is not null then ' A vaga reabriu no PCP.'
              else ' A vaga reabriu na reposição de estoque.' end);
  perform plt_privado.fn_avisar('pcp');

  return jsonb_build_object('feito', true, 'evento_id', v_ev, 'escolha', v_escolha,
                            'numero', (v_e ->> 'numero')::int, 'reposicao_card_id', v_rep,
                            'reposicao_nova', v_rep_nova);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_cargo_arquivar(p_id bigint, p_trocar_por bigint DEFAULT NULL::bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_c    public.plt_cargos%rowtype;
  v_novo public.plt_cargos%rowtype;
  v_n    integer;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from public.plt_cargos c where c.id = p_id and c.tipo = 'cargo' for update;
  if v_eu is null or v_c.id is null or not plt_privado.fn_pode_gerir_cargo(v_c.nivel) then
    raise exception 'Você só arquiva cargos de nível abaixo do seu.' using errcode = 'insufficient_privilege';
  end if;
  if v_c.arquivado_em is not null then
    return 0;
  end if;
  if v_c.chave in ('super_admin', 'admin', 'tablet') then
    raise exception 'Este cargo é usado pela própria plataforma e não se arquiva.' using errcode = 'check_violation';
  end if;
  select count(*)::int into v_n from public.plt_usuarios u where u.cargo_id = p_id;
  if v_n > 0 then
    if p_trocar_por is null or p_trocar_por = p_id then
      raise exception 'Este cargo tem % pessoa(s). Escolha para qual cargo elas vão.', v_n using errcode = 'check_violation';
    end if;
    select * into v_novo from public.plt_cargos c where c.id = p_trocar_por and c.tipo = 'cargo' and c.arquivado_em is null;
    if v_novo.id is null or not plt_privado.fn_pode_gerir_cargo(v_novo.nivel) or not plt_privado.fn_posso_dar_cargo(v_novo.id) then
      raise exception 'Você não pode passar as pessoas para este cargo.' using errcode = 'insufficient_privilege';
    end if;
    perform set_config('plt.permissoes_motivo', 'o cargo "' || v_c.nome || '" foi arquivado', true);
    update public.plt_usuarios u set cargo_id = v_novo.id where u.cargo_id = p_id;
  end if;
  update public.plt_cargos set arquivado_em = now() where id = p_id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'cargo_arquivado', jsonb_build_object('cargo_id', p_id, 'nome', v_c.nome, 'pessoas', v_n, 'trocado_por', p_trocar_por));
  return v_n;
end $function$;

CREATE OR REPLACE FUNCTION public.plt_fn_cargo_salvar(p_id bigint, p_nome text, p_nivel text, p_area text, p_permissoes text[], p_modo text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_antes  public.plt_cargos%rowtype;
  v_perm   text[] := coalesce(p_permissoes, '{}');
  v_mudou  text[];
  v_id     bigint := p_id;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode_gerir_cargo(p_nivel) then
    raise exception 'Você só cria e edita cargos de nível abaixo do seu.' using errcode = 'insufficient_privilege';
  end if;
  if nullif(btrim(p_nome), '') is null then
    raise exception 'Dê um nome ao cargo.' using errcode = 'check_violation';
  end if;
  if p_nivel = 'super_admin' then
    raise exception 'Este nível tem um cargo só, que já existe.' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.plt_cargos a where a.tipo = 'area' and a.chave = p_area and a.arquivado_em is null) then
    raise exception 'Escolha a área do cargo.' using errcode = 'check_violation';
  end if;
  if p_modo is not null and plt_privado.fn_nivel_ordem(p_nivel) > 1 then
    raise exception 'O cargo que vive numa tela só é de nível Operador.' using errcode = 'check_violation';
  end if;
  if p_id is not null then
    select * into v_antes from public.plt_cargos c where c.id = p_id and c.tipo = 'cargo' for update;
    if v_antes.id is null or not plt_privado.fn_pode_gerir_cargo(v_antes.nivel) then
      raise exception 'Você só cria e edita cargos de nível abaixo do seu.' using errcode = 'insufficient_privilege';
    end if;
  end if;
  perform plt_privado.fn_permissoes_conferir(v_perm, p_nivel = 'admin');
  -- Ninguém dá (nem tira de um cargo) permissão que não tem.
  v_mudou := array(select x from unnest(v_perm) x where not (x = any (coalesce(v_antes.permissoes, '{}')))
                   union select x from unnest(coalesce(v_antes.permissoes, '{}')) x where not (x = any (v_perm)));
  if not (v_mudou <@ (plt_privado.fn_permissoes_que_posso_dar(v_eu) || array['*']
                      || array(select k.codigo from plt_privado.fn_catalogo() k where k.modo is not null))) then
    raise exception 'Você não tem esta permissão, então não pode dar nem tirar.' using errcode = 'insufficient_privilege';
  end if;
  perform set_config('plt.permissoes_motivo', 'mudança no cargo', true);
  if p_id is null then
    insert into public.plt_cargos (nome, nivel, area, permissoes, modo, criado_por)
      values (btrim(p_nome), p_nivel, p_area, v_perm, p_modo, v_eu) returning id into v_id;
  else
    update public.plt_cargos set nome = btrim(p_nome), nivel = p_nivel, area = p_area, permissoes = v_perm, modo = p_modo where id = p_id;
    if not exists (select 1 from public.plt_usuarios u where u.ativo and u.nivel in ('super_admin', 'admin')
                     and (u.nivel = 'super_admin' or 'configuracoes.permissoes.ajustar' = any (u.permissoes_efetivas))) then
      raise exception 'Alguém precisa continuar podendo mexer nas permissões.' using errcode = 'check_violation';
    end if;
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  select v_eu, case when p_id is null then 'cargo_criado' else 'cargo_editado' end,
         jsonb_build_object('cargo_id', v_id, 'nome', c.nome,
           'antes', case when p_id is null then null else to_jsonb(v_antes) - 'criado_por' end,
           'depois', to_jsonb(c) - 'criado_por')
    from public.plt_cargos c where c.id = v_id;
  return v_id;
exception when unique_violation then
  raise exception 'Já existe um cargo com este nome.' using errcode = 'unique_violation';
end $function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_abrir_particular(p_outro uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_chave text;
  v_id    bigint;
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if p_outro is null or p_outro = v_eu then
    raise exception 'Escolha outra pessoa para conversar.' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.plt_usuarios u where u.id = p_outro and u.ativo) then
    raise exception 'Esta pessoa não está ativa na plataforma.' using errcode = 'check_violation';
  end if;

  v_chave := least(v_eu::text, p_outro::text) || ':' || greatest(v_eu::text, p_outro::text);

  insert into public.plt_chat_conversas (tipo, chave_particular)
  values ('particular', v_chave)
  on conflict (chave_particular) where tipo = 'particular' do nothing
  returning id into v_id;

  if v_id is null then
    select c.id into v_id
      from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
     where c.tipo = 'particular' and c.chave_particular = v_chave;
  end if;

  insert into public.plt_chat_participantes (conversa_id, usuario_id)
  values (v_id, v_eu), (v_id, p_outro)
  on conflict (conversa_id, usuario_id) do nothing;

  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_adicionar_membros(p_conversa_id bigint, p_usuarios uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_tipo   text;
  v_membro uuid;
  v_postos uuid[] := '{}';
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra o grupo põe ou tira pessoas.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo into v_tipo from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;
  if coalesce(array_length(p_usuarios, 1), 0) > 200 then
    raise exception 'Muitas pessoas de uma vez — adicione no máximo 200.' using errcode = 'check_violation';
  end if;

  for v_membro in
    select distinct u.id
      from unnest(coalesce(p_usuarios, '{}'::uuid[])) as m(id)
      join public.plt_usuarios u on u.id = m.id and u.ativo
  loop
    if plt_privado.fn_chat_por_na_conversa(p_conversa_id, v_membro, 'membro') then
      v_postos := v_postos || v_membro;
      insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_eu, 'chat_membro_adicionado',
              jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', v_membro));
    end if;
  end loop;

  if cardinality(v_postos) > 0 then
    if v_tipo = 'canal' then
      perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'membro_adicionado', plt_privado.fn_chat_alvos(v_postos));
    end if;
    perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  end if;
  return cardinality(v_postos);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_apagar_v2(p_mensagem_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_msg      public.plt_chat_mensagens%rowtype;
  v_caminhos text[];
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) plt_chat_mensagens where id = p_mensagem_id for update;
  if not found or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu
     -- SESSAO-70: + contato e evento
     or v_msg.tipo not in ('texto', 'mencao', 'anexo', 'audio', 'figurinha', 'enquete', 'contato', 'evento') then
    raise exception 'Cada um apaga só a própria mensagem.' using errcode = 'insufficient_privilege';
  end if;
  if v_msg.apagada_em is not null and v_msg.texto = '' and v_msg.dados is null then
    return jsonb_build_object('mensagem_id', p_mensagem_id, 'caminhos', '[]'::jsonb);
  end if;
  v_caminhos := plt_privado.fn_chat_apagar_conteudo(p_mensagem_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_mensagem_apagada',
          jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id, 'tipo', v_msg.tipo));
  return jsonb_build_object('mensagem_id', p_mensagem_id, 'caminhos', to_jsonb(v_caminhos));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_cancelar_evento(p_mensagem_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_marca text;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id for update;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Evento não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'evento' or v_msg.apagada_em is not null then
    raise exception 'Esta mensagem não é um evento.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_pode_mexer_evento(v_msg.conversa_id, v_msg.autor_id, v_eu) then
    raise exception 'Só quem criou o evento e os administradores do grupo cancelam o evento.'
      using errcode = 'insufficient_privilege';
  end if;
  if not (v_msg.dados ? 'cancelado') then
    if plt_privado.fn_chat_evento_termina(v_msg.dados) <= now() then
      raise exception 'Este evento já terminou.' using errcode = 'check_violation';
    end if;
    v_marca := current_setting('plt.chat_maquinaria', true);
    perform set_config('plt.chat_maquinaria', 'on', true);
    update public.plt_chat_mensagens m
       set dados = m.dados || '{"cancelado": true}'::jsonb
     where m.id = p_mensagem_id
    returning * into v_msg;
    perform set_config('plt.chat_maquinaria', coalesce(v_marca, ''), true);
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_evento_cancelado',
            jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id));
  end if;
  return plt_privado.fn_chat_mensagem_json(v_msg, v_eu)
         || plt_privado.fn_chat_extras_do_tipo(v_msg.id, v_msg.tipo, v_msg.dados, v_eu);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_ciente(p_mensagem_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
  v_qtd integer;
  v_nova integer;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Aviso não encontrado.' using errcode = 'no_data_found';
  end if;
  if not coalesce((v_msg.dados ->> 'pedir_ciencia')::boolean, false) or v_msg.apagada_em is not null then
    raise exception 'Este aviso não pede confirmação.' using errcode = 'check_violation';
  end if;
  if v_msg.autor_id = v_eu then
    raise exception 'Quem publicou não precisa confirmar.' using errcode = 'check_violation';
  end if;
  insert into public.plt_chat_ciencias (mensagem_id, usuario_id) values (p_mensagem_id, v_eu)
  on conflict do nothing;
  get diagnostics v_nova = row_count;
  select count(*)::int into v_qtd from (select * from public.plt_chat_ciencias where (plt_chat_ciencias.espiao is null or plt_chat_ciencias.espiao = plt_privado.fn_espiao_atual())) c where c.mensagem_id = p_mensagem_id;
  if v_nova > 0 then
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'ciencia',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'usuario_id', v_eu, 'qtd', v_qtd));
  end if;
  return jsonb_build_object('mensagem_id', p_mensagem_id, 'qtd', v_qtd, 'minha', true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_definir_config(p_criar_grupos text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.chat.gerir') then
    raise exception 'Você não tem a permissão de configurar o chat.' using errcode = 'insufficient_privilege';
  end if;
  if p_criar_grupos not in ('lideres', 'todos') then
    raise exception 'Escolha quem pode criar grupos.' using errcode = 'check_violation';
  end if;
  insert into public.plt_chat_config (id, criar_grupos, atualizado_em, atualizado_por)
  values (1, p_criar_grupos, now(), v_eu)
  on conflict (id) do update set criar_grupos = excluded.criar_grupos, atualizado_em = now(), atualizado_por = v_eu;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_config_alterada', jsonb_build_object('criar_grupos', p_criar_grupos));
  return public.plt_fn_chat_config();
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_definir_papel(p_conversa_id bigint, p_usuario uuid, p_papel text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_tipo  text;
  v_cria  uuid;
  v_antes text;
  v_acao  text;
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra muda quem administra.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo, c.criada_por into v_tipo, v_cria from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;
  if (v_tipo = 'canal' and p_papel not in ('membro', 'administrador'))
     or (v_tipo = 'avisos' and p_papel not in ('membro', 'escritor', 'administrador')) then
    raise exception 'Papel que não existe nesta conversa.' using errcode = 'check_violation';
  end if;
  select p.papel into v_antes from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
   where p.conversa_id = p_conversa_id and p.usuario_id = p_usuario and p.saiu_em is null
   for update;
  if v_antes is null then
    raise exception 'Esta pessoa não está no grupo.' using errcode = 'check_violation';
  end if;
  if v_antes = p_papel then
    return;
  end if;
  if v_tipo = 'canal' and v_cria = p_usuario and p_papel <> 'administrador' then
    raise exception 'Quem criou o grupo é administrador para sempre.' using errcode = 'check_violation';
  end if;
  if v_antes = 'administrador' and v_tipo = 'canal'
     and (select count(*) from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
           join public.plt_usuarios u on u.id = x.usuario_id and u.ativo
          where x.conversa_id = p_conversa_id and x.saiu_em is null and x.papel = 'administrador') <= 1 then
    raise exception 'O grupo precisa de pelo menos um administrador. Torne outra pessoa administradora antes.'
      using errcode = 'check_violation';
  end if;

  update public.plt_chat_participantes p set papel = p_papel
   where p.conversa_id = p_conversa_id and p.usuario_id = p_usuario;

  v_acao := case
              when p_papel = 'administrador' then 'admin_promovido'
              when v_antes = 'administrador' then 'admin_rebaixado'
              when p_papel = 'escritor' then 'publicador_adicionado'
              else 'publicador_removido'
            end;
  perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, v_acao, plt_privado.fn_chat_alvos(array[p_usuario]));
  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'membros',
    jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', p_usuario, 'papel', p_papel));
  perform plt_privado.fn_chat_sinal(p_usuario, 'permissao',
    jsonb_build_object('conversa_id', p_conversa_id,
                       'pode_escrever', plt_privado.fn_chat_pode_escrever(p_conversa_id, p_usuario),
                       'administra', plt_privado.fn_chat_administra(p_conversa_id, p_usuario),
                       'pode_ligar', plt_privado.fn_chat_pode_ligar(p_conversa_id, p_usuario)));
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_papel_definido',
          jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', p_usuario, 'papel', p_papel));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_editar(p_mensagem_id bigint, p_texto text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_texto text := btrim(coalesce(p_texto, ''));
  v_marca text;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) plt_chat_mensagens where id = p_mensagem_id for update;
  if not found or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu or v_msg.tipo <> 'texto' then
    raise exception 'Cada um edita só a própria mensagem.' using errcode = 'insufficient_privilege';
  end if;
  if v_msg.apagada_em is not null then
    raise exception 'Mensagem apagada não se edita.' using errcode = 'check_violation';
  end if;
  if v_texto = '' or char_length(v_texto) > 2000 then
    raise exception 'A mensagem tem de 1 a 2.000 caracteres.' using errcode = 'check_violation';
  end if;
  if v_texto = v_msg.texto then
    return;                                  -- nada mudou: nada se grava
  end if;
  insert into public.plt_chat_versoes (mensagem_id, texto, trocada_por) values (p_mensagem_id, v_msg.texto, v_eu);
  v_marca := current_setting('plt.chat_maquinaria', true);
  perform set_config('plt.chat_maquinaria', 'on', true);
  update public.plt_chat_mensagens set texto = v_texto, editada_em = now() where id = p_mensagem_id;
  perform set_config('plt.chat_maquinaria', coalesce(v_marca, ''), true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_editar_conversa(p_conversa_id bigint, p_campos jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_c       public.plt_chat_conversas%rowtype;
  v_novo    public.plt_chat_conversas%rowtype;
  v_chave   text;
  v_mudou   text[] := '{}';
  v_u       uuid;
  v_setores bigint[];
begin
  select * into v_c from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id for update;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if v_c.tipo = 'particular' then
    raise exception 'Conversa particular não tem dados para mudar.' using errcode = 'check_violation';
  end if;
  if p_campos is null or jsonb_typeof(p_campos) <> 'object' then
    raise exception 'Nada para mudar.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_pode_editar_dados(p_conversa_id, v_eu) then
    raise exception 'Só quem administra muda os dados deste grupo.' using errcode = 'insufficient_privilege';
  end if;
  v_novo := v_c;

  for v_chave in select jsonb_object_keys(p_campos) loop
    case v_chave
      when 'nome' then
        v_novo.nome := btrim(coalesce(p_campos ->> 'nome', ''));
        if char_length(v_novo.nome) not between 1 and 60 then
          raise exception 'Dê um nome (até 60 caracteres).' using errcode = 'check_violation';
        end if;
      when 'descricao' then
        v_novo.descricao := nullif(btrim(coalesce(p_campos ->> 'descricao', '')), '');
        if char_length(coalesce(v_novo.descricao, '')) > 500 then
          raise exception 'A descrição tem no máximo 500 caracteres.' using errcode = 'check_violation';
        end if;
      when 'foto_caminho' then
        v_novo.foto_caminho := nullif(p_campos ->> 'foto_caminho', '');
        if v_novo.foto_caminho is not null and split_part(v_novo.foto_caminho, '/', 1) <> p_conversa_id::text then
          raise exception 'Esta foto não é deste grupo.' using errcode = 'check_violation';
        end if;
      when 'so_admins_enviam', 'so_admins_editam', 'visibilidade', 'chamadas' then
        if v_c.tipo <> 'canal' then
          raise exception 'Esta regra só existe nos grupos.' using errcode = 'check_violation';
        end if;
        if not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
          raise exception 'Só quem administra o grupo muda as regras dele.' using errcode = 'insufficient_privilege';
        end if;
        if v_chave = 'visibilidade' then
          v_novo.visibilidade := p_campos ->> 'visibilidade';
          if v_novo.visibilidade not in ('privado', 'aberto') then
            raise exception 'Escolha se o grupo é privado ou aberto.' using errcode = 'check_violation';
          end if;
        elsif v_chave = 'chamadas' then
          v_novo.chamadas := p_campos ->> 'chamadas';
          if v_novo.chamadas is null or v_novo.chamadas not in ('todos', 'admins', 'desligadas') then
            raise exception 'Escolha quem pode iniciar chamada neste grupo.' using errcode = 'check_violation';
          end if;
        elsif jsonb_typeof(p_campos -> v_chave) <> 'boolean' then
          raise exception 'Regra num formato que o chat não aceita.' using errcode = 'check_violation';
        elsif v_chave = 'so_admins_enviam' then
          v_novo.so_admins_enviam := (p_campos ->> v_chave)::boolean;
        else
          v_novo.so_admins_editam := (p_campos ->> v_chave)::boolean;
        end if;
      when 'obrigatorio', 'publico_setores' then
        if v_c.tipo <> 'avisos' then
          raise exception 'Esta regra só existe nos canais de avisos.' using errcode = 'check_violation';
        end if;
        if not plt_privado.fn_pode('chat.canal_avisos.criar') then
          raise exception 'Você não tem a permissão de criar canal de avisos.' using errcode = 'insufficient_privilege';
        end if;
        if v_c.id = plt_privado.fn_chat_avisos_id() then
          raise exception 'Os Avisos gerais são sempre da empresa toda e obrigatórios.' using errcode = 'check_violation';
        end if;
        if v_chave = 'obrigatorio' then
          if jsonb_typeof(p_campos -> 'obrigatorio') <> 'boolean' then
            raise exception 'Regra num formato que o chat não aceita.' using errcode = 'check_violation';
          end if;
          v_novo.obrigatorio := (p_campos ->> 'obrigatorio')::boolean;
        else
          if jsonb_typeof(p_campos -> 'publico_setores') = 'null' then
            v_novo.publico_setores := null;
          elsif jsonb_typeof(p_campos -> 'publico_setores') = 'array' then
            select array_agg(distinct s.id order by s.id) into v_setores
              from jsonb_array_elements_text(p_campos -> 'publico_setores') x(v)
              join public.plt_setores s on s.id = x.v::bigint and s.ativo;
            if coalesce(cardinality(v_setores), 0) = 0 then
              raise exception 'Escolha pelo menos um setor (ou a empresa toda).' using errcode = 'check_violation';
            end if;
            v_novo.publico_setores := v_setores;
          else
            raise exception 'Público num formato que o chat não aceita.' using errcode = 'check_violation';
          end if;
        end if;
      else
        raise exception 'Campo desconhecido.' using errcode = 'check_violation';
    end case;
  end loop;

  update public.plt_chat_conversas c
     set nome = v_novo.nome, descricao = v_novo.descricao, foto_caminho = v_novo.foto_caminho,
         so_admins_enviam = v_novo.so_admins_enviam, so_admins_editam = v_novo.so_admins_editam,
         visibilidade = v_novo.visibilidade, obrigatorio = v_novo.obrigatorio,
         publico_setores = v_novo.publico_setores, chamadas = v_novo.chamadas
   where c.id = p_conversa_id;

  if v_novo.nome is distinct from v_c.nome then
    v_mudou := array_append(v_mudou, 'nome');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'nome', jsonb_build_object('nome', v_novo.nome));
  end if;
  if v_novo.descricao is distinct from v_c.descricao then
    v_mudou := array_append(v_mudou, 'descricao');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'descricao', jsonb_build_object('apagada', v_novo.descricao is null));
  end if;
  if v_novo.foto_caminho is distinct from v_c.foto_caminho then
    v_mudou := array_append(v_mudou, 'foto');
    if not (v_c.foto_caminho is null and exists (
              select 1 from (select m.autor_id, m.dados ->> 'acao' as acao, m.criada_em
                               from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
                              where m.conversa_id = p_conversa_id
                              order by m.id desc limit 1) u
               where u.acao = 'criou' and u.autor_id = v_eu
                 and u.criada_em > now() - interval '2 minutes')) then
      perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'foto', jsonb_build_object('apagada', v_novo.foto_caminho is null));
    end if;
  end if;
  if v_novo.so_admins_enviam is distinct from v_c.so_admins_enviam then
    v_mudou := array_append(v_mudou, 'so_admins_enviam');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'so_admins_enviam', jsonb_build_object('ligado', v_novo.so_admins_enviam));
  end if;
  if v_novo.so_admins_editam is distinct from v_c.so_admins_editam then
    v_mudou := array_append(v_mudou, 'so_admins_editam');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'so_admins_editam', jsonb_build_object('ligado', v_novo.so_admins_editam));
  end if;
  if v_novo.visibilidade is distinct from v_c.visibilidade then
    v_mudou := array_append(v_mudou, 'visibilidade');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'visibilidade', jsonb_build_object('valor', v_novo.visibilidade));
  end if;
  if v_novo.chamadas is distinct from v_c.chamadas then
    v_mudou := array_append(v_mudou, 'chamadas');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'chamadas', jsonb_build_object('valor', v_novo.chamadas));
  end if;
  if v_novo.obrigatorio is distinct from v_c.obrigatorio then
    v_mudou := array_append(v_mudou, 'obrigatorio');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'obrigatorio', jsonb_build_object('ligado', v_novo.obrigatorio));
  end if;
  if v_novo.publico_setores is distinct from v_c.publico_setores then
    v_mudou := array_append(v_mudou, 'publico');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'publico', '{}'::jsonb);
    for v_u in select u.id from public.plt_usuarios u where u.ativo loop
      if plt_privado.fn_chat_no_publico(p_conversa_id, v_u) then
        perform plt_privado.fn_chat_por_na_conversa(p_conversa_id, v_u, 'membro');
      elsif exists (select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
                     where p.conversa_id = p_conversa_id and p.usuario_id = v_u
                       and p.saiu_em is null and p.papel = 'membro') then
        perform plt_privado.fn_chat_tirar_da_conversa(p_conversa_id, v_u);
      end if;
    end loop;
    perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  end if;

  if cardinality(v_mudou) = 0 then
    return public.plt_fn_chat_dados_conversa(p_conversa_id);
  end if;

  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'conversa_alterada',
    jsonb_build_object('conversa_id', p_conversa_id, 'nome', v_novo.nome, 'descricao', v_novo.descricao,
                       'foto_caminho', v_novo.foto_caminho, 'so_admins_enviam', v_novo.so_admins_enviam,
                       'so_admins_editam', v_novo.so_admins_editam, 'visibilidade', v_novo.visibilidade,
                       'chamadas', v_novo.chamadas,
                       'obrigatorio', plt_privado.fn_chat_obrigatorio(p_conversa_id)));
  if 'nome' = any (v_mudou) or 'foto' = any (v_mudou) then
    for v_u in select p.usuario_id from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
                where p.conversa_id = p_conversa_id and p.saiu_em is null loop
      perform plt_privado.fn_chat_sinal(v_u, 'renomeada',
        jsonb_build_object('conversa_id', p_conversa_id, 'nome', v_novo.nome, 'foto_caminho', v_novo.foto_caminho));
    end loop;
  end if;
  if 'so_admins_enviam' = any (v_mudou) or 'chamadas' = any (v_mudou) then
    perform plt_privado.fn_chat_avisar_permissoes(p_conversa_id);
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, case when v_mudou = array['nome'] then 'chat_canal_renomeado' else 'chat_conversa_editada' end,
          jsonb_build_object('conversa_id', p_conversa_id, 'campos', to_jsonb(v_mudou)));

  return public.plt_fn_chat_dados_conversa(p_conversa_id);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_editar_evento(p_mensagem_id bigint, p_nome text, p_dados jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_nome  text;
  v_marca text;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id for update;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Evento não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'evento' or v_msg.apagada_em is not null then
    raise exception 'Esta mensagem não é um evento.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_pode_mexer_evento(v_msg.conversa_id, v_msg.autor_id, v_eu) then
    raise exception 'Só quem criou o evento e os administradores do grupo mudam o evento.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_msg.dados ? 'cancelado' then
    raise exception 'Evento cancelado não se edita.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_chat_evento_termina(v_msg.dados) <= now() then
    raise exception 'Este evento já terminou: não se edita mais.' using errcode = 'check_violation';
  end if;
  v_nome := plt_privado.fn_chat_evento_nome(p_nome);
  if p_dados ? 'cancelado' then
    raise exception 'Para cancelar, use "Cancelar evento".' using errcode = 'check_violation';
  end if;
  perform plt_privado.fn_chat_validar_evento(p_dados);
  if plt_privado.fn_chat_evento_termina(p_dados) <= now() then
    raise exception 'Esse horário já passou. Escolha um horário que ainda vai acontecer.' using errcode = 'check_violation';
  end if;

  if v_nome is distinct from v_msg.texto or p_dados is distinct from v_msg.dados then
    insert into public.plt_chat_versoes (mensagem_id, texto, trocada_por)
    values (p_mensagem_id, plt_privado.fn_chat_evento_resumo(v_msg.texto, v_msg.dados), v_eu);
    v_marca := current_setting('plt.chat_maquinaria', true);
    perform set_config('plt.chat_maquinaria', 'on', true);
    update public.plt_chat_mensagens m
       set texto = v_nome, dados = p_dados, editada_em = now()
     where m.id = p_mensagem_id
    returning * into v_msg;
    perform set_config('plt.chat_maquinaria', coalesce(v_marca, ''), true);
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_evento_editado',
            jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id));
  end if;

  return plt_privado.fn_chat_mensagem_json(v_msg, v_eu)
         || plt_privado.fn_chat_extras_do_tipo(v_msg.id, v_msg.tipo, v_msg.dados, v_eu);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_encaminhar(p_mensagem_id bigint, p_conversas bigint[], p_cliente_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_orig    public.plt_chat_mensagens%rowtype;
  v_destino bigint;
  v_dados   jsonb;
  v_r       record;
  v_saida   jsonb := '[]'::jsonb;
  v_lista   bigint[];
begin
  select * into v_orig from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_orig.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_orig.apagada_em is not null then
    raise exception 'Mensagem apagada não se encaminha.' using errcode = 'check_violation';
  end if;
  -- SESSAO-70: o contato se encaminha; o evento NÃO (as respostas são da
  -- conversa de origem — decisão provisória)
  if v_orig.tipo not in ('texto', 'anexo', 'audio', 'figurinha', 'contato') then
    raise exception 'Este tipo de mensagem não se encaminha.' using errcode = 'check_violation';
  end if;
  select array_agg(distinct d) into v_lista from unnest(coalesce(p_conversas, '{}'::bigint[])) as d where d is not null;
  if coalesce(cardinality(v_lista), 0) = 0 then
    raise exception 'Escolha para onde encaminhar.' using errcode = 'check_violation';
  end if;
  if cardinality(v_lista) > 5 then
    raise exception 'Encaminhe para no máximo 5 conversas de uma vez.' using errcode = 'check_violation';
  end if;
  -- as menções não viajam (seriam de outra conversa)
  v_dados := case when v_orig.tipo = 'texto' then null else v_orig.dados end;

  foreach v_destino in array v_lista loop
    if not plt_privado.fn_chat_participa(v_destino)
       or not plt_privado.fn_chat_pode_escrever(v_destino, v_eu) then
      raise exception 'Você não pode enviar mensagens numa das conversas escolhidas.'
        using errcode = 'insufficient_privilege';
    end if;
    select * into v_r
      from plt_privado.fn_chat_inserir(
             v_destino, v_eu, v_orig.tipo, v_orig.texto, v_dados, null,
             case when p_cliente_id is null then null
                  else md5(p_cliente_id::text || ':' || v_destino::text)::uuid end,
             true);
    -- D-40: aviso encaminhado para os Avisos gerais também vai para a trilha —
    -- sem o conteúdo, uma vez só (o mesmo registro da porta de envio)
    if v_r.nova and exists (select 1 from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_destino and c.tipo = 'avisos') then
      insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_eu, 'chat_aviso_publicado',
              jsonb_build_object('conversa_id', v_destino, 'mensagem_id', (v_r.mensagem).id, 'encaminhada', true));
    end if;
    v_saida := v_saida || jsonb_build_object('conversa_id', v_destino, 'mensagem_id', (v_r.mensagem).id);
  end loop;
  return v_saida;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_encerrar_enquete(p_mensagem_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Enquete não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'enquete' then
    raise exception 'Esta mensagem não é uma enquete.' using errcode = 'check_violation';
  end if;
  if v_msg.autor_id is distinct from v_eu then
    raise exception 'Só quem criou a enquete encerra.' using errcode = 'insufficient_privilege';
  end if;
  if coalesce((v_msg.dados ->> 'encerrada')::boolean, false) then
    return;
  end if;
  perform set_config('plt.chat_maquinaria', 'on', true);
  update public.plt_chat_mensagens m set dados = m.dados || '{"encerrada": true}'::jsonb where m.id = p_mensagem_id;
  perform set_config('plt.chat_maquinaria', '', true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_entrar(p_conversa_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_c  public.plt_chat_conversas%rowtype;
begin
  select * into v_c from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;
  if not found or v_eu is null
     or not ((v_c.tipo = 'canal' and v_c.visibilidade = 'aberto' and v_c.arquivada_em is null)
             or (v_c.tipo = 'avisos' and v_c.arquivada_em is null
                 and plt_privado.fn_chat_no_publico(v_c.id, v_eu))) then
    raise exception 'Este grupo não está aberto para entrar. Peça a quem administra para adicionar você.'
      using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_chat_por_na_conversa(p_conversa_id, v_eu, 'membro') then
    return;                                     -- já estava: nada muda
  end if;
  if v_c.tipo = 'canal' then
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'entrou', '{}'::jsonb);
  end if;
  perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_entrou', jsonb_build_object('conversa_id', p_conversa_id));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_enviar_v2(p_conversa_id bigint, p_tipo text DEFAULT 'texto'::text, p_texto text DEFAULT NULL::text, p_dados jsonb DEFAULT NULL::jsonb, p_resposta_a bigint DEFAULT NULL::bigint, p_cliente_id uuid DEFAULT NULL::uuid, p_encaminhada boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_tipo    text := coalesce(nullif(btrim(p_tipo), ''), 'texto');
  v_texto   text := btrim(coalesce(p_texto, ''));
  v_dados   jsonb := p_dados;
  v_c       public.plt_chat_conversas%rowtype;
  v_mencoes jsonb;
  v_ciencia boolean;
  v_r       record;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_c from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;

  if not plt_privado.fn_chat_pode_escrever(p_conversa_id, v_eu) then
    if v_c.arquivada_em is not null then
      raise exception 'Este grupo foi arquivado: ninguém envia mais mensagens.' using errcode = 'insufficient_privilege';
    end if;
    if v_c.tipo = 'avisos' then
      raise exception 'Só quem publica pode escrever neste canal de avisos.'
        using errcode = 'insufficient_privilege';
    end if;
    if v_c.tipo = 'particular' then
      raise exception 'Esta conversa ficou só de leitura: a outra pessoa não está mais ativa na plataforma.'
        using errcode = 'insufficient_privilege';
    end if;
    if v_c.so_admins_enviam then
      raise exception 'Só administradores podem enviar mensagens neste grupo.' using errcode = 'insufficient_privilege';
    end if;
    raise exception 'Nesta conversa você não pode enviar mensagens.' using errcode = 'insufficient_privilege';
  end if;

  -- O que a pessoa envia; sistema, chamada, aniversário e menção do card são
  -- gravados pela maquinaria de cada frente, nunca por esta porta.
  -- SESSAO-70: + contato e evento
  if v_tipo not in ('texto', 'anexo', 'audio', 'figurinha', 'enquete', 'contato', 'evento') then
    raise exception 'Este tipo de mensagem não se envia por aqui.' using errcode = 'check_violation';
  end if;
  if v_tipo in ('texto', 'enquete') and v_texto = '' then
    raise exception 'Escreva a mensagem antes de enviar.' using errcode = 'check_violation';
  end if;
  if char_length(v_texto) > 2000 then
    raise exception 'Mensagem longa demais — o limite é de 2.000 caracteres.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'enquete' and char_length(v_texto) > 300 then
    raise exception 'A pergunta da enquete tem no máximo 300 caracteres.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'enquete' and coalesce((v_dados ->> 'encerrada')::boolean, false) then
    raise exception 'A enquete nasce aberta.' using errcode = 'check_violation';
  end if;
  -- SESSAO-70: o contato da plataforma não leva texto (o nome vem do cadastro);
  -- o de fora e o evento levam o nome no texto (entra na busca sem índice novo)
  if v_tipo = 'contato' then
    if v_dados ? 'usuario_id' then
      v_texto := '';
    elsif v_texto = '' or char_length(v_texto) > 80 then
      raise exception 'Escreva o nome do contato (até 80 caracteres).' using errcode = 'check_violation';
    end if;
  end if;
  if v_tipo = 'evento' then
    v_texto := plt_privado.fn_chat_evento_nome(v_texto);
    if v_dados ? 'cancelado' then
      raise exception 'O evento nasce de pé.' using errcode = 'check_violation';
    end if;
    perform plt_privado.fn_chat_validar_evento(v_dados);
    if plt_privado.fn_chat_evento_termina(v_dados) <= now() then
      raise exception 'Esse horário já passou. Escolha um horário que ainda vai acontecer.' using errcode = 'check_violation';
    end if;
  end if;
  if v_tipo = 'contato' and v_texto ~ '<\s*[a-zA-Z!/?]' then
    raise exception 'O nome não pode ter marcação de página (< >).' using errcode = 'check_violation';
  end if;

  -- Menções: só de quem participa (o resto cai calado); @todos só para quem pode.
  -- SESSAO-65: + "pedir ciência" (canal de avisos).
  if v_tipo = 'texto' and v_dados is not null then
    perform plt_privado.fn_chat_validar_texto(v_dados);
    if coalesce((v_dados ->> 'todos')::boolean, false)
       and not plt_privado.fn_chat_pode_mencionar_todos(p_conversa_id, v_eu) then
      raise exception 'Nesta conversa você não pode mencionar todos.' using errcode = 'insufficient_privilege';
    end if;
    v_ciencia := coalesce((v_dados ->> 'pedir_ciencia')::boolean, false);
    if v_ciencia and v_c.tipo <> 'avisos' then
      raise exception 'Pedir ciência só existe nos canais de avisos.' using errcode = 'check_violation';
    end if;
    select coalesce(jsonb_agg(distinct to_jsonb(p.usuario_id::text)), '[]'::jsonb) into v_mencoes
      from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
     where p.conversa_id = p_conversa_id and p.saiu_em is null and p.usuario_id <> v_eu
       and p.usuario_id::text in (select jsonb_array_elements_text(coalesce(v_dados -> 'mencoes', '[]'::jsonb)));
    v_dados := jsonb_strip_nulls(jsonb_build_object(
      'mencoes',       case when jsonb_array_length(v_mencoes) > 0 then v_mencoes end,
      'todos',         case when coalesce((v_dados ->> 'todos')::boolean, false) then true end,
      'pedir_ciencia', case when v_ciencia then true end));
    if v_dados = '{}'::jsonb then
      v_dados := null;
    end if;
  end if;

  select * into v_r
    from plt_privado.fn_chat_inserir(p_conversa_id, v_eu, v_tipo, v_texto, v_dados,
                                     -- SESSAO-67 (auditoria): o selo "Encaminhada" só pela porta de
                                     -- encaminhar (a tela nunca manda; aqui ele era forjável)
                                     p_resposta_a, p_cliente_id, false);

  -- D-40: aviso publicado vai para a trilha — sem o conteúdo (uma vez só,
  -- mesmo com o envio repetido).
  if v_r.nova and v_c.tipo = 'avisos' then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_aviso_publicado',
            jsonb_build_object('conversa_id', p_conversa_id, 'mensagem_id', (v_r.mensagem).id,
                               'pedir_ciencia', coalesce(v_ciencia, false)));
  end if;

  return plt_privado.fn_chat_mensagem_json(v_r.mensagem, v_eu)
         || case when v_tipo = 'enquete'
                 then jsonb_build_object('enquete', plt_privado.fn_chat_resultado_enquete(
                        (v_r.mensagem).id, jsonb_array_length((v_r.mensagem).dados -> 'opcoes'), v_eu))
                 -- SESSAO-70: o evento e o contato voltam prontos (quem envia não relê)
                 when v_tipo in ('evento', 'contato')
                 then plt_privado.fn_chat_extras_do_tipo((v_r.mensagem).id, v_tipo, (v_r.mensagem).dados, v_eu)
                 else '{}'::jsonb end;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_excluir_grupo(p_conversa_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_c       public.plt_chat_conversas%rowtype;
  v_agora   timestamptz := now();
  v_pessoas uuid[];
  v_chamada bigint;
  v_nome    text;
  v_u       uuid;
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id for update;
  if v_c.id is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if v_c.arquivada_em is not null then
    raise exception 'Este grupo já foi excluído.' using errcode = 'check_violation';
  end if;
  if v_c.tipo not in ('canal', 'avisos') then
    raise exception 'Conversa particular não se exclui — dá para arquivar.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_chat_obrigatorio(p_conversa_id) then
    raise exception 'Este canal é obrigatório da empresa: ele não se exclui.' using errcode = 'check_violation';
  end if;
  if v_c.criada_por is distinct from v_eu then
    raise exception 'Só quem criou o grupo pode excluí-lo.' using errcode = 'insufficient_privilege';
  end if;

  -- a chamada aberta no grupo acaba (quem tocava perdeu; quem estava, saiu)
  for v_chamada in
    select ch.id from public.plt_chat_chamadas ch
     where ch.conversa_id = p_conversa_id and ch.situacao in ('tocando', 'em_andamento')
  loop
    perform plt_privado.fn_chat_chamada_fechar(v_chamada, 'cancelada');
  end loop;

  update public.plt_chat_conversas c
     set arquivada_em = v_agora, excluida_por = v_eu
   where c.id = p_conversa_id;

  perform set_config('plt.chat_publico', 'on', true);
  with sairam as (
    update public.plt_chat_participantes x
       set saiu_em = v_agora, fixada_em = null, excluida_na_lista = true
     where x.conversa_id = p_conversa_id and x.saiu_em is null
    returning x.usuario_id
  )
  select coalesce(array_agg(s.usuario_id), '{}') into v_pessoas from sairam s;
  perform set_config('plt.chat_publico', '', true);

  -- ao vivo, carga mínima: cada pessoa troca a linha da lista na hora; quem
  -- está com a conversa aberta vê a contagem zerar
  select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
  foreach v_u in array v_pessoas loop
    perform plt_privado.fn_chat_sinal(v_u, 'conversa_alterada',
      jsonb_build_object('conversa_id', p_conversa_id, 'excluida_em', v_agora, 'excluida_por_nome', v_nome));
  end loop;
  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'membros',
    jsonb_build_object('conversa_id', p_conversa_id, 'membros', 0));

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_grupo_excluido',
          jsonb_build_object('conversa_id', p_conversa_id, 'tipo', v_c.tipo, 'pessoas', cardinality(v_pessoas)));

  return jsonb_build_object('conversa_id', p_conversa_id, 'excluida_em', v_agora, 'excluida_por_nome', v_nome,
                            'pessoas', cardinality(v_pessoas));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_favoritar(p_mensagem_id bigint, p_favorita boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if coalesce(p_favorita, false) then
    if v_msg.apagada_em is not null or v_msg.tipo = 'sistema' then
      raise exception 'Esta mensagem não pode ser favoritada.' using errcode = 'check_violation';
    end if;
    insert into public.plt_chat_favoritas (usuario_id, mensagem_id) values (v_eu, p_mensagem_id)
    on conflict do nothing;
  else
    delete from public.plt_chat_favoritas f where f.usuario_id = v_eu and f.mensagem_id = p_mensagem_id;
  end if;
  perform plt_privado.fn_chat_sinal(v_eu, 'favorita',
    jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                       'favorita', coalesce(p_favorita, false)));
  return coalesce(p_favorita, false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_figurinha_acao(p_figurinha_id bigint, p_acao text, p_pacote_id bigint DEFAULT NULL::bigint, p_origem_id bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_acao    text := lower(btrim(coalesce(p_acao, '')));
  v_qtd     integer;
  v_pac     public.plt_chat_figurinha_pacotes%rowtype;
  v_origem  public.plt_chat_figurinha_pacotes%rowtype;
  v_minha   boolean;
  v_fav     boolean;
begin
  -- SESSAO-76: mexe nas figurinhas guardadas (a coleção real) — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null then
    raise exception 'Entre na plataforma para mexer nas figurinhas.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.plt_chat_figurinhas f where f.id = p_figurinha_id) then
    raise exception 'Esta figurinha não existe mais.' using errcode = 'no_data_found';
  end if;
  if v_acao not in ('adicionar', 'favoritar', 'desfavoritar', 'remover', 'por_no_pacote', 'tirar_do_pacote', 'mover') then
    raise exception 'Ação de figurinha desconhecida.' using errcode = 'check_violation';
  end if;
  -- revisão r1: pegar para si (adicionar, favoritar, pôr, mover) só quem VÊ a
  -- figurinha — senão o número sequencial abriria as figurinhas de todos
  if v_acao in ('adicionar', 'favoritar', 'por_no_pacote', 'mover')
     and not plt_privado.fn_chat_figurinha_visivel(p_figurinha_id, v_eu) then
    raise exception 'Esta figurinha não existe mais.' using errcode = 'no_data_found';
  end if;

  -- o pacote de destino (pôr, tirar, mover)
  if v_acao in ('por_no_pacote', 'tirar_do_pacote', 'mover') then
    select * into v_pac from public.plt_chat_figurinha_pacotes p where p.id = p_pacote_id for update;
    if not found or (v_pac.dono_id is not null and v_pac.dono_id <> v_eu) then
      raise exception 'Pacote de figurinhas não encontrado.' using errcode = 'no_data_found';
    end if;
    if v_pac.dono_id is null and not plt_privado.fn_pode('chat.figurinhas.empresa') then
      raise exception 'Você não tem a permissão de cuidar das figurinhas da empresa.' using errcode = 'insufficient_privilege';
    end if;
  end if;
  if v_acao = 'mover' then
    select * into v_origem from public.plt_chat_figurinha_pacotes p where p.id = p_origem_id for update;
    if not found or (v_origem.dono_id is not null and v_origem.dono_id <> v_eu)
       or (v_origem.dono_id is null and not plt_privado.fn_pode('chat.figurinhas.empresa')) then
      raise exception 'Pacote de figurinhas não encontrado.' using errcode = 'no_data_found';
    end if;
  end if;

  -- entrar nas minhas: adicionar, favoritar, pôr/mover num pacote PESSOAL
  if v_acao in ('adicionar', 'favoritar')
     or (v_acao in ('por_no_pacote', 'mover') and v_pac.dono_id = v_eu) then
    if not exists (select 1 from public.plt_chat_minhas_figurinhas m
                    where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id) then
      select count(*)::int into v_qtd from public.plt_chat_minhas_figurinhas m where m.usuario_id = v_eu;
      if v_qtd >= 500 then
        raise exception 'Você já tem 500 figurinhas. Remova algumas para adicionar novas.' using errcode = 'check_violation';
      end if;
      insert into public.plt_chat_minhas_figurinhas (usuario_id, figurinha_id, favorita)
      values (v_eu, p_figurinha_id, v_acao = 'favoritar')
      on conflict (usuario_id, figurinha_id) do nothing;
    end if;
  end if;

  if v_acao = 'favoritar' then
    update public.plt_chat_minhas_figurinhas m set favorita = true
     where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id;
  elsif v_acao = 'desfavoritar' then
    update public.plt_chat_minhas_figurinhas m set favorita = false
     where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id;
  elsif v_acao = 'remover' then
    -- sai das minhas e dos MEUS pacotes; o arquivo fica (outros usam; a
    -- limpeza da madrugada apaga o que ninguém mais usa)
    delete from public.plt_chat_figurinha_pacote_itens i
     using public.plt_chat_figurinha_pacotes p
     where p.id = i.pacote_id and p.dono_id = v_eu and i.figurinha_id = p_figurinha_id;
    delete from public.plt_chat_minhas_figurinhas m
     where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id;
  elsif v_acao in ('por_no_pacote', 'mover') then
    if v_acao = 'mover' and v_origem.id <> v_pac.id then
      delete from public.plt_chat_figurinha_pacote_itens i
       where i.pacote_id = v_origem.id and i.figurinha_id = p_figurinha_id;
    end if;
    if not exists (select 1 from public.plt_chat_figurinha_pacote_itens i
                    where i.pacote_id = v_pac.id and i.figurinha_id = p_figurinha_id) then
      select count(*)::int into v_qtd from public.plt_chat_figurinha_pacote_itens i where i.pacote_id = v_pac.id;
      if v_qtd >= 120 then
        raise exception 'Este pacote já tem 120 figurinhas — crie outro pacote.' using errcode = 'check_violation';
      end if;
      insert into public.plt_chat_figurinha_pacote_itens (pacote_id, figurinha_id, ordem)
      values (v_pac.id, p_figurinha_id,
              coalesce((select max(i.ordem) from public.plt_chat_figurinha_pacote_itens i where i.pacote_id = v_pac.id), 0) + 1);
    end if;
  elsif v_acao = 'tirar_do_pacote' then
    delete from public.plt_chat_figurinha_pacote_itens i
     where i.pacote_id = v_pac.id and i.figurinha_id = p_figurinha_id;
  end if;

  -- D-40: o pacote da empresa é de todos — o que o admin muda nele fica na trilha
  if v_acao in ('por_no_pacote', 'tirar_do_pacote', 'mover')
     and (v_pac.dono_id is null or (v_acao = 'mover' and v_origem.dono_id is null)) then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_figurinha_pacote_empresa',
            jsonb_build_object('acao', v_acao, 'pacote_id', v_pac.id, 'origem_id', v_origem.id,
                               'figurinha_id', p_figurinha_id));
  end if;

  select true, m.favorita into v_minha, v_fav
    from public.plt_chat_minhas_figurinhas m
   where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id;
  return jsonb_build_object('figurinha_id', p_figurinha_id,
                            'minha', coalesce(v_minha, false), 'favorita', coalesce(v_fav, false));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_figurinha_importar(p_sha256 text, p_animada boolean, p_tamanho integer, p_largura integer, p_altura integer, p_pacote_id bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_sha     text := lower(btrim(coalesce(p_sha256, '')));
  v_tamanho integer := p_tamanho;
  v_existe  boolean;
  v_f       public.plt_chat_figurinhas%rowtype;
  v_hoje    integer;
begin
  -- SESSAO-76: mexe nas figurinhas guardadas (a coleção real) — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null then
    raise exception 'Entre na plataforma para importar figurinhas.' using errcode = 'insufficient_privilege';
  end if;
  if v_sha !~ '^[0-9a-f]{64}$' then
    raise exception 'A figurinha veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;

  select * into v_f from public.plt_chat_figurinhas f where f.sha256 = v_sha;
  if not found then
    -- limite de proteção: até 300 figurinhas NOVAS por pessoa por dia
    select count(*)::int into v_hoje from public.plt_chat_figurinhas f
     where f.criada_por = v_eu and f.criada_em > now() - interval '1 day';
    if v_hoje >= 300 then
      raise exception 'Você já importou 300 figurinhas hoje. Continue amanhã.' using errcode = 'check_violation';
    end if;
    if to_regclass('storage.objects') is not null then
      -- dinâmico: onde não há armazenamento (o teste), a consulta nem é montada
      execute 'select true, (o.metadata ->> ''size'')::int from storage.objects o where o.bucket_id = $1 and o.name = $2'
        into v_existe, v_tamanho using 'plt-figurinhas', 'figurinhas/' || v_sha || '.webp';
      if v_existe is null then
        raise exception 'O arquivo da figurinha não chegou — tente de novo.' using errcode = 'no_data_found';
      end if;
      v_tamanho := coalesce(v_tamanho, p_tamanho);
    end if;
    if v_tamanho is null or v_tamanho < 1 or v_tamanho > 512000
       or (not coalesce(p_animada, false) and v_tamanho > 102400) then
      raise exception 'Figurinha grande demais: até 100 kB (parada) ou 500 kB (animada).' using errcode = 'check_violation';
    end if;
    if coalesce(p_largura, 0) not between 1 and 512 or coalesce(p_altura, 0) not between 1 and 512 then
      raise exception 'A figurinha tem de ter até 512 × 512 pontos.' using errcode = 'check_violation';
    end if;
    insert into public.plt_chat_figurinhas (sha256, animada, tamanho, largura, altura, criada_por)
    values (v_sha, coalesce(p_animada, false), v_tamanho, p_largura, p_altura, v_eu)
    on conflict (sha256) do nothing
    returning * into v_f;
    if v_f.id is null then
      select * into v_f from public.plt_chat_figurinhas f where f.sha256 = v_sha;
    end if;
  end if;

  -- quem subiu o MESMO conteúdo tem a figurinha: a marca vale só nesta
  -- transação (revisão r1 — a regra de quem vê está em fn_chat_figurinha_visivel)
  perform set_config('plt.figurinha_importada', v_f.id::text, true);

  if p_pacote_id is not null then
    perform public.plt_fn_chat_figurinha_acao(v_f.id, 'por_no_pacote', p_pacote_id);
    if exists (select 1 from public.plt_chat_figurinha_pacotes p where p.id = p_pacote_id and p.dono_id = v_eu) then
      return plt_privado.fn_chat_figurinha_json(v_f) || jsonb_build_object('minha', true);
    end if;
    -- pacote da empresa: não entra nas minhas sozinha
    return plt_privado.fn_chat_figurinha_json(v_f) || jsonb_build_object(
      'minha', exists (select 1 from public.plt_chat_minhas_figurinhas m where m.usuario_id = v_eu and m.figurinha_id = v_f.id));
  end if;
  perform public.plt_fn_chat_figurinha_acao(v_f.id, 'adicionar');
  return plt_privado.fn_chat_figurinha_json(v_f) || jsonb_build_object('minha', true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_figurinha_pacote(p_acao text, p_pacote_id bigint DEFAULT NULL::bigint, p_nome text DEFAULT NULL::text, p_empresa boolean DEFAULT false, p_ordem bigint[] DEFAULT NULL::bigint[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_acao  text := lower(btrim(coalesce(p_acao, '')));
  v_nome  text := btrim(regexp_replace(coalesce(p_nome, ''), '[[:cntrl:]]', '', 'g'));
  v_pac   public.plt_chat_figurinha_pacotes%rowtype;
  v_qtd   integer;
  v_atual bigint[];
begin
  -- SESSAO-76: mexe nos pacotes de figurinhas (a coleção real) — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null then
    raise exception 'Entre na plataforma para mexer nas figurinhas.' using errcode = 'insufficient_privilege';
  end if;
  if v_acao not in ('criar', 'renomear', 'apagar', 'reordenar') then
    raise exception 'Ação de pacote desconhecida.' using errcode = 'check_violation';
  end if;
  if v_acao in ('criar', 'renomear') and char_length(v_nome) not between 1 and 40 then
    raise exception 'Dê um nome de até 40 letras ao pacote.' using errcode = 'check_violation';
  end if;

  if v_acao = 'criar' then
    if coalesce(p_empresa, false) then
      if not plt_privado.fn_pode('chat.figurinhas.empresa') then
        raise exception 'Você não tem a permissão de cuidar das figurinhas da empresa.' using errcode = 'insufficient_privilege';
      end if;
      select count(*)::int into v_qtd from public.plt_chat_figurinha_pacotes p where p.dono_id is null;
      if v_qtd >= 10 then
        raise exception 'A empresa já tem 10 pacotes de figurinhas.' using errcode = 'check_violation';
      end if;
    else
      select count(*)::int into v_qtd from public.plt_chat_figurinha_pacotes p where p.dono_id = v_eu;
      if v_qtd >= 20 then
        raise exception 'Você já tem 20 pacotes. Apague um para criar outro.' using errcode = 'check_violation';
      end if;
    end if;
    insert into public.plt_chat_figurinha_pacotes (nome, dono_id)
    values (v_nome, case when coalesce(p_empresa, false) then null else v_eu end)
    returning * into v_pac;
  else
    select * into v_pac from public.plt_chat_figurinha_pacotes p where p.id = p_pacote_id for update;
    if not found or (v_pac.dono_id is not null and v_pac.dono_id <> v_eu) then
      raise exception 'Pacote de figurinhas não encontrado.' using errcode = 'no_data_found';
    end if;
    if v_pac.dono_id is null and not plt_privado.fn_pode('chat.figurinhas.empresa') then
      raise exception 'Você não tem a permissão de cuidar das figurinhas da empresa.' using errcode = 'insufficient_privilege';
    end if;
    if v_acao = 'renomear' then
      update public.plt_chat_figurinha_pacotes p set nome = v_nome where p.id = v_pac.id returning * into v_pac;
    elsif v_acao = 'apagar' then
      delete from public.plt_chat_figurinha_pacotes p where p.id = v_pac.id;
    elsif v_acao = 'reordenar' then
      select coalesce(array_agg(i.figurinha_id order by i.figurinha_id), '{}') into v_atual
        from public.plt_chat_figurinha_pacote_itens i where i.pacote_id = v_pac.id;
      if p_ordem is null or cardinality(p_ordem) <> cardinality(v_atual)
         or (select array_agg(x order by x) from unnest(p_ordem) x) is distinct from v_atual then
        raise exception 'O pacote mudou enquanto você reordenava — abra de novo.' using errcode = 'check_violation';
      end if;
      update public.plt_chat_figurinha_pacote_itens i
         set ordem = o.pos
        from unnest(p_ordem) with ordinality as o(fid, pos)
       where i.pacote_id = v_pac.id and i.figurinha_id = o.fid and i.ordem <> o.pos;
    end if;
  end if;

  if v_pac.dono_id is null then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_figurinha_pacote_empresa',
            jsonb_build_object('acao', v_acao, 'pacote_id', v_pac.id, 'nome', v_pac.nome));
  end if;

  if v_acao = 'apagar' then
    return null;
  end if;
  return jsonb_build_object(
    'id', v_pac.id, 'nome', v_pac.nome, 'empresa', v_pac.dono_id is null,
    'qtd', (select count(*)::int from public.plt_chat_figurinha_pacote_itens i where i.pacote_id = v_pac.id),
    'capa', (select f.sha256 from public.plt_chat_figurinha_pacote_itens i
               join public.plt_chat_figurinhas f on f.id = i.figurinha_id
              where i.pacote_id = v_pac.id order by i.ordem limit 1));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_fixar_mensagem(p_mensagem_id bigint, p_fixar boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_msg  public.plt_chat_mensagens%rowtype;
  v_qtd  integer;
  v_nome text;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_chat_pode_fixar_mensagem(v_msg.conversa_id, v_eu) then
    raise exception 'Nesta conversa, só quem administra fixa mensagens.' using errcode = 'insufficient_privilege';
  end if;
  -- uma fixação por vez na conversa (a conta do limite não escapa)
  perform 1 from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_msg.conversa_id for update;

  if coalesce(p_fixar, false) then
    if v_msg.apagada_em is not null then
      raise exception 'Mensagem apagada não se fixa.' using errcode = 'check_violation';
    end if;
    if exists (select 1 from (select * from public.plt_chat_fixadas where (plt_chat_fixadas.espiao is null or plt_chat_fixadas.espiao = plt_privado.fn_espiao_atual())) f where f.mensagem_id = p_mensagem_id) then
      return;
    end if;
    select count(*)::int into v_qtd from (select * from public.plt_chat_fixadas where (plt_chat_fixadas.espiao is null or plt_chat_fixadas.espiao = plt_privado.fn_espiao_atual())) f where f.conversa_id = v_msg.conversa_id;
    if v_qtd >= 3 then
      raise exception 'Esta conversa já tem 3 mensagens fixadas. Desafixe uma para fixar esta.'
        using errcode = 'check_violation';
    end if;
    insert into public.plt_chat_fixadas (mensagem_id, conversa_id, fixada_por)
    values (p_mensagem_id, v_msg.conversa_id, v_eu);
  else
    delete from public.plt_chat_fixadas f where f.mensagem_id = p_mensagem_id;
    if not found then
      return;
    end if;
  end if;

  select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
  perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'fixada',
    jsonb_build_object(
      'conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
      'fixada', coalesce(p_fixar, false), 'fixada_por_nome', v_nome, 'fixada_em', now(),
      'autor_nome', (select coalesce(u.nome, 'Sistema') from (select 1) um
                       left join public.plt_usuarios u on u.id = v_msg.autor_id),
      'tipo', v_msg.tipo, 'texto', left(v_msg.texto, 120),
      'previa_dados', plt_privado.fn_chat_previa_dados(v_msg.tipo, v_msg.dados)));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_gravacao_config_salvar(p_email_padrao text, p_permitir_externo boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_email text := lower(btrim(coalesce(p_email_padrao, '')));
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.chat.gerir') then
    raise exception 'Você não tem a permissão de configurar o chat.' using errcode = 'insufficient_privilege';
  end if;
  if p_permitir_externo is null then
    raise exception 'Diga se pode enviar para e-mail de fora da empresa.' using errcode = 'check_violation';
  end if;
  if length(v_email) > 254 or v_email !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then
    raise exception 'Confira o e-mail: ele não parece um endereço válido.' using errcode = 'check_violation';
  end if;
  update public.plt_chat_gravacao_config
     set email_padrao = v_email, permitir_externo = p_permitir_externo,
         atualizado_em = now(), atualizado_por = v_eu
   where id = 1;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_gravacao_config',
          jsonb_build_object('email_padrao', v_email, 'permitir_externo', p_permitir_externo));
  return public.plt_fn_chat_gravacao_config();
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_lembrar_ciencia(p_mensagem_id bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_nome  text;
  v_autor text;
  v_u     uuid;
  v_qtd   integer := 0;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Aviso não encontrado.' using errcode = 'no_data_found';
  end if;
  if not coalesce((v_msg.dados ->> 'pedir_ciencia')::boolean, false) then
    raise exception 'Este aviso não pede confirmação.' using errcode = 'check_violation';
  end if;
  if v_msg.autor_id is distinct from v_eu
     and not plt_privado.fn_chat_pode_escrever(v_msg.conversa_id, v_eu)
     and not plt_privado.fn_chat_administra(v_msg.conversa_id, v_eu) then
    raise exception 'Só quem publica lembra quem falta.' using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from (select * from public.plt_logs_atividade where (plt_logs_atividade.espiao is null or plt_logs_atividade.espiao = plt_privado.fn_espiao_atual())) l
              where l.usuario_id = v_eu and l.acao = 'chat_ciencia_lembrada'
                and l.criado_em > now() - interval '10 minutes'
                and l.contexto ->> 'mensagem_id' = p_mensagem_id::text) then
    raise exception 'Você já lembrou há pouco. Espere alguns minutos para lembrar de novo.' using errcode = 'check_violation';
  end if;
  select c.nome into v_nome from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_msg.conversa_id;
  select u.nome into v_autor from public.plt_usuarios u where u.id = v_eu;
  for v_u in
    select g.usuario_id from plt_privado.fn_chat_publico_do_aviso(v_msg.conversa_id, v_msg.autor_id) g
     where not exists (select 1 from (select * from public.plt_chat_ciencias where (plt_chat_ciencias.espiao is null or plt_chat_ciencias.espiao = plt_privado.fn_espiao_atual())) c
                        where c.mensagem_id = p_mensagem_id and c.usuario_id = g.usuario_id)
  loop
    perform plt_privado.fn_chat_sinal(v_u, 'ciencia_lembrete',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'nome_conversa', v_nome, 'quem_lembrou', v_autor));
    v_qtd := v_qtd + 1;
  end loop;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_ciencia_lembrada',
          jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id, 'pessoas', v_qtd));
  return v_qtd;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_marcar_lida(p_conversa_id bigint, p_ate_id bigint)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_antes  bigint;
  v_ate    bigint;
  v_novo   bigint;
  v_marca  boolean;
  v_min    bigint;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  select x.ultima_lida_id, x.marcada_nao_lida into v_antes, v_marca
    from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) x
   where x.conversa_id = p_conversa_id and x.usuario_id = v_eu;

  select max(m.id) into v_ate
    from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m
   where m.conversa_id = p_conversa_id
     and m.id <= coalesce(p_ate_id, 0);

  v_novo := greatest(v_antes, coalesce(v_ate, 0));
  if v_novo > v_antes or v_marca then
    v_min := plt_privado.fn_chat_min_lida(p_conversa_id);
    update public.plt_chat_participantes x
       set ultima_lida_id = v_novo, marcada_nao_lida = false
     where x.conversa_id = p_conversa_id
       and x.usuario_id = v_eu;
    perform plt_privado.fn_chat_sinal(v_eu, 'lida',
      jsonb_build_object('conversa_id', p_conversa_id, 'ultima_lida_id', v_novo));
    if v_novo > v_antes then
      perform plt_privado.fn_chat_avisar_min_lida(p_conversa_id, v_min);
    end if;
  end if;

  return v_novo;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_marcar_ouvido(p_mensagem_id bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
  v_n   integer;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'audio' or v_msg.apagada_em is not null or v_msg.autor_id = v_eu then
    return false;
  end if;
  insert into public.plt_chat_ouvidos (mensagem_id, usuario_id) values (p_mensagem_id, v_eu)
  on conflict do nothing;
  get diagnostics v_n = row_count;
  if v_n > 0 then
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'ouvido',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id, 'usuario_id', v_eu));
  end if;
  return v_n > 0;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_preferir(p_conversa_id bigint, p_acao text, p_ate timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_tipo  text;
  v_qtd   integer;
  v_p     public.plt_chat_participantes%rowtype;
  v_ult   bigint;
  v_saida jsonb;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo into v_tipo from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;
  perform pg_advisory_xact_lock(hashtextextended('plt_chat_fixar:' || v_eu::text, 0));

  case p_acao
    when 'fixar' then
      if exists (select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
                  where p.conversa_id = p_conversa_id and p.usuario_id = v_eu and p.fixada_em is not null) then
        null;
      else
        select count(*)::int into v_qtd from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
         where p.usuario_id = v_eu and p.saiu_em is null and p.fixada_em is not null;
        if v_qtd >= 5 then
          raise exception 'Você já tem 5 conversas fixadas. Desafixe uma para fixar esta.'
            using errcode = 'check_violation';
        end if;
        update public.plt_chat_participantes p
           set fixada_em = clock_timestamp(), arquivada_ate = null
         where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
      end if;
    when 'desafixar' then
      update public.plt_chat_participantes p set fixada_em = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'arquivar' then
      if v_tipo = 'avisos' then
        raise exception 'Os Avisos gerais não se arquivam.' using errcode = 'check_violation';
      end if;
      select coalesce(max(m.id), 0) into v_ult from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.conversa_id = p_conversa_id;
      update public.plt_chat_participantes p set arquivada_ate = v_ult, fixada_em = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'desarquivar' then
      update public.plt_chat_participantes p set arquivada_ate = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'silenciar' then
      if p_ate is null or p_ate <= now() or (p_ate <> 'infinity' and p_ate > now() + interval '1 year') then
        raise exception 'Escolha por quanto tempo silenciar.' using errcode = 'check_violation';
      end if;
      update public.plt_chat_participantes p set silenciada_ate = p_ate
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'dessilenciar' then
      update public.plt_chat_participantes p set silenciada_ate = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'nao_lida' then
      update public.plt_chat_participantes p set marcada_nao_lida = true
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'lida' then
      update public.plt_chat_participantes p set marcada_nao_lida = false
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu and p.marcada_nao_lida;
    else
      raise exception 'Ação desconhecida.' using errcode = 'check_violation';
  end case;

  select * into v_p from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
   where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
  v_saida := jsonb_build_object(
    'conversa_id', p_conversa_id,
    'fixada_em', v_p.fixada_em,
    -- SESSAO-68: arquivada é arquivada (a mensagem nova não tira da pasta)
    'arquivada', v_p.arquivada_ate is not null,
    'silenciada_ate', v_p.silenciada_ate,
    'marcada_nao_lida', v_p.marcada_nao_lida);
  perform plt_privado.fn_chat_sinal(v_eu, 'conversa_alterada', v_saida);
  return v_saida;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_push_assinar(p_endpoint text, p_p256dh text, p_auth text, p_aparelho text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_id bigint;
begin
  -- SESSAO-76: o aviso no celular de dentro do teste não sai (o aparelho não se cadastra) — de dentro de um teste do modo espião, não grava nada
  if plt_privado.fn_espiao_atual() is not null then
    return '{}'::jsonb;
  end if;
  if v_eu is null then
    raise exception 'Entre na plataforma para ligar os avisos.' using errcode = 'insufficient_privilege';
  end if;
  if (select count(*) from public.plt_chat_push_assinaturas a
       where a.usuario_id = v_eu and a.endpoint <> p_endpoint) >= 10 then
    raise exception 'Você já ligou os avisos em 10 aparelhos. Desligue um em Meu Perfil para ligar neste.'
      using errcode = 'program_limit_exceeded';
  end if;
  insert into public.plt_chat_push_assinaturas (usuario_id, endpoint, p256dh, auth, aparelho)
  values (v_eu, p_endpoint, p_p256dh, p_auth, left(nullif(btrim(p_aparelho), ''), 80))
  -- SESSAO-67 (auditoria): o mesmo navegador (mesmo endereço E mesmas chaves)
  -- passa a quem entrou nele; quem só conhece o endereço não toma o aparelho
  on conflict (endpoint) do update
     set usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth,
         aparelho = excluded.aparelho
   where plt_chat_push_assinaturas.usuario_id = excluded.usuario_id
      or (plt_chat_push_assinaturas.p256dh = excluded.p256dh and plt_chat_push_assinaturas.auth = excluded.auth)
  returning id into v_id;
  if v_id is null then
    raise exception 'Este aparelho já recebe os avisos de outra pessoa. Desligue lá primeiro.' using errcode = 'check_violation';
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_push_ligado', jsonb_build_object('assinatura_id', v_id, 'aparelho', left(p_aparelho, 80)));
  return jsonb_build_object('id', v_id);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_push_cancelar(p_endpoint text DEFAULT NULL::text, p_id bigint DEFAULT NULL::bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_n  integer;
begin
  -- SESSAO-76: o aviso no celular de dentro do teste não sai (o aparelho não se descadastra) — de dentro de um teste do modo espião, não grava nada
  if plt_privado.fn_espiao_atual() is not null then
    return 0;
  end if;
  if v_eu is null then
    raise exception 'Entre na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  delete from public.plt_chat_push_assinaturas a
   where a.usuario_id = v_eu
     and ((p_endpoint is not null and a.endpoint = p_endpoint) or (p_id is not null and a.id = p_id));
  get diagnostics v_n = row_count;
  if v_n > 0 then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_push_desligado', jsonb_build_object('quantos', v_n));
  end if;
  return v_n;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_reagir(p_mensagem_id bigint, p_emoji text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_emoji text := nullif(btrim(coalesce(p_emoji, '')), '');
  v_antes text;
  v_novo  text;
  v_nome  text;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.apagada_em is not null or v_msg.tipo = 'sistema' then
    raise exception 'Nesta mensagem não dá para reagir.' using errcode = 'check_violation';
  end if;
  if v_emoji is not null and (octet_length(v_emoji) > 64 or char_length(v_emoji) > 16
                               or v_emoji ~ '[A-Za-z<>&"''`\\[:space:]]') then
    raise exception 'Reaja com um emoji.' using errcode = 'check_violation';
  end if;

  select r.emoji into v_antes from (select * from public.plt_chat_reacoes where (plt_chat_reacoes.espiao is null or plt_chat_reacoes.espiao = plt_privado.fn_espiao_atual())) r
   where r.mensagem_id = p_mensagem_id and r.usuario_id = v_eu
   for update;

  if v_emoji is null or v_emoji = v_antes then
    delete from public.plt_chat_reacoes r where r.mensagem_id = p_mensagem_id and r.usuario_id = v_eu;
    v_novo := null;
  else
    insert into public.plt_chat_reacoes (mensagem_id, usuario_id, emoji)
    values (p_mensagem_id, v_eu, v_emoji)
    on conflict (mensagem_id, usuario_id) do update set emoji = excluded.emoji, criada_em = now();
    v_novo := v_emoji;
  end if;

  if v_novo is distinct from v_antes then
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'reacao',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'usuario_id', v_eu, 'emoji', v_novo, 'anterior', v_antes));
    -- o autor fica sabendo (a frente de notificações decide se avisa)
    if v_novo is not null and v_msg.autor_id is not null and v_msg.autor_id <> v_eu then
      select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
      perform plt_privado.fn_chat_sinal(v_msg.autor_id, 'reacao',
        jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                           'usuario_id', v_eu, 'usuario_nome', v_nome, 'emoji', v_novo));
    end if;
  end if;
  return v_novo;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_recurso_desligar(p_recurso text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.chat.gerir') then
    raise exception 'Você não tem a permissão de configurar o chat.' using errcode = 'insufficient_privilege';
  end if;
  case p_recurso
    when 'chamadas' then
      update public.plt_chat_config set chamadas_ligadas = false, gravacao_ligada = false,
                                        atualizado_em = now(), atualizado_por = v_eu where id = 1;
    when 'gravacao' then
      update public.plt_chat_config set gravacao_ligada = false, atualizado_em = now(), atualizado_por = v_eu where id = 1;
    when 'avisos' then
      update public.plt_chat_push_config set ligado = false, atualizado_em = now() where id = 1;
    else
      raise exception 'Chave desconhecida.' using errcode = 'check_violation';
  end case;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_recurso_desligado', jsonb_build_object('recurso', p_recurso));
  return plt_privado.fn_chat_recursos();
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_remover_membro(p_conversa_id bigint, p_usuario uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_tipo text;
  v_cria uuid;
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra o grupo põe ou tira pessoas.' using errcode = 'insufficient_privilege';
  end if;
  if p_usuario = v_eu then
    raise exception 'Para deixar o grupo, use "Sair do grupo".' using errcode = 'check_violation';
  end if;
  select c.tipo, c.criada_por into v_tipo, v_cria from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id;
  if v_tipo = 'canal' and v_cria = p_usuario then
    raise exception 'Quem criou o grupo não pode ser tirado dele.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'avisos' and plt_privado.fn_chat_obrigatorio(p_conversa_id) then
    raise exception 'Ninguém sai de um canal obrigatório.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_tirar_da_conversa(p_conversa_id, p_usuario) then
    raise exception 'Esta pessoa não está no grupo.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'canal' then
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'membro_removido', plt_privado.fn_chat_alvos(array[p_usuario]));
    perform plt_privado.fn_chat_garantir_admin(p_conversa_id);
  end if;
  perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_membro_removido',
          jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', p_usuario));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_renomear_canal(p_conversa_id bigint, p_nome text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_nome    text := btrim(coalesce(p_nome, ''));
  v_destino uuid;
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra o canal muda o nome.' using errcode = 'insufficient_privilege';
  end if;
  if char_length(v_nome) not between 1 and 60 then
    raise exception 'Dê um nome ao canal (até 60 caracteres).' using errcode = 'check_violation';
  end if;

  update public.plt_chat_conversas c set nome = v_nome where c.id = p_conversa_id;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_canal_renomeado', jsonb_build_object('conversa_id', p_conversa_id));

  for v_destino in
    select p.usuario_id from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
     where p.conversa_id = p_conversa_id and p.saiu_em is null
  loop
    perform plt_privado.fn_chat_sinal(v_destino, 'renomeada',
      jsonb_build_object('conversa_id', p_conversa_id, 'nome', v_nome));
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_responder_evento(p_mensagem_id bigint, p_resposta smallint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_novas smallint[];
  v_antes smallint[];
  v_res   jsonb;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Evento não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'evento' or v_msg.apagada_em is not null then
    raise exception 'Esta mensagem não é um evento.' using errcode = 'check_violation';
  end if;
  if v_msg.dados ? 'cancelado' then
    raise exception 'Este evento foi cancelado: as respostas não mudam mais.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_chat_evento_termina(v_msg.dados) <= now() then
    raise exception 'Este evento já terminou: as respostas não mudam mais.' using errcode = 'check_violation';
  end if;
  if p_resposta is not null and p_resposta not between 0 and 2 then
    raise exception 'Responda Vou, Talvez ou Não vou.' using errcode = 'check_violation';
  end if;
  v_novas := case when p_resposta is null then '{}'::smallint[] else array[p_resposta] end;

  -- uma resposta minha por vez neste evento (duas abas não se atropelam)
  perform pg_advisory_xact_lock(hashtextextended('plt_chat_voto:' || p_mensagem_id::text || ':' || v_eu::text, 0));
  select coalesce(array_agg(v.opcao order by v.opcao), '{}') into v_antes
    from (select * from public.plt_chat_votos where (plt_chat_votos.espiao is null or plt_chat_votos.espiao = plt_privado.fn_espiao_atual())) v where v.mensagem_id = p_mensagem_id and v.usuario_id = v_eu;

  if v_antes is distinct from v_novas then
    delete from public.plt_chat_votos v
     where v.mensagem_id = p_mensagem_id and v.usuario_id = v_eu and not (v.opcao = any (v_novas));
    insert into public.plt_chat_votos (mensagem_id, usuario_id, opcao)
    select p_mensagem_id, v_eu, o from unnest(v_novas) o
    on conflict do nothing;
  end if;

  v_res := plt_privado.fn_chat_resultado_enquete(p_mensagem_id, 3, v_eu);
  if v_antes is distinct from v_novas then
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'voto',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'usuario_id', v_eu, 'opcoes', to_jsonb(v_novas),
                         'contagem', v_res -> 'contagem', 'votantes', v_res -> 'votantes'));
  end if;
  return v_res;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_sair(p_conversa_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_tipo  text;
  v_papel text;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo into v_tipo from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_conversa_id for update;
  if v_tipo = 'particular' then
    raise exception 'Da conversa particular não se sai — dá para arquivar.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'avisos' and plt_privado.fn_chat_obrigatorio(p_conversa_id) then
    raise exception 'Este canal é obrigatório: dá para silenciar por até 8 horas, mas não para sair.' using errcode = 'check_violation';
  end if;
  select p.papel into v_papel from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
   where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
  perform plt_privado.fn_chat_tirar_da_conversa(p_conversa_id, v_eu);
  if v_tipo = 'canal' then
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'saiu', '{}'::jsonb);
    if v_papel = 'administrador' then
      perform plt_privado.fn_chat_garantir_admin(p_conversa_id);
    end if;
  end if;
  perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_saiu', jsonb_build_object('conversa_id', p_conversa_id));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_chat_votar(p_mensagem_id bigint, p_opcoes smallint[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_qtd   integer;
  v_novas smallint[];
  v_antes smallint[];
  v_res   jsonb;
begin
  select * into v_msg from (select * from public.plt_chat_mensagens where (plt_chat_mensagens.espiao is null or plt_chat_mensagens.espiao = plt_privado.fn_espiao_atual())) m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Enquete não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'enquete' or v_msg.apagada_em is not null then
    raise exception 'Esta mensagem não é uma enquete.' using errcode = 'check_violation';
  end if;
  if coalesce((v_msg.dados ->> 'encerrada')::boolean, false) then
    raise exception 'Esta enquete foi encerrada — os votos não mudam mais.' using errcode = 'check_violation';
  end if;
  v_qtd := jsonb_array_length(v_msg.dados -> 'opcoes');
  select coalesce(array_agg(distinct o order by o), '{}') into v_novas
    from unnest(coalesce(p_opcoes, '{}'::smallint[])) o where o is not null;
  if exists (select 1 from unnest(v_novas) o where o < 0 or o >= v_qtd) then
    raise exception 'Opção que não existe nesta enquete.' using errcode = 'check_violation';
  end if;
  if not coalesce((v_msg.dados ->> 'multipla')::boolean, false) and cardinality(v_novas) > 1 then
    raise exception 'Nesta enquete vale uma resposta só.' using errcode = 'check_violation';
  end if;

  -- um voto meu por vez nesta enquete (duas abas não se atropelam)
  perform pg_advisory_xact_lock(hashtextextended('plt_chat_voto:' || p_mensagem_id::text || ':' || v_eu::text, 0));
  select coalesce(array_agg(v.opcao order by v.opcao), '{}') into v_antes
    from (select * from public.plt_chat_votos where (plt_chat_votos.espiao is null or plt_chat_votos.espiao = plt_privado.fn_espiao_atual())) v where v.mensagem_id = p_mensagem_id and v.usuario_id = v_eu;

  if v_antes is distinct from v_novas then
    delete from public.plt_chat_votos v
     where v.mensagem_id = p_mensagem_id and v.usuario_id = v_eu and not (v.opcao = any (v_novas));
    insert into public.plt_chat_votos (mensagem_id, usuario_id, opcao)
    select p_mensagem_id, v_eu, o from unnest(v_novas) o
    on conflict do nothing;
  end if;

  v_res := plt_privado.fn_chat_resultado_enquete(p_mensagem_id, v_qtd, v_eu);
  if v_antes is distinct from v_novas then
    -- ao vivo, carga mínima: a contagem e quantos votaram (as "minhas" são de cada um)
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'voto',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'usuario_id', v_eu, 'opcoes', to_jsonb(v_novas),
                         'contagem', v_res -> 'contagem', 'votantes', v_res -> 'votantes'));
  end if;
  return v_res;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_concluir_producao(p_card_id bigint, p_estado_qualidade text DEFAULT 'perfeito'::text, p_observacao text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card       public.plt_cards%rowtype;
  v_papel      text;
  v_destino    text;
  v_destino_id bigint;
begin
  if plt_privado.fn_usuario_atual() is null then
    raise exception 'Só usuário ativo da plataforma conclui peças.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards
   where id = p_card_id and tipo = 'unidade' and arquivado_em is null;
  if not found then
    raise exception 'Unidade % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  select s.papel_no_fluxo into v_papel from public.plt_setores s where s.id = v_card.setor_atual_id;
  if coalesce(v_papel, '') <> 'producao' then
    raise exception 'Só peça em produção se conclui — esta já não está num setor de produção.'
      using errcode = 'check_violation';
  end if;

  -- SESSAO-31 (D-130): a peça em AJUSTE vai para o destino final que o PCP
  -- escolheu ao abrir o ajuste (estoque, volta ao pedido, terceirizado, loja,
  -- danificados) — o resto do concluir é o de sempre.
  if v_card.ajuste_destino is not null then
    return plt_privado.fn_ajuste_concluir(p_card_id, p_estado_qualidade, p_observacao, p_operador_id);
  end if;

  -- Pedido vivo → Pedidos em aguardo; sem pedido (reposição) ou pedido
  -- cancelado → ESTOQUE, sem dono (a desvinculação acontece na chegada).
  v_destino := case
                 when v_card.pedido_id is null
                      or plt_privado.fn_pedido_cancelado(v_card.pedido_id) then 'estoque'
                 else 'aguardo'
               end;
  select s.id into v_destino_id from public.plt_setores s where s.codigo = v_destino and s.ativo;
  if v_destino_id is null then
    raise exception 'O fim de linha "%" não está cadastrado — fale com o admin.', v_destino
      using errcode = 'no_data_found';
  end if;

  perform public.plt_fn_mover_card(p_card_id, v_destino_id, null,
                                   p_estado_qualidade, p_observacao, p_operador_id);
  return v_destino;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_definir_id_producao(p_card_id bigint, p_id_producao text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_card    public.plt_cards%rowtype;
  v_novo    text;
begin
  -- SESSAO-76: muda o número de produção do pedido real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma define o ID de produção.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('pcp.producao.definir_id') then
    raise exception 'Você não tem a permissão de definir o número de produção.'
      using errcode = 'insufficient_privilege';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'unidade';
  if not found then
    raise exception 'Unidade % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if v_card.arquivado_em is not null then
    raise exception 'Esta unidade está arquivada — o ID não muda mais.' using errcode = 'check_violation';
  end if;

  v_novo := nullif(btrim(p_id_producao), '');
  if v_novo is not distinct from v_card.id_producao then
    return;
  end if;
  if v_novo is not null and exists (
       select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
        where lower(c.id_producao) = lower(v_novo)
          and c.id <> p_card_id and c.arquivado_em is null) then
    raise exception 'Já existe outra unidade com o ID de produção "%". Escolha outro.', v_novo
      using errcode = 'unique_violation';
  end if;

  update public.plt_cards set id_producao = v_novo where id = p_card_id;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_usuario, 'id_producao_definido',
          jsonb_strip_nulls(jsonb_build_object('card_id', p_card_id,
                                               'antes', v_card.id_producao,
                                               'depois', v_novo)));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_definir_limite_execucoes(p_setor_id bigint, p_limite integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma altera o limite de execuções.'
      using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode_como_gestor('configuracoes.setores.limite', p_setor_id) then
    raise exception 'Você não tem a permissão de mudar o limite de trabalhos por pessoa.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_limite is not null and p_limite < 1 then
    raise exception 'O limite precisa ser um número inteiro maior que zero — ou vazio para sem limite.'
      using errcode = 'check_violation';
  end if;

  update public.plt_setores
     set limite_execucoes_por_pessoa = p_limite
   where id = p_setor_id;
  if not found then
    raise exception 'Setor % não existe.', p_setor_id using errcode = 'no_data_found';
  end if;

  -- D-40: toda atividade gera log.
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'limite_execucoes_alterado',
            jsonb_build_object('setor_id', p_setor_id, 'limite', p_limite));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_definir_nascimento(p_usuario uuid, p_data date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_alvo uuid := coalesce(p_usuario, plt_privado.fn_usuario_atual());
begin
  -- SESSAO-76: mexe no cadastro de uma pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or (v_alvo <> v_eu and not (plt_privado.fn_pode('configuracoes.equipe.nascimento') and plt_privado.fn_eh_do_meu_time(v_alvo))) then
    raise exception 'Você não tem a permissão de ver e mudar a data de nascimento.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_data is not null
     and (p_data < date '1900-01-01' or p_data > (now() at time zone 'America/Fortaleza')::date) then
    raise exception 'Data de nascimento fora do intervalo — confira o dia, o mês e o ano.'
      using errcode = 'check_violation';
  end if;

  update public.plt_usuarios u set data_nascimento = p_data where u.id = v_alvo;
  if not found then
    raise exception 'Cadastro não encontrado.' using errcode = 'check_violation';
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'data_nascimento_alterada', jsonb_build_object('alvo_id', v_alvo));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_desarquivar_card(p_card_id bigint, p_observacao text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_card public.plt_cards%rowtype;
  v_id   bigint;
begin
  if v_eu is null or not plt_privado.fn_pode('producao.card.desarquivar') then
    raise exception 'Você não tem a permissão de desarquivar.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found then
    raise exception 'Card não encontrado.' using errcode = 'no_data_found';
  end if;
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, observacao)
  values (v_card.id, 'card_desarquivado', v_eu, 'interface', v_card.setor_atual_id, v_card.etapa_atual_id,
          nullif(btrim(coalesce(p_observacao, '')), ''))
  returning id into v_id;
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_desarquivar_usuario(p_usuario_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_autor uuid;
  v_alvo  public.plt_usuarios%rowtype;
begin
  -- SESSAO-76: mexe no cadastro de uma pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_autor := plt_privado.fn_usuario_atual();
  if v_autor is null or not plt_privado.fn_pode('configuracoes.equipe.arquivar') then
    raise exception 'Você não tem a permissão de arquivar e reativar.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_alvo from public.plt_usuarios where id = p_usuario_id;
  if not found then
    raise exception 'Usuário não encontrado.' using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_eh_do_meu_time(v_alvo.id) then
    raise exception 'Você só reativa quem está abaixo do seu nível.' using errcode = 'insufficient_privilege';
  end if;
  if v_alvo.arquivado_em is null then
    raise exception 'Este usuário não está arquivado.' using errcode = 'check_violation';
  end if;

  update public.plt_usuarios
     set ativo = true,
         arquivado_em = null
   where id = v_alvo.id;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_autor, 'usuario_reativado', jsonb_build_object(
      'usuario_id', v_alvo.id, 'matricula', v_alvo.matricula));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_destino_decidir(p_card_id bigint, p_decisoes jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_card     public.plt_cards%rowtype;
  v_numero   integer;
  v_d        jsonb;
  v_id       bigint;
  v_destino  text;
  v_alvo_id  bigint;
  v_alvo     public.plt_cards%rowtype;
  v_alvo_p   public.pedidos%rowtype;
  v_peca     public.plt_cards%rowtype;
  v_chave    text;
  v_seq      integer;
  v_k        integer;
  v_etapa    bigint;
  v_setor    bigint;
  v_coluna   text;
  v_ev       bigint;
  v_m        text;
  v_via      text;
  v_pcp      boolean := false;
  v_feitas   jsonb := '[]'::jsonb;
  v_puladas  jsonb := '[]'::jsonb;
begin
  if v_eu is null or not plt_privado.fn_pode('logistica.destino.decidir') then
    raise exception 'Você não tem a permissão de decidir o destino das peças.'
      using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(p_decisoes) is distinct from 'array' or jsonb_array_length(p_decisoes) = 0 then
    raise exception 'Escolha o destino de pelo menos um móvel.' using errcode = 'check_violation';
  end if;
  if jsonb_array_length(p_decisoes) > 100 then
    raise exception 'No máximo 100 móveis por vez.' using errcode = 'check_violation';
  end if;
  -- a trava do pedido cancelado: duas pessoas decidindo ao mesmo tempo esperam
  -- uma pela outra (a segunda pula o que a primeira já decidiu)
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido' for update;
  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select p.numero into v_numero from public.pedidos p where p.id = v_card.pedido_id;

  for v_d in select x from jsonb_array_elements(p_decisoes) x loop
    if jsonb_typeof(v_d) is distinct from 'object' or coalesce(v_d ->> 'peca_id', '') !~ '^[1-9][0-9]{0,17}$' then
      raise exception 'Cada decisão diz qual é o móvel.' using errcode = 'check_violation';
    end if;
    v_id := (v_d ->> 'peca_id')::bigint;
    v_destino := v_d ->> 'destino';
    if coalesce(v_destino, '') not in ('estoque', 'outro_pedido', 'cancelar') then
      raise exception 'Escolha o destino: seguir para o estoque, passar para outro pedido ou cancelar a fabricação.'
        using errcode = 'check_violation';
    end if;

    -- 'outro_pedido': a trava do pedido escolhido ANTES da peça — a mesma ordem da
    -- liberação do PCP (pedido → peça), para as duas nunca se esperarem em cruz
    v_alvo := null;
    v_alvo_p := null;
    if v_destino = 'outro_pedido' then
      if coalesce(v_d ->> 'pedido_id', '') !~ '^[1-9][0-9]{0,17}$' then
        raise exception 'Escolha para qual pedido o móvel vai.' using errcode = 'check_violation';
      end if;
      v_alvo_id := (v_d ->> 'pedido_id')::bigint;
      select * into v_alvo from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_alvo_id and tipo = 'pedido' for update;
      select * into v_alvo_p from public.pedidos where id = v_alvo_id;
    end if;

    select * into v_peca from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = v_id and tipo = 'unidade' for update;
    if not found then
      raise exception 'Móvel % não encontrado.', v_id using errcode = 'no_data_found';
    end if;
    -- já decidida (por outra pessoa, pelo PCP, pelo fim da linha ou porque o Tiny
    -- descancelou): um efeito só — pula e conta o que aconteceu com ela
    if v_peca.destino_pendente_em is null or v_peca.arquivado_em is not null
       or v_peca.pedido_id is distinct from v_card.pedido_id then
      v_puladas := v_puladas || jsonb_build_array(jsonb_build_object(
        'peca_id', v_id,
        'destino', (select d.dados ->> 'destino' from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) d
                     where d.card_id = v_id and d.tipo = 'destino_decidido'
                     order by d.id desc limit 1)));
      continue;
    end if;

    if v_destino = 'estoque' then
      v_m := coalesce(current_setting('plt.destino_maquinaria', true), '');
      perform set_config('plt.destino_maquinaria', 'on', true);
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, observacao, dados)
        values (v_id, 'destino_decidido', v_eu, 'interface', v_peca.setor_atual_id, v_peca.etapa_atual_id,
                format('Pedido %s cancelado no Tiny — a logística decidiu: o móvel segue para o estoque.', v_numero),
                jsonb_build_object('destino', 'estoque', 'pedido_id', v_card.pedido_id, 'numero', v_numero,
                                   'card_pedido_id', v_card.id))
        returning id into v_ev;
      perform set_config('plt.destino_maquinaria', v_m, true);
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, evento_referencia_id, observacao, dados)
        values (v_id, 'unidade_desvinculada', v_eu, 'interface', v_ev,
                format('Pedido %s cancelado no Tiny — o móvel segue a produção sem dono e, pronto, entra no ESTOQUE.', v_numero),
                jsonb_build_object(
                  'motivo',          'pedido_cancelado',
                  'pedido_id',       v_card.pedido_id,
                  'numero',          v_numero,
                  'card_pedido_id',  v_card.id,
                  'produto_tiny_id', plt_privado.fn_produto_do_item(v_peca.item_codigo, v_peca.item_descricao)));
      v_feitas := v_feitas || jsonb_build_array(jsonb_build_object('peca_id', v_id, 'destino', 'estoque'));

    elsif v_destino = 'outro_pedido' then
      if v_alvo.id is null or v_alvo_p.id is null or v_alvo.arquivado_em is not null
         or v_alvo.entrega_evento_id is not null
         or plt_privado.fn_fora_do_pcp(v_alvo_p.situacao, v_alvo.volta_pcp_em, v_alvo.removido_pcp_em, v_alvo.pedido_id in (select xexc.pedido_id from public.plt_pedidos_excluidos_tiny xexc), v_alvo.cancelado_plataforma_em)
         or not exists (select 1 from public.plt_setores s
                         where s.id = v_alvo.setor_atual_id and s.papel_no_fluxo = 'entrada') then
        raise exception 'O pedido % não está mais no PCP — escolha outro destino para o móvel.',
          coalesce(v_alvo_p.numero::text, '') using errcode = 'check_violation';
      end if;
      -- a 1ª vaga aberta do MESMO móvel (a régua de fn_vincular_peca_producao)
      v_chave := plt_privado.fn_chave_peca(coalesce(v_peca.produto_tiny_id,
                                                    plt_privado.fn_produto_do_item(v_peca.item_codigo, v_peca.item_descricao)),
                                           v_peca.item_codigo, v_peca.item_descricao);
      v_seq := null;
      v_k := null;
      select w.seq, w.indice into v_seq, v_k
        from plt_privado.fn_vagas_pedido(v_alvo_id) w
       where w.card_id is null and w.reserva_card_id is null and w.chave = v_chave
       order by w.seq, w.indice
       limit 1;
      if v_seq is null then
        raise exception 'O pedido % não precisa mais deste móvel (a vaga já foi preenchida) — escolha outro destino.',
          v_alvo_p.numero using errcode = 'check_violation';
      end if;
      v_via := coalesce(current_setting('plt.destino_via', true), '');
      perform set_config('plt.destino_via', 'logistica', true);
      perform plt_privado.fn_vincular_peca_producao(v_alvo, v_seq, v_k, v_id, v_eu);
      perform set_config('plt.destino_via', v_via, true);
      v_pcp := true;
      v_feitas := v_feitas || jsonb_build_array(jsonb_build_object(
        'peca_id', v_id, 'destino', 'outro_pedido', 'numero_destino', v_alvo_p.numero,
        'item_seq', v_seq, 'indice_unidade', v_k));

    else  -- 'cancelar'
      v_etapa := null;
      select e.id, e.setor_id into v_etapa, v_setor
        from public.plt_etapas e
       where e.setor_id = v_peca.setor_atual_id and e.ativa
         and e.cancela_fabricacao and e.cancela_motivo = 'cancelada'
       order by e.ordem, e.id
       limit 1;
      if v_etapa is null then
        select e.id, e.setor_id into v_etapa, v_setor
          from public.plt_etapas e
          join public.plt_setores s on s.id = e.setor_id and s.codigo = 'limpeza_embalagem' and s.ativo
         where e.ativa and e.cancela_fabricacao and e.cancela_motivo = 'cancelada'
         order by e.ordem, e.id
         limit 1;
      end if;
      if v_etapa is null then
        raise exception 'Nenhuma coluna cancela a fabricação — em Configurações → Setores e etapas, ligue "cancela a fabricação" no CANCELADO da LIMPEZA E EMBALAGEM.'
          using errcode = 'check_violation';
      end if;
      select s.nome || ' · ' || e.nome into v_coluna
        from public.plt_etapas e join public.plt_setores s on s.id = e.setor_id
       where e.id = v_etapa;
      -- origem 'automacao' + a pessoa: a qualidade da saída de setor de produção não
      -- se pede aqui (D-25 — o móvel não segue a produção); o autor é quem decidiu
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id,
                                      setor_destino_id, etapa_destino_id, observacao, dados)
        values (v_id, case when v_setor = v_peca.setor_atual_id then 'movimentacao_etapa' else 'movimentacao_setor' end,
                v_eu, 'automacao', v_peca.setor_atual_id, v_peca.etapa_atual_id, v_setor, v_etapa,
                format('Pedido %s cancelado no Tiny — a logística cancelou a fabricação do móvel.', v_numero),
                jsonb_build_object('como', 'destino_pedido_cancelado', 'pedido_id', v_card.pedido_id,
                                   'numero', v_numero));
      v_feitas := v_feitas || jsonb_build_array(jsonb_build_object('peca_id', v_id, 'destino', 'cancelar',
                                                                    'coluna', v_coluna));
    end if;
  end loop;

  -- D-201: a peça ligada não passa pelo PCP — o quadro do PCP fica sabendo pelo pedido
  if v_pcp then
    perform plt_privado.fn_avisar('pcp');
  end if;

  return jsonb_build_object('numero', v_numero,
                            'decididas', jsonb_array_length(v_feitas),
                            'feitas', v_feitas,
                            'puladas', v_puladas);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_devolucao_decidir(p_pecas bigint[], p_decisao text, p_destino jsonb DEFAULT '{}'::jsonb, p_observacao text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario   uuid;
  v_dev       bigint;
  v_estoque   bigint;
  v_aguardo   bigint;
  v_peca      public.plt_cards%rowtype;
  v_pc        public.plt_cards%rowtype;
  v_numero    integer;
  v_feitas    integer := 0;
  v_repetidas integer := 0;
  v_relancados bigint[] := '{}';
  v_reabertos bigint[] := '{}';
  v_pedidos   bigint[] := '{}';
  v_marca_d   text;
  v_marca_e   text;
  v_extra     jsonb;
  v_etapa     bigint;
  v_id        bigint;
  v_pid       bigint;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('logistica.devolucao.decidir') then
    raise exception 'Você não tem a permissão de decidir a devolução.' using errcode = 'insufficient_privilege';
  end if;
  if p_decisao not in ('reenviar', 'estoque', 'realocar', 'danificados', 'loja', 'ajuste') then
    raise exception 'Decisão desconhecida.' using errcode = 'check_violation';
  end if;
  if p_pecas is null or array_length(p_pecas, 1) is null or array_length(p_pecas, 1) > 50 then
    raise exception 'Escolha de 1 a 50 peças.' using errcode = 'check_violation';
  end if;
  if p_decisao = 'realocar' and array_length(p_pecas, 1) <> 1 then
    raise exception 'Realocar é uma peça por vez (cada uma vai para uma vaga).' using errcode = 'check_violation';
  end if;
  select s.id into v_dev from public.plt_setores s where s.codigo = 'devolucao';
  select s.id into v_estoque from public.plt_setores s where s.codigo = 'estoque';
  select s.id into v_aguardo from public.plt_setores s where s.codigo = 'aguardo';

  v_marca_d := current_setting('plt.devolucao_maquinaria', true);
  v_marca_e := current_setting('plt.entrega_maquinaria', true);
  perform set_config('plt.devolucao_maquinaria', 'on', true);

  foreach v_id in array p_pecas loop
    select * into v_peca from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = v_id and tipo = 'unidade' for update;
    if not found then
      raise exception 'Peça % não existe.', v_id using errcode = 'no_data_found';
    end if;
    if v_peca.arquivado_em is not null or v_peca.setor_atual_id is distinct from v_dev
       or exists (select 1 from public.plt_etapas e where e.id = v_peca.etapa_atual_id and e.eh_danificado) then
      -- Lei §10: o mesmo toque repetido (a mesma decisão, da mesma pessoa, há pouco) = um efeito só.
      if exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) d
                  where d.card_id = v_id and d.tipo = 'devolucao_decidida' and d.usuario_id = v_usuario
                    and d.dados ->> 'decisao' = p_decisao and d.ocorrido_em > now() - interval '10 minutes') then
        v_repetidas := v_repetidas + 1;
        continue;
      end if;
      raise exception 'A peça % não está mais em decisão pós devolução (alguém pode ter decidido antes).', v_id
        using errcode = 'check_violation';
    end if;
    select * into v_pc from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_peca.pedido_id and tipo = 'pedido';
    select p.numero into v_numero from public.pedidos p where p.id = v_peca.pedido_id;
    v_extra := '{}'::jsonb;

    if p_decisao = 'reenviar' then
      if plt_privado.fn_pedido_cancelado(v_peca.pedido_id) then
        raise exception 'O pedido % foi cancelado no Tiny — escolha outro destino para a peça.', v_numero
          using errcode = 'check_violation';
      end if;
      if coalesce(v_peca.qualidade_atual, 'perfeito') <> 'perfeito' then
        raise exception 'Peça marcada com defeito não volta para o cliente — escolha Danificados ou Ajuste.'
          using errcode = 'check_violation';
      end if;
      if v_pc.entrega_evento_id is not null and not (v_pc.id = any (v_reabertos)) then
        perform set_config('plt.entrega_maquinaria', 'on', true);
        perform plt_privado.fn_reabrir_para_reentrega(v_pc.id, v_usuario, 'peça devolvida reenviada ao cliente');
        v_reabertos := array_append(v_reabertos, v_pc.id);
      end if;
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, setor_destino_id, observacao, dados)
        values (v_id, 'movimentacao_setor', v_usuario, 'interface', v_dev, v_peca.etapa_atual_id, v_aguardo,
                'Reenviar ao cliente: a peça voltou para a Expedição.', jsonb_build_object('motivo', 'reenvio'));

    elsif p_decisao in ('estoque', 'realocar') then
      if coalesce(v_peca.qualidade_atual, 'perfeito') <> 'perfeito' then
        raise exception 'Peça marcada com defeito não entra no ESTOQUE — escolha Danificados ou Ajuste.'
          using errcode = 'check_violation';
      end if;
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
        values (v_id, 'unidade_desvinculada', v_usuario, 'interface',
                'Devolvida: a peça ficou sem dono — vai para o ESTOQUE.',
                jsonb_build_object('motivo', 'devolucao', 'pedido_id', v_peca.pedido_id, 'numero', v_numero,
                                   'card_pedido_id', v_pc.id,
                                   'produto_tiny_id', plt_privado.fn_produto_do_item(v_peca.item_codigo, v_peca.item_descricao)));
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, setor_destino_id, observacao, dados)
        values (v_id, 'movimentacao_setor', v_usuario, 'interface', v_dev, v_peca.etapa_atual_id, v_estoque,
                'Devolvida: a peça foi para o ESTOQUE, livre.', jsonb_build_object('motivo', 'devolucao'));
      if p_decisao = 'realocar' then
        v_pid := public.plt_fn_alocar_peca((p_destino ->> 'card_pedido_id')::bigint,
                                           (p_destino ->> 'item_seq')::int,
                                           (p_destino ->> 'indice_unidade')::int, v_id);
        v_extra := jsonb_build_object('card_pedido_destino_id', (p_destino ->> 'card_pedido_id')::bigint,
                                      'nova_unidade_id', v_pid,
                                      'numero_destino', (select p.numero from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc2 join public.pedidos p on p.id = pc2.pedido_id
                                                          where pc2.id = (p_destino ->> 'card_pedido_id')::bigint));
      end if;

    elsif p_decisao = 'danificados' then
      v_etapa := plt_privado.fn_garantir_etapa_danificado(v_dev);
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id, observacao, dados)
        values (v_id, 'movimentacao_etapa', v_usuario, 'interface', v_dev, v_peca.etapa_atual_id, v_dev, v_etapa,
                'Devolvida danificada — segue pelos Danificados.', jsonb_build_object('motivo', 'devolucao'));

    elsif p_decisao = 'loja' then
      perform set_config('plt.entrega_maquinaria', 'on', true);
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
        values (v_id, 'card_arquivado', v_usuario, 'interface',
                'Liberada para o estoque da loja — saiu das contas da fábrica.',
                jsonb_build_object('motivo', 'loja', 'devolucao_evento_id', v_pc.devolucao_evento_id, 'numero', v_numero));

    else -- ajuste
      perform public.plt_fn_ajuste_abrir(v_id, (p_destino ->> 'setor_id')::bigint,
                                         p_destino ->> 'destino_final', p_destino ->> 'descricao');
      v_extra := jsonb_build_object('setor_id', (p_destino ->> 'setor_id')::bigint,
                                    'destino_final', p_destino ->> 'destino_final');
    end if;

    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
      values (v_id, 'devolucao_decidida', v_usuario, 'interface',
              coalesce(nullif(btrim(p_observacao), ''), null),
              jsonb_build_object('decisao', p_decisao, 'devolucao_evento_id', v_pc.devolucao_evento_id,
                                 'card_pedido_id', v_pc.id, 'numero', v_numero) || v_extra);
    v_feitas := v_feitas + 1;
    if not (v_pc.id = any (v_pedidos)) then
      v_pedidos := array_append(v_pedidos, v_pc.id);
    end if;
  end loop;

  perform set_config('plt.devolucao_maquinaria', coalesce(v_marca_d, ''), true);
  perform set_config('plt.entrega_maquinaria', coalesce(v_marca_e, ''), true);

  -- Reenviar: o que falta entregar todo pronto → o pedido volta à ROTAS → Programar.
  if p_decisao = 'reenviar' then
    foreach v_id in array v_pedidos loop
      if plt_privado.fn_relancar_se_completo(v_id) then
        v_relancados := array_append(v_relancados, v_id);
      end if;
    end loop;
  end if;

  return jsonb_build_object('decididas', v_feitas, 'repetidas', v_repetidas,
                            'relancados', to_jsonb(v_relancados), 'reabertos', to_jsonb(v_reabertos));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_disparo_corrigir_nome(p_membro_id uuid, p_nome text)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_nome   text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  v_antes  text;
  v_lista  uuid;
  v_status public.status_lista_disparo;
  v_membro public.status_membro_disparo;
begin
  if v_nome = '' then
    raise exception 'Escreva o nome do cliente.' using errcode = '22023';
  end if;
  if length(v_nome) > 120 then
    raise exception 'O nome pode ter até 120 letras.' using errcode = '22023';
  end if;

  select m.nome_cliente, m.lista_id, m.status, l.status
    into v_antes, v_lista, v_membro, v_status
    from (select * from public.listas_disparo_membros where (listas_disparo_membros.espiao is null or listas_disparo_membros.espiao = plt_privado.fn_espiao_atual())) m
    join (select * from public.listas_disparo where (listas_disparo.espiao is null or listas_disparo.espiao = plt_privado.fn_espiao_atual())) l on l.id = m.lista_id
   where m.id = p_membro_id
     for update of m;
  if not found then
    raise exception 'Este cliente não está mais na lista. Atualize a tela.' using errcode = 'P0002';
  end if;
  if v_status in ('disparando', 'encerrada') then
    raise exception 'A lista está disparando ou foi encerrada. Pare o disparo antes de corrigir o nome.' using errcode = '55000';
  end if;
  if v_membro <> 'aguardando_envio' then
    raise exception 'Este cliente já recebeu a mensagem: o nome dele nesta lista não muda mais.' using errcode = '55000';
  end if;
  if v_antes is not distinct from v_nome then
    return v_nome;
  end if;

  update public.listas_disparo_membros
     set nome_cliente = v_nome, atualizado_em = now()
   where id = p_membro_id;

  insert into public.listas_disparo_eventos (lista_id, membro_id, tipo_evento, descricao, payload)
  values (v_lista, p_membro_id, 'nome_corrigido',
          format('Nome de ''%s'' corrigido para ''%s''.', coalesce(nullif(btrim(v_antes), ''), 'sem nome'), v_nome),
          jsonb_build_object('antes', v_antes, 'depois', v_nome));
  return v_nome;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_entrega_corrigir_dia(p_card_id bigint, p_dia date, p_motivo text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_card    public.plt_cards%rowtype;
  v_entrega public.plt_eventos%rowtype;
  v_numero  integer;
  v_antes   date;
  v_quando  timestamptz;
  v_motivo  text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_evento  bigint;
  v_marca   text;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('rotas.entrega.corrigir_dia') then
    raise exception 'Você não tem a permissão de corrigir o dia da entrega.' using errcode = 'insufficient_privilege';
  end if;
  if char_length(coalesce(v_motivo, '')) > 300 then
    raise exception 'O motivo ficou comprido demais — resuma em até 300 letras.' using errcode = 'check_violation';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido' for update;
  if not found or v_card.entrega_evento_id is null then
    raise exception 'Este pedido não está entregue — não há data de entrega para alterar.' using errcode = 'check_violation';
  end if;
  select * into v_entrega from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) plt_eventos where id = v_card.entrega_evento_id;
  select p.numero into v_numero from public.pedidos p where p.id = v_card.pedido_id;

  -- a regra do dia (nunca futuro, nunca antes da chegada) e o instante novo
  v_quando := plt_privado.fn_entrega_instante(p_dia, v_card.criado_em);
  v_antes := plt_privado.fn_dia_da_entrega(coalesce(v_card.entrega_em, v_entrega.ocorrido_em));
  if p_dia = v_antes then
    return jsonb_build_object('mudou', false, 'dia', v_antes, 'entregue_em', v_card.entrega_em);
  end if;

  v_marca := current_setting('plt.entrega_maquinaria', true);
  perform set_config('plt.entrega_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, evento_referencia_id, observacao, dados)
    values (v_card.id, 'entrega_dia_corrigido', v_usuario, 'interface', v_entrega.id,
            format('Dia da entrega corrigido de %s para %s.', to_char(v_antes, 'DD/MM/YYYY'), to_char(p_dia, 'DD/MM/YYYY'))
              || coalesce(' Motivo: ' || v_motivo, ''),
            jsonb_build_object('antes', v_antes, 'depois', p_dia, 'entregue_em', v_quando,
                               'motivo', v_motivo, 'numero', v_numero, 'entrega_evento_id', v_entrega.id))
    returning id into v_evento;
  perform set_config('plt.entrega_maquinaria', coalesce(v_marca, ''), true);

  -- ao vivo: o fato num card de pedido já avisa o PCP e os painéis; as rotas
  -- (entregas do dia, calendário) ouvem o canal delas
  perform plt_privado.fn_avisar('rotas');

  return jsonb_build_object('mudou', true, 'evento_id', v_evento, 'antes', v_antes, 'dia', p_dia,
                            'entregue_em', v_quando);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_entrega_desfazer(p_card_id bigint, p_motivo_id bigint, p_observacao text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario  uuid;
  v_admin    boolean;
  v_card     public.plt_cards%rowtype;
  v_entrega  public.plt_eventos%rowtype;
  v_motivo   text;
  v_numero   integer;
  v_situacao text;
  v_anterior text;
  v_antes    text;
  v_enviar   boolean;
  v_reabriu  jsonb;
  v_tiny     text := 'nao_enviado';
begin
  v_usuario := plt_privado.fn_usuario_atual();
  v_admin := plt_privado.fn_pode('rotas.entrega.desfazer_antiga');
  if v_usuario is null or not (v_admin or plt_privado.fn_pode_na_entrega('rotas.entrega.desfazer', p_card_id)) then
    raise exception 'Você não tem a permissão de desfazer entrega.'
      using errcode = 'insufficient_privilege';
  end if;
  select m.texto into v_motivo from public.plt_motivos m
   where m.id = p_motivo_id and m.tipo = 'desfazer_entrega' and m.ativo;
  if v_motivo is null then
    raise exception 'Escolha o motivo de desfazer a entrega.' using errcode = 'check_violation';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido' for update;
  if not found or v_card.entrega_evento_id is null then
    raise exception 'Este pedido não está entregue.' using errcode = 'check_violation';
  end if;
  select * into v_entrega from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) plt_eventos where id = v_card.entrega_evento_id;
  -- SESSAO-41 (D-195): a parcial já mandou as peças que voltaram para a logística
  if coalesce((v_entrega.dados ->> 'parcial')::boolean, false) then
    raise exception 'A entrega parcial não se desfaz por aqui — as peças que voltaram já estão com a logística (Decidir situação).'
      using errcode = 'check_violation';
  end if;
  -- E-89: o desfazer do dia é da entrega feita por gente aqui, no mesmo dia.
  -- SESSAO-44 (frente 4): o administrador reabre qualquer dia e a do Tiny.
  -- SESSAO-47: "do dia" = o dia em que a entrega foi REGISTRADA (não o dia
  -- escolhido): quem marcou hoje "entregue ontem" ainda desfaz hoje.
  if not v_admin then
    if v_entrega.usuario_id is null then
      raise exception 'Esta entrega veio do Tiny — só um administrador pode reabrir.' using errcode = 'check_violation';
    end if;
    if (v_entrega.registrado_em at time zone 'America/Fortaleza')::date
       <> (now() at time zone 'America/Fortaleza')::date then
      raise exception 'Só dá para desfazer a entrega no mesmo dia em que ela foi registrada — depois disso, só um administrador pode reabrir.'
        using errcode = 'check_violation';
    end if;
  end if;

  -- A situação para devolver ao Tiny: a de antes da entrega. A entrega do Tiny
  -- guardou o próprio "Entregue" — a de antes sai do registro dos avisos dele.
  select p.numero, p.situacao into v_numero, v_situacao from public.pedidos p where p.id = v_card.pedido_id;
  if v_entrega.usuario_id is null then
    select e.situacao into v_anterior
      from public.eventos e
     where e.numero = v_numero and e.recebido_em <= v_entrega.registrado_em
       and plt_privado.fn_situacao_normalizada(e.situacao) not in ('entregue', 'cancelado')
     order by e.recebido_em desc, e.id desc
     limit 1;
  else
    v_anterior := v_entrega.dados ->> 'situacao_tiny';
  end if;
  v_antes := plt_privado.fn_tiny_situacao_api(coalesce(v_anterior, 'entregue'));
  -- SESSAO-44: o Tiny só recebe a volta se ainda estiver "Entregue". A entrega
  -- feita aqui mandou o "Entregue" pela fila e o aviso de volta do Tiny pode
  -- não ter chegado: a situação de antes da entrega (ou a fila ainda por
  -- enviar) também conta como "ainda Entregue". Se o Tiny foi para outra
  -- situação, nada vai.
  v_enviar := plt_privado.fn_situacao_normalizada(v_situacao) = 'entregue'
              or (v_entrega.usuario_id is not null
                  and plt_privado.fn_situacao_normalizada(v_situacao)
                      is not distinct from plt_privado.fn_situacao_normalizada(v_entrega.dados ->> 'situacao_tiny'))
              or exists (select 1 from public.plt_tiny_pedido_fila f
                          where f.pedido_id = v_card.pedido_id
                            and f.atualizado_em > coalesce(f.enviado_em, '-infinity'::timestamptz)
                            and f.parado_em is null);

  v_reabriu := plt_privado.fn_reabrir_entrega(
    v_card.id, v_usuario, 'interface',
    v_motivo || coalesce(' — ' || nullif(btrim(p_observacao), ''), ''),
    jsonb_build_object('motivo_id', p_motivo_id, 'motivo', v_motivo,
                       'situacao_tiny_volta', case when v_enviar then v_antes end,
                       'reabertura', case when v_entrega.usuario_id is null
                                            or (v_entrega.registrado_em at time zone 'America/Fortaleza')::date
                                               <> (now() at time zone 'America/Fortaleza')::date
                                          then 'admin' end),
    true);

  if v_enviar then
    v_tiny := plt_privado.fn_tiny_pedido_enfileirar(v_card.pedido_id, v_antes, 'desfeita');
  end if;
  return jsonb_build_object('desfeita', true, 'pecas_voltaram', v_reabriu -> 'pecas_voltaram',
                            'pecas_reservadas', v_reabriu -> 'pecas_reservadas',
                            'tiny', v_tiny, 'situacao_tiny', case when v_enviar then v_antes end);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_entrega_nao_realizada(p_card_id bigint, p_motivo_id bigint, p_observacao text DEFAULT NULL::text, p_data_combinada date DEFAULT NULL::date, p_colocar_na_rota boolean DEFAULT false)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario  uuid;
  v_card     public.plt_cards%rowtype;
  v_motivo   text;
  v_regra    text;
  v_prog     public.plt_programacoes%rowtype;
  v_evento   bigint;
  v_hoje     date := (now() at time zone 'America/Fortaleza')::date;
  v_colocar  boolean := coalesce(p_colocar_na_rota, false);
  v_marca    text;
  v_fim      integer;
begin
  -- SESSAO-76: muda a data combinada do pedido real (a entrega do teste não existe: a cópia é card avulso) — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode_na_entrega('rotas.entrega.nao_realizada', p_card_id) then
    raise exception 'Você não tem a permissão de marcar entrega não realizada.'
      using errcode = 'insufficient_privilege';
  end if;
  select m.texto into v_motivo from public.plt_motivos m
   where m.id = p_motivo_id and m.tipo = 'nao_entregue' and m.ativo;
  if v_motivo is null then
    raise exception 'Escolha o motivo de não ter entregue.' using errcode = 'check_violation';
  end if;
  -- SESSAO-79 (provisória): a data combinada — obrigatória na entrega reagendada,
  -- fora no pedido cancelado, de hoje em diante
  v_regra := plt_privado.fn_motivo_pede_data(v_motivo);
  if v_regra = 'obrigatoria' and p_data_combinada is null then
    raise exception 'Diga para quando ficou combinada a entrega.' using errcode = 'check_violation';
  end if;
  if v_regra = 'escondida' and p_data_combinada is not null then
    raise exception 'O pedido cancelado não tem data combinada — tire a data.' using errcode = 'check_violation';
  end if;
  if p_data_combinada is not null and p_data_combinada < v_hoje then
    raise exception 'A data combinada é de hoje em diante.' using errcode = 'check_violation';
  end if;
  if p_data_combinada is not null and p_data_combinada > v_hoje + 730 then
    raise exception 'Essa data está longe demais — confira o dia, o mês e o ano.' using errcode = 'check_violation';
  end if;
  if v_colocar and p_data_combinada is null then
    raise exception 'Para já colocar na rota, diga para quando ficou combinado.' using errcode = 'check_violation';
  end if;
  -- SESSAO-79 (provisória): "Já colocar na rota" é de quem programa (logística e admin)
  if v_colocar and not plt_privado.fn_pode('rotas.entrega.nao_realizada') then
    raise exception 'Você não tem a permissão de marcar entrega não realizada.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido' for update;
  -- SESSAO-38 (D-156): vale para o programado, lançado ou não.
  if not found or (v_card.lancado_rotas_em is null
                   and not exists (select 1 from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr where pr.card_id = v_card.id)) then
    raise exception 'Este pedido não está programado nem na ROTAS.' using errcode = 'check_violation';
  end if;
  if v_card.entrega_evento_id is not null then
    raise exception 'Este pedido está como entregue — desfaça a entrega antes.' using errcode = 'check_violation';
  end if;
  select * into v_prog from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) plt_programacoes where card_id = v_card.id;
  if v_colocar and v_prog.card_id is null then
    raise exception 'Este pedido não estava numa rota — programe pela Programação de caminhão.' using errcode = 'check_violation';
  end if;

  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (v_card.id, 'entrega_nao_realizada', v_usuario, 'interface',
            v_motivo || coalesce(' — ' || nullif(btrim(p_observacao), ''), ''),
            jsonb_strip_nulls(jsonb_build_object(
              'motivo_id', p_motivo_id, 'motivo', v_motivo,
              'data_entrega', v_prog.data_entrega, 'caminhao_id', v_prog.caminhao_id,
              -- SESSAO-79: a rota de onde saiu, o detalhe solto, o dia combinado e o "já na rota"
              'rota', v_prog.rota,
              'observacao', nullif(btrim(p_observacao), ''),
              'data_combinada', p_data_combinada,
              'colocado_na_rota', case when v_colocar then true end)))
    returning id into v_evento;
  -- Volta para "Programar" (a remoção vai à trilha pelo gatilho da programação).
  delete from public.plt_programacoes where card_id = v_card.id;

  -- SESSAO-79: a data combinada vira a data de entrega do pedido na plataforma
  -- (a MESMA regra e o MESMO fato de "mudar a data de entrega"; o Tiny não muda)
  if p_data_combinada is not null then
    perform plt_privado.fn_mudar_data_entrega(v_card.pedido_id, p_data_combinada, false, v_usuario,
                                              jsonb_build_object('nao_entregue_evento_id', v_evento));
  end if;

  -- SESSAO-79: "Já colocar na rota de dd/mm" — o mesmo caminhão e a mesma rota,
  -- no dia combinado, no FIM da ordem (a montagem desliga o "lugar mais perto")
  if v_colocar then
    v_marca := coalesce(current_setting('plt.rota_montagem', true), '');
    perform set_config('plt.rota_montagem', 'on', true);
    perform public.plt_fn_programar_entrega(v_card.id, p_data_combinada, v_prog.caminhao_id, v_prog.rota::int, null);
    perform set_config('plt.rota_montagem', v_marca, true);
    select greatest(
             (select max(pr.ordem) from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
               where pr.data_entrega = p_data_combinada and pr.caminhao_id = v_prog.caminhao_id
                 and pr.rota = v_prog.rota and pr.card_id <> v_card.id),
             (select max(pa.ordem) from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) pa
               where pa.data_entrega = p_data_combinada and pa.caminhao_id = v_prog.caminhao_id
                 and pa.rota = v_prog.rota and pa.removida_em is null))
      into v_fim;
    update public.plt_programacoes
       set ordem = coalesce(v_fim, 0) + 1
     where card_id = v_card.id;
  end if;
  return v_evento;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_entrega_parcial(p_card_id bigint, p_entregues bigint[], p_motivo_id bigint DEFAULT NULL::bigint, p_observacao text DEFAULT NULL::text, p_confirmar_incompleto boolean DEFAULT false, p_fabrica text DEFAULT 'manter'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario  uuid;
  v_card     public.plt_cards%rowtype;
  v_prog     public.plt_programacoes%rowtype;
  v_numero   integer;
  v_fabrica  text := lower(coalesce(nullif(btrim(p_fabrica), ''), 'manter'));
  v_motivo   text;
  v_obs      text;
  v_pedidas  bigint[];
  v_vivas    bigint[];
  v_prontas  bigint[];
  v_entregue bigint[];
  v_voltou   bigint[];
  v_ficam    bigint[];
  v_vagas    integer := 0;
  v_total    integer := 0;
  v_tem      boolean;
  v_entrega  bigint;
  v_dev      bigint;
  v_evento   bigint;
  v_marca_e  text;
  v_marca_d  text;
  v_marca_p  text;
  v_marca_c  text;
  v_tempos   integer := 0;
  v_retiradas integer := 0;
  v_avisados integer := 0;
  v_saiu_rota boolean := false;
  v_nome     text;
  r          record;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma registra entrega.' using errcode = 'insufficient_privilege';
  end if;
  select array_agg(x order by x) into v_pedidas from unnest(coalesce(p_entregues, '{}'::bigint[])) x;
  -- Lei §10: o mesmo toque repetido (a rede que volta) = uma entrega só. Vem ANTES
  -- da permissão: com "Deixar em produção" o pedido sai da rota do dia, e o
  -- entregador deixa de ser da equipe dele — o toque repetido dele não muda nada.
  if exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
               join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e on e.id = c.parcial_evento_id
              where c.id = p_card_id and c.tipo = 'pedido' and c.entrega_evento_id is null
                and e.usuario_id = v_usuario and e.registrado_em > now() - interval '10 minutes'
                and e.dados -> 'entregues' = to_jsonb(coalesce(v_pedidas, '{}'::bigint[]))) then
    return jsonb_build_object('entrega_evento_id', (select c.parcial_evento_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_card_id),
                              'repetido', true);
  end if;
  if not plt_privado.fn_pode_na_entrega('rotas.entrega.parcial', p_card_id) then
    raise exception 'Você não tem a permissão de fazer entrega parcial.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_fabrica not in ('manter', 'limpar') then
    raise exception 'Escolha o que fazer com o que ainda está na fábrica: deixar em produção ou limpar da produção.'
      using errcode = 'check_violation';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido' for update;
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  select p.numero into v_numero from public.pedidos p where p.id = v_card.pedido_id;

  -- o toque repetido da entrega que FECHOU o pedido (a parcial sem nada na fábrica
  -- ou com "Limpar") — o da que deixou o resto vivo foi conferido acima
  if v_card.entrega_evento_id is not null then
    if exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                where e.id = v_card.entrega_evento_id and e.usuario_id = v_usuario
                  and coalesce((e.dados ->> 'parcial')::boolean, false)
                  -- SESSAO-47: pelo REGISTRO (o administrador pode corrigir o dia depois)
                  and e.registrado_em > now() - interval '10 minutes') then
      return jsonb_build_object('entrega_evento_id', v_card.entrega_evento_id, 'repetido', true);
    end if;
    raise exception 'Este pedido já foi registrado como entregue.' using errcode = 'check_violation';
  end if;
  if v_card.devolucao_evento_id is not null then
    raise exception 'Este pedido está em decisão pós devolução — decida a situação das peças antes de entregar.'
      using errcode = 'check_violation';
  end if;
  if plt_privado.fn_pedido_cancelado(v_card.pedido_id) then
    raise exception 'Este pedido foi cancelado no Tiny — não se entrega.' using errcode = 'check_violation';
  end if;
  if exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) s where s.reservada_pedido_id = v_card.pedido_id and s.arquivado_em is null) then
    raise exception 'Este pedido leva peça reservada do estoque — a entrega parcial dele é com a logística (use Entregue ou Pedido devolvido).'
      using errcode = 'check_violation';
  end if;

  -- o motivo (da lista) e/ou a observação — pelo menos um dos dois
  if p_motivo_id is not null then
    select m.texto into v_motivo from public.plt_motivos m
     where m.id = p_motivo_id and m.tipo = 'entrega_parcial' and m.ativo;
    if v_motivo is null then
      raise exception 'Esse motivo não vale para entrega parcial.' using errcode = 'check_violation';
    end if;
  end if;
  v_obs := nullif(btrim(coalesce(p_observacao, '')), '');
  if v_motivo is null and v_obs is null then
    raise exception 'Diga por que a entrega foi parcial: escolha um motivo ou escreva uma observação.'
      using errcode = 'check_violation';
  end if;

  -- as peças vivas do pedido, as prontas (fim de linha, fora da devolução) e as
  -- que ainda estão na fábrica (o resto)
  select array_agg(u.id order by u.id) into v_vivas
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
   where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.arquivado_em is null;
  select array_agg(u.id order by u.id) into v_prontas
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
    join public.plt_setores s on s.id = u.setor_atual_id
   where u.id = any (coalesce(v_vivas, '{}'::bigint[])) and s.papel_no_fluxo = 'terminal' and s.codigo <> 'devolucao';
  select array_agg(x order by x) into v_entregue
    from unnest(coalesce(v_pedidas, '{}'::bigint[])) x where x = any (coalesce(v_vivas, '{}'::bigint[]));
  if v_entregue is null then
    raise exception 'Marque o que foi entregue (para nada entregue, use "Não entregue").' using errcode = 'check_violation';
  end if;
  -- desmarcada PRONTA = voltou (D-195); desmarcada NA FÁBRICA = segue a decisão (D-325)
  select array_agg(x order by x) into v_voltou
    from unnest(coalesce(v_prontas, '{}'::bigint[])) x where not (x = any (v_entregue));
  select array_agg(x order by x) into v_ficam
    from unnest(coalesce(v_vivas, '{}'::bigint[])) x
   where not (x = any (v_entregue)) and not (x = any (coalesce(v_prontas, '{}'::bigint[])));
  select count(*)::int into v_vagas
    from plt_privado.fn_vagas_pedido(v_card.pedido_id) w
   where w.card_id is null and w.reserva_card_id is null;
  v_tem := v_ficam is not null or v_vagas > 0;
  if v_voltou is null and not v_tem then
    raise exception 'Todas as peças foram marcadas como entregues — use "Entregue".' using errcode = 'check_violation';
  end if;
  if v_tem and v_fabrica = 'limpar' and not plt_privado.fn_pode('rotas.entrega.confirmar') then
    raise exception 'Você não tem a permissão de fazer entrega parcial.'
      using errcode = 'insufficient_privilege';
  end if;

  -- marcar como entregue uma peça que a plataforma ainda vê na fábrica: a
  -- plataforma pode estar atrasada — pede a confirmação, como no "Entregue" (D-156)
  if exists (select 1 from unnest(v_entregue) x where not (x = any (coalesce(v_prontas, '{}'::bigint[]))))
     and not coalesce(p_confirmar_incompleto, false) then
    raise exception 'Uma peça marcada como entregue ainda aparece em produção na fábrica (% de % peças prontas). Confirme só se ela foi mesmo entregue.',
      coalesce(array_length(v_prontas, 1), 0), coalesce(array_length(v_vivas, 1), 0)
      using errcode = 'check_violation';
  end if;

  select coalesce(sum(v.unidades), 0)::int into v_total
    from plt_privado.vw_itens_producao v where v.pedido_id = v_card.pedido_id;
  select * into v_prog from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) plt_programacoes where card_id = v_card.id;
  if v_voltou is not null then
    select s.id into v_dev from public.plt_setores s where s.codigo = 'devolucao';
    if v_dev is null then
      raise exception 'O lugar "Em decisão pós devolução" não está cadastrado — fale com o admin.' using errcode = 'no_data_found';
    end if;
  end if;

  v_marca_e := current_setting('plt.entrega_maquinaria', true);
  v_marca_d := current_setting('plt.devolucao_maquinaria', true);
  v_marca_p := current_setting('plt.parcial_maquinaria', true);
  v_marca_c := current_setting('plt.cancelados_maquinaria', true);
  perform set_config('plt.entrega_maquinaria', 'on', true);
  perform set_config('plt.devolucao_maquinaria', 'on', true);
  perform set_config('plt.parcial_maquinaria', 'on', true);

  -- (1) a entrega — do pedido, marcada PARCIAL (o Tiny não é chamado). Com algo
  -- na fábrica, leva a decisão ('fabrica'): "manter" não fecha o pedido
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (v_card.id, 'pedido_entregue', v_usuario, 'interface',
            concat_ws(' — ', 'Entrega parcial: ' || array_length(v_entregue, 1) || ' de ' || array_length(v_vivas, 1) || ' peça(s)',
                      case when v_tem and v_fabrica = 'manter' then 'o que está na fábrica segue em produção'
                           when v_tem then 'o que estava na fábrica saiu da produção' end,
                      v_motivo, v_obs),
            jsonb_build_object('fonte', 'plataforma', 'numero', v_numero, 'parcial', true,
                               'entregues', to_jsonb(v_entregue), 'voltaram', to_jsonb(coalesce(v_voltou, '{}'::bigint[])),
                               'na_fabrica', to_jsonb(coalesce(v_ficam, '{}'::bigint[])), 'vagas_pcp', v_vagas,
                               'unidades', array_length(v_vivas, 1), 'total_pedido', v_total,
                               'prontas', coalesce(array_length(v_prontas, 1), 0),
                               'motivo_id', p_motivo_id, 'motivo', v_motivo, 'observacao', v_obs,
                               'lancado_rotas', v_card.lancado_rotas_em is not null)
              || case when v_tem then jsonb_build_object('fabrica', v_fabrica) else '{}'::jsonb end
              || case when v_tem and v_fabrica = 'manter' and v_prog.card_id is not null
                      then jsonb_build_object('programacao', jsonb_build_object(
                             'data_entrega', v_prog.data_entrega, 'caminhao_id', v_prog.caminhao_id,
                             'rota', v_prog.rota))
                      else '{}'::jsonb end)
    returning id into v_entrega;

  -- (2) as peças entregues saem de toda conta — o tempo aberto fecha antes
  for r in select c.id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = any (v_entregue) order by c.id for update
  loop
    if plt_privado.fn_fechar_tempo_aberto(r.id, 'O pedido foi entregue: o tempo aberto fecha antes de a peça sair.') then
      v_tempos := v_tempos + 1;
    end if;
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
      values (r.id, 'card_arquivado', v_usuario, 'interface',
              'Pedido ' || coalesce(v_numero::text, '') || ' entregue em parte — a peça foi entregue.',
              jsonb_build_object('motivo', 'entregue', 'entrega_evento_id', v_entrega,
                                 'parcial', true, 'fonte', 'plataforma', 'numero', v_numero));
  end loop;

  -- (3) as prontas que voltaram: "Em decisão pós devolução" — a logística decide (D-129)
  if v_voltou is not null then
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
      values (v_card.id, 'pedido_devolvido', v_usuario, 'interface',
              'Voltou da entrega parcial' || coalesce(' — ' || v_motivo, '') || coalesce(' — ' || v_obs, ''),
              jsonb_build_object('fonte', 'plataforma', 'numero', v_numero, 'motivo_id', p_motivo_id,
                                 'motivo', coalesce(v_motivo, 'Entrega parcial'), 'observacao', v_obs,
                                 'entregue', true, 'entrega_evento_id', v_entrega, 'entrega_parcial', true,
                                 'pecas', to_jsonb(v_voltou)))
      returning id into v_evento;
    for r in
      select c.id, c.setor_atual_id, c.etapa_atual_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
       where c.id = any (v_voltou) order by c.id for update
    loop
      perform plt_privado.fn_fechar_tempo_aberto(r.id, 'A peça voltou da entrega: o tempo aberto fecha antes.');
      insert into public.plt_eventos
          (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, setor_destino_id, observacao, dados)
        values (r.id, 'movimentacao_setor', v_usuario, 'interface', r.setor_atual_id, r.etapa_atual_id, v_dev,
                'Voltou da entrega parcial — a peça espera a decisão da logística.',
                jsonb_build_object('motivo', 'devolucao', 'devolucao_evento_id', v_evento, 'entrega_parcial', true));
    end loop;
  end if;

  -- (4) "Limpar da produção": cada peça na fábrica sai da produção com registro (a
  -- volta guarda setor e etapa); as vagas saem do PCP pela projeção (D-327)
  if v_tem and v_fabrica = 'limpar' then
    perform set_config('plt.cancelados_maquinaria', 'on', true);
    for r in select c.id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = any (coalesce(v_ficam, '{}'::bigint[])) order by c.id
    loop
      perform plt_privado.fn_parcial_retirar_peca(r.id, v_usuario, v_entrega, v_numero, v_card.id, v_entrega, 'entrega_parcial');
      v_retiradas := v_retiradas + 1;
    end loop;
    perform set_config('plt.cancelados_maquinaria', coalesce(v_marca_c, ''), true);
  end if;

  -- (5) "Deixar em produção": o pedido sai da rota do dia e volta para "Programar"
  -- (como no "Não entregue") — o resto será programado quando ficar pronto
  if v_tem and v_fabrica = 'manter' and v_prog.card_id is not null then
    delete from public.plt_programacoes where card_id = v_card.id;
    v_saiu_rota := true;
  end if;

  perform set_config('plt.entrega_maquinaria', coalesce(v_marca_e, ''), true);
  perform set_config('plt.devolucao_maquinaria', coalesce(v_marca_d, ''), true);
  perform set_config('plt.parcial_maquinaria', coalesce(v_marca_p, ''), true);

  select u.nome into v_nome from public.plt_usuarios u where u.id = v_usuario;
  if v_voltou is not null then
    v_avisados := plt_privado.fn_avisar_logistica(
      v_evento, v_card.id, 'devolucao_decidir',
      'Pedido ' || coalesce(v_numero::text, '') || ' entregue em parte — decidir a situação',
      v_nome || ' entregou o pedido ' || coalesce(v_numero::text, '') || ' em parte (' || array_length(v_entregue, 1) || ' de '
        || array_length(v_vivas, 1) || ')' || coalesce(' — ' || v_motivo, '') || '. '
        || array_length(v_voltou, 1) || ' peça(s) voltaram e esperam a decisão em Estoque → Em decisão pós devolução.',
      v_usuario);
  end if;
  if v_tem and v_fabrica = 'limpar' then
    perform plt_privado.fn_avisar_publico(
      'entrega_parcial_retirada', 'pcp', v_entrega, v_card.id,
      'Pedido ' || coalesce(v_numero::text, '') || ' entregue em parte',
      'Pedido ' || coalesce(v_numero::text, '') || ' entregue em parte — '
        || case when v_retiradas = 1 then '1 peça retirada da produção' else v_retiradas || ' peças retiradas da produção' end
        || case when v_vagas = 0 then '' when v_vagas = 1 then ' e 1 produto tirado do PCP' else ' e ' || v_vagas || ' produtos tirados do PCP' end
        || ' por ' || coalesce(v_nome, 'alguém') || '. Dá para voltar atrás em PCP → Entregas parciais.');
  end if;
  if v_tem then
    perform plt_privado.fn_avisar('pcp');
  end if;

  return jsonb_build_object('entrega_evento_id', v_entrega, 'devolucao_evento_id', v_evento,
                            'entregues', array_length(v_entregue, 1),
                            'voltaram', coalesce(array_length(v_voltou, 1), 0),
                            'na_fabrica', coalesce(array_length(v_ficam, 1), 0), 'vagas', v_vagas,
                            'fabrica', case when v_tem then v_fabrica end, 'retiradas', v_retiradas,
                            'saiu_da_rota', v_saiu_rota,
                            'tempos_fechados', v_tempos, 'avisados', v_avisados);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_entrega_parcial_revogar(p_card_id bigint, p_chave text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_card    public.plt_cards%rowtype;
  v_prog    public.plt_programacoes%rowtype;
  v_e       jsonb;
  v_antes   text;
  v_depois  text;
  v_ev      bigint;
  v_fecha   boolean := false;
  v_reabre  boolean := false;
  v_n       integer := 0;
  v_vagas   integer := 0;
  v_voltaram integer := 0;
  v_viraram integer := 0;
  v_ficam   jsonb;
  v_nome    text;
  v_m_e     text;
  v_m_p     text;
  v_m_c     text;
  v_res     text;
  r         record;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('rotas.entrega.parcial_revogar') then
    raise exception 'Você não tem a permissão de revogar entrega parcial.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido' for update;
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  -- um toque, um efeito (Lei §10): a mesma chave devolve o que já foi feito
  if nullif(btrim(coalesce(p_chave, '')), '') is not null then
    select e.id into v_ev from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
     where e.card_id = v_card.id and e.tipo = 'entrega_parcial_decisao_revogada' and e.dados ->> 'chave' = p_chave
     limit 1;
    if v_ev is not null then
      return jsonb_build_object('feito', false, 'repetido', true, 'evento_id', v_ev, 'decisao', v_card.parcial_decisao);
    end if;
  end if;
  v_e := plt_privado.fn_parcial_estado(v_card.id);
  if v_e is null then
    raise exception 'Este pedido não tem entrega parcial.' using errcode = 'no_data_found';
  end if;
  if not coalesce((v_e ->> 'pode_revogar')::boolean, false) then
    raise exception 'Não dá para revogar: %', v_e ->> 'porque_nao' using errcode = 'check_violation';
  end if;
  v_antes := v_card.parcial_decisao;
  v_depois := case v_antes when 'manter' then 'limpar' else 'manter' end;
  v_vagas := coalesce((v_e ->> 'vagas')::int, 0);
  select u.nome into v_nome from public.plt_usuarios u where u.id = v_usuario;
  select * into v_prog from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) plt_programacoes where card_id = v_card.id;

  v_m_e := current_setting('plt.entrega_maquinaria', true);
  v_m_p := current_setting('plt.parcial_maquinaria', true);
  v_m_c := current_setting('plt.cancelados_maquinaria', true);
  perform set_config('plt.parcial_maquinaria', 'on', true);
  perform set_config('plt.entrega_maquinaria', 'on', true);
  perform set_config('plt.cancelados_maquinaria', 'on', true);

  if v_depois = 'limpar' then
    -- "Revogar e remover da linha de produção": o Limpar de agora — as peças na
    -- fábrica saem; as prontas e as da rota ficam (D-327); o que ficou no PCP sai
    v_ficam := v_e -> 'prontas';
    -- nada mais vivo depois de tirar as da fábrica: o pedido fecha pela própria
    -- entrega parcial (e a programação dele, se houver, sai junto)
    v_fecha := coalesce((v_e ->> 'n_prontas')::int, 0) = 0;
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
      values (v_card.id, 'entrega_parcial_decisao_revogada', v_usuario, 'interface',
              format('Revogou "deixar em produção": %s saíram da produção%s.',
                     case when (v_e ->> 'n_producao')::int = 1 then '1 peça' else (v_e ->> 'n_producao') || ' peças' end,
                     case when v_vagas = 0 then '' when v_vagas = 1 then ' e 1 produto saiu do PCP'
                          else ' e ' || v_vagas || ' produtos saíram do PCP' end),
              jsonb_build_object('antes', v_antes, 'depois', v_depois, 'chave', nullif(btrim(coalesce(p_chave, '')), ''),
                                 'entrega_evento_id', v_card.parcial_evento_id, 'fecha', v_fecha,
                                 'pecas', (select coalesce(jsonb_agg(x -> 'id'), '[]'::jsonb) from jsonb_array_elements(v_e -> 'na_producao') x),
                                 'ficam', v_ficam, 'vagas', v_vagas,
                                 'programacao_anterior', case when v_fecha and v_prog.card_id is not null
                                   then jsonb_build_object('data_entrega', v_prog.data_entrega,
                                                           'caminhao_id', v_prog.caminhao_id, 'rota', v_prog.rota) end))
      returning id into v_ev;
    for r in select (x ->> 'id')::bigint as id from jsonb_array_elements(v_e -> 'na_producao') x
    loop
      perform plt_privado.fn_parcial_retirar_peca(r.id, v_usuario, v_ev, (v_e ->> 'numero')::int, v_card.id,
                                                  v_card.parcial_evento_id, 'revogar');
      v_n := v_n + 1;
    end loop;
    if v_fecha and v_prog.card_id is not null then
      delete from public.plt_programacoes where card_id = v_card.id;
    end if;
  else
    -- "Revogar e voltar tudo para a produção": cada peça volta a ser a mesma peça,
    -- no mesmo setor e na mesma etapa (ou na primeira ativa); as vagas reabrem no PCP
    v_reabre := v_card.entrega_evento_id is not null and v_card.entrega_evento_id = v_card.parcial_evento_id;
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
      values (v_card.id, 'entrega_parcial_decisao_revogada', v_usuario, 'interface',
              format('Revogou "limpar da produção": %s de volta para a produção%s.',
                     case when (v_e ->> 'n_retiradas')::int = 1 then '1 peça' else (v_e ->> 'n_retiradas') || ' peças' end,
                     case when v_vagas = 0 then '' when v_vagas = 1 then ' e 1 produto de volta ao PCP'
                          else ' e ' || v_vagas || ' produtos de volta ao PCP' end),
              jsonb_build_object('antes', v_antes, 'depois', v_depois, 'chave', nullif(btrim(coalesce(p_chave, '')), ''),
                                 'entrega_evento_id', v_card.parcial_evento_id, 'reabre', v_reabre,
                                 'pecas', v_e -> 'retiradas', 'vagas', v_vagas,
                                 'programacao_anterior', case when v_reabre and v_prog.card_id is not null
                                   then jsonb_build_object('data_entrega', v_prog.data_entrega,
                                                           'caminhao_id', v_prog.caminhao_id, 'rota', v_prog.rota) end))
      returning id into v_ev;
    for r in select (x ->> 'id')::bigint as id, x as destino from jsonb_array_elements(v_e -> 'retiradas') x
    loop
      v_res := plt_privado.fn_parcial_voltar_peca(r.id, v_usuario, v_ev, (v_e ->> 'numero')::int, v_card.id, r.destino);
      if v_res = 'voltou' then
        v_voltaram := v_voltaram + 1;
      elsif v_res = 'vaga' then
        v_viraram := v_viraram + 1;
      end if;
    end loop;
    -- o pedido que a entrega parcial tinha fechado volta a ser programável: a parada
    -- antiga (o dia da entrega parcial) sai da programação, guardada no fato
    if v_reabre and v_prog.card_id is not null then
      delete from public.plt_programacoes where card_id = v_card.id;
    end if;
  end if;

  perform set_config('plt.parcial_maquinaria', coalesce(v_m_p, ''), true);
  perform set_config('plt.entrega_maquinaria', coalesce(v_m_e, ''), true);
  perform set_config('plt.cancelados_maquinaria', coalesce(v_m_c, ''), true);

  perform plt_privado.fn_avisar_publico(
    'entrega_parcial_revogada', 'pcp', v_ev, v_card.id,
    'Pedido ' || (v_e ->> 'numero') || ': decisão da entrega parcial revogada',
    coalesce(v_nome, 'Alguém') || ' revogou a decisão da entrega parcial do pedido ' || (v_e ->> 'numero') || ' — '
      || case when v_depois = 'limpar'
              then case when v_n = 1 then '1 peça saiu da produção' else v_n || ' peças saíram da produção' end
                   || case when v_vagas = 0 then '' when v_vagas = 1 then ' e 1 produto saiu do PCP'
                           else ' e ' || v_vagas || ' produtos saíram do PCP' end
              else case when v_voltaram = 1 then '1 peça voltou para a produção' else v_voltaram || ' peças voltaram para a produção' end
                   || case when v_vagas + v_viraram = 0 then ''
                           when v_vagas + v_viraram = 1 then ' e 1 produto voltou ao PCP'
                           else ' e ' || (v_vagas + v_viraram) || ' produtos voltaram ao PCP' end end || '.');
  perform plt_privado.fn_avisar('pcp');

  return jsonb_build_object('feito', true, 'evento_id', v_ev, 'antes', v_antes, 'decisao', v_depois,
                            'retiradas', v_n, 'voltaram', v_voltaram, 'viraram_vaga', v_viraram,
                            'vagas', v_vagas, 'fechou', v_fecha, 'reabriu', v_reabre,
                            'ficaram', coalesce(jsonb_array_length(v_ficam), 0));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_equipe_definir(p_data date, p_caminhao_id bigint, p_usuarios uuid[], p_rota integer DEFAULT 1)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_quem uuid;
  v_rota integer := coalesce(p_rota, 1);
  v_n    integer;
begin
  v_quem := plt_privado.fn_usuario_atual();
  if v_quem is null or not plt_privado.fn_pode('rotas.rota.equipe') then
    raise exception 'Você não tem a permissão de escolher a equipe do caminhão.' using errcode = 'insufficient_privilege';
  end if;
  if p_data is null or p_caminhao_id is null then
    raise exception 'Escolha o dia e o caminhão.' using errcode = 'check_violation';
  end if;
  if v_rota < 1 or v_rota > 20 then
    raise exception 'A rota vai de 1 a 20 no mesmo dia e caminhão.' using errcode = 'check_violation';
  end if;
  if coalesce(array_length(p_usuarios, 1), 0) > 10 then
    raise exception 'No máximo 10 pessoas por rota.' using errcode = 'check_violation';
  end if;
  if exists (select 1 from unnest(coalesce(p_usuarios, '{}'::uuid[])) x
              where not exists (select 1 from public.plt_usuarios u where u.id = x and u.ativo)) then
    raise exception 'Alguém escolhido não está ativo na plataforma.' using errcode = 'check_violation';
  end if;
  -- SESSAO-38 (D-158): só ENTREGADOR entra na equipe; quem já estava nela e não
  -- é entregador pode ficar (e sair), mas ninguém novo de fora entra.
  if exists (select 1 from unnest(coalesce(p_usuarios, '{}'::uuid[])) x
              where not plt_privado.fn_usuario_pode(x, 'rotas.entregas_do_dia.ver_minhas')
                and not exists (select 1 from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq
                                 where eq.data_entrega = p_data and eq.caminhao_id = p_caminhao_id
                                   and eq.rota = v_rota and eq.usuario_id = x)) then
    raise exception 'Só entregador entra na equipe da rota — cadastre a pessoa como "Entregador" em Configurações → Gestão da equipe.'
      using errcode = 'check_violation';
  end if;
  delete from public.plt_programacao_equipes
   where data_entrega = p_data and caminhao_id = p_caminhao_id and rota = v_rota
     and not (usuario_id = any (coalesce(p_usuarios, '{}'::uuid[])));
  insert into public.plt_programacao_equipes (data_entrega, caminhao_id, rota, usuario_id, definido_por)
    select p_data, p_caminhao_id, v_rota, x, v_quem from unnest(coalesce(p_usuarios, '{}'::uuid[])) x
  on conflict do nothing;
  select count(*)::int into v_n from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) plt_programacao_equipes
   where data_entrega = p_data and caminhao_id = p_caminhao_id and rota = v_rota;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_quem, 'equipe_caminhao_definida',
            jsonb_build_object('data', p_data, 'caminhao_id', p_caminhao_id, 'rota', v_rota,
                               'usuarios', to_jsonb(coalesce(p_usuarios, '{}'::uuid[]))));
  return v_n;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_baixar_personalizada(p_card_id bigint, p_observacao text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_card    public.plt_cards%rowtype;
  v_evento  bigint;
  v_marca   text;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('logistica.estoque.movimentar') then
    raise exception 'Você não tem a permissão de movimentar o estoque.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_card_id for update;
  if not found or v_card.tipo <> 'unidade' or v_card.pedido_id is not null or v_card.arquivado_em is not null
     or v_card.produto_tiny_id is not null
     or not exists (select 1 from public.plt_setores s where s.id = v_card.setor_atual_id and s.codigo = 'estoque')
     or exists (select 1 from public.plt_etapas e where e.id = v_card.etapa_atual_id and e.eh_danificado) then
    raise exception 'Esta peça não é uma peça livre do ESTOQUE fora do catálogo (personalizada) — a do catálogo sai pela baixa do produto; a danificada, pelos Danificados.'
      using errcode = 'check_violation';
  end if;
  if nullif(btrim(p_observacao), '') is null then
    raise exception 'Diga o motivo da baixa.' using errcode = 'check_violation';
  end if;
  v_marca := current_setting('plt.estoque_maquinaria', true);
  perform set_config('plt.estoque_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (v_card.id, 'card_arquivado', v_usuario, 'interface', v_card.setor_atual_id,
            btrim(p_observacao), jsonb_build_object('motivo', 'baixa_manual', 'fora_do_catalogo', true,
                                                   'personalizada', plt_privado.fn_eh_personalizado(v_card.item_descricao)))
    returning id into v_evento;
  perform set_config('plt.estoque_maquinaria', coalesce(v_marca, ''), true);
  return v_evento;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_definir_cobertura(p_semanas integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_antes   integer;
  v_recalc  integer;
begin
  -- SESSAO-76: muda o cadastro e os números do estoque real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('logistica.estoque.cobertura') then
    raise exception 'Você não tem a permissão de definir a cobertura.' using errcode = 'insufficient_privilege';
  end if;
  if p_semanas is null or p_semanas < 1 or p_semanas > 8 then
    raise exception 'A cobertura precisa ser de 1 a 8 semanas.' using errcode = 'check_violation';
  end if;
  v_antes := plt_privado.fn_estoque_cobertura();
  update public.plt_setores set cobertura_semanas = p_semanas where codigo = 'estoque';
  if not found then
    raise exception 'O ESTOQUE não está cadastrado — fale com o admin.' using errcode = 'no_data_found';
  end if;
  v_recalc := plt_privado.fn_recalcular_minimos();
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'estoque_cobertura_alterada',
            jsonb_build_object('antes', v_antes, 'depois', p_semanas, 'minimos_recalculados', v_recalc));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_definir_corte(p_quantidade integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_antes   integer;
  v_recalc  integer;
begin
  -- SESSAO-76: muda o cadastro e os números do estoque real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('configuracoes.estoque.gerir') then
    raise exception 'Você não tem a permissão de configurar o estoque.' using errcode = 'insufficient_privilege';
  end if;
  if p_quantidade is null or p_quantidade < 1 or p_quantidade > 100000 then
    raise exception 'O corte precisa ser um número de 1 a 100000.' using errcode = 'check_violation';
  end if;
  v_antes := plt_privado.fn_estoque_corte();
  update public.plt_setores set corte_pedido_grande = p_quantidade where codigo = 'estoque';
  if not found then
    raise exception 'O ESTOQUE não está cadastrado — fale com o admin.' using errcode = 'no_data_found';
  end if;
  v_recalc := plt_privado.fn_recalcular_minimos();
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'estoque_corte_alterado',
            jsonb_build_object('antes', v_antes, 'depois', p_quantidade, 'minimos_recalculados', v_recalc));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_definir_imagem(p_produto_tiny_id bigint, p_caminho text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_codigo  text;
begin
  -- SESSAO-76: muda o cadastro e os números do estoque real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma troca a foto.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('logistica.estoque.imagem') then
    raise exception 'Você não tem a permissão de trocar a foto do produto.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_caminho is not null
     and (length(p_caminho) > 300 or p_caminho !~ '^produtos/[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$') then
    raise exception 'Caminho de foto inválido.' using errcode = 'check_violation';
  end if;

  -- D-82: foto posta pela câmera deixa de ser "do Tiny" — o Tiny não a troca.
  update public.produtos set imagem_caminho = p_caminho, imagem_tiny = null
   where tiny_id = p_produto_tiny_id
  returning codigo into v_codigo;
  if not found then
    raise exception 'Produto não encontrado no catálogo.' using errcode = 'no_data_found';
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'estoque_foto_definida',
            jsonb_build_object('produto_tiny_id', p_produto_tiny_id, 'sku', v_codigo,
                               'caminho', p_caminho));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_definir_minimo(p_produto_tiny_id bigint, p_minimo numeric)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_antes   numeric;
  v_codigo  text;
begin
  -- SESSAO-76: muda o cadastro e os números do estoque real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma altera o mínimo.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('logistica.estoque.minimos') then
    raise exception 'Você não tem a permissão de definir os mínimos.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_minimo is null then
    raise exception 'Para o mínimo voltar a acompanhar a sugestão, use "voltar ao automático".'
      using errcode = 'check_violation';
  end if;
  if p_minimo < 0 or p_minimo > 100000 then
    raise exception 'O mínimo precisa ser um número de 0 a 100000.' using errcode = 'check_violation';
  end if;

  select pr.minimo_plataforma, pr.codigo
    into v_antes, v_codigo
    from public.produtos pr where pr.tiny_id = p_produto_tiny_id;
  if not found then
    raise exception 'Produto não encontrado no catálogo.' using errcode = 'no_data_found';
  end if;

  update public.produtos
     set minimo_plataforma = p_minimo, minimo_travado = true
   where tiny_id = p_produto_tiny_id;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'estoque_minimo_alterado',
            jsonb_build_object('produto_tiny_id', p_produto_tiny_id, 'sku', v_codigo,
                               'antes', v_antes, 'depois', p_minimo, 'travado', true));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_definir_top_x(p_top_x integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_antes   integer;
  v_recalc  integer;
begin
  -- SESSAO-76: muda o cadastro e os números do estoque real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('logistica.estoque.minimos') then
    raise exception 'Você não tem a permissão de definir os mínimos.' using errcode = 'insufficient_privilege';
  end if;
  if p_top_x is null or p_top_x < 1 or p_top_x > 50 then
    raise exception 'O Top X precisa ser um número de 1 a 50.' using errcode = 'check_violation';
  end if;
  v_antes := plt_privado.fn_estoque_top_x();
  update public.plt_setores set top_x = p_top_x where codigo = 'estoque';
  if not found then
    raise exception 'O ESTOQUE não está cadastrado — fale com o admin.' using errcode = 'no_data_found';
  end if;
  v_recalc := plt_privado.fn_recalcular_minimos();
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'estoque_top_x_alterado',
            jsonb_build_object('antes', v_antes, 'depois', p_top_x, 'minimos_recalculados', v_recalc));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_lancar_reposicao(p_produto_tiny_id bigint, p_quantidade integer, p_chave uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_pcp     bigint;
  v_produto record;
  v_card_id bigint;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('logistica.estoque.repor') then
    raise exception 'Você não tem a permissão de lançar reposição.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_quantidade is null or p_quantidade < 1 or p_quantidade > 500 then
    raise exception 'A quantidade precisa ser de 1 a 500.' using errcode = 'check_violation';
  end if;

  -- SESSAO-40 (D-186): o mesmo toque (clique duplo, rede que volta) devolve o
  -- card já criado — a chave do gesto (Lei §10), como no card avulso.
  if p_chave is not null then
    select c.id into v_card_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.chave_criacao = p_chave;
    if found then
      return v_card_id;
    end if;
  end if;

  select pr.tiny_id, pr.codigo, pr.descricao into v_produto
    from public.produtos pr
   where pr.tiny_id = p_produto_tiny_id and pr.situacao = 'A'
     and pr.tipo_estoque_efetivo = 'movel';
  if not found then
    raise exception 'Móvel não encontrado no catálogo (insumo e peça seguem o número do Tiny).' using errcode = 'no_data_found';
  end if;

  -- SESSAO-40 (D-186): com a chave do gesto (a tela nova), a logística lança
  -- QUALQUER móvel a QUALQUER momento — mesmo no mínimo, fora do Top X, com a
  -- automática ligada e com outra reposição dele esperando no PCP (nasce outra,
  -- ao lado). Sem a chave (o site de antes), a regra de antes: uma aberta por produto.
  if p_chave is null and exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) rc
              where rc.tipo = 'reposicao' and rc.produto_tiny_id = p_produto_tiny_id
                and rc.arquivado_em is null and rc.liberado_completo_em is null) then
    raise exception 'Este produto já tem uma reposição aberta no PCP.' using errcode = 'unique_violation';
  end if;

  select s.id into v_pcp from public.plt_setores s
   where s.papel_no_fluxo = 'entrada' and s.ativo
   order by s.id limit 1;
  if v_pcp is null then
    raise exception 'O PCP não está cadastrado — fale com o admin.' using errcode = 'no_data_found';
  end if;

  begin
    insert into public.plt_cards
        (tipo, produto_tiny_id, item_codigo, item_descricao, total_unidades, setor_atual_id, chave_criacao)
      values
        ('reposicao', v_produto.tiny_id, v_produto.codigo, v_produto.descricao, p_quantidade, v_pcp, p_chave)
      returning id into v_card_id;
  exception when unique_violation then
    -- dois toques ao mesmo tempo com a mesma chave: o segundo devolve o primeiro
    if p_chave is not null then
      select c.id into v_card_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.chave_criacao = p_chave;
      if found then
        return v_card_id;
      end if;
    end if;
    raise exception 'Este produto já tem uma reposição aberta no PCP.' using errcode = 'unique_violation';
  end;

  insert into public.plt_eventos (card_id, tipo, origem, usuario_id, setor_destino_id, dados)
    values (v_card_id, 'card_criado', 'interface', v_usuario, v_pcp,
            jsonb_build_object('motivo', 'reposicao_manual',
                               'produto_tiny_id', v_produto.tiny_id,
                               'sku', v_produto.codigo,
                               'quantidade', p_quantidade,
                               -- SESSAO-40: o número de quando lançou (a trilha conta o porquê)
                               'em_estoque', (select n.livres from public.plt_estoque_numeros n
                                               where n.produto_tiny_id = v_produto.tiny_id)));

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'estoque_reposicao_lancada',
            jsonb_build_object('produto_tiny_id', v_produto.tiny_id, 'sku', v_produto.codigo,
                               'quantidade', p_quantidade, 'card_id', v_card_id));
  return v_card_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_minimo_automatico(p_produto_tiny_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario  uuid;
  v_antes    numeric;
  v_codigo   text;
  v_sugestao integer;
begin
  -- SESSAO-76: muda o cadastro e os números do estoque real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('logistica.estoque.minimos') then
    raise exception 'Você não tem a permissão de definir os mínimos.'
      using errcode = 'insufficient_privilege';
  end if;

  select pr.minimo_plataforma, pr.codigo
    into v_antes, v_codigo
    from public.produtos pr where pr.tiny_id = p_produto_tiny_id;
  if not found then
    raise exception 'Produto não encontrado no catálogo.' using errcode = 'no_data_found';
  end if;

  select s.sugestao into v_sugestao
    from plt_privado.fn_sugestoes_minimo(null) s where s.tiny_id = p_produto_tiny_id;

  update public.produtos
     set minimo_travado    = false,
         minimo_plataforma = coalesce(v_sugestao::numeric, minimo_plataforma)
   where tiny_id = p_produto_tiny_id;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'estoque_minimo_automatico',
            jsonb_build_object('produto_tiny_id', p_produto_tiny_id, 'sku', v_codigo,
                               'antes', v_antes, 'depois', v_sugestao));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estoque_movimentar(p_produto_tiny_id bigint, p_operacao text, p_quantidade integer, p_observacao text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario    uuid;
  v_produto    public.produtos%rowtype;
  v_estoque    bigint;
  v_atual      integer;
  v_reservadas integer;
  v_delta      integer;
  v_motivo     text;
  v_obs        text;
  v_dados      jsonb;
begin
  -- SESSAO-76: muda o cadastro e os números do estoque real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma movimenta o estoque.'
      using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('logistica.estoque.movimentar') then
    raise exception 'Você não tem a permissão de movimentar o estoque.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_operacao is null or p_operacao not in ('entrada', 'baixa', 'contagem') then
    raise exception 'Escolha entrada, baixa ou contagem.' using errcode = 'check_violation';
  end if;
  -- O CASE vai entre parênteses: no IF do plpgsql, o primeiro THEN solto
  -- fecha a condição (E-61).
  if p_quantidade is null or p_quantidade > 500
     or p_quantidade < (case when p_operacao = 'contagem' then 0 else 1 end) then
    raise exception 'A quantidade precisa ser um número inteiro de % a 500.',
      case when p_operacao = 'contagem' then 0 else 1 end
      using errcode = 'check_violation';
  end if;

  select * into v_produto from public.produtos where tiny_id = p_produto_tiny_id;
  if not found then
    raise exception 'Produto não encontrado no catálogo.' using errcode = 'no_data_found';
  end if;
  if coalesce(v_produto.situacao, '') <> 'A' then
    raise exception 'Este produto está inativo no Tiny — não entra no estoque.'
      using errcode = 'check_violation';
  end if;
  if coalesce(v_produto.tipo_estoque_efetivo, '') <> 'movel' then
    raise exception 'A contagem daqui é de móvel — matéria-prima, insumo e peça seguem pelo Tiny.'
      using errcode = 'check_violation';
  end if;
  if plt_privado.fn_eh_personalizado(v_produto.descricao) then
    raise exception 'Produto personalizado não entra no estoque por aqui.'
      using errcode = 'check_violation';
  end if;

  select s.id into v_estoque from public.plt_setores s where s.codigo = 'estoque' and s.ativo;
  if v_estoque is null then
    raise exception 'O ESTOQUE não está cadastrado — fale com o admin.' using errcode = 'no_data_found';
  end if;

  -- Uma movimentação por vez em cada produto (duas baixas ao mesmo tempo não
  -- pegam a mesma peça; a reserva da venda espera a vez).
  perform pg_advisory_xact_lock(hashtextextended('plt_estoque_produto:' || p_produto_tiny_id, 0));

  select x.livres, x.reservadas into v_atual, v_reservadas
    from plt_privado.fn_estoque_pecas(p_produto_tiny_id) x;

  if p_operacao = 'contagem' and p_quantidade < v_reservadas then
    raise exception 'Há % peça(s) deste produto reservada(s) para pedidos no galpão — a contagem não pode ser menor. Se alguma já saiu, o pedido resolve.', v_reservadas
      using errcode = 'check_violation';
  end if;

  v_delta := case p_operacao
               when 'entrada' then p_quantidade
               when 'baixa'   then -p_quantidade
               else p_quantidade - v_reservadas - v_atual
             end;
  v_motivo := case p_operacao
                when 'entrada' then 'entrada_manual'
                when 'baixa'   then 'baixa_manual'
                else 'contagem'
              end;
  v_obs := nullif(btrim(coalesce(p_observacao, '')), '');

  if v_delta < 0 and -v_delta > v_atual then
    raise exception 'Só há % deste produto no estoque — não dá para dar baixa em %.', v_atual, -v_delta
      using errcode = 'check_violation';
  end if;

  v_dados := jsonb_strip_nulls(jsonb_build_object(
    'motivo',          v_motivo,
    'produto_tiny_id', p_produto_tiny_id,
    'sku',             v_produto.codigo,
    'quantidade',      abs(v_delta),
    'antes',           v_atual,
    'depois',          v_atual + v_delta,
    'reservadas',      nullif(v_reservadas, 0),
    'contado',         case when p_operacao = 'contagem' then p_quantidade end));

  if v_delta = 0 then
    -- Contagem conferida e igual: nada muda no estoque, fica o registro (D-40).
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_usuario, 'estoque_contagem_conferida', v_dados);
    -- D-77: a contagem conferida também põe o Tiny igual à plataforma.
    perform plt_privado.fn_tiny_estoque_enfileirar(p_produto_tiny_id, true, 'contagem_conferida');
    return v_atual;
  end if;

  if v_delta > 0 then
    perform plt_privado.fn_estoque_criar_pecas(p_produto_tiny_id, v_delta, v_usuario,
                                               'interface', v_obs, v_dados);
  else
    perform plt_privado.fn_estoque_baixar_pecas(p_produto_tiny_id, -v_delta, v_usuario,
                                                'interface', v_obs, v_dados);
  end if;

  return v_atual + v_delta;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_estornar_evento(p_evento_id bigint, p_observacao text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_card_id bigint;
  v_novo_id bigint;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma estorna.' using errcode = 'insufficient_privilege';
  end if;

  select e.card_id into v_card_id from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e where e.id = p_evento_id;
  if v_card_id is null then
    raise exception 'Evento % não existe.', p_evento_id using errcode = 'no_data_found';
  end if;

  insert into public.plt_eventos
      (card_id, tipo, usuario_id, origem, evento_referencia_id, observacao)
    values
      (v_card_id, 'estorno', v_usuario, 'interface', p_evento_id, nullif(btrim(p_observacao), ''))
    returning id into v_novo_id;

  return v_novo_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_etiqueta_arquivar(p_id bigint, p_arquivar boolean DEFAULT true)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_nome text;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.etiquetas.gerir') then
    raise exception 'Você não tem a permissão de editar e apagar etiquetas.' using errcode = 'insufficient_privilege';
  end if;
  select nome into v_nome from public.plt_etiquetas where id = p_id;
  if v_nome is null then
    raise exception 'Etiqueta não encontrada.' using errcode = 'no_data_found';
  end if;
  if not p_arquivar and exists (select 1 from public.plt_etiquetas
                                 where lower(btrim(nome)) = lower(btrim(v_nome)) and arquivada_em is null and id <> p_id) then
    raise exception 'Já existe outra etiqueta "%" ativa.', v_nome using errcode = 'unique_violation';
  end if;
  update public.plt_etiquetas
     set arquivada_em = case when p_arquivar then coalesce(arquivada_em, now()) end, atualizada_em = now()
   where id = p_id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, case when p_arquivar then 'etiqueta_arquivada' else 'etiqueta_reativada' end,
          jsonb_build_object('etiqueta_id', p_id, 'etiqueta', v_nome));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_etiqueta_excluir(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_nome text;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.etiquetas.gerir') then
    raise exception 'Você não tem a permissão de editar e apagar etiquetas.' using errcode = 'insufficient_privilege';
  end if;
  select nome into v_nome from public.plt_etiquetas where id = p_id;
  if v_nome is null then
    raise exception 'Etiqueta não encontrada.' using errcode = 'no_data_found';
  end if;
  if exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) plt_eventos
              where tipo in ('etiqueta_adicionada', 'etiqueta_removida') and dados ->> 'etiqueta_id' = p_id::text)
     or exists (select 1 from public.plt_automacoes a
                 where a.gatilho_config ->> 'etiqueta_id' = p_id::text
                    -- em qualquer nível (os caminhos do "Se… senão" também)
                    or jsonb_path_exists(a.passos, '$.**.etiqueta_id ? (@ == $n || @ == $t)',
                                         jsonb_build_object('n', p_id, 't', p_id::text))
                    or jsonb_path_exists(a.passos, '$.**.etiquetas[*] ? (@ == $n || @ == $t)',
                                         jsonb_build_object('n', p_id, 't', p_id::text))) then
    raise exception 'A etiqueta "%" já foi usada — arquive em vez de excluir (a história fica).', v_nome
      using errcode = 'foreign_key_violation';
  end if;
  delete from public.plt_etiquetas where id = p_id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'etiqueta_excluida', jsonb_build_object('etiqueta_id', p_id, 'etiqueta', v_nome));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_etiqueta_salvar(p_id bigint, p_nome text, p_cor text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_id   bigint;
  v_igual public.plt_etiquetas%rowtype;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null then
    raise exception 'Entre na plataforma para cadastrar etiquetas.' using errcode = 'insufficient_privilege';
  end if;
  if p_id is null and not plt_privado.fn_pode('configuracoes.etiquetas.criar') then
    raise exception 'Você não tem a permissão de criar etiqueta.' using errcode = 'insufficient_privilege';
  end if;
  if p_id is not null and not plt_privado.fn_pode('configuracoes.etiquetas.gerir') then
    raise exception 'Você não tem a permissão de criar etiqueta.' using errcode = 'insufficient_privilege';
  end if;
  if char_length(btrim(coalesce(p_nome, ''))) = 0 then
    raise exception 'Diga o nome da etiqueta.' using errcode = 'check_violation';
  end if;
  select * into v_igual from public.plt_etiquetas e
   where plt_privado.fn_nome_comparavel(e.nome) = plt_privado.fn_nome_comparavel(p_nome)
     and e.id is distinct from p_id
   limit 1;
  if found then
    raise exception 'Já existe a etiqueta "%"%.', v_igual.nome,
      case when v_igual.arquivada_em is not null then ' (arquivada — reative em Utilitários)' else '' end
      using errcode = 'unique_violation';
  end if;
  if p_id is null then
    insert into public.plt_etiquetas (nome, cor, criada_por) values (btrim(p_nome), p_cor, v_eu)
    returning id into v_id;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'etiqueta_criada', jsonb_build_object('etiqueta_id', v_id, 'etiqueta', btrim(p_nome), 'cor', p_cor));
  else
    update public.plt_etiquetas set nome = btrim(p_nome), cor = p_cor, atualizada_em = now()
     where id = p_id returning id into v_id;
    if v_id is null then
      raise exception 'Etiqueta não encontrada.' using errcode = 'no_data_found';
    end if;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'etiqueta_editada', jsonb_build_object('etiqueta_id', v_id, 'etiqueta', btrim(p_nome), 'cor', p_cor));
  end if;
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_excluir_usuario(p_usuario_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_autor    uuid;
  v_alvo     public.plt_usuarios%rowtype;
  v_auth     uuid;
  v_card     record;
begin
  -- SESSAO-76: mexe no cadastro de uma pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_autor := plt_privado.fn_usuario_atual();
  if v_autor is null or not plt_privado.fn_pode('configuracoes.equipe.excluir') then
    raise exception 'Você não tem a permissão de excluir.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_alvo from public.plt_usuarios where id = p_usuario_id;
  if not found then
    raise exception 'Usuário não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_alvo.id <> v_autor and not plt_privado.fn_eh_do_meu_time(v_alvo.id) then
    raise exception 'Você só exclui quem está abaixo do seu nível.' using errcode = 'insufficient_privilege';
  end if;
  if v_alvo.id = v_autor then
    raise exception 'Você não pode excluir a si mesmo — peça a outro admin.'
      using errcode = 'check_violation';
  end if;

  -- Regra crítica 5 / D-40: eventos, trilha e metas são história imutável. Quem
  -- já aparece neles não pode sumir — o caminho é ARQUIVAR.
  if exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e where e.usuario_id = v_alvo.id)
     or exists (select 1 from (select * from public.plt_logs_atividade where (plt_logs_atividade.espiao is null or plt_logs_atividade.espiao = plt_privado.fn_espiao_atual())) l where l.usuario_id = v_alvo.id)
     or exists (select 1 from (select * from public.plt_metas where (plt_metas.espiao is null or plt_metas.espiao = plt_privado.fn_espiao_atual())) m
                 where v_alvo.id in (m.usuario_id, m.criada_por_id, m.encerrada_por_id))
     or exists (select 1 from (select * from public.plt_metas_eventos where (plt_metas_eventos.espiao is null or plt_metas_eventos.espiao = plt_privado.fn_espiao_atual())) me where me.usuario_id = v_alvo.id) then
    raise exception 'Este usuário já tem história na plataforma — e a história não se apaga. Arquive: tudo fica registrado no nome dele e as pendências passam ao líder.'
      using errcode = 'check_violation';
  end if;

  -- Card delegado a ele (por outra pessoa) volta a ficar sem dono — por evento.
  for v_card in
    select c.id, c.setor_atual_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.responsavel_id = v_alvo.id
  loop
    insert into public.plt_eventos
        (card_id, tipo, usuario_id, origem, setor_origem_id, dados, observacao)
      values
        (v_card.id, 'delegacao', v_autor, 'automacao', v_card.setor_atual_id,
         jsonb_build_object('responsavel_id', null, 'modo', 'direta'),
         'Delegação desfeita ao excluir o cadastro.');
  end loop;

  -- O que era DELE some de verdade (o resto cai pelas regras da própria tabela:
  -- notificações/presenças/vínculos/visualizações em cascata; tarefas criadas
  -- por ele para outros ficam, sem o nome do criador).
  delete from public.plt_tarefas t where t.responsavel_id = v_alvo.id;
  delete from public.plt_horarios_funcionamento h where h.usuario_id = v_alvo.id;
  delete from public.plt_pausas_tempo p where p.usuario_id = v_alvo.id;

  -- A foto de perfil NÃO se apaga por SQL: o Supabase bloqueia DELETE direto
  -- em storage.objects ("Use the Storage API instead" — descoberto no teste ao
  -- vivo). Quem apaga é o front, pelo Storage API, antes de chamar esta RPC.

  v_auth := v_alvo.auth_user_id;

  begin
    delete from public.plt_usuarios where id = v_alvo.id;
  exception when foreign_key_violation then
    -- Alguma referência que não previmos: a resposta certa é a mesma.
    raise exception 'Este usuário já tem história na plataforma — e a história não se apaga. Arquive: tudo fica registrado no nome dele e as pendências passam ao líder.'
      using errcode = 'check_violation';
  end;

  -- A conta de login some junto (quando o ambiente tem o auth completo).
  if v_auth is not null and to_regclass('auth.users') is not null then
    execute format('delete from auth.users where id = %L', v_auth);
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_autor, 'usuario_excluido', jsonb_build_object(
      'matricula', v_alvo.matricula, 'nome', v_alvo.nome));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_geo_marcar(p_chave text, p_endereco text, p_latitude double precision, p_longitude double precision)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_antes record;
begin
  -- SESSAO-76: marca no mapa o endereço do pedido real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode_alguma(array['rotas.mapa.marcar', 'pedidos.endereco.editar']) then
    raise exception 'Você não tem a permissão de marcar o ponto no mapa.'
      using errcode = 'insufficient_privilege';
  end if;
  -- a chave é a do endereço do pedido (md5 do endereço normalizado — a mesma das portas)
  if p_chave is null or p_endereco is null or btrim(p_endereco) = ''
     or md5(lower(p_endereco)) <> p_chave then
    raise exception 'O endereço não confere com o do pedido — recarregue a tela e tente de novo.'
      using errcode = 'check_violation';
  end if;
  select g.latitude, g.longitude, g.resolvido, g.fonte into v_antes
    from public.plt_geocache g where g.chave = p_chave;

  if p_latitude is null and p_longitude is null then
    -- "voltar à busca automática": some só o ponto marcado à mão
    delete from public.plt_geocache where chave = p_chave and fonte = 'manual';
  else
    if p_latitude is null or p_longitude is null
       or p_latitude not between -34.0 and 6.0 or p_longitude not between -74.5 and -28.5 then
      raise exception 'Esse ponto está fora do Brasil — confira o pino.' using errcode = 'check_violation';
    end if;
    insert into public.plt_geocache (chave, endereco, latitude, longitude, resolvido, fonte, consultado_em)
      values (p_chave, p_endereco, p_latitude, p_longitude, true, 'manual', now())
    on conflict (chave) do update
      set endereco = excluded.endereco,
          latitude = excluded.latitude,
          longitude = excluded.longitude,
          resolvido = true,
          fonte = 'manual',
          consultado_em = excluded.consultado_em;
  end if;

  -- D-40: toda atividade de usuário gera registro (sem o endereço — dado pessoal)
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, case when p_latitude is null then 'mapa_ponto_desmarcado' else 'mapa_ponto_marcado' end,
            null,
            jsonb_strip_nulls(jsonb_build_object(
              'chave', p_chave,
              'antes', case when v_antes is null then null
                            else jsonb_build_object('latitude', v_antes.latitude, 'longitude', v_antes.longitude,
                                                    'resolvido', v_antes.resolvido, 'fonte', v_antes.fonte) end,
              'depois', case when p_latitude is null then null
                             else jsonb_build_object('latitude', p_latitude, 'longitude', p_longitude) end)));

  -- as telas das rotas abertas releem (Lei §4 — aviso, sem relógio)
  perform plt_privado.fn_avisar('rotas');
  return jsonb_build_object('feito', true, 'manual', p_latitude is not null);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_lancar_rotas(p_card_id bigint)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario   uuid;
  v_card      public.plt_cards%rowtype;
  v_total     integer;
  v_prontas   integer;
  v_rotas     bigint;
  v_evento_id bigint;
  r           record;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma lança pedidos para ROTAS.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode_alguma(array['rotas.rota.lancar', 'pcp.pedido.ajustar']) then
    raise exception 'Você não tem a permissão de lançar rotas.'
      using errcode = 'insufficient_privilege';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards
   where id = p_card_id and tipo = 'pedido' and arquivado_em is null;
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if v_card.lancado_rotas_em is not null then
    raise exception 'Este pedido já foi lançado para ROTAS.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_entregue(p_card_id) then
    raise exception 'Este pedido já foi registrado como entregue.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_pedido_cancelado(v_card.pedido_id) then
    raise exception 'Este pedido foi cancelado no Tiny — não vai para ROTAS.' using errcode = 'check_violation';
  end if;

  -- D-63: frete não conta. SESSAO-31 (D-130): o que já foi entregue também não
  -- (a reentrega leva só o que voltou — fn_unidades_a_entregar).
  v_total := plt_privado.fn_unidades_a_entregar(v_card.pedido_id);
  select count(*)::int into v_prontas
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
    join public.plt_setores s on s.id = cu.setor_atual_id
   where cu.pedido_id = v_card.pedido_id and cu.tipo = 'unidade'
     and cu.arquivado_em is null and s.papel_no_fluxo = 'terminal'
     and s.codigo <> 'devolucao';  -- SESSAO-31 (D-129): em decisão não está pronta

  -- D-33/D-45: só pedido COMPLETO vai para as ROTAS. D-63: sem nada a
  -- produzir (só frete), o pedido está completo desde que nasceu.
  if v_prontas < v_total then
    raise exception 'Só pedido completo vai para ROTAS: % de % unidade(s) prontas.', v_prontas, v_total
      using errcode = 'check_violation';
  end if;

  select s.id into v_rotas from public.plt_setores s where s.codigo = 'rotas' and s.ativo;
  if v_rotas is null then
    raise exception 'O setor ROTAS não está cadastrado — cadastre-o antes de lançar.' using errcode = 'no_data_found';
  end if;

  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_destino_id, dados)
       values (p_card_id, 'pedido_lancado_rotas', v_usuario, 'interface', v_rotas,
               jsonb_build_object('unidades', v_total))
    returning id into v_evento_id;

  -- As unidades que estão no ESTOQUE (ou noutro terminal) vão de verdade para
  -- a ROTAS — evento normal de movimentação (D-45); saída de terminal não
  -- exige marcação de qualidade (D-25).
  for r in
    select cu.id, cu.setor_atual_id, cu.etapa_atual_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
     where cu.pedido_id = v_card.pedido_id and cu.tipo = 'unidade'
       and cu.arquivado_em is null and cu.setor_atual_id is distinct from v_rotas
       and cu.setor_atual_id is distinct from (select s.id from public.plt_setores s where s.codigo = 'devolucao')
  loop
    insert into public.plt_eventos
        (card_id, tipo, usuario_id, origem,
         setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
         observacao, dados)
      values
        (r.id, 'movimentacao_setor', v_usuario, 'interface',
         r.setor_atual_id, r.etapa_atual_id, v_rotas, null,
         'Lançado para ROTAS com o pedido completo.',
         jsonb_build_object('lancamento_evento_id', v_evento_id));
  end loop;

  return v_evento_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_liberar_peca(p_peca_id bigint, p_para_numero integer, p_motivo text, p_relancar boolean, p_chave text, p_tiny text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_p       public.plt_cards%rowtype;
  v_a       public.plt_cards%rowtype;
  v_av      jsonb;
  v_motivo  text;
  v_tipo    text;
  v_obs     text;
  v_ev      bigint;
  v_novo    bigint;
  v_aguardo bigint;
  v_num_a   integer;
  v_num_b   integer;
  v_b_card  bigint;
  v_b_ped   bigint;
  v_seq     integer;
  v_k       integer;
  v_n       integer;
  v_codigo  text;
  v_desc    text;
  v_marca   text;
  v_prog    date;
  v_pa      public.pedidos%rowtype;
  v_standby boolean := false;
  v_rep     record;
  v_tiny      text := nullif(btrim(coalesce(p_tiny, '')), '');
  v_adiantado boolean := false;   -- o Tiny levou o pedido de origem adiante e a plataforma não o devolveu
  v_voltou    boolean := true;    -- o pedido de origem voltou de fato ao PCP
  v_volta     jsonb;
begin
  if v_eu is null or not plt_privado.fn_pode('logistica.peca.liberar') then
    raise exception 'Você não tem a permissão de liberar peça.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_chave is null or length(p_chave) < 8 or length(p_chave) > 80 then
    raise exception 'Chave do gesto inválida.' using errcode = 'check_violation';
  end if;
  -- Lei §10: o mesmo toque repetido = um efeito só
  select e.dados into v_rep from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
   where e.card_id = p_peca_id and e.tipo = 'unidade_desvinculada' and e.dados ->> 'chave' = p_chave
   limit 1;
  if found then
    return jsonb_build_object('feito', false, 'repetido', true);
  end if;

  select * into v_p from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_peca_id and tipo = 'unidade' for update;
  if not found then
    raise exception 'Peça não encontrada.' using errcode = 'no_data_found';
  end if;
  -- quem tira peça de um pedido trava o card do pedido (a mesma regra de quem cria — SESSAO-44)
  select * into v_a from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where pedido_id = v_p.pedido_id and tipo = 'pedido' for update;
  v_av := plt_privado.fn_liberar_peca_avaliar(p_peca_id, p_para_numero);
  if not coalesce((v_av ->> 'ok')::boolean, false) then
    raise exception '%', v_av ->> 'motivo' using errcode = 'check_violation';
  end if;

  v_motivo := nullif(btrim(coalesce(p_motivo, '')), '');
  if p_para_numero is null and (v_motivo is null or length(v_motivo) < 3) then
    raise exception 'Diga o motivo da substituição.' using errcode = 'check_violation';
  end if;
  if length(v_motivo) > 300 then
    raise exception 'O motivo fica com até 300 letras.' using errcode = 'check_violation';
  end if;
  if p_relancar is null then
    raise exception 'Diga se o produto volta para a produção deste pedido.' using errcode = 'check_violation';
  end if;
  if v_tiny is not null and v_tiny not in ('aberto', 'preparando_envio', 'deixar') then
    raise exception 'Escolha o que fazer com a situação do pedido no Tiny: voltar para "Em aberto", voltar para "Preparando envio" ou deixar como está.'
      using errcode = 'check_violation';
  end if;
  v_num_a := (v_av ->> 'numero_origem')::int;

  -- "Não lançar agora" = o pedido volta ao PCP em STAND-BY; a rota não leva
  -- pedido em stand-by (D-171) — o programado sai da programação antes.
  if not p_relancar then
    select pr.data_entrega into v_prog from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr where pr.card_id = v_a.id;
    if v_prog is not null then
      raise exception 'O pedido % está programado para a entrega de %: para segurar a produção, tire-o da programação antes — ou escolha que o produto volta para a produção.',
        v_num_a, to_char(v_prog, 'DD/MM') using errcode = 'check_violation';
    end if;
  end if;

  if p_para_numero is not null then
    v_b_card := (v_av ->> 'card_destino')::bigint;
    -- trava o card do destino e confere a vaga de novo (alguém pode ter liberado no meio)
    perform 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = v_b_card for update;
    v_av := plt_privado.fn_liberar_peca_avaliar(p_peca_id, p_para_numero);
    if not coalesce((v_av ->> 'ok')::boolean, false) then
      raise exception '%', v_av ->> 'motivo' using errcode = 'check_violation';
    end if;
    v_num_b := (v_av ->> 'numero_destino')::int;
    v_b_ped := (v_av ->> 'pedido_destino')::bigint;
    v_seq := (v_av -> 'vaga' ->> 'item_seq')::int;
    v_k := (v_av -> 'vaga' ->> 'indice_unidade')::int;
    v_n := (v_av -> 'vaga' ->> 'total')::int;
  end if;

  v_tipo := case when p_para_numero is null then 'substituida' else 'liberada_outro_pedido' end;
  v_obs := case when p_para_numero is null
                then format('Estava pronta para o pedido %s e saiu por substituição: %s', v_num_a, v_motivo)
                else format('Estava pronta para o pedido %s e foi liberada para o pedido %s%s', v_num_a, v_num_b,
                            coalesce(' — ' || v_motivo, '')) end;

  -- 1 · a peça perde o pedido de origem — a vaga dele reabre (a projeção refaz a conta da liberação)
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (v_p.id, 'unidade_desvinculada', v_eu, 'interface', v_p.setor_atual_id, v_obs,
            jsonb_strip_nulls(jsonb_build_object(
              'motivo', v_tipo, 'chave', p_chave, 'pedido_id', v_p.pedido_id, 'numero', v_num_a,
              'card_pedido_id', v_a.id, 'para_numero', v_num_b, 'para_pedido_id', v_b_ped,
              'texto', v_motivo, 'relancar', p_relancar,
              'produto_tiny_id', plt_privado.fn_produto_do_item(v_p.item_codigo, v_p.item_descricao))))
    returning id into v_ev;

  -- 2 · o pedido de destino ganha a unidade PRONTA na vaga dele (como a peça do estoque — D-62)
  if p_para_numero is not null then
    select s.id into v_aguardo from public.plt_setores s where s.codigo = 'aguardo' and s.ativo;
    if v_aguardo is null then
      raise exception 'A Expedição não está cadastrada — fale com o admin.' using errcode = 'no_data_found';
    end if;
    select v.codigo, v.descricao into v_codigo, v_desc
      from plt_privado.vw_itens_producao v where v.pedido_id = v_b_ped and v.seq = v_seq;
    insert into public.plt_cards
        (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao,
         indice_unidade, total_unidades, setor_atual_id)
      values
        ('unidade', v_b_ped, v_b_card, v_seq, v_codigo, v_desc, v_k, v_n, v_aguardo)
      returning id into v_novo;
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_destino_id, observacao, dados)
      values (v_novo, 'card_criado', v_eu, 'interface', v_aguardo,
              format('Veio pronta do pedido %s — liberada na Expedição.', v_num_a),
              jsonb_build_object('alocada_de', v_p.id, 'origem_peca', 'pedido', 'de_numero', v_num_a,
                                 'de_pedido_id', (v_av ->> 'pedido_origem')::bigint,
                                 'pedido_id', v_b_ped, 'numero', v_num_b, 'chave', p_chave));
  end if;

  -- 3 · a peça antiga sai das contas (a história dela fica) — pela maquinaria, como a devolução
  v_marca := current_setting('plt.entrega_maquinaria', true);
  perform set_config('plt.entrega_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (v_p.id, 'card_arquivado', v_eu, 'interface', v_obs,
            jsonb_strip_nulls(jsonb_build_object('motivo', v_tipo, 'chave', p_chave, 'numero', v_num_a,
                                                 'para_numero', v_num_b, 'unidade_card_id', v_novo)));
  perform set_config('plt.entrega_maquinaria', coalesce(v_marca, ''), true);

  -- 4 · o pedido de origem: de volta ao PCP (a vaga reabriu no passo 1) — ou parado em stand-by.
  -- SESSAO-47: se o Tiny já levou o pedido adiante (Faturado, Pronto para envio,
  -- Enviado) e a plataforma ainda não o devolveu, ele NÃO volta ao PCP sozinho
  -- (D-132). Quem libera escolhe no mesmo gesto: mudar a situação no Tiny e
  -- devolver agora, ou deixar como está (ele fica na Expedição, com o aviso).
  select * into v_pa from public.pedidos where id = (v_av ->> 'pedido_origem')::bigint;
  select * into v_a from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = v_a.id;   -- a conta da liberação mudou no passo 1
  v_adiantado := plt_privado.fn_tiny_adiantou(v_pa.situacao) and v_a.volta_pcp_em is null;
  if not p_relancar then
    -- o stand-by vale mesmo com o Tiny adiante: o pedido fica segurado e aparece
    -- na Expedição com o aviso (de lá, os botões o devolvem ao PCP em stand-by)
    perform set_config('plt.standby_tiny_adiante', 'on', true);
    perform public.plt_fn_pcp_standby(v_a.id, null,
      left(case when p_para_numero is null
                then format('Produto saiu por substituição (%s) — sem nova produção por enquanto', v_motivo)
                else format('Produto liberado para o pedido %s — sem nova produção por enquanto', v_num_b) end, 300));
    perform set_config('plt.standby_tiny_adiante', '', true);
    v_standby := true;
    v_voltou := not v_adiantado;
  elsif v_adiantado then
    if v_tiny in ('aberto', 'preparando_envio') then
      -- muda a situação no Tiny e devolve ao PCP agora (o aviso sai daqui, com a peça)
      v_volta := plt_privado.fn_pedido_voltar_pcp(v_a.id, v_tiny, p_chave, v_eu, 'liberar_peca', false);
      v_voltou := true;
    else
      v_voltou := false;
    end if;
  end if;

  -- 5 · o aviso diz a verdade: "voltou ao PCP" só quando o pedido voltou de fato
  if v_voltou then
    perform plt_privado.fn_avisar_publico(
      'pedido_peca_liberada', 'pcp', v_ev, v_a.id,
      format('Pedido %s voltou ao PCP', v_num_a),
      case when p_para_numero is null
           then format('%s saiu do pedido %s por substituição (%s).', coalesce(v_p.item_descricao, 'A peça'), v_num_a, v_motivo)
           else format('%s ficou com o pedido %s.', coalesce(v_p.item_descricao, 'A peça'), v_num_b) end
      || case when v_volta is not null
              then format(' No Tiny ele estava como %s e passa para %s.', v_pa.situacao,
                          case v_tiny when 'aberto' then 'Em aberto' else 'Preparando envio' end)
              else '' end
      || case when v_standby then ' O pedido ficou em stand-by, sem nova produção por enquanto.'
              else ' Libere a produção de novo.' end);
  else
    perform plt_privado.fn_avisar_publico(
      'pedido_adiantado_tiny', 'logistica', v_ev, v_a.id,
      format('Pedido %s ficou na Expedição', v_num_a),
      format('O produto saiu do pedido %s, mas ele está como %s no Tiny e ficou na Expedição esperando decisão.',
             v_num_a, v_pa.situacao)
      || case when v_standby then ' Está em stand-by, sem nova produção por enquanto.' else '' end
      || ' Na Expedição dá para devolvê-lo ao PCP mudando a situação no Tiny.');
  end if;

  return jsonb_build_object('feito', true, 'numero_origem', v_num_a, 'numero_destino', v_num_b,
                            'nova_unidade', v_novo, 'standby', v_standby,
                            'tiny_adiante', plt_privado.fn_tiny_tirou_do_pcp(v_pa.situacao),
                            -- SESSAO-47: o que aconteceu de verdade com o pedido de origem
                            'voltou_ao_pcp', v_voltou,
                            'tiny_situacao', v_pa.situacao,
                            'tiny_pedido', case when v_volta is not null then v_tiny end);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_lote_soltar(p_card_id bigint, p_etapa_destino_id bigint, p_estado_qualidade text DEFAULT NULL::text, p_observacao text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_lote  text := plt_privado.fn_tempo_lote_do_card(p_card_id);
  v_setor bigint;
  v_c     bigint;
  v_n     integer := 0;
begin
  if v_lote is null then
    raise exception 'Este card não está num lote.' using errcode = 'check_violation';
  end if;
  select c.setor_atual_id into v_setor from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = p_card_id;
  for v_c in
    select c.id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.setor_atual_id = v_setor and c.executor_atual_id is not null
       and c.arquivado_em is null and c.concluido_em is null
       and plt_privado.fn_tempo_lote_do_card(c.id) = v_lote
     order by (c.id = p_card_id) desc, c.id
  loop
    perform public.plt_fn_soltar_card(v_c, p_etapa_destino_id, p_estado_qualidade, p_observacao, p_operador_id);
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('lote', v_lote, 'cards', v_n);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_medir_tela(p_carga uuid, p_rota text, p_aparelho text, p_modo_tablet boolean, p_lcp_ms integer, p_inp_ms integer, p_cls numeric, p_fcp_ms integer, p_ttfb_ms integer, p_interacoes integer, p_versao text, p_conexao text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_ms constant integer := 600000;
begin
  -- SESSAO-76: a medição da tela de dentro do teste não conta — de dentro de um teste do modo espião, não grava nada
  if plt_privado.fn_espiao_atual() is not null then
    return;
  end if;
  if v_eu is null or p_carga is null then
    return;
  end if;
  insert into public.plt_medicoes_web as m (
    carga_id, usuario_id, rota, aparelho, modo_tablet, lcp_ms, inp_ms, cls, fcp_ms, ttfb_ms,
    interacoes, versao, conexao)
  values (
    p_carga, v_eu,
    left(coalesce(nullif(btrim(p_rota), ''), '/'), 200),
    case when p_aparelho in ('tablet', 'celular', 'computador') then p_aparelho else 'computador' end,
    coalesce(p_modo_tablet, false),
    case when p_lcp_ms  between 0 and v_ms then p_lcp_ms  end,
    case when p_inp_ms  between 0 and v_ms then p_inp_ms  end,
    case when p_cls     between 0 and 100  then round(p_cls, 4) end,
    case when p_fcp_ms  between 0 and v_ms then p_fcp_ms  end,
    case when p_ttfb_ms between 0 and v_ms then p_ttfb_ms end,
    greatest(coalesce(p_interacoes, 0), 0),
    left(p_versao, 40),
    left(p_conexao, 20))
  on conflict (carga_id) do update
     set atualizada_em = now(),
         modo_tablet   = m.modo_tablet or excluded.modo_tablet,
         lcp_ms        = coalesce(excluded.lcp_ms, m.lcp_ms),
         inp_ms        = coalesce(excluded.inp_ms, m.inp_ms),
         cls           = coalesce(excluded.cls, m.cls),
         fcp_ms        = coalesce(excluded.fcp_ms, m.fcp_ms),
         ttfb_ms       = coalesce(excluded.ttfb_ms, m.ttfb_ms),
         interacoes    = greatest(excluded.interacoes, m.interacoes)
   where m.usuario_id = v_eu;  -- a abertura de outra pessoa nunca é sobrescrita
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_montar_juntos(p_card_ids bigint[], p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_ids    bigint[];
  v_setor  bigint;
  v_quem   uuid;
  v_lote   text := gen_random_uuid()::text;
  v_c      record;
  v_mod    bigint;
  v_modelo bigint;
  v_n      integer := 0;
  v_id     bigint;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  select array_agg(distinct x order by x) into v_ids from unnest(coalesce(p_card_ids, '{}')) x;
  if coalesce(cardinality(v_ids), 0) < 2 or cardinality(v_ids) > 20 then
    raise exception 'Escolha de 2 a 20 cards para montar juntos.' using errcode = 'invalid_parameter_value';
  end if;
  select min(c.setor_atual_id), count(distinct c.setor_atual_id) into v_setor, v_n
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = any (v_ids);
  if v_n <> 1 then
    raise exception 'Os cards do lote estão em setores diferentes.' using errcode = 'check_violation';
  end if;
  if not (plt_privado.fn_tempo_regra(v_setor)).permite_lote then
    raise exception 'Este setor não monta em lote.' using errcode = 'check_violation';
  end if;
  v_quem := plt_privado.fn_autor_do_gesto(v_setor, p_operador_id);
  if not plt_privado.fn_usuario_pode(v_quem, 'producao.card.montar_juntos') then
    raise exception 'Você não tem a permissão de montar juntos.' using errcode = 'insufficient_privilege';
  end if;
  if v_quem is null then
    raise exception 'Diga quem vai montar.' using errcode = 'insufficient_privilege';
  end if;
  v_n := 0;
  for v_c in
    select c.id, c.executor_atual_id, c.arquivado_em, c.concluido_em, e.eh_fila,
           coalesce(nullif(btrim(c.item_descricao), ''), nullif(btrim(c.titulo), '')) as nome
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
      left join public.plt_etapas e on e.id = c.etapa_atual_id
     where c.id = any (v_ids)
     order by c.id
     for update of c
  loop
    if v_c.arquivado_em is not null or v_c.concluido_em is not null or not coalesce(v_c.eh_fila, false)
       or v_c.executor_atual_id is not null then
      raise exception 'Só entra no lote card que está na fila do setor, sem ninguém nele.' using errcode = 'check_violation';
    end if;
    v_mod := (plt_privado.fn_tempo_modelo_do_nome(v_c.nome)).o_modelo_id;
    if v_mod is null or (v_modelo is not null and v_mod <> v_modelo) then
      raise exception 'Montar junto é só para móveis do mesmo modelo (a cor pode mudar).' using errcode = 'check_violation';
    end if;
    v_modelo := v_mod;
  end loop;
  -- inicia todos: o iniciar na fila avança para a etapa de início (D-48 ↪️);
  -- o limite de 1 por pessoa aceita os cards do mesmo lote
  foreach v_id in array v_ids loop
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, dados)
      values (v_id, 'execucao_iniciada', v_quem, 'interface',
              jsonb_build_object('lote', v_lote, 'lote_n', cardinality(v_ids)));
  end loop;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (plt_privado.fn_usuario_atual(), 'montar_juntos',
            jsonb_build_object('lote', v_lote, 'cards', v_ids, 'quem', v_quem, 'setor_id', v_setor));
  return jsonb_build_object('lote', v_lote, 'cards', v_ids, 'quem', v_quem);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_motivo_salvar(p_id bigint, p_tipo text, p_texto text, p_ordem integer DEFAULT NULL::integer, p_ativo boolean DEFAULT true, p_especial boolean DEFAULT NULL::boolean)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_id       bigint;
  v_especial boolean;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('configuracoes.motivos.gerir') then
    raise exception 'Você não tem a permissão de cuidar dos motivos.' using errcode = 'insufficient_privilege';
  end if;
  -- SESSAO-38 (D-169): + os motivos de stand-by; SESSAO-39 (D-173): + os do Mover
  -- SESSAO-43: + os motivos de conferência (Considerar / Descartar um tempo)
  if p_tipo not in ('nao_entregue', 'desfazer_entrega', 'devolucao', 'pausa', 'saida', 'standby', 'mover', 'entrega_parcial', 'conferencia') then
    raise exception 'Tipo de motivo desconhecido.' using errcode = 'check_violation';
  end if;
  if char_length(btrim(coalesce(p_texto, ''))) not between 2 and 80 then
    raise exception 'O motivo precisa ter de 2 a 80 letras — uma frase curta.' using errcode = 'check_violation';
  end if;
  if coalesce(p_especial, false) and p_tipo <> 'pausa' then
    raise exception 'Só motivo de pausa pode ser especial.' using errcode = 'check_violation';
  end if;
  if p_id is null then
    insert into public.plt_motivos (tipo, texto, ordem, ativo, especial)
      values (p_tipo, btrim(p_texto), coalesce(p_ordem, 100), coalesce(p_ativo, true), coalesce(p_especial, false))
      returning id, especial into v_id, v_especial;
  else
    update public.plt_motivos
       set texto = btrim(p_texto), ordem = coalesce(p_ordem, ordem), ativo = coalesce(p_ativo, ativo),
           especial = coalesce(p_especial, especial),
           atualizado_em = now()
     where id = p_id and tipo = p_tipo
     returning id, especial into v_id, v_especial;
    if v_id is null then
      raise exception 'Motivo não encontrado.' using errcode = 'no_data_found';
    end if;
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (plt_privado.fn_usuario_atual(), 'motivo_salvo',
            jsonb_build_object('motivo_id', v_id, 'tipo', p_tipo, 'texto', btrim(p_texto),
                               'ativo', coalesce(p_ativo, true), 'especial', v_especial));
  return v_id;
exception when unique_violation then
  raise exception 'Já existe esse motivo.' using errcode = 'unique_violation';
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_mover_card(p_card_id bigint, p_setor_destino_id bigint, p_etapa_destino_id bigint DEFAULT NULL::bigint, p_estado_qualidade text DEFAULT NULL::text, p_observacao text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_sessao   uuid;
  v_usuario  uuid;
  v_card     public.plt_cards%rowtype;
  v_papel_origem text;
  v_marcacao_id  bigint;
  v_evento_id    bigint;
begin
  v_sessao := plt_privado.fn_usuario_atual();
  if v_sessao is null then
    raise exception 'Só usuário ativo da plataforma move cards.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;

  -- A pessoa que age (a do PIN, ou a conta logada) precisa poder mover.
  if not (plt_privado.fn_usuario_pode(coalesce(p_operador_id, v_sessao), 'producao.card.mover')
          or plt_privado.fn_usuario_pode(coalesce(p_operador_id, v_sessao), 'producao.pin.mover_logistica')) then
    raise exception 'Você não tem a permissão de mover card.' using errcode = 'insufficient_privilege';
  end if;
  if not (plt_privado.fn_aparelho_no_setor(v_card.setor_atual_id) or plt_privado.fn_aparelho_no_setor(p_setor_destino_id)) then
    raise exception 'Você não trabalha nem no setor de origem nem no de destino deste card.'
      using errcode = 'insufficient_privilege';
  end if;

  -- Gesto por PIN: o autor passa a ser o operador identificado — desde que
  -- seja gente ativa e trabalhe no setor envolvido (ou seja admin).
  if p_operador_id is not null and p_operador_id <> v_sessao then
    if not exists (select 1 from public.plt_usuarios u where u.id = p_operador_id and u.ativo) then
      raise exception 'Operador não encontrado ou inativo — confira a identificação.'
        using errcode = 'check_violation';
    end if;
    if not (
      plt_privado.fn_usuario_pode(p_operador_id, 'producao.setor.qualquer')
      or exists (select 1 from public.plt_usuario_setores us
                  where us.usuario_id = p_operador_id
                    and us.setor_id in (v_card.setor_atual_id, p_setor_destino_id))
    ) then
      raise exception 'O operador identificado não trabalha nem no setor de origem nem no de destino.'
        using errcode = 'insufficient_privilege';
    end if;
    v_usuario := p_operador_id;
  else
    v_usuario := v_sessao;
  end if;

  if v_card.setor_atual_id = p_setor_destino_id then
    -- Mesmo setor: mudança de etapa, sem qualidade (D-25).
    if v_card.etapa_atual_id is not distinct from p_etapa_destino_id then
      raise exception 'O card já está aí — escolha outro destino.' using errcode = 'check_violation';
    end if;
    insert into public.plt_eventos
        (card_id, tipo, usuario_id, origem,
         setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id)
      values
        (p_card_id, 'movimentacao_etapa', v_usuario, 'interface',
         v_card.setor_atual_id, v_card.etapa_atual_id, p_setor_destino_id, p_etapa_destino_id)
      returning id into v_evento_id;
    return v_evento_id;
  end if;

  -- Entre setores, saindo de PRODUÇÃO: a marcação vale quando vem; e é
  -- obrigatória só quando o setor pede o estado ao enviar este tipo (D-126).
  select s.papel_no_fluxo into v_papel_origem
    from public.plt_setores s where s.id = v_card.setor_atual_id;

  if v_papel_origem = 'producao' then
    if p_estado_qualidade is null
       and plt_privado.fn_pede_estado(v_card.setor_atual_id, 'envio', v_card.tipo, v_card.pedido_id) then
      raise exception 'Este setor pede para marcar o estado da peça ao mandar adiante: 🟢 perfeito estado · 🟡 estado de atenção · 🔴 danificado.'
        using errcode = 'check_violation';
    end if;
    if p_estado_qualidade is not null then
      insert into public.plt_eventos
          (card_id, tipo, usuario_id, origem,
           setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
           estado_qualidade, observacao)
        values
          (p_card_id, 'qualidade_marcada', v_usuario, 'interface',
           v_card.setor_atual_id, v_card.etapa_atual_id, p_setor_destino_id, p_etapa_destino_id,
           p_estado_qualidade, nullif(btrim(p_observacao), ''))
        returning id into v_marcacao_id;
    end if;
  end if;

  insert into public.plt_eventos
      (card_id, tipo, usuario_id, origem,
       setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
       evento_referencia_id)
    values
      (p_card_id, 'movimentacao_setor', v_usuario, 'interface',
       v_card.setor_atual_id, v_card.etapa_atual_id, p_setor_destino_id, p_etapa_destino_id,
       v_marcacao_id)
    returning id into v_evento_id;

  return v_evento_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_ordenar_rota(p_data date, p_caminhao_id bigint, p_card_ids bigint[], p_rota integer DEFAULT 1)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario  uuid;
  v_ids      bigint[] := coalesce(p_card_ids, '{}'::bigint[]);
  v_rota     integer  := coalesce(p_rota, 1);
  v_fora     bigint;
  v_entregue bigint;
  v_paradas  integer;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma mexe na programação.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('rotas.rota.montar') then
    raise exception 'Você não tem a permissão de montar e ordenar a rota.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_data is null or p_caminhao_id is null then
    raise exception 'Diga o dia e o caminhão da rota.' using errcode = 'check_violation';
  end if;
  if cardinality(v_ids) > 200 then
    raise exception 'Rota grande demais para ordenar de uma vez.' using errcode = 'check_violation';
  end if;
  if (select count(distinct x) from unnest(v_ids) x) <> cardinality(v_ids)
     or array_position(v_ids, null) is not null then
    raise exception 'A lista de paradas tem pedido repetido ou vazio.' using errcode = 'check_violation';
  end if;

  -- Todo pedido da lista tem de estar programado NESTE dia, caminhão e rota
  -- (se a lista mudou noutra tela, a pessoa recarrega antes de salvar).
  select x into v_fora
    from unnest(v_ids) x
   where not exists (select 1 from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
                      where pr.card_id = x and pr.data_entrega = p_data and pr.caminhao_id = p_caminhao_id
                        and pr.rota = v_rota)
   limit 1;
  if v_fora is not null then
    raise exception 'A rota mudou desde que a tela abriu (um pedido não está mais nesta rota) — recarregue e salve de novo.'
      using errcode = 'check_violation';
  end if;
  -- D-45: depois de entregue, nada muda.
  select x into v_entregue
    from unnest(v_ids) x
   where plt_privado.fn_entregue(x)
   limit 1;
  if v_entregue is not null then
    raise exception 'Um dos pedidos já foi entregue — a ordem dessa rota não muda mais.' using errcode = 'check_violation';
  end if;

  -- Os da lista ganham a posição; os da mesma rota fora da lista (ou todos,
  -- com a lista vazia = "volta à sugestão") ficam sem ordem. Só a linha que
  -- muda é tocada.
  update public.plt_programacoes pr
     set ordem = l.posicao, atualizado_por_id = v_usuario
    from unnest(v_ids) with ordinality as l(card_id, posicao)
   where pr.card_id = l.card_id
     and pr.ordem is distinct from l.posicao::int;
  update public.plt_programacoes pr
     set ordem = null, atualizado_por_id = v_usuario
   where pr.data_entrega = p_data and pr.caminhao_id = p_caminhao_id and pr.rota = v_rota
     and pr.ordem is not null
     and not (pr.card_id = any (v_ids));

  select count(*)::int into v_paradas
    from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
   where pr.data_entrega = p_data and pr.caminhao_id = p_caminhao_id and pr.rota = v_rota;

  -- D-40: o gesto inteiro vira UMA linha na trilha.
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_usuario, 'rota_ordem_salva', jsonb_build_object(
    'data', p_data,
    'caminhao_id', p_caminhao_id,
    'rota', v_rota,
    'card_ids', to_jsonb(v_ids),
    'paradas', v_paradas,
    'automatica', cardinality(v_ids) = 0));

  return cardinality(v_ids);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_parada_avulsa_concluir(p_id bigint, p_feita boolean, p_motivo text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_p  public.plt_paradas_avulsas%rowtype;
begin
  select * into v_p from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) plt_paradas_avulsas where id = p_id and removida_em is null for update;
  if v_p.id is null then
    raise exception 'Parada não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_eu is null or not plt_privado.fn_pode('rotas.parada.concluir') then
    raise exception 'Você não tem a permissão de concluir parada avulsa.' using errcode = 'insufficient_privilege';
  end if;
  if p_feita is null then
    -- desfazer: volta a pendente
    update public.plt_paradas_avulsas
       set situacao = 'pendente', concluida_por = null, concluida_em = null, nao_feita_motivo = null
     where id = p_id;
  else
    update public.plt_paradas_avulsas
       set situacao = case when p_feita then 'feita' else 'nao_feita' end,
           concluida_por = v_eu, concluida_em = now(),
           nao_feita_motivo = case when p_feita then null else nullif(btrim(coalesce(p_motivo, '')), '') end
     where id = p_id;
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'parada_avulsa_' || case when p_feita is null then 'reaberta' when p_feita then 'feita' else 'nao_feita' end,
            jsonb_build_object('parada_id', p_id));
  perform plt_privado.fn_avisar('rotas');
  return jsonb_build_object('id', p_id, 'situacao', case when p_feita is null then 'pendente' when p_feita then 'feita' else 'nao_feita' end);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_parada_avulsa_remover(p_id bigint, p_ordem_fica jsonb DEFAULT NULL::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_p  public.plt_paradas_avulsas%rowtype;
begin
  select * into v_p from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) plt_paradas_avulsas where id = p_id and removida_em is null for update;
  -- SESSAO-76c: a permissão primeiro; a parada que não existe responde com erro (nunca "ok")
  if v_eu is null or not plt_privado.fn_pode('rotas.parada.remover') then
    raise exception 'Você não tem a permissão de tirar parada avulsa.' using errcode = 'insufficient_privilege';
  end if;
  if v_p.id is null then
    raise exception 'Esta parada não existe ou já saiu da rota.' using errcode = 'no_data_found';
  end if;
  if v_eu is null or not (plt_privado.fn_pode('rotas.parada.remover')) then
    raise exception 'Você não tem a permissão de tirar parada avulsa.' using errcode = 'insufficient_privilege';
  end if;
  update public.plt_paradas_avulsas set removida_por = v_eu, removida_em = now() where id = p_id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'parada_avulsa_removida', jsonb_build_object('parada_id', p_id));
  -- SESSAO-56 (bloco B): os que ficam mantêm a ordem que a tela mostrava
  perform plt_privado.fn_rota_ordem_que_fica(v_p.data_entrega, v_p.caminhao_id, v_p.rota::int, p_ordem_fica);
  perform plt_privado.fn_avisar('rotas');
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_parada_avulsa_salvar(p_id bigint, p_data date, p_caminhao_id bigint, p_rota integer, p_titulo text, p_endereco text, p_latitude double precision DEFAULT NULL::double precision, p_longitude double precision DEFAULT NULL::double precision, p_observacao text DEFAULT NULL::text, p_ordem jsonb DEFAULT NULL::jsonb, p_chave uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu        uuid := plt_privado.fn_usuario_atual();
  v_logistica boolean := plt_privado.fn_pode_alguma(array['rotas.parada.salvar', 'rotas.rota.montar']);
  v_p         public.plt_paradas_avulsas%rowtype;
  v_id        bigint;
  v_rota      integer := coalesce(p_rota, 1);
  v_ordem     jsonb;
  -- SESSAO-50 (bloco C): a edição com o antes e o depois
  v_titulo    text;
  v_endereco  text;
  v_obs       text;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma primeiro.' using errcode = 'insufficient_privilege';
  end if;

  if p_id is null then
    -- o mesmo toque repetido (a rede que volta) = a mesma parada
    if p_chave is not null then
      select * into v_p from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) plt_paradas_avulsas where chave_criacao = p_chave;
      if v_p.id is not null then
        return jsonb_build_object('id', v_p.id, 'repetido', true);
      end if;
    end if;
    if not v_logistica then
      if true then  -- SESSAO-76c: estar na equipe da rota não basta
        raise exception 'Você não tem a permissão de criar e editar parada avulsa.' using errcode = 'insufficient_privilege';
      end if;
      if p_data <> (now() at time zone 'America/Fortaleza')::date then
        raise exception 'O entregador põe parada só na rota de hoje.' using errcode = 'check_violation';
      end if;
    end if;
    if not exists (select 1 from public.plt_caminhoes c where c.id = p_caminhao_id and c.arquivado_em is null) then
      raise exception 'Caminhão não encontrado.' using errcode = 'no_data_found';
    end if;
    insert into public.plt_paradas_avulsas
        (data_entrega, caminhao_id, rota, titulo, endereco, latitude, longitude, observacao, criada_por, chave_criacao, ordem)
      values (p_data, p_caminhao_id, v_rota, btrim(p_titulo), btrim(p_endereco), p_latitude, p_longitude,
              nullif(btrim(coalesce(p_observacao, '')), ''), v_eu, p_chave,
              (select coalesce(max(o), 0) + 1 from (
                 select pr.ordem as o from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
                  where pr.data_entrega = p_data and pr.caminhao_id = p_caminhao_id and pr.rota = v_rota
                 union all
                 select pa.ordem from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) pa
                  where pa.data_entrega = p_data and pa.caminhao_id = p_caminhao_id and pa.rota = v_rota and pa.removida_em is null) x))
      returning id into v_id;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_eu, 'parada_avulsa_criada',
              jsonb_build_object('parada_id', v_id, 'data', p_data, 'caminhao_id', p_caminhao_id, 'rota', v_rota));
    if p_ordem is not null then
      select jsonb_agg(case when e ->> 't' = 'nova' then jsonb_build_object('t', 'a', 'id', v_id) else e end order by i)
        into v_ordem
        from jsonb_array_elements(p_ordem) with ordinality as t(e, i);
      perform plt_privado.fn_rota_aplicar_ordem(p_data, p_caminhao_id, v_rota, v_ordem);
    elsif coalesce(current_setting('plt.rota_montagem', true), '') <> 'on' then
      -- SESSAO-56 (ajustes — provisória: a mesma regra do pedido): sem a ordem
      -- da tela, a parada nova vai para o lugar mais perto da rota (rota vazia =
      -- 1ª; sem ponto = fim). Na montagem (marca plt.rota_montagem), fica no fim.
      perform plt_privado.fn_rota_inserir(p_data, p_caminhao_id, v_rota, 'a', v_id);
    end if;
  else
    select * into v_p from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) plt_paradas_avulsas where id = p_id and removida_em is null for update;
    if v_p.id is null then
      raise exception 'Parada não encontrada.' using errcode = 'no_data_found';
    end if;
    if not v_logistica then
      raise exception 'Você não tem a permissão de criar e editar parada avulsa.' using errcode = 'insufficient_privilege';
    end if;
    -- SESSAO-50 (bloco C · provisória): a parada já marcada (feita ou não feita) não se
    -- edita — nem pela logística; "Desfazer" a devolve a pendente
    if v_p.situacao <> 'pendente' then
      raise exception 'A parada já foi marcada como feita ou não feita — toque em "Desfazer" antes de editar.'
        using errcode = 'check_violation';
    end if;
    v_titulo   := btrim(p_titulo);
    v_endereco := btrim(p_endereco);
    v_obs      := nullif(btrim(coalesce(p_observacao, '')), '');
    -- salvar sem mudar nada (o toque repetido, a rede que volta) = nada muda, nada se registra
    if (v_p.titulo, v_p.endereco, v_p.latitude, v_p.longitude, v_p.observacao)
       is not distinct from (v_titulo, v_endereco, p_latitude, p_longitude, v_obs) then
      return jsonb_build_object('id', v_p.id, 'repetido', true);
    end if;
    update public.plt_paradas_avulsas
       set titulo = v_titulo, endereco = v_endereco,
           latitude = p_latitude, longitude = p_longitude,
           observacao = v_obs
     where id = p_id;
    v_id := p_id;
    -- D-40: o registro com o ANTES e o DEPOIS do que mudou (endereço, ponto,
    -- título, observação) — o que não mudou não entra
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_eu, 'parada_avulsa_editada', jsonb_strip_nulls(jsonb_build_object(
        'parada_id', v_id,
        'parada', v_titulo,
        'campos', to_jsonb(array_remove(array[
                    case when v_p.titulo is distinct from v_titulo then 'título' end,
                    case when v_p.endereco is distinct from v_endereco then 'endereço' end,
                    case when (v_p.latitude, v_p.longitude) is distinct from (p_latitude, p_longitude)
                         then 'ponto no mapa' end,
                    case when v_p.observacao is distinct from v_obs then 'observação' end], null)),
        'titulo_antes',      case when v_p.titulo is distinct from v_titulo then v_p.titulo end,
        'titulo_depois',     case when v_p.titulo is distinct from v_titulo then v_titulo end,
        'endereco_antes',    case when v_p.endereco is distinct from v_endereco then v_p.endereco end,
        'endereco_depois',   case when v_p.endereco is distinct from v_endereco then v_endereco end,
        'ponto_antes',       case when (v_p.latitude, v_p.longitude) is distinct from (p_latitude, p_longitude)
                                  then coalesce(round(v_p.latitude::numeric, 6)::text || ', ' || round(v_p.longitude::numeric, 6)::text,
                                                'sem ponto') end,
        'ponto_depois',      case when (v_p.latitude, v_p.longitude) is distinct from (p_latitude, p_longitude)
                                  then coalesce(round(p_latitude::numeric, 6)::text || ', ' || round(p_longitude::numeric, 6)::text,
                                                'sem ponto') end,
        'observacao_antes',  case when v_p.observacao is distinct from v_obs then coalesce(v_p.observacao, 'sem observação') end,
        'observacao_depois', case when v_p.observacao is distinct from v_obs then coalesce(v_obs, 'sem observação') end)));
  end if;
  perform plt_privado.fn_avisar('rotas');
  return jsonb_build_object('id', v_id, 'repetido', false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_ajustar_pedidos(p_pedido_ids bigint[], p_acao text, p_observacao text DEFAULT NULL::text)
 RETURNS TABLE(pedido_id bigint, numero integer, feito boolean, resultado text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_ids     bigint[];
  v_id      bigint;
  v_card    public.plt_cards%rowtype;
  v_res     jsonb;
  v_feitos  integer := 0;
  v_falhas  integer := 0;
  v_obs     text;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('pcp.pedido.ajustar') then
    raise exception 'Você não tem a permissão de ajustar pedidos em massa.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_acao is null or p_acao not in ('concluido', 'em_rota', 'entregue', 'arquivar') then
    raise exception 'Ação desconhecida — use concluído, em rota, entregue ou arquivar.' using errcode = 'check_violation';
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into v_ids
    from unnest(coalesce(p_pedido_ids, '{}'::bigint[])) x where x is not null;
  if cardinality(v_ids) = 0 then
    raise exception 'Escolha ao menos um pedido.' using errcode = 'check_violation';
  end if;
  if cardinality(v_ids) > 300 then
    raise exception 'No máximo 300 pedidos por vez.' using errcode = 'check_violation';
  end if;
  v_obs := nullif(btrim(p_observacao), '');

  foreach v_id in array v_ids loop
    pedido_id := v_id;
    select p.numero into numero from public.pedidos p where p.id = v_id;
    begin
      select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
       where c.pedido_id = v_id and c.tipo = 'pedido';
      if not found then
        feito := false;
        resultado := 'Este pedido não tem card na plataforma.';
      elsif p_acao = 'arquivar' then
        v_res := plt_privado.fn_arquivar_pedido(v_card.id, v_usuario, v_obs);
        feito := coalesce((v_res ->> 'arquivado')::boolean, false);
        resultado := case when feito
                          then format('Arquivado (%s peça(s) junto).', v_res ->> 'unidades')
                          else 'Já estava arquivado.' end;
      elsif p_acao = 'entregue' then
        if v_card.arquivado_em is not null then
          raise exception 'Este pedido está arquivado — traga de volta antes.' using errcode = 'check_violation';
        end if;
        v_res := plt_privado.fn_fechar_pedido(v_card.id, v_usuario, 'interface',
                   coalesce(v_obs, 'Marcado como entregue pela administração (ajuste da plataforma).'),
                   'ajuste_plataforma');
        feito := true;
        resultado := case when (v_res ->> 'entrega_nova')::boolean
                          then format('Entregue (%s peça(s) saíram das contas).', v_res ->> 'unidades')
                          else format('Já estava entregue (%s peça(s) fechadas agora).', v_res ->> 'unidades') end;
      else
        if v_card.arquivado_em is not null then
          raise exception 'Este pedido está arquivado — traga de volta antes.' using errcode = 'check_violation';
        end if;
        v_res := plt_privado.fn_concluir_pedido(v_card.id, v_usuario);
        if p_acao = 'concluido' then
          feito := coalesce((v_res ->> 'concluido')::boolean, false);
          resultado := case
            when v_res ->> 'motivo' = 'ja_em_rota'   then 'Já está em rota.'
            when v_res ->> 'motivo' = 'sem_producao' then 'Sem nada a produzir — já está completo.'
            else format('Concluído: %s peça(s) foram para o aguardo, %s nasceram prontas.',
                        coalesce((v_res ->> 'movidas')::int, 0),
                        coalesce((v_res ->> 'criadas')::int, 0) + coalesce((v_res ->> 'pecas_do_estoque')::int, 0))
          end;
        else
          select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = v_card.id;
          if v_card.lancado_rotas_em is not null then
            feito := false;
            resultado := 'Já está em rota.';
          else
            perform public.plt_fn_lancar_rotas(v_card.id);
            feito := true;
            resultado := 'Em rota: lançado para ROTAS (aparece em Programação).';
          end if;
        end if;
      end if;
    exception when others then
      feito := false;
      resultado := sqlerrm;
    end;
    if feito then v_feitos := v_feitos + 1; else v_falhas := v_falhas + 1; end if;
    return next;
  end loop;

  -- D-40: o gesto inteiro numa linha da trilha (cada evento já grava a sua) —
  -- em língua de gente (os números dos pedidos; os ids ficam só para a máquina).
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_usuario, 'pcp_pedidos_ajustados', '/fabrica/producao/pcp',
            jsonb_build_object(
              'ajuste', case p_acao when 'concluido' then 'Concluído'
                                    when 'em_rota'   then 'Em rota'
                                    when 'entregue'  then 'Entregue'
                                    else 'Arquivar' end,
              'pedidos', (select coalesce(jsonb_agg(p.numero order by p.numero), '[]'::jsonb)
                            from public.pedidos p where p.id = any (v_ids)),
              'pedido_ids', to_jsonb(v_ids),
              'feitos', v_feitos, 'nao_feitos', v_falhas,
              'observacao', v_obs));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_aviso_resolver(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_card   public.plt_cards%rowtype;
  v_numero integer;
  v_resumo jsonb;
  v_m      text;
begin
  if v_eu is null or not plt_privado.fn_pode('pcp.avisos.resolver') then
    raise exception 'Você não tem a permissão de resolver os avisos do PCP.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  if v_card.id is null or v_card.tipo <> 'pedido' then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select p.numero into v_numero from public.pedidos p where p.id = v_card.pedido_id;
  -- já resolvido (ou sem aviso): um efeito só
  if v_card.pcp_aviso_em is null then
    return jsonb_build_object('feito', false, 'motivo', 'sem_aviso', 'numero', v_numero);
  end if;
  v_resumo := plt_privado.fn_pcp_aviso_resumo(v_card.id);

  v_m := coalesce(current_setting('plt.pcp_aviso_maquinaria', true), '');
  perform set_config('plt.pcp_aviso_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (v_card.id, 'pcp_aviso_resolvido', v_eu, 'interface', v_card.setor_atual_id,
            'Produzir de novo — o pedido segue no PCP para liberar as vagas que voltaram.',
            jsonb_build_object('numero', v_numero, 'aviso_desde', v_card.pcp_aviso_em,
                               'pecas', v_resumo -> 'pecas', 'motivo', v_resumo ->> 'motivo'));
  perform set_config('plt.pcp_aviso_maquinaria', v_m, true);

  return jsonb_build_object(
    'feito', true, 'numero', v_numero,
    'vagas_abertas', (select count(*)::int from plt_privado.fn_vagas_pedido(v_card.pedido_id) w
                       where w.card_id is null));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_cancelar(p_card_id bigint, p_chave text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_card   public.plt_cards%rowtype;
  v_p      public.pedidos%rowtype;
  v_pecas  jsonb;
  v_estado text;
  v_fila   text;
  v_ev     bigint;
  v_m      text;
  v_me     text;
  v_res    integer := 0;
  r        record;
begin
  if v_eu is null or not plt_privado.fn_pode('pcp.pedido.cancelar') then
    raise exception 'Você não tem a permissão de cancelar a fabricação.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  if v_card.id is null or v_card.tipo <> 'pedido' then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_p from public.pedidos where id = v_card.pedido_id;
  if v_card.entrega_evento_id is not null then
    raise exception 'O pedido % já foi entregue — não dá para cancelar pela plataforma.', v_p.numero
      using errcode = 'check_violation';
  end if;
  if plt_privado.fn_situacao_normalizada(v_p.situacao) = 'cancelado' then
    return jsonb_build_object('feito', false, 'motivo', 'ja_cancelado_no_tiny', 'numero', v_p.numero);
  end if;
  if plt_privado.fn_tiny_entrega_desde() is null then
    raise exception 'A ida ao Tiny está desligada — o cancelamento não chegaria lá. Cancele no Tiny, ou peça a um administrador para ligar "Entregue vai ao Tiny" em Configurações → Caminhões.'
      using errcode = 'check_violation';
  end if;

  -- já cancelado pela plataforma: o mesmo toque de novo não faz nada; com o Tiny
  -- parado ou falhando, é o "Tentar de novo" (o pedido volta para a fila de saída)
  if v_card.cancelado_plataforma_em is not null then
    v_estado := plt_privado.fn_cancelamento_tiny_estado(v_p.id);
    if v_estado in ('parado', 'falhando') then
      v_fila := plt_privado.fn_tiny_pedido_enfileirar(v_p.id, 'cancelado', 'cancelar');
      insert into public.plt_logs_atividade (usuario_id, acao, contexto)
        values (v_eu, 'pedido_cancelamento_reenviado',
                jsonb_build_object('pedido_id', v_p.id, 'numero', v_p.numero, 'estado_antes', v_estado, 'fila', v_fila));
      perform plt_privado.fn_avisar('pcp');
      return jsonb_build_object('feito', true, 'motivo', 'tentar_de_novo', 'numero', v_p.numero, 'tiny', v_fila);
    end if;
    return jsonb_build_object('feito', false, 'motivo', 'ja_cancelado', 'numero', v_p.numero, 'tiny_estado', v_estado);
  end if;

  v_pecas := plt_privado.fn_pcp_pecas_do_pedido(v_p.id);
  v_m := coalesce(current_setting('plt.pcp_saida_maquinaria', true), '');
  perform set_config('plt.pcp_saida_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (v_card.id, 'pedido_cancelado_plataforma', v_eu, 'interface', v_card.setor_atual_id,
            format('Pedido %s cancelado pela plataforma — o cancelamento foi pedido ao Tiny.', v_p.numero),
            jsonb_build_object('numero', v_p.numero, 'pedido_id', v_p.id, 'chave', p_chave,
                               'situacao_antes', v_p.situacao,
                               'em_producao', v_pecas -> 'em_producao', 'prontas', v_pecas -> 'prontas'))
    returning id into v_ev;
  perform set_config('plt.pcp_saida_maquinaria', v_m, true);

  -- as peças do ESTOQUE reservadas para ele voltam a ficar livres (o Tiny, quando
  -- confirmar, faria o mesmo pela releitura das reservas)
  v_me := coalesce(current_setting('plt.estoque_maquinaria', true), '');
  perform set_config('plt.estoque_maquinaria', 'on', true);
  for r in
    select c.id, c.setor_atual_id, c.reservada_item_seq, c.reservada_indice, c.produto_tiny_id
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.reservada_pedido_id = v_p.id and c.arquivado_em is null
     order by c.id
       for update
  loop
    insert into public.plt_eventos (card_id, tipo, origem, setor_origem_id, observacao, dados)
      values (r.id, 'peca_reserva_desfeita', 'automacao', r.setor_atual_id,
              format('O pedido %s foi cancelado pela plataforma — a peça volta a ficar livre.', v_p.numero),
              jsonb_build_object('motivo', 'pedido_cancelado', 'pedido_id', v_p.id,
                                 'numero', v_p.numero, 'item_seq', r.reservada_item_seq,
                                 'indice_unidade', r.reservada_indice, 'produto_tiny_id', r.produto_tiny_id));
    v_res := v_res + 1;
  end loop;
  perform set_config('plt.estoque_maquinaria', v_me, true);

  -- o Tiny: pela fila de saída (o n8n pede "cancelado" ao Tiny; a resposta volta à fila)
  v_fila := plt_privado.fn_tiny_pedido_enfileirar(v_p.id, 'cancelado', 'cancelar');
  perform plt_privado.fn_avisar('pcp');

  return jsonb_build_object('feito', true, 'numero', v_p.numero, 'tiny', v_fila, 'reservas_soltas', v_res)
         || v_pecas;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_devolver(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_card   public.plt_cards%rowtype;
  v_pedido public.pedidos%rowtype;
  v_m      text;
begin
  if v_eu is null or not plt_privado.fn_pode('pcp.pedido.devolver') then
    raise exception 'Você não tem a permissão de devolver ao PCP o que foi tirado.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  if v_card.id is null or v_card.tipo <> 'pedido' then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_pedido from public.pedidos where id = v_card.pedido_id;
  -- não está removido (ou já foi devolvido): um efeito só
  if v_card.removido_pcp_em is null then
    return jsonb_build_object('feito', false, 'motivo', 'nao_removido', 'numero', v_pedido.numero);
  end if;

  v_m := coalesce(current_setting('plt.pcp_aviso_maquinaria', true), '');
  perform set_config('plt.pcp_aviso_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (v_card.id, 'pedido_devolvido_pcp', v_eu, 'interface', v_card.setor_atual_id,
            case when v_card.removido_pcp_motivo = 'oculto'
                 then 'Recuperado dos pedidos ocultos — volta ao PCP para liberar.'
                 else 'Devolvido ao PCP — volta a aguardar liberação.' end,
            jsonb_build_object('numero', v_pedido.numero, 'removido_em', v_card.removido_pcp_em,
                               'motivo_antes', v_card.removido_pcp_motivo, 'texto_antes', v_card.removido_pcp_texto));
  perform set_config('plt.pcp_aviso_maquinaria', v_m, true);

  return jsonb_build_object(
    'feito', true, 'numero', v_pedido.numero,
    -- o Tiny manda (D-132): cancelado, faturado, entregue… o pedido sai da lista
    -- de removidos mas não volta ao quadro — a tela diz isso
    'fora_pelo_tiny', plt_privado.fn_fora_do_pcp(v_pedido.situacao, v_card.volta_pcp_em, null, v_card.pedido_id in (select xexc.pedido_id from public.plt_pedidos_excluidos_tiny xexc), v_card.cancelado_plataforma_em),
    'situacao', v_pedido.situacao,
    'standby', v_card.standby_desde is not null,
    'liberado_completo', v_card.liberado_completo_em is not null,
    -- SESSAO-50: "volta ao PCP com N produtos para liberar" — as vagas abertas (as peças
    -- ocultadas junto perderam o pedido: as vagas delas reabrem; nenhuma volta para coluna)
    'a_liberar', (select count(*)::int from plt_privado.fn_vagas_pedido(v_card.pedido_id) w
                   where w.card_id is null and w.reserva_card_id is null));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_liberar(p_card_id bigint, p_unidades jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario   uuid;
  v_card      public.plt_cards%rowtype;
  v_pcp       bigint;
  v_u         jsonb;
  v_seq       integer;
  v_k         integer;
  v_peca      bigint;
  v_setor     bigint;
  v_etapa     bigint;
  v_codigo    text;
  v_desc      text;
  v_n         integer;
  v_novo      bigint;
  v_alocadas  integer := 0;
  v_liberadas integer := 0;
  v_vinculadas integer := 0;
  v_reaproveitadas integer := 0;
  v_puladas   integer := 0;
  v_cards     bigint[] := '{}';
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode_alguma(array['pcp.pedido.liberar', 'pcp.pedido.liberar_parcial']) then
    raise exception 'Você não tem a permissão de liberar pedido.' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(p_unidades) is distinct from 'array' or jsonb_array_length(p_unidades) = 0 then
    raise exception 'Selecione pelo menos uma unidade para liberar.' using errcode = 'check_violation';
  end if;
  if jsonb_array_length(p_unidades) > 500 then
    raise exception 'No máximo 500 unidades por vez.' using errcode = 'check_violation';
  end if;

  -- A trava do card do pedido/reposição: duas pessoas liberando o mesmo
  -- pedido ao mesmo tempo esperam uma pela outra (a segunda pula o que a
  -- primeira já liberou).
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
   where c.id = p_card_id and c.tipo in ('pedido', 'reposicao') and c.arquivado_em is null
   for update;
  if not found then
    raise exception 'Este card não está mais no PCP (pode ter sido arquivado).' using errcode = 'no_data_found';
  end if;
  -- SESSAO-44 (frente 2): o pedido em rota que ganhou itens novos no Tiny
  -- volta ao PCP só com o que falta — e só isso se libera.
  if v_card.tipo = 'pedido' and v_card.lancado_rotas_em is not null
     and v_card.liberado_completo_em is not null then
    raise exception 'Este pedido já foi lançado para ROTAS.' using errcode = 'check_violation';
  end if;
  select s.id into v_pcp from public.plt_setores s where s.codigo = 'pcp';

  -- 1º as peças do estoque (a sugestão aceita): a unidade nasce pronta no aguardo.
  for v_u in select x from jsonb_array_elements(p_unidades) x where x ? 'peca_card_id' loop
    v_seq  := (v_u ->> 'item_seq')::int;
    v_k    := (v_u ->> 'indice_unidade')::int;
    v_peca := (v_u ->> 'peca_card_id')::bigint;
    if v_card.tipo <> 'pedido' then
      raise exception 'A reposição não usa peça do estoque.' using errcode = 'check_violation';
    end if;
    if plt_privado.fn_vaga_coberta(v_card.pedido_id, v_seq, v_k) then
      v_puladas := v_puladas + 1;
      continue;
    end if;
    v_novo := public.plt_fn_alocar_peca(v_card.id, v_seq, v_k, v_peca);
    v_cards := v_cards || v_novo;
    v_alocadas := v_alocadas + 1;
  end loop;

  -- D-201: 2º as peças SEM DONO que ainda estão em produção — passam a ser
  -- deste pedido onde estão (setor, etapa, quem trabalha e o tempo seguem).
  for v_u in select x from jsonb_array_elements(p_unidades) x where x ? 'peca_producao_id' loop
    v_seq  := (v_u ->> 'item_seq')::int;
    v_k    := (v_u ->> 'indice_unidade')::int;
    v_peca := (v_u ->> 'peca_producao_id')::bigint;
    if v_card.tipo <> 'pedido' then
      raise exception 'A reposição não usa peça que já está em produção.' using errcode = 'check_violation';
    end if;
    if plt_privado.fn_vaga_coberta(v_card.pedido_id, v_seq, v_k) then
      v_puladas := v_puladas + 1;
      continue;
    end if;
    perform plt_privado.fn_vincular_peca_producao(v_card, v_seq, v_k, v_peca, v_usuario);
    v_cards := v_cards || v_peca;
    v_vinculadas := v_vinculadas + 1;
  end loop;

  -- SESSAO-51 (bloco B · D-333): "Usar a mesma peça" — a peça que voltou da produção
  -- ao PCP é desarquivada (com a história e o k/n) na coluna que o PCP escolheu.
  for v_u in select x from jsonb_array_elements(p_unidades) x where x ? 'peca_volta_id' loop
    v_seq   := (v_u ->> 'item_seq')::int;
    v_k     := (v_u ->> 'indice_unidade')::int;
    v_peca  := (v_u ->> 'peca_volta_id')::bigint;
    v_setor := nullif(v_u ->> 'setor_id', '')::bigint;
    v_etapa := nullif(nullif(v_u ->> 'etapa_id', ''), '0')::bigint;
    if v_setor is null
       or not exists (select 1 from public.plt_setores s
                       where s.id = v_setor and s.ativo and s.papel_no_fluxo = 'producao') then
      raise exception 'A peça volta para um setor de produção.' using errcode = 'check_violation';
    end if;
    if v_etapa is not null
       and not exists (select 1 from public.plt_etapas e where e.id = v_etapa and e.setor_id = v_setor and e.ativa
                          and not coalesce(e.cancela_fabricacao, false)) then
      raise exception 'A etapa escolhida não é deste setor (ou foi desativada).' using errcode = 'check_violation';
    end if;
    if v_card.tipo = 'pedido' then
      if plt_privado.fn_vaga_coberta(v_card.pedido_id, v_seq, v_k) then
        v_puladas := v_puladas + 1;
        continue;
      end if;
    elsif exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                   where u.card_pai_id = v_card.id and u.tipo = 'unidade'
                     and u.pedido_id is null and u.indice_unidade = v_k) then
      v_puladas := v_puladas + 1;
      continue;
    end if;
    perform plt_privado.fn_reaproveitar_peca(v_card, v_seq, v_k, v_peca, v_setor, v_etapa, v_usuario);
    v_cards := v_cards || v_peca;
    v_reaproveitadas := v_reaproveitadas + 1;
  end loop;

  -- 3º as que vão para a produção (raio-x 3: só setor de produção).
  for v_u in select x from jsonb_array_elements(p_unidades) x
              where not (x ? 'peca_card_id') and not (x ? 'peca_producao_id') and not (x ? 'peca_volta_id') loop
    v_seq   := (v_u ->> 'item_seq')::int;
    v_k     := (v_u ->> 'indice_unidade')::int;
    v_setor := nullif(v_u ->> 'setor_id', '')::bigint;
    v_etapa := nullif(nullif(v_u ->> 'etapa_id', ''), '0')::bigint;
    if v_setor is null
       or not exists (select 1 from public.plt_setores s
                       where s.id = v_setor and s.ativo and s.papel_no_fluxo = 'producao') then
      raise exception 'O PCP libera a peça para um setor de produção. Peça pronta do estoque vai pela sugestão "usar?" — ela nasce pronta em Pedidos em aguardo.'
        using errcode = 'check_violation';
    end if;
    if v_etapa is not null
       and not exists (select 1 from public.plt_etapas e where e.id = v_etapa and e.setor_id = v_setor and e.ativa) then
      raise exception 'A etapa escolhida não é deste setor (ou foi desativada).' using errcode = 'check_violation';
    end if;
    -- SESSAO-50 (frente 5): liberar direto no CANCELADO / NÃO ENCONTRADO virava laço
    -- (libera → cancela → a vaga volta); quem não vai produzir cancela ou oculta o pedido
    if v_etapa is not null
       and exists (select 1 from public.plt_etapas e where e.id = v_etapa and e.cancela_fabricacao) then
      raise exception 'O PCP não libera direto numa coluna que cancela a fabricação. Se o pedido não vai ser produzido, use "Cancelar pedido" ou "Ocultar do PCP".'
        using errcode = 'check_violation';
    end if;

    if v_card.tipo = 'reposicao' then
      v_codigo := v_card.item_codigo;
      v_desc   := v_card.item_descricao;
      v_n      := v_card.total_unidades;
      if v_seq is distinct from 1 or v_k is null or v_k < 1 or v_k > coalesce(v_n, 0) then
        raise exception 'Esta unidade não existe na reposição.' using errcode = 'check_violation';
      end if;
      -- D-201: a vaga da peça que foi para um pedido continua ocupada.
      if exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                  where u.card_pai_id = v_card.id and u.tipo = 'unidade'
                    and u.pedido_id is null and u.indice_unidade = v_k)
         or exists (select 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
                      join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e on e.card_id = u.id and e.tipo = 'peca_vinculada'
                     where u.card_pai_id = v_card.id and u.tipo = 'unidade' and u.pedido_id is not null
                       and e.dados ->> 'reposicao_card_id' = v_card.id::text
                       and (e.dados ->> 'vaga_reposicao')::int = v_k) then
        v_puladas := v_puladas + 1;
        continue;
      end if;
    else
      v_n := null;
      select v.codigo, v.descricao, v.unidades into v_codigo, v_desc, v_n
        from plt_privado.vw_itens_producao v
       where v.pedido_id = v_card.pedido_id and v.seq = v_seq and v.unidades >= 1;
      if v_n is null or v_k is null or v_k < 1 or v_k > v_n then
        raise exception 'Esta unidade não existe no pedido.' using errcode = 'check_violation';
      end if;
      if plt_privado.fn_vaga_coberta(v_card.pedido_id, v_seq, v_k) then
        v_puladas := v_puladas + 1;
        continue;
      end if;
    end if;

    insert into public.plt_cards
        (tipo, pedido_id, produto_tiny_id, card_pai_id, item_seq, item_codigo, item_descricao,
         indice_unidade, total_unidades, setor_atual_id)
      values
        ('unidade', case when v_card.tipo = 'pedido' then v_card.pedido_id end,
         case when v_card.tipo = 'reposicao' then v_card.produto_tiny_id end,
         v_card.id, v_seq, v_codigo, v_desc, v_k, v_n, v_pcp)
      returning id into v_novo;
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_destino_id)
      values (v_novo, 'card_criado', v_usuario, 'interface', v_pcp);
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, setor_destino_id, etapa_destino_id)
      values (v_novo, 'movimentacao_setor', v_usuario, 'interface', v_pcp, v_setor, v_etapa);
    v_cards := v_cards || v_novo;
    v_liberadas := v_liberadas + 1;
  end loop;

  -- D-201: a peça ligada não passa pelo PCP — o quadro do PCP fica sabendo pelo pedido.
  if v_vinculadas > 0 or v_reaproveitadas > 0 then
    perform plt_privado.fn_avisar('pcp');
  end if;

  -- Sobrou vaga no pedido: é liberação parcial, uma permissão à parte.
  if v_card.tipo = 'pedido' and not plt_privado.fn_pode('pcp.pedido.liberar_parcial')
     and (select c.liberado_completo_em is null from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = v_card.id) then
    raise exception 'Você não tem a permissão de liberar pedido.' using errcode = 'insufficient_privilege';
  end if;

  return jsonb_build_object('alocadas', v_alocadas, 'liberadas', v_liberadas, 'vinculadas', v_vinculadas,
                            'reaproveitadas', v_reaproveitadas,
                            'ja_liberadas', v_puladas, 'cards', to_jsonb(v_cards));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_ocultar(p_card_id bigint, p_com_pecas boolean DEFAULT false, p_chave text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu        uuid := plt_privado.fn_usuario_atual();
  v_card      public.plt_cards%rowtype;
  v_p         public.pedidos%rowtype;
  v_prog      boolean;
  v_pecas     jsonb;
  v_ev        bigint;
  v_m1        text;
  v_m2        text;
  v_m3        text;
  v_m4        text;
  v_produto   bigint;
  v_ocultadas integer := 0;
  v_res       integer := 0;
  r           record;
begin
  if v_eu is null or not plt_privado.fn_pode_alguma(array['pcp.pedido.ocultar', 'pcp.pedido.remover']) then
    raise exception 'Você não tem a permissão de ocultar do PCP.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  if v_card.id is null or v_card.tipo <> 'pedido' then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_p from public.pedidos where id = v_card.pedido_id;
  -- já oculto: um efeito só
  if v_card.removido_pcp_em is not null then
    return jsonb_build_object('feito', false, 'motivo', 'ja_oculto', 'numero', v_p.numero);
  end if;
  if v_card.arquivado_em is not null then
    raise exception 'Este pedido está arquivado.' using errcode = 'check_violation';
  end if;
  if v_card.entrega_evento_id is not null then
    raise exception 'Este pedido já foi entregue.' using errcode = 'check_violation';
  end if;
  v_prog := exists (select 1 from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr where pr.card_id = v_card.id);
  v_pecas := plt_privado.fn_pcp_pecas_ocultar(v_card.id);

  v_m1 := coalesce(current_setting('plt.pcp_aviso_maquinaria', true), '');
  perform set_config('plt.pcp_aviso_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (v_card.id, 'pedido_removido_pcp', v_eu, 'interface', v_card.setor_atual_id,
            case when coalesce(p_com_pecas, false) and coalesce((v_pecas ->> 'ocultaveis')::int, 0) > 0
                 then 'Ocultado do PCP com as peças já liberadas — o Tiny não muda.'
                 else 'Ocultado do PCP — o Tiny não muda.' end,
            jsonb_build_object('motivo', 'oculto', 'texto', null, 'numero', v_p.numero,
                               'com_pecas', coalesce(p_com_pecas, false), 'chave', p_chave,
                               'ocultadas', case when coalesce(p_com_pecas, false)
                                                 then coalesce((v_pecas ->> 'ocultaveis')::int, 0) else 0 end,
                               'ficam', case when coalesce(p_com_pecas, false)
                                             then coalesce((v_pecas ->> 'ficam')::int, 0)
                                             else coalesce((v_pecas ->> 'ocultaveis')::int, 0)
                                                  + coalesce((v_pecas ->> 'ficam')::int, 0) end,
                               'aviso_desde', v_card.pcp_aviso_em))
    returning id into v_ev;
  perform set_config('plt.pcp_aviso_maquinaria', v_m1, true);

  if coalesce(p_com_pecas, false) then
    v_m2 := coalesce(current_setting('plt.pcp_saida_maquinaria', true), '');
    v_m3 := coalesce(current_setting('plt.cancelados_maquinaria', true), '');
    v_m4 := coalesce(current_setting('plt.estoque_maquinaria', true), '');
    perform set_config('plt.pcp_saida_maquinaria', 'on', true);
    -- a marca da limpeza das colunas que cancelam: a maquinaria arquiva a peça (a
    -- regra do arquivar — fn_validar_api — pede admin para o gesto de pessoa)
    perform set_config('plt.cancelados_maquinaria', 'on', true);
    for r in
      select u.id, u.setor_atual_id, u.etapa_atual_id, u.card_pai_id, u.item_codigo, u.item_descricao,
             u.produto_tiny_id, s.nome as setor, et.nome as etapa
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
        left join public.plt_setores s on s.id = u.setor_atual_id
        left join public.plt_etapas et on et.id = u.etapa_atual_id
       where u.pedido_id = v_p.id and u.tipo = 'unidade'
         and u.arquivado_em is null and u.cancelada_em is null
         and not (s.codigo = 'rotas' or u.entrega_evento_id is not null
                  or (v_prog and s.papel_no_fluxo = 'terminal'))
       order by u.id
         for update of u
    loop
      perform plt_privado.fn_fechar_tempo_aberto(r.id, 'Peça ocultada com o pedido no PCP: o tempo aberto fecha antes.');
      v_produto := coalesce(r.produto_tiny_id, plt_privado.fn_produto_do_item(r.item_codigo, r.item_descricao));
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, evento_referencia_id,
                                      setor_origem_id, etapa_origem_id, observacao, dados)
        values (r.id, 'card_oculto', v_eu, 'interface', v_ev, r.setor_atual_id, r.etapa_atual_id,
                format('Ocultada com o pedido %s no PCP.', v_p.numero),
                jsonb_build_object('pedido_id', v_p.id, 'numero', v_p.numero, 'card_pedido_id', v_card.id,
                                   'motivo', 'pedido ocultado no PCP', 'setor', r.setor, 'etapa', r.etapa));
      insert into public.plt_eventos (card_id, tipo, origem, evento_referencia_id, observacao, dados)
        values (r.id, 'unidade_desvinculada', 'automacao', v_ev,
                format('Ocultada com o pedido %s — a peça saiu do pedido (a vaga fica aberta no PCP).', v_p.numero),
                jsonb_build_object(
                  'motivo',          'pedido_ocultado',
                  'pedido_id',       v_p.id,
                  'numero',          v_p.numero,
                  'card_pedido_id',  v_card.id,
                  'produto_tiny_id', v_produto,
                  -- E-254/E-256 (o molde do cancelamento da fabricação)
                  'sem_pai',         v_produto is not null,
                  'card_pai_id',     case when v_produto is null and r.card_pai_id is null then v_card.id end));
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, evento_referencia_id, observacao, dados)
        values (r.id, 'card_arquivado', v_eu, 'interface', v_ev,
                format('Ocultada com o pedido %s no PCP — saiu do quadro (nada é apagado).', v_p.numero),
                jsonb_build_object('motivo', 'pedido_ocultado_pcp', 'pedido_id', v_p.id, 'numero', v_p.numero));
      v_ocultadas := v_ocultadas + 1;
    end loop;

    perform set_config('plt.estoque_maquinaria', 'on', true);
    for r in
      select c.id, c.setor_atual_id, c.reservada_item_seq, c.reservada_indice, c.produto_tiny_id
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
       where c.reservada_pedido_id = v_p.id and c.arquivado_em is null
       order by c.id
         for update
    loop
      insert into public.plt_eventos (card_id, tipo, origem, setor_origem_id, observacao, dados)
        values (r.id, 'peca_reserva_desfeita', 'automacao', r.setor_atual_id,
                format('O pedido %s foi ocultado no PCP — a peça volta a ficar livre.', v_p.numero),
                jsonb_build_object('motivo', 'pedido_ocultado', 'pedido_id', v_p.id,
                                   'numero', v_p.numero, 'item_seq', r.reservada_item_seq,
                                   'indice_unidade', r.reservada_indice, 'produto_tiny_id', r.produto_tiny_id));
      v_res := v_res + 1;
    end loop;
    perform set_config('plt.estoque_maquinaria', v_m4, true);
    perform set_config('plt.cancelados_maquinaria', v_m3, true);
    perform set_config('plt.pcp_saida_maquinaria', v_m2, true);
  end if;

  perform plt_privado.fn_avisar('pcp');
  return jsonb_build_object('feito', true, 'numero', v_p.numero, 'ocultadas', v_ocultadas,
                            'reservas_soltas', v_res, 'dias', plt_privado.fn_ocultos_dias(),
                            'ficam', plt_privado.fn_pcp_pecas_ocultar(v_card.id));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_ocultos_dias(p_dias integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_antes integer := plt_privado.fn_ocultos_dias();
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.pcp.prazo_ocultos') then
    raise exception 'Você não tem a permissão de mudar o prazo dos pedidos ocultos.' using errcode = 'insufficient_privilege';
  end if;
  if p_dias is null or p_dias < 1 or p_dias > 365 then
    raise exception 'Escolha de 1 a 365 dias.' using errcode = 'check_violation';
  end if;
  update public.plt_setores set ocultos_dias = p_dias where codigo = 'pcp';
  if v_antes is distinct from p_dias then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_eu, 'pcp_ocultos_dias', jsonb_build_object('de', v_antes, 'para', p_dias));
  end if;
  perform plt_privado.fn_avisar('pcp');
  return p_dias;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_standby(p_card_id bigint, p_motivo_id bigint DEFAULT NULL::bigint, p_texto text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_card   public.plt_cards%rowtype;
  v_pedido public.pedidos%rowtype;
  v_prog   date;
  v_motivo text;
begin
  if v_eu is null then
    raise exception 'Só usuário ativo da plataforma põe pedido em stand-by.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  if not found then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if v_card.tipo <> 'pedido' then
    raise exception 'Só o card do pedido vai para stand-by.' using errcode = 'check_violation';
  end if;
  -- D-125 item 7: o card de pedido é do PCP/logística, do líder e do admin.
  if not (plt_privado.fn_pode_no_card('pcp.pedido.standby', p_card_id) or (coalesce(current_setting('plt.standby_tiny_adiante', true), '') = 'on' and plt_privado.fn_pode('logistica.peca.liberar'))) then
    raise exception 'Você não tem a permissão de pôr em standby.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_card.standby_desde is not null then
    return jsonb_build_object('feito', false, 'motivo', 'ja_em_standby');
  end if;
  if v_card.arquivado_em is not null then
    raise exception 'Este pedido está arquivado.' using errcode = 'check_violation';
  end if;
  if v_card.liberado_completo_em is not null then
    raise exception 'Este pedido já foi liberado por inteiro — não está mais aguardando no PCP.'
      using errcode = 'check_violation';
  end if;
  if v_card.entrega_evento_id is not null then
    raise exception 'Este pedido já foi entregue.' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.plt_setores s
                  where s.id = v_card.setor_atual_id and s.papel_no_fluxo = 'entrada') then
    raise exception 'O stand-by é do pedido que está no PCP.' using errcode = 'check_violation';
  end if;
  -- SESSAO-48 (frente 2): o pedido que o PCP tirou da linha de produção não espera no PCP
  if v_card.removido_pcp_em is not null then
    raise exception 'Este pedido foi removido do PCP — devolva-o ao PCP (aba Cancelados e removidos) antes de pôr em stand-by.'
      using errcode = 'check_violation';
  end if;
  select * into v_pedido from public.pedidos where id = v_card.pedido_id;
  -- SESSAO-47: a regra única (D-132 + a marca). E a peça liberada com "não lançar
  -- agora" segura o pedido mesmo com o Tiny adiante (Faturado, Pronto para envio,
  -- Enviado) — a porta de liberar peça liga a marca; antes o gesto inteiro caía.
  if v_pedido.id is null
     or (plt_privado.fn_fora_do_pcp(v_pedido.situacao, v_card.volta_pcp_em, v_card.removido_pcp_em, v_card.pedido_id in (select xexc.pedido_id from public.plt_pedidos_excluidos_tiny xexc), v_card.cancelado_plataforma_em)
         and not (coalesce(current_setting('plt.standby_tiny_adiante', true), '') = 'on'
                  and plt_privado.fn_tiny_adiantou(v_pedido.situacao))) then
    raise exception 'O Tiny já levou este pedido adiante — ele não espera no PCP.' using errcode = 'check_violation';
  end if;
  -- D-171: a rota não leva pedido em stand-by — o programado sai da
  -- programação antes (nada some calado de "Já programadas").
  select pr.data_entrega into v_prog from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr where pr.card_id = v_card.id;
  if v_prog is not null then
    raise exception 'Este pedido está programado para a entrega de % — tire da programação antes de pôr em stand-by.',
      to_char(v_prog, 'DD/MM') using errcode = 'check_violation';
  end if;
  v_motivo := plt_privado.fn_motivo_da_lista('standby', p_motivo_id, p_texto);

  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (v_card.id, 'pedido_standby_entrou', v_eu, 'interface', v_card.setor_atual_id, v_motivo,
            jsonb_build_object('motivo_id', p_motivo_id, 'motivo', v_motivo, 'numero', v_pedido.numero));

  return jsonb_build_object('feito', true, 'numero', v_pedido.numero, 'motivo', v_motivo);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pcp_standby_sair(p_card_id bigint, p_destino text, p_observacao text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_card     public.plt_cards%rowtype;
  v_numero   integer;
  v_producao integer;
  v_obs      text := nullif(left(btrim(coalesce(p_observacao, '')), 200), '');
  v_res      jsonb := '{}'::jsonb;
begin
  if v_eu is null then
    raise exception 'Só usuário ativo da plataforma tira pedido do stand-by.' using errcode = 'insufficient_privilege';
  end if;
  if p_destino is null or p_destino not in ('aguardando', 'entregas') then
    raise exception 'Escolha para onde o pedido vai: aguardando liberação ou as entregas.' using errcode = 'check_violation';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  if not found or v_card.tipo <> 'pedido' then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_no_card('pcp.pedido.standby', p_card_id) then
    raise exception 'Você não tem a permissão de pôr em standby.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_card.standby_desde is null then
    raise exception 'Este pedido não está em stand-by.' using errcode = 'check_violation';
  end if;
  if v_card.arquivado_em is not null then
    raise exception 'Este pedido está arquivado.' using errcode = 'check_violation';
  end if;
  select p.numero into v_numero from public.pedidos p where p.id = v_card.pedido_id;

  if p_destino = 'entregas' then
    if plt_privado.fn_pedido_cancelado(v_card.pedido_id) then
      raise exception 'Este pedido foi cancelado no Tiny — não vai para as entregas.' using errcode = 'check_violation';
    end if;
    -- D-170: a peça que está na produção não é arrancada de lá.
    select count(*)::int into v_producao
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
      join public.plt_setores s on s.id = u.setor_atual_id and s.papel_no_fluxo = 'producao'
     where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.arquivado_em is null;
    if v_producao > 0 then
      raise exception '% deste pedido % na produção — espere ficar pronto ou devolva o pedido para aguardando liberação.',
        case when v_producao = 1 then '1 peça' else v_producao || ' peças' end,
        case when v_producao = 1 then 'está' else 'estão' end
        using errcode = 'check_violation';
    end if;
  end if;

  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao,
                                  evento_referencia_id, dados)
    values (v_card.id, 'pedido_standby_saiu', v_eu, 'interface', v_card.setor_atual_id,
            coalesce(v_obs, case p_destino when 'entregas' then 'Lançado direto para as entregas.'
                                           else 'Devolvido para aguardando liberação.' end),
            v_card.standby_evento_id,
            jsonb_build_object('destino', p_destino, 'numero', v_numero,
                               'motivo_do_standby', v_card.standby_motivo));

  -- D-170: a MESMA maquinaria do "Concluído" (chamada, não recriada): as peças
  -- que faltam nascem prontas na Expedição (a reservada pela venda é usada).
  if p_destino = 'entregas' then
    v_res := plt_privado.fn_concluir_pedido(v_card.id, v_eu);
  end if;

  return jsonb_build_object('feito', true, 'destino', p_destino, 'numero', v_numero) || v_res;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_peca_cancelada_recuperar(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_card public.plt_cards%rowtype;
  v_fila bigint;
  v_nome text;
  v_m    text;
  v_ev   bigint;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para recuperar a peça.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('producao.card.recuperar') then
    raise exception 'Você não tem a permissão de recuperar peça cancelada.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id for update;
  if v_card.id is null or v_card.tipo <> 'unidade' then
    raise exception 'Peça não encontrada.' using errcode = 'no_data_found';
  end if;
  -- já recuperada (ou nunca cancelada): um efeito só
  if v_card.cancelada_em is null then
    return jsonb_build_object('feito', false, 'motivo', 'nao_cancelada');
  end if;
  select e.id, e.nome into v_fila, v_nome
    from public.plt_etapas e
   where e.setor_id = v_card.setor_atual_id and e.eh_fila and e.ativa
   order by e.ordem, e.id
   limit 1;
  if v_fila is null then
    raise exception 'O setor desta peça não tem a coluna da fila — confira em Configurações → Setores e etapas.'
      using errcode = 'check_violation';
  end if;

  if v_card.arquivado_em is not null then
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, observacao, dados)
      values (v_card.id, 'card_desarquivado', v_eu, 'interface', v_card.setor_atual_id, v_card.etapa_atual_id,
              'Peça recuperada pelo administrador — volta para a fila.',
              jsonb_build_object('motivo', 'recuperar_cancelada'));
  end if;
  v_m := coalesce(current_setting('plt.retomada_sem_dono', true), '');
  perform set_config('plt.retomada_sem_dono', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id,
                                  setor_destino_id, etapa_destino_id, observacao)
    values (v_card.id, 'movimentacao_etapa', v_eu, 'interface', v_card.setor_atual_id, v_card.etapa_atual_id,
            v_card.setor_atual_id, v_fila, 'Peça recuperada — volta para a fila do setor.')
    returning id into v_ev;
  perform set_config('plt.retomada_sem_dono', v_m, true);
  return jsonb_build_object('feito', true, 'evento_id', v_ev, 'setor_id', v_card.setor_atual_id,
                            'etapa_id', v_fila, 'etapa', v_nome);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedido_data_entrega(p_pedido_id bigint, p_data date, p_remover boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  -- SESSAO-76: muda a data de entrega do pedido real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('pedidos.entrega.mudar_data') then
    raise exception 'Você não tem a permissão de mudar a data da entrega.' using errcode = 'insufficient_privilege';
  end if;
  -- SESSAO-79: o miolo mora em plt_privado.fn_mudar_data_entrega (o "não entregue" usa o mesmo)
  return plt_privado.fn_mudar_data_entrega(p_pedido_id, p_data, p_remover, v_eu, '{}'::jsonb);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedido_devolver(p_card_id bigint, p_motivo_id bigint, p_observacao text DEFAULT NULL::text, p_pecas bigint[] DEFAULT NULL::bigint[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario  uuid;
  v_card     public.plt_cards%rowtype;
  v_motivo   text;
  v_numero   integer;
  v_dev      bigint;
  v_evento   bigint;
  v_entregue boolean;
  v_pecas    bigint[];
  v_marca_d  text;
  v_marca_e  text;
  v_avisados integer;
  r          record;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('pedidos.pedido.devolver') then
    raise exception 'Você não tem a permissão de devolver o pedido.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido' for update;
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  select p.numero into v_numero from public.pedidos p where p.id = v_card.pedido_id;

  -- Lei §10: o mesmo toque repetido = um efeito só.
  if v_card.devolucao_evento_id is not null then
    if exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                where e.id = v_card.devolucao_evento_id and e.usuario_id = v_usuario
                  and e.ocorrido_em > now() - interval '10 minutes') then
      return jsonb_build_object('evento_id', v_card.devolucao_evento_id, 'repetido', true);
    end if;
    raise exception 'O pedido % já está em decisão pós devolução.', v_numero using errcode = 'check_violation';
  end if;

  select m.texto into v_motivo from public.plt_motivos m
   where m.id = p_motivo_id and m.tipo = 'devolucao' and m.ativo;
  if v_motivo is null then
    raise exception 'Escolha o motivo da devolução.' using errcode = 'check_violation';
  end if;

  v_entregue := v_card.entrega_evento_id is not null;
  select s.id into v_dev from public.plt_setores s where s.codigo = 'devolucao';
  if v_dev is null then
    raise exception 'O lugar "Em decisão pós devolução" não está cadastrado — fale com o admin.' using errcode = 'no_data_found';
  end if;

  if v_entregue then
    -- As peças que saíram com a entrega vigente (e ainda não voltaram).
    select array_agg(u.id order by u.id) into v_pecas
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
     where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.arquivado_em is not null
       and (p_pecas is null or u.id = any (p_pecas))
       and exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) a
                    where a.card_id = u.id and a.tipo = 'card_arquivado'
                      and (a.dados ->> 'entrega_evento_id')::bigint = v_card.entrega_evento_id
                      and a.id = (select max(a2.id) from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) a2
                                   where a2.card_id = u.id and a2.tipo = 'card_arquivado'));
  else
    -- SESSAO-38 (D-156): o programado (lançado ou não) também se devolve antes
    -- da entrega — as peças prontas saem do aguardo ou da ROTAS.
    if v_card.lancado_rotas_em is null
       and not exists (select 1 from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr where pr.card_id = v_card.id) then
      raise exception 'O pedido % não está programado, na ROTAS nem entregue — não há o que devolver.', v_numero
        using errcode = 'check_violation';
    end if;
    select array_agg(u.id order by u.id) into v_pecas
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u
      join public.plt_setores s on s.id = u.setor_atual_id and s.codigo in ('rotas', 'aguardo')
     where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade' and u.arquivado_em is null
       and (p_pecas is null or u.id = any (p_pecas));
  end if;
  if v_pecas is null or array_length(v_pecas, 1) is null then
    raise exception 'Nenhuma peça do pedido % para devolver.', v_numero using errcode = 'check_violation';
  end if;

  v_marca_d := current_setting('plt.devolucao_maquinaria', true);
  v_marca_e := current_setting('plt.entrega_maquinaria', true);
  perform set_config('plt.devolucao_maquinaria', 'on', true);
  perform set_config('plt.entrega_maquinaria', 'on', true);

  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (v_card.id, 'pedido_devolvido', v_usuario, 'interface',
            v_motivo || coalesce(' — ' || nullif(btrim(p_observacao), ''), ''),
            jsonb_build_object('fonte', 'plataforma', 'numero', v_numero, 'motivo_id', p_motivo_id,
                               'motivo', v_motivo, 'observacao', nullif(btrim(p_observacao), ''),
                               'entregue', v_entregue, 'entrega_evento_id', v_card.entrega_evento_id,
                               'pecas', to_jsonb(v_pecas)))
    returning id into v_evento;
  -- Pedido ainda na ROTAS: sai da programação (o caminhão não o leva mais).
  if not v_entregue then
    delete from public.plt_programacoes where card_id = v_card.id;
  end if;

  for r in
    select c.id, c.setor_atual_id, c.etapa_atual_id, c.arquivado_em
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = any (v_pecas) order by c.id for update
  loop
    if r.arquivado_em is not null then
      insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, observacao, dados)
        values (r.id, 'card_desarquivado', v_usuario, 'interface', r.setor_atual_id, r.etapa_atual_id,
                'Pedido devolvido — a peça voltou do cliente.',
                jsonb_build_object('motivo', 'devolucao', 'devolucao_evento_id', v_evento));
    end if;
    insert into public.plt_eventos
        (card_id, tipo, usuario_id, origem, setor_origem_id, etapa_origem_id, setor_destino_id,
         observacao, dados)
      values (r.id, 'movimentacao_setor', v_usuario, 'interface',
              (select c.setor_atual_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = r.id),
              (select c.etapa_atual_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c where c.id = r.id),
              v_dev, 'Pedido devolvido — a peça espera a decisão da logística.',
              jsonb_build_object('motivo', 'devolucao', 'devolucao_evento_id', v_evento));
  end loop;

  perform set_config('plt.devolucao_maquinaria', coalesce(v_marca_d, ''), true);
  perform set_config('plt.entrega_maquinaria', coalesce(v_marca_e, ''), true);

  v_avisados := plt_privado.fn_avisar_logistica(
    v_evento, v_card.id, 'devolucao_decidir',
    'Pedido ' || coalesce(v_numero::text, '') || ' devolvido — decidir a situação',
    (select u.nome from public.plt_usuarios u where u.id = v_usuario) || ' marcou o pedido '
      || coalesce(v_numero::text, '') || ' como devolvido (' || v_motivo || '). '
      || array_length(v_pecas, 1) || ' peça(s) esperam a decisão em Estoque → Em decisão pós devolução.',
    v_usuario);

  return jsonb_build_object('evento_id', v_evento, 'pecas', array_length(v_pecas, 1),
                            'entregue', v_entregue, 'avisados', v_avisados);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedido_endereco_restaurar(p_pedido_id bigint, p_tiny boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-76: muda o endereço do pedido real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  return plt_privado.fn_endereco_mudar(p_pedido_id, null, null, null, p_tiny);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pedido_endereco_salvar(p_pedido_id bigint, p_endereco jsonb, p_latitude double precision DEFAULT NULL::double precision, p_longitude double precision DEFAULT NULL::double precision, p_tiny boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-76: muda o endereço do pedido real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if p_endereco is null then
    raise exception 'Escreva o endereço novo.' using errcode = 'check_violation';
  end if;
  return plt_privado.fn_endereco_mudar(p_pedido_id, p_endereco, p_latitude, p_longitude, p_tiny);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pessoa_ajustar(p_usuario_id uuid, p_extra text[], p_tiradas text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_u       public.plt_usuarios%rowtype;
  v_cargo   text[];
  v_extra   text[];
  v_tiradas text[];
begin
  -- SESSAO-76: mexe no cadastro de uma pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_u from public.plt_usuarios where id = p_usuario_id for update;
  if v_eu is null or v_u.id is null or not plt_privado.fn_pode('configuracoes.permissoes.ajustar')
     or not plt_privado.fn_eh_do_meu_time(p_usuario_id) then
    raise exception 'Você só ajusta as permissões de quem é do seu time.' using errcode = 'insufficient_privilege';
  end if;
  if v_u.conta_tablet or v_u.nivel = 'super_admin' then
    raise exception 'Esta conta não tem ajuste de permissão.' using errcode = 'check_violation';
  end if;
  perform plt_privado.fn_permissoes_conferir(coalesce(p_extra, '{}') || coalesce(p_tiradas, '{}'));
  select plt_privado.fn_permissoes_calcular(c.nivel, c.permissoes, '{}', '{}') into v_cargo
    from public.plt_cargos c where c.id = v_u.cargo_id;
  -- extra que o cargo já dá (e tirada que ele não tem) não é ajuste
  v_extra := array(select distinct x from unnest(coalesce(p_extra, '{}')) x where not (x = any (coalesce(v_cargo, '{}'))) order by x);
  v_tiradas := array(select distinct x from unnest(coalesce(p_tiradas, '{}')) x where x = any (coalesce(v_cargo, '{}')) order by x);
  if exists (
       (select unnest(v_extra) except select unnest(v_u.permissoes_extra))
       union all (select unnest(v_u.permissoes_extra) except select unnest(v_extra))
       union all (select unnest(v_tiradas) except select unnest(v_u.permissoes_tiradas))
       union all (select unnest(v_u.permissoes_tiradas) except select unnest(v_tiradas))
       except select unnest(plt_privado.fn_permissoes_que_posso_dar(v_eu))) then
    raise exception 'Você não tem esta permissão, então não pode dar nem tirar.' using errcode = 'insufficient_privilege';
  end if;
  if 'configuracoes.permissoes.ajustar' = any (v_tiradas) and plt_privado.fn_ultimo_que_administra(p_usuario_id) then
    raise exception 'Alguém precisa continuar podendo mexer nas permissões.' using errcode = 'check_violation';
  end if;
  update public.plt_usuarios set permissoes_extra = v_extra, permissoes_tiradas = v_tiradas where id = p_usuario_id;
  return public.plt_fn_pessoa_permissoes(p_usuario_id);
end $function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pessoa_cargo(p_usuario_id uuid, p_cargo_id bigint, p_areas text[] DEFAULT NULL::text[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_u  public.plt_usuarios%rowtype;
  v_c  public.plt_cargos%rowtype;
begin
  -- SESSAO-76: mexe no cadastro de uma pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_u from public.plt_usuarios where id = p_usuario_id for update;
  if v_eu is null or v_u.id is null or not plt_privado.fn_pode('configuracoes.permissoes.ajustar')
     or not plt_privado.fn_eh_do_meu_time(p_usuario_id) then
    raise exception 'Você só troca o cargo de quem é do seu time.' using errcode = 'insufficient_privilege';
  end if;
  if v_u.conta_tablet then
    raise exception 'A conta do tablet de um setor não troca de cargo.' using errcode = 'check_violation';
  end if;
  if p_cargo_id is distinct from v_u.cargo_id and not plt_privado.fn_posso_dar_cargo(p_cargo_id) then
    raise exception 'Você não pode dar este cargo.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from public.plt_cargos where id = p_cargo_id;
  if p_areas is not null and exists (select 1 from unnest(p_areas) x where not exists
       (select 1 from public.plt_cargos a where a.tipo = 'area' and a.chave = x and a.arquivado_em is null)) then
    raise exception 'Escolha uma área que exista.' using errcode = 'check_violation';
  end if;
  -- só o super admin define a área de um admin; o gestor não muda a área de ninguém
  if p_areas is not null and not plt_privado.fn_sou_super()
     and (v_c.nivel = 'admin' or not plt_privado.fn_pode('configuracoes.equipe.editar')) then
    raise exception 'Você não pode mudar a área desta pessoa.' using errcode = 'insufficient_privilege';
  end if;
  if plt_privado.fn_ultimo_que_administra(p_usuario_id)
     and not ('*' = any (v_c.permissoes) or 'configuracoes.permissoes.ajustar' = any (v_c.permissoes) or v_c.nivel = 'super_admin') then
    raise exception 'Alguém precisa continuar podendo mexer nas permissões.' using errcode = 'check_violation';
  end if;
  if v_u.nivel = 'super_admin' and v_c.nivel <> 'super_admin'
     and not exists (select 1 from public.plt_usuarios u where u.nivel = 'super_admin' and u.ativo and u.id <> v_u.id) then
    raise exception 'A plataforma precisa de pelo menos uma pessoa neste nível.' using errcode = 'check_violation';
  end if;
  update public.plt_usuarios
     set cargo_id = p_cargo_id,
         areas = coalesce(p_areas, case when p_cargo_id is distinct from cargo_id then array[v_c.area] else areas end)
   where id = p_usuario_id;
end $function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pessoa_entrar(p_setor_id bigint, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_pessoa uuid := plt_privado.fn_pessoa_do_gesto(p_operador_id);
begin
  -- SESSAO-76: mexe na presença e no tempo da pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_presenca_entrada(v_pessoa, p_setor_id, 'interface', plt_privado.fn_usuario_atual());
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pessoa_pausar(p_motivo_id bigint DEFAULT NULL::bigint, p_texto text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_pessoa uuid := plt_privado.fn_pessoa_do_gesto(p_operador_id);
  v_motivo text := plt_privado.fn_motivo_da_lista('pausa', p_motivo_id, p_texto);
  v_card   record;
  v_n      integer := 0;
begin
  -- SESSAO-76: mexe na presença e no tempo da pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  for v_card in
    select c.id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.executor_atual_id = v_pessoa and c.pausado_em is null
       and c.arquivado_em is null and c.concluido_em is null
  loop
    insert into public.plt_eventos (card_id, tipo, origem, usuario_id, dados)
      values (v_card.id, 'execucao_pausada', 'interface', v_pessoa,
              jsonb_build_object('motivo', v_motivo, 'motivo_id', p_motivo_id, 'pausa_geral', true));
    v_n := v_n + 1;
  end loop;
  for v_card in
    select a.card_id as id from (select * from public.plt_auxilios where (plt_auxilios.espiao is null or plt_auxilios.espiao = plt_privado.fn_espiao_atual())) a
     where a.usuario_id = v_pessoa and a.encerrado_em is null and a.pausado_em is null
  loop
    insert into public.plt_eventos (card_id, tipo, origem, usuario_id, dados)
      values (v_card.id, 'auxilio_pausado', 'interface', v_pessoa,
              jsonb_build_object('motivo', v_motivo, 'motivo_id', p_motivo_id, 'pausa_geral', true));
    v_n := v_n + 1;
  end loop;
  perform plt_privado.fn_presenca_recalcular(v_pessoa);
  return v_n;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_pessoa_sair(p_motivo_id bigint DEFAULT NULL::bigint, p_texto text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_pessoa uuid := plt_privado.fn_pessoa_do_gesto(p_operador_id);
  v_motivo text := plt_privado.fn_motivo_da_lista('saida', p_motivo_id, p_texto);
  v_card   record;
  v_n      integer := 0;
begin
  -- SESSAO-76: mexe na presença e no tempo da pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  for v_card in
    select c.id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.executor_atual_id = v_pessoa and c.pausado_em is null
       and c.arquivado_em is null and c.concluido_em is null
  loop
    insert into public.plt_eventos (card_id, tipo, origem, usuario_id, dados)
      values (v_card.id, 'execucao_pausada', 'interface', v_pessoa,
              jsonb_build_object('motivo', v_motivo, 'motivo_id', p_motivo_id, 'saida', true));
    v_n := v_n + 1;
  end loop;
  -- quem estava como auxiliar SAI do card — o card segue intacto para quem ficou
  for v_card in
    select a.card_id as id from (select * from public.plt_auxilios where (plt_auxilios.espiao is null or plt_auxilios.espiao = plt_privado.fn_espiao_atual())) a
     where a.usuario_id = v_pessoa and a.encerrado_em is null
  loop
    insert into public.plt_eventos (card_id, tipo, origem, usuario_id, dados)
      values (v_card.id, 'auxilio_encerrado', 'interface', v_pessoa, jsonb_build_object('como', 'saida'));
    v_n := v_n + 1;
  end loop;
  perform plt_privado.fn_presenca_saida(v_pessoa, v_motivo, 'interface', plt_privado.fn_usuario_atual());
  return v_n;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_produto_definir_tipo(p_tiny_id bigint, p_tipo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_antes  text;
  v_depois text;
begin
  -- SESSAO-76: muda o cadastro e os números do estoque real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('configuracoes.produtos.gerir') then
    raise exception 'Você não tem a permissão de classificar os produtos.' using errcode = 'insufficient_privilege';
  end if;
  if p_tipo is not null and p_tipo not in ('movel', 'insumo', 'peca') then
    raise exception 'O tipo é móvel, insumo ou peça.' using errcode = 'check_violation';
  end if;
  select pr.tipo_estoque_efetivo into v_antes from public.produtos pr where pr.tiny_id = p_tiny_id;
  if not found then
    raise exception 'Produto não encontrado no catálogo.' using errcode = 'no_data_found';
  end if;
  update public.produtos set tipo_estoque = p_tipo where tiny_id = p_tiny_id
  returning tipo_estoque_efetivo into v_depois;
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_eu, 'produto_tipo_definido', null,
          jsonb_build_object('tiny_id', p_tiny_id, 'de', v_antes, 'para', v_depois, 'a_mao', p_tipo is not null));
  -- deixou de ser (ou virou) móvel: a posição no ranking das vendas muda na hora
  if v_antes is distinct from v_depois and (v_antes = 'movel' or v_depois = 'movel') then
    perform plt_privado.fn_estoque_vendas_atualizar();
  end if;
  return v_depois;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_programacao_nao_avisar(p_card_id bigint, p_nao_avisar boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_prog public.plt_programacoes%rowtype;
begin
  if v_eu is null or not plt_privado.fn_pode('rotas.programacao.programar') then
    raise exception 'Você não tem a permissão de programar um pedido.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_prog from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) plt_programacoes where card_id = p_card_id for update;
  if v_prog.card_id is null then
    raise exception 'Este pedido não está programado.' using errcode = 'no_data_found';
  end if;
  if v_prog.nao_avisar is distinct from coalesce(p_nao_avisar, false) then
    update public.plt_programacoes set nao_avisar = coalesce(p_nao_avisar, false) where card_id = p_card_id;
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, case when coalesce(p_nao_avisar, false) then 'aviso_entrega_nao_avisar' else 'aviso_entrega_avisar' end,
            '/fabrica/rotas/programacao',
            jsonb_build_object('card_id', p_card_id, 'data', v_prog.data_entrega));
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_programar_entrega(p_card_id bigint, p_data date, p_caminhao_id bigint, p_rota integer DEFAULT NULL::integer, p_ordem_origem jsonb DEFAULT NULL::jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_card    public.plt_cards%rowtype;
  v_atual   public.plt_programacoes%rowtype;
  v_rota    integer;
  v_nova    boolean;
  v_id      bigint;
  v_muda    boolean;
  v_entrou  boolean;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma programa entregas.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode_alguma(array['rotas.programacao.programar', 'rotas.rota.montar']) then
    raise exception 'Você não tem a permissão de programar um pedido.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_data is null then
    raise exception 'Escolha o dia da entrega.' using errcode = 'check_violation';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards
   where id = p_card_id and tipo = 'pedido' and arquivado_em is null;
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  -- D-45: reprograma a qualquer instante, nunca depois de entregue.
  if plt_privado.fn_entregue(p_card_id) then
    raise exception 'Este pedido já foi entregue — a programação não muda mais.' using errcode = 'check_violation';
  end if;
  -- SESSAO-38 (D-156): o "lançado para ROTAS" deixou de ser exigência — todo
  -- pedido VIVO se programa (pronto, em produção ou ainda no PCP). A regra dos
  -- candidatos é uma só: plt_privado.vw_pedidos_para_rota.
  if not exists (select 1 from plt_privado.vw_pedidos_para_rota v where v.card_id = p_card_id) then
    if plt_privado.fn_pedido_cancelado(v_card.pedido_id) then
      raise exception 'Este pedido foi cancelado no Tiny — não vai para a rota.' using errcode = 'check_violation';
    elsif v_card.devolucao_evento_id is not null then
      raise exception 'Este pedido está em decisão pós devolução — decida a situação das peças antes de programar.'
        using errcode = 'check_violation';
    end if;
    raise exception 'Este pedido não está mais em andamento (encerrado no Tiny ou sem peça na fábrica) — não vai para a rota.'
      using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.plt_caminhoes cm
                  where cm.id = p_caminhao_id and cm.arquivado_em is null) then
    raise exception 'Caminhão não encontrado ou arquivado — escolha outro.' using errcode = 'no_data_found';
  end if;

  -- SESSAO-31 (D-128): sem rota dita, o pedido fica na rota em que já está
  -- (mesmo dia e caminhão) ou entra na última rota do caminhão no dia.
  select * into v_atual from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) plt_programacoes where card_id = p_card_id;
  v_rota := coalesce(p_rota,
                     case when v_atual.card_id is not null and v_atual.data_entrega = p_data
                               and v_atual.caminhao_id = p_caminhao_id then v_atual.rota::int end,
                     plt_privado.fn_rota_padrao(p_data, p_caminhao_id));
  if v_rota < 1 or v_rota > 20 then
    raise exception 'A rota vai de 1 a 20 no mesmo dia e caminhão.' using errcode = 'check_violation';
  end if;
  v_nova := not exists (select 1 from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
                         where pr.data_entrega = p_data and pr.caminhao_id = p_caminhao_id
                           and pr.rota = v_rota and pr.card_id <> p_card_id);

  -- SESSAO-56 (bloco B): o pedido está SAINDO de uma rota (outro dia, caminhão ou rota)?
  v_muda := v_atual.card_id is not null
            and (v_atual.data_entrega is distinct from p_data
                 or v_atual.caminhao_id is distinct from p_caminhao_id
                 or v_atual.rota        is distinct from v_rota);

  -- SESSAO-56 (ajustes): o pedido está ENTRANDO numa rota (não estava em
  -- nenhuma, ou veio de outra) → ganha o lugar mais perto lá (fn_rota_inserir)
  v_entrou := v_atual.card_id is null or v_muda;

  insert into public.plt_programacoes as pr
         (card_id, data_entrega, caminhao_id, rota, criado_por_id, atualizado_por_id)
       values (p_card_id, p_data, p_caminhao_id, v_rota, v_usuario, v_usuario)
  on conflict (card_id) do update
     set data_entrega = excluded.data_entrega,
         caminhao_id  = excluded.caminhao_id,
         rota         = excluded.rota,
         atualizado_por_id = excluded.atualizado_por_id,
         -- SESSAO-28 (D-109): noutro dia/caminhão (ou noutra rota — D-128) a
         -- ordem antiga não vale. ↪️ SESSAO-56 (ajustes): logo abaixo o pedido
         -- ganha o lugar mais perto na rota nova (fn_rota_inserir).
         ordem = case when pr.data_entrega is distinct from excluded.data_entrega
                        or pr.caminhao_id  is distinct from excluded.caminhao_id
                        or pr.rota         is distinct from excluded.rota
                      then null else pr.ordem end
  returning id into v_id;

  if v_nova then
    perform plt_privado.fn_equipe_herdar(p_data, p_caminhao_id, v_rota, v_usuario);
  end if;
  -- SESSAO-56 (bloco B): o pedido SAIU de uma rota → os que ficaram nela
  -- mantêm a ordem que a tela mostrava (sem a lista — o site de antes — nada muda)
  if v_muda then
    perform plt_privado.fn_rota_ordem_que_fica(v_atual.data_entrega, v_atual.caminhao_id, v_atual.rota::int, p_ordem_origem);
  end if;
  -- SESSAO-56 (ajustes — resposta do dono, 23/11): quem entra numa rota vai para
  -- o lugar mais perto na sequência (rota vazia = 1ª parada; sem ponto = fim).
  -- Na MONTAGEM (marca plt.rota_montagem) não: o bloco novo vai no fim, na ordem dela.
  if v_entrou and coalesce(current_setting('plt.rota_montagem', true), '') <> 'on' then
    perform plt_privado.fn_rota_inserir(p_data, p_caminhao_id, v_rota, 'p', p_card_id);
  end if;
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_programar_rota_paradas(p_data date, p_caminhao_id bigint, p_rota integer, p_card_ids bigint[], p_paradas jsonb, p_ordem jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_mapa   jsonb := '{}'::jsonb;
  v_par    jsonb;
  v_id     bigint;
  v_ordem  jsonb;
  v_resto  jsonb;
  v_marca  text;
begin
  if v_eu is null or not plt_privado.fn_pode('rotas.rota.montar') then
    raise exception 'Você não tem a permissão de montar e ordenar a rota.' using errcode = 'insufficient_privilege';
  end if;
  -- SESSAO-56 (ajustes): a MONTAGEM não usa o "lugar mais perto" — as paradas
  -- novas entram sem ele e a ordem da tela (ou o fim) decide (provisória)
  v_marca := current_setting('plt.rota_montagem', true);
  perform set_config('plt.rota_montagem', 'on', true);
  if coalesce(array_length(p_card_ids, 1), 0) > 0 then
    perform public.plt_fn_programar_rota(p_data, p_caminhao_id, p_card_ids, null::bigint[], p_rota);
  end if;
  for v_par in select * from jsonb_array_elements(coalesce(p_paradas, '[]'::jsonb))
  loop
    v_id := (public.plt_fn_parada_avulsa_salvar(
      null, p_data, p_caminhao_id, p_rota, v_par ->> 'titulo', v_par ->> 'endereco',
      (v_par ->> 'latitude')::double precision, (v_par ->> 'longitude')::double precision,
      v_par ->> 'observacao', null, null) ->> 'id')::bigint;
    v_mapa := v_mapa || jsonb_build_object(v_par ->> 'k', v_id);
  end loop;
  perform set_config('plt.rota_montagem', coalesce(v_marca, ''), true);
  if p_ordem is not null and jsonb_array_length(p_ordem) > 0 then
    -- a ordem da tela (o novo + o que a rota já tinha, que vai depois, na ordem dele)
    select jsonb_agg(case when e ->> 't' = 'n' then jsonb_build_object('t', 'a', 'id', (v_mapa ->> (e ->> 'k'))::bigint)
                          else e end order by i)
      into v_ordem
      from jsonb_array_elements(p_ordem) with ordinality as t(e, i);
    select coalesce(jsonb_agg(x.e order by x.o nulls last, x.k), '[]'::jsonb) into v_resto from (
      select jsonb_build_object('t', 'p', 'id', pr.card_id) as e, pr.ordem as o, 'p' || pr.card_id as k
        from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pr.card_id
       where pr.data_entrega = p_data and pr.caminhao_id = p_caminhao_id and pr.rota = p_rota
         and pc.entrega_evento_id is null and pc.arquivado_em is null and not (pr.card_id = any (coalesce(p_card_ids, '{}'::bigint[])))
      union all
      select jsonb_build_object('t', 'a', 'id', pa.id), pa.ordem, 'a' || pa.id
        from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) pa
       where pa.data_entrega = p_data and pa.caminhao_id = p_caminhao_id and pa.rota = p_rota
         and pa.removida_em is null and not exists (select 1 from jsonb_each_text(v_mapa) m where m.value::bigint = pa.id)
    ) x;
    perform plt_privado.fn_rota_aplicar_ordem(p_data, p_caminhao_id, p_rota, v_ordem || v_resto);
  end if;
  return jsonb_build_object('paradas', v_mapa);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_registrar_entrega(p_card_id bigint, p_observacao text DEFAULT NULL::text, p_confirmar_incompleto boolean DEFAULT false, p_dia date DEFAULT NULL::date)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario  uuid;
  v_card     public.plt_cards%rowtype;
  v_total    integer;
  v_em_rotas integer;
  v_ret      jsonb;
  v_obs      text;
  v_hoje     date := (now() at time zone 'America/Fortaleza')::date;
  v_quando   timestamptz;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma registra entrega.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_alcanca_entrega(p_card_id) then
    raise exception 'Você não tem a permissão de confirmar entrega (todas).'
      using errcode = 'insufficient_privilege';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido' for update;
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  -- SESSAO-47: o dia escolhido — a regra mora em fn_entrega_instante (nunca
  -- futuro, nunca antes da chegada; dia passado = o fim do expediente dele).
  -- Sem dia, ou hoje: agora, como sempre.
  if p_dia is not null and p_dia <> v_hoje then
    v_quando := plt_privado.fn_entrega_instante(p_dia, v_card.criado_em);
  end if;
  -- SESSAO-38 (D-156): sem o "lançado para ROTAS" — o pedido programado (ou
  -- pronto) se entrega com as peças onde estiverem no fim de linha. Em
  -- decisão pós devolução não se entrega (a logística decide antes — D-129).
  if v_card.devolucao_evento_id is not null and v_card.entrega_evento_id is null then
    raise exception 'Este pedido está em decisão pós devolução — decida a situação das peças antes de entregar.'
      using errcode = 'check_violation';
  end if;
  if v_card.entrega_evento_id is not null then
    -- SESSAO-30 (Lei §10): o mesmo toque repetido (a rede que volta, o dedo
    -- que toca duas vezes) = uma entrega só — devolve a que já existe.
    if exists (select 1 from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
                where e.id = v_card.entrega_evento_id and e.usuario_id = v_usuario
                  -- SESSAO-47: pelo REGISTRO (a entrega marcada num dia passado
                  -- tem o ocorrido_em lá atrás)
                  and e.registrado_em > now() - interval '10 minutes') then
      return v_card.entrega_evento_id;
    end if;
    raise exception 'Este pedido já foi registrado como entregue.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_pedido_cancelado(v_card.pedido_id) then
    raise exception 'Este pedido foi cancelado no Tiny — não se entrega.' using errcode = 'check_violation';
  end if;

  -- D-63: frete não conta. D-33: entrega por pedido completo — do que falta
  -- entregar (SESSAO-31, D-130: a reentrega depois do ajuste leva só o que voltou).
  v_total := plt_privado.fn_unidades_a_entregar(v_card.pedido_id);
  -- SESSAO-38 (D-156): pronta = no fim de linha (a Expedição ou a ROTAS), fora
  -- da decisão pós devolução — a mesma regra da prontidão (vw_pedido_prontidao).
  select count(*)::int into v_em_rotas
    from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
    join public.plt_setores s on s.id = cu.setor_atual_id
   where cu.pedido_id = v_card.pedido_id and cu.tipo = 'unidade'
     and cu.arquivado_em is null and s.papel_no_fluxo = 'terminal' and s.codigo <> 'devolucao';
  v_obs := p_observacao;
  if v_em_rotas < v_total then
    -- ↩️ SESSAO-38 (revisão da D-156, como a D-113): no campo, a plataforma pode
    -- estar atrasada (a peça não foi arrastada). Não trava: pede a confirmação
    -- e, confirmada, fecha tudo do pedido onde a peça estiver (o tempo aberto
    -- fecha antes — fn_fechar_pedido), com a trilha dizendo como estava.
    if not coalesce(p_confirmar_incompleto, false) then
      raise exception 'Este pedido ainda aparece em produção na fábrica (% de % peças prontas). Confirmar a entrega encerra tudo dele.', v_em_rotas, v_total
        using errcode = 'check_violation';
    end if;
    v_obs := concat_ws(' — ', nullif(btrim(p_observacao), ''),
                       format('Entregue com %s de %s peças prontas na plataforma (confirmado por quem entregou).', v_em_rotas, v_total));
  end if;

  -- SESSAO-47: a trilha diz o dia escolhido e o dia em que foi registrado
  if v_quando is not null then
    v_obs := concat_ws(' — ', nullif(btrim(v_obs), ''),
                       format('Marcado como entregue no dia %s (registrado em %s).',
                              to_char(p_dia, 'DD/MM/YYYY'), to_char(v_hoje, 'DD/MM/YYYY')));
  end if;
  v_ret := plt_privado.fn_fechar_pedido(p_card_id, v_usuario, 'interface', v_obs, 'plataforma', v_quando);
  perform plt_privado.fn_tiny_pedido_enfileirar(v_card.pedido_id, 'entregue', 'entregue');
  return (v_ret ->> 'entrega_evento_id')::bigint;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_registrar_log(p_acao text, p_rota text DEFAULT NULL::text, p_contexto jsonb DEFAULT '{}'::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid := plt_privado.fn_usuario_atual();
begin
  if v_usuario is null then
    raise exception 'Sessão sem cadastro ativo na plataforma — nada foi registrado.';
  end if;
  if p_acao is null or length(trim(p_acao)) = 0 or length(p_acao) > 80 then
    raise exception 'Informe a ação do registro (até 80 caracteres).';
  end if;
  if p_rota is not null and length(p_rota) > 300 then
    raise exception 'Rota longa demais para o registro.';
  end if;
  if pg_column_size(coalesce(p_contexto, '{}'::jsonb)) > 8192 then
    raise exception 'Contexto grande demais para o registro.';
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_usuario, trim(p_acao), p_rota, coalesce(p_contexto, '{}'::jsonb));

  -- SESSAO-32 (Lei §4): a navegação é um gesto — "visto agora" sem relógio.
  -- SESSAO-76: de dentro de um teste do modo espião, o "visto agora" real não muda
  if plt_privado.fn_espiao_atual() is null then
    insert into public.plt_presencas (usuario_id, visto_em) values (v_usuario, now())
      on conflict (usuario_id) do update set visto_em = excluded.visto_em;
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_registrar_parecer(p_marcacao_id bigint, p_estado_qualidade text, p_observacao text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_sessao  uuid;
  v_usuario uuid;
  v_ref     public.plt_eventos%rowtype;
  v_card    public.plt_cards%rowtype;
  v_evento_id bigint;
begin
  v_sessao := plt_privado.fn_usuario_atual();
  if v_sessao is null then
    raise exception 'Só usuário ativo da plataforma registra parecer.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_ref from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) plt_eventos where id = p_marcacao_id;
  if not found or v_ref.tipo not in ('qualidade_marcada', 'movimentacao_setor') then
    raise exception 'A chegada % não existe.', p_marcacao_id using errcode = 'no_data_found';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = v_ref.card_id;

  if not plt_privado.fn_usuario_pode(coalesce(p_operador_id, v_sessao), 'producao.qualidade.parecer') then
    raise exception 'Você não tem a permissão de marcar a qualidade e dar o parecer.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_aparelho_no_setor(v_card.setor_atual_id) then
    -- D-09: o parecer é do setor recebedor.
    raise exception 'Você não tem a permissão de marcar a qualidade e dar o parecer.'
      using errcode = 'insufficient_privilege';
  end if;

  -- Gesto por PIN (SESSAO-07): autor = operador identificado, do setor recebedor.
  if p_operador_id is not null and p_operador_id <> v_sessao then
    if not exists (select 1 from public.plt_usuarios u where u.id = p_operador_id and u.ativo) then
      raise exception 'Operador não encontrado ou inativo — confira a identificação.'
        using errcode = 'check_violation';
    end if;
    if not (
      plt_privado.fn_usuario_pode(p_operador_id, 'producao.setor.qualquer')
      or exists (select 1 from public.plt_usuario_setores us
                  where us.usuario_id = p_operador_id
                    and us.setor_id = v_card.setor_atual_id)
    ) then
      raise exception 'O operador identificado não trabalha no setor que recebe a peça.'
        using errcode = 'insufficient_privilege';
    end if;
    v_usuario := p_operador_id;
  else
    v_usuario := v_sessao;
  end if;

  insert into public.plt_eventos
      (card_id, tipo, usuario_id, origem, evento_referencia_id,
       estado_qualidade, observacao)
    values
      (v_ref.card_id, 'qualidade_parecer', v_usuario, 'interface', p_marcacao_id,
       p_estado_qualidade, nullif(btrim(p_observacao), ''))
    returning id into v_evento_id;

  return v_evento_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_resolver_danificado(p_card_id bigint, p_setor_destino_id bigint, p_etapa_destino_id bigint DEFAULT NULL::bigint, p_estado_qualidade text DEFAULT NULL::text, p_observacao text DEFAULT NULL::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario     uuid;
  v_card        public.plt_cards%rowtype;
  v_danificado  boolean;
  v_marcacao_id bigint;
  v_evento_id   bigint;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma resolve danificados.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('logistica.danificados.resolver') then
    raise exception 'Você não tem a permissão de resolver os danificados.'
      using errcode = 'insufficient_privilege';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards
   where id = p_card_id and tipo = 'unidade' and arquivado_em is null;
  if not found then
    raise exception 'Unidade % não existe ou já foi arquivada.', p_card_id using errcode = 'no_data_found';
  end if;
  select e.eh_danificado into v_danificado from public.plt_etapas e where e.id = v_card.etapa_atual_id;
  if not coalesce(v_danificado, false) then
    raise exception 'Esta peça não está em DANIFICADO.' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.plt_setores s where s.id = p_setor_destino_id and s.ativo) then
    raise exception 'Setor de destino não existe ou está inativo.' using errcode = 'no_data_found';
  end if;
  if p_etapa_destino_id is not null and not exists (
       select 1 from public.plt_etapas e
        where e.id = p_etapa_destino_id and e.setor_id = p_setor_destino_id and e.ativa) then
    raise exception 'A etapa escolhida não pertence ao setor de destino.' using errcode = 'check_violation';
  end if;

  if v_card.setor_atual_id = p_setor_destino_id then
    -- Mesmo setor: volta para uma etapa dele, sem qualidade (D-25).
    if v_card.etapa_atual_id is not distinct from p_etapa_destino_id then
      raise exception 'A peça já está aí — escolha outro destino.' using errcode = 'check_violation';
    end if;
    insert into public.plt_eventos
        (card_id, tipo, usuario_id, origem,
         setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id, observacao)
      values
        (p_card_id, 'movimentacao_etapa', v_usuario, 'interface',
         v_card.setor_atual_id, v_card.etapa_atual_id, p_setor_destino_id, p_etapa_destino_id,
         coalesce(nullif(btrim(p_observacao), ''), 'Resolvido em DANIFICADO.'))
      returning id into v_evento_id;
    return v_evento_id;
  end if;

  -- Outro setor: a marcação do estado é obrigatória (D-45 — pode sair 🟡/🔴).
  if p_estado_qualidade is null then
    raise exception 'Resolver exige marcar o estado da peça: 🟢 perfeito estado · 🟡 estado de atenção · 🔴 danificado.'
      using errcode = 'check_violation';
  end if;
  insert into public.plt_eventos
      (card_id, tipo, usuario_id, origem,
       setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
       estado_qualidade, observacao)
    values
      (p_card_id, 'qualidade_marcada', v_usuario, 'interface',
       v_card.setor_atual_id, v_card.etapa_atual_id, p_setor_destino_id, p_etapa_destino_id,
       p_estado_qualidade, coalesce(nullif(btrim(p_observacao), ''), 'Resolvido em DANIFICADO.'))
    returning id into v_marcacao_id;

  insert into public.plt_eventos
      (card_id, tipo, usuario_id, origem,
       setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
       evento_referencia_id)
    values
      (p_card_id, 'movimentacao_setor', v_usuario, 'interface',
       v_card.setor_atual_id, v_card.etapa_atual_id, p_setor_destino_id, p_etapa_destino_id,
       v_marcacao_id)
    returning id into v_evento_id;

  return v_evento_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_rota_sai_as(p_data date, p_caminhao_id bigint, p_rota integer, p_sai_as time without time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_antes time;
begin
  -- SESSAO-76: muda o horário de saída da rota real (e o que a mensagem da véspera diz ao cliente) — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode('rotas.programacao.programar') then
    raise exception 'Você não tem a permissão de programar um pedido.' using errcode = 'insufficient_privilege';
  end if;
  if p_data is null or p_caminhao_id is null or coalesce(p_rota, 0) not between 1 and 20 then
    raise exception 'Diga o dia, o caminhão e a rota.' using errcode = 'check_violation';
  end if;
  select sai_as into v_antes from public.plt_rotas_saida
   where data_entrega = p_data and caminhao_id = p_caminhao_id and rota = p_rota;
  if p_sai_as is null then
    delete from public.plt_rotas_saida where data_entrega = p_data and caminhao_id = p_caminhao_id and rota = p_rota;
  else
    insert into public.plt_rotas_saida (data_entrega, caminhao_id, rota, sai_as, definido_por, definido_em)
    values (p_data, p_caminhao_id, p_rota, p_sai_as, v_eu, now())
    on conflict (data_entrega, caminhao_id, rota)
      do update set sai_as = excluded.sai_as, definido_por = excluded.definido_por, definido_em = excluded.definido_em;
  end if;
  if v_antes is distinct from p_sai_as then
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, 'rota_sai_as', '/fabrica/rotas/programacao',
            jsonb_build_object('data', p_data, 'caminhao_id', p_caminhao_id, 'rota', p_rota,
                               'antes', to_char(v_antes, 'HH24:MI'), 'depois', to_char(p_sai_as, 'HH24:MI')));
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_senha_decidir(p_pedido_id bigint, p_liberar boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_pedido public.plt_senha_pedidos%rowtype;
  v_admins uuid[];
  v_admin  uuid;
  v_sem_pendentes boolean;
begin
  -- SESSAO-76: decide o pedido de senha de uma pessoa real — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null or not plt_privado.fn_pode_alguma(array['configuracoes.equipe.resetar_senha', 'avisos.admin']) then
    raise exception 'Você não tem a permissão de liberar a troca de senha.' using errcode = 'insufficient_privilege';
  end if;
  if p_liberar is null then
    raise exception 'Diga se libera ou não.' using errcode = 'check_violation';
  end if;
  select * into v_pedido from public.plt_senha_pedidos where id = p_pedido_id for update;
  if v_pedido.id is null then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  -- D-202: ninguém libera a própria troca — outro administrador decide
  if v_pedido.usuario_id = v_eu then
    raise exception 'Você não tem a permissão de liberar a troca de senha.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_pedido.usuario_id is not null and not plt_privado.fn_eh_do_meu_time(v_pedido.usuario_id) then
    raise exception 'A troca de senha desta pessoa é decidida por alguém acima dela.' using errcode = 'insufficient_privilege';
  end if;
  if v_pedido.situacao <> 'pendente' or v_pedido.pedido_em <= now() - interval '24 hours' then
    -- o toque repetido (ou outro admin que decidiu antes) não muda nada
    return jsonb_build_object('situacao', v_pedido.situacao, 'liberado_ate', v_pedido.liberado_ate, 'mudou', false);
  end if;

  update public.plt_senha_pedidos
     set situacao = case when p_liberar then 'liberado' else 'recusado' end,
         decidido_por = v_eu, decidido_em = now(),
         liberado_ate = case when p_liberar then now() + interval '2 hours' end
   where id = p_pedido_id
   returning * into v_pedido;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, case when p_liberar then 'senha_pedido_liberado' else 'senha_pedido_recusado' end,
            jsonb_build_object('pedido_id', p_pedido_id, 'pessoa_id', v_pedido.usuario_id));

  select coalesce(array_agg(u.id), '{}') into v_admins
    from public.plt_usuarios u
   where plt_privado.fn_usuario_pode(u.id, 'avisos.admin') and u.ativo and u.arquivado_em is null and not u.conta_tablet;

  -- sem pedido pendente, o aviso urgente sai de todos os administradores
  -- (D-200: pela caixa de cada um — o índice dos não lidos)
  v_sem_pendentes := not exists (select 1 from public.plt_senha_pedidos
                                  where situacao = 'pendente' and pedido_em > now() - interval '24 hours');
  if v_sem_pendentes then
    update public.plt_notificacoes set lida_em = now()
     where destinatario_id = any (v_admins) and lida_em is null and tipo = 'senha_pedido';
  end if;

  -- D-200: as outras telas abertas ficam sabendo na hora (o aviso some, a lista relê)
  foreach v_admin in array v_admins loop
    perform plt_privado.fn_chat_sinal(v_admin, 'senha_decidida',
      jsonb_build_object('pedido_id', p_pedido_id, 'situacao', v_pedido.situacao,
                         'sem_pendentes', v_sem_pendentes, 'lida_em', now()));
  end loop;

  return jsonb_build_object('situacao', v_pedido.situacao, 'liberado_ate', v_pedido.liberado_ate, 'mudou', true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_setor_auxiliar_todos(p_setor_id bigint, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_pessoa     uuid := plt_privado.fn_pessoa_do_gesto(p_operador_id);
  v_card       record;
  v_candidatos integer := 0;
  v_n          integer := 0;
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  for v_card in
    select c.id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.setor_atual_id = p_setor_id
       and c.executor_atual_id is not null
       and c.executor_atual_id <> v_pessoa
       and c.arquivado_em is null and c.concluido_em is null
       and not exists (select 1 from (select * from public.plt_auxilios where (plt_auxilios.espiao is null or plt_auxilios.espiao = plt_privado.fn_espiao_atual())) a
                        where a.card_id = c.id and a.usuario_id = v_pessoa
                          and a.encerrado_em is null)
       -- card totalmente parado (pausado e sem ajuda ativa) fica de fora
       and (c.pausado_em is null
            or exists (select 1 from (select * from public.plt_auxilios where (plt_auxilios.espiao is null or plt_auxilios.espiao = plt_privado.fn_espiao_atual())) a2
                        where a2.card_id = c.id and a2.encerrado_em is null
                          and a2.pausado_em is null))
     order by c.id
  loop
    v_candidatos := v_candidatos + 1;
    begin
      insert into public.plt_eventos (card_id, tipo, origem, usuario_id)
        values (v_card.id, 'auxilio_iniciado', 'interface', v_pessoa);
      v_n := v_n + 1;
    exception when others then
      null; -- a guarda recusou este card (limite, setor…) — segue para o próximo
    end;
  end loop;

  if v_candidatos = 0 then
    raise exception 'Nenhum card em execução para ajudar neste setor agora.'
      using errcode = 'check_violation';
  end if;
  if v_n = 0 then
    raise exception 'Nenhum card aceitou a ajuda — confira se a pessoa pode auxiliar neste setor.'
      using errcode = 'check_violation';
  end if;
  return v_n;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_setor_qualidade_definir(p_setor_id bigint, p_envio text[], p_recebimento text[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_setor   public.plt_setores%rowtype;
  v_envio   text[];
  v_receb   text[];
begin
  -- SESSAO-76: muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('configuracoes.setores.qualidade') then
    raise exception 'Você não tem a permissão de ligar o estado da peça.'
      using errcode = 'insufficient_privilege';
  end if;
  select * into v_setor from public.plt_setores where id = p_setor_id;
  if not found then
    raise exception 'Setor % não existe.', p_setor_id using errcode = 'no_data_found';
  end if;
  if v_setor.papel_no_fluxo <> 'producao' then
    raise exception 'O estado da peça só se pede nos setores de produção.'
      using errcode = 'check_violation';
  end if;

  -- Sem repetidos, em ordem fixa (o check recusa tipo desconhecido).
  select coalesce(array_agg(t order by t), '{}') into v_envio
    from (select distinct unnest(coalesce(p_envio, '{}'::text[])) as t) x;
  select coalesce(array_agg(t order by t), '{}') into v_receb
    from (select distinct unnest(coalesce(p_recebimento, '{}'::text[])) as t) x;
  if not (v_envio <@ array['peca_pedido', 'peca_estoque', 'avulso']::text[]
          and v_receb <@ array['peca_pedido', 'peca_estoque', 'avulso']::text[]) then
    raise exception 'Tipo de card desconhecido — use peça de pedido, peça de estoque ou avulso.'
      using errcode = 'check_violation';
  end if;

  update public.plt_setores
     set qualidade_envio_tipos = v_envio,
         qualidade_recebimento_tipos = v_receb
   where id = p_setor_id;

  -- D-40: toda atividade gera log.
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'qualidade_setor_alterada',
            jsonb_build_object('setor_id', p_setor_id, 'setor', v_setor.nome,
                               'envio_antes', v_setor.qualidade_envio_tipos, 'envio', v_envio,
                               'recebimento_antes', v_setor.qualidade_recebimento_tipos,
                               'recebimento', v_receb));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_soltar_card(p_card_id bigint, p_etapa_destino_id bigint DEFAULT NULL::bigint, p_estado_qualidade text DEFAULT NULL::text, p_observacao text DEFAULT NULL::text, p_operador_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card     public.plt_cards%rowtype;
  v_etapa    public.plt_etapas%rowtype;
  v_producao boolean;
  v_eh_fila  boolean;
  v_usuario  uuid;
  v_evento   bigint;
  v_destino  text;
begin
  if plt_privado.fn_usuario_atual() is null then
    raise exception 'Só usuário ativo da plataforma move cards.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id;
  if not found or v_card.arquivado_em is not null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;

  -- "Sem etapa" (a coluna Chegada do PCP e dos terminais): só mover.
  if p_etapa_destino_id is null then
    v_evento := public.plt_fn_mover_card(p_card_id, v_card.setor_atual_id, null,
                                         null, p_observacao, p_operador_id);
    return jsonb_build_object('acao', 'movido', 'evento_id', v_evento);
  end if;

  select * into v_etapa from public.plt_etapas where id = p_etapa_destino_id and ativa;
  if not found or v_etapa.setor_id is distinct from v_card.setor_atual_id then
    raise exception 'Solte o card numa etapa do próprio quadro.' using errcode = 'check_violation';
  end if;
  if v_etapa.id is not distinct from v_card.etapa_atual_id then
    raise exception 'O card já está aí.' using errcode = 'check_violation';
  end if;

  -- 1) Etapa que encaminha: o card vai para o setor dela.
  if v_etapa.setor_destino_id is not null then
    v_evento := public.plt_fn_mover_card(p_card_id, v_etapa.setor_destino_id, null,
                                         p_estado_qualidade, p_observacao, p_operador_id);
    return jsonb_build_object('acao', 'encaminhado',
                              'setor_destino_id', v_etapa.setor_destino_id,
                              'evento_id', v_evento);
  end if;

  -- 1b) Etapa que CONCLUI (D-127): a peça vai para Pedidos em aguardo ou para
  --     o ESTOQUE; o card avulso (D-125) conclui — vai para Concluídos.
  if v_etapa.conclui_producao and v_card.tipo = 'unidade' then
    v_destino := public.plt_fn_concluir_producao(p_card_id, p_estado_qualidade,
                                                 p_observacao, p_operador_id);
    return jsonb_build_object('acao', 'concluido', 'destino', v_destino);
  end if;
  if v_etapa.conclui_producao and v_card.tipo = 'avulso' then
    v_usuario := plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id);
    return plt_privado.fn_avulso_concluir(p_card_id, v_usuario, p_observacao);
  end if;

  -- 2) Etapa de início de setor de produção: soltar aqui inicia o tempo (a
  --    peça e o card avulso — D-125).
  select s.papel_no_fluxo = 'producao' into v_producao
    from public.plt_setores s where s.id = v_card.setor_atual_id;
  if coalesce(v_producao, false) and v_card.tipo in ('unidade', 'avulso')
     and v_etapa.id = plt_privado.fn_etapa_inicio(v_card.setor_atual_id) then
    v_usuario := plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id);

    select e.eh_fila into v_eh_fila from public.plt_etapas e where e.id = v_card.etapa_atual_id;
    if not coalesce(v_eh_fila, false) then
      -- Vindo de outra etapa (PARADO, CONCLUÍDO…): move antes, inicia depois —
      -- mesma transação, mesmo instante; a ordem de leitura é o id.
      insert into public.plt_eventos
          (card_id, tipo, usuario_id, origem,
           setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id)
        values
          (p_card_id, 'movimentacao_etapa', v_usuario, 'interface',
           v_card.setor_atual_id, v_card.etapa_atual_id, v_card.setor_atual_id, v_etapa.id);
    end if;
    -- Na fila, o iniciar leva sozinho à etapa de início (migration 30).
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem)
      values (p_card_id, 'execucao_iniciada', v_usuario, 'interface')
      returning id into v_evento;
    return jsonb_build_object('acao', 'iniciado', 'evento_id', v_evento);
  end if;

  -- 3) Qualquer outra etapa: só mover.
  v_evento := public.plt_fn_mover_card(p_card_id, v_card.setor_atual_id, v_etapa.id,
                                       null, p_observacao, p_operador_id);
  return jsonb_build_object('acao', 'movido', 'evento_id', v_evento);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_sugestao_aprovar(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_s  public.plt_sugestoes%rowtype;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para aprovar.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_s from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) plt_sugestoes where id = p_id for update;
  if not found then
    raise exception 'Esta sugestão não existe.' using errcode = 'no_data_found';
  end if;
  if v_s.autor_id <> v_eu then
    raise exception 'Só quem sugeriu aprova depois de testar.' using errcode = 'insufficient_privilege';
  end if;
  if v_s.teste = 'aprovada' then
    return jsonb_build_object('id', v_s.id, 'repetido', true);
  end if;
  if v_s.coluna <> 'finalizada' or v_s.teste is distinct from 'aguardando' then
    raise exception 'Esta sugestão não está esperando o seu teste.' using errcode = 'check_violation';
  end if;

  insert into public.plt_sugestao_fatos (sugestao_id, tipo, autor_id) values (v_s.id, 'aprovada', v_eu);
  perform plt_privado.fn_sugestao_trilha('sugestao_aprovada', jsonb_build_object('sugestao_id', v_s.id));
  return jsonb_build_object('id', v_s.id, 'repetido', false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_sugestao_criar(p_tipo text, p_texto text, p_nivel integer, p_anexos jsonb, p_origem_id bigint DEFAULT NULL::bigint, p_chave text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_texto    text := btrim(coalesce(p_texto, ''));
  v_chave    text := nullif(btrim(coalesce(p_chave, '')), '');
  v_id       bigint;
  v_origem   public.plt_sugestoes%rowtype;
  v_a        jsonb;
  v_limpos   jsonb := '[]'::jsonb;
  v_caminhos text[] := '{}';
  v_caminho  text;
  v_tamanho  bigint;
  v_duracao  numeric;
  v_existe   boolean;
begin
  if not plt_privado.fn_pode('inicio.sugestoes.enviar') then
    raise exception 'Você não tem a permissão de enviar sugestão.' using errcode = 'insufficient_privilege';
  end if;
  if v_eu is null then
    raise exception 'Entre na plataforma para sugerir.' using errcode = 'insufficient_privilege';
  end if;

  -- O toque repetido (rede que cai e volta) devolve a mesma sugestão.
  if v_chave is not null then
    select s.id into v_id from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) s where s.autor_id = v_eu and s.chave = v_chave;
    if v_id is not null then
      return jsonb_build_object('id', v_id, 'repetido', true);
    end if;
  end if;

  if p_tipo is null or p_tipo not in ('bug', 'melhoria', 'novidade') then
    raise exception 'Diga se é um bug, uma melhoria ou uma implementação nova.' using errcode = 'check_violation';
  end if;
  if char_length(v_texto) < 30 then
    raise exception 'Escreva pelo menos 30 letras contando o que você quer (faltam %).', 30 - char_length(v_texto)
      using errcode = 'check_violation';
  end if;
  if char_length(v_texto) > 4000 then
    raise exception 'O texto passou de 4.000 letras — resuma, e o detalhe vai no arquivo.' using errcode = 'check_violation';
  end if;
  if p_nivel is null or p_nivel not between 1 and 10 then
    raise exception 'Escolha o nível de necessidade, de 1 a 10.' using errcode = 'check_violation';
  end if;
  if p_anexos is null or jsonb_typeof(p_anexos) <> 'array' or jsonb_array_length(p_anexos) = 0 then
    raise exception 'Mande pelo menos um arquivo: um print, um áudio, um vídeo ou outro arquivo.'
      using errcode = 'check_violation';
  end if;
  if jsonb_array_length(p_anexos) > 10 then
    raise exception 'Até 10 arquivos por sugestão.' using errcode = 'check_violation';
  end if;

  for v_a in select value from jsonb_array_elements(p_anexos) loop
    v_caminho := v_a ->> 'caminho';
    if v_caminho is null or v_caminho !~ ('^' || v_eu::text || '/[A-Za-z0-9._-]{1,200}$') then
      raise exception 'Um dos arquivos não está na sua pasta — envie de novo.' using errcode = 'check_violation';
    end if;
    if v_caminho = any (v_caminhos) then
      continue;
    end if;
    begin
      v_tamanho := (v_a ->> 'tamanho')::bigint;
      v_duracao := nullif(v_a ->> 'duracao_s', '')::numeric;
    exception when others then
      raise exception 'Um dos arquivos veio com tamanho ou duração estranhos — envie de novo.'
        using errcode = 'check_violation';
    end;
    if v_tamanho is null or v_tamanho not between 1 and 52428800 then
      raise exception 'Cada arquivo pode ter até 50 MB.' using errcode = 'check_violation';
    end if;
    if v_duracao is not null and v_duracao not between 0 and 3600 then
      raise exception 'O áudio ou vídeo passou de uma hora.' using errcode = 'check_violation';
    end if;
    if to_regclass('storage.objects') is not null then
      -- dinâmico: onde não há armário (o teste), a consulta nem é montada
      execute 'select exists (select 1 from storage.objects o where o.bucket_id = $1 and o.name = $2)'
        into v_existe using 'plt-sugestoes', v_caminho;
      if not v_existe then
        raise exception 'Um dos arquivos não chegou — envie de novo.' using errcode = 'no_data_found';
      end if;
    end if;
    v_caminhos := v_caminhos || v_caminho;
    v_limpos := v_limpos || jsonb_build_array(jsonb_build_object(
      'caminho', v_caminho,
      'nome', left(coalesce(nullif(btrim(v_a ->> 'nome'), ''), 'arquivo'), 200),
      'mime', left(coalesce(nullif(btrim(split_part(v_a ->> 'mime', ';', 1)), ''), 'application/octet-stream'), 100),
      'tamanho', v_tamanho,
      'duracao_s', case when v_duracao is null then null else round(v_duracao) end));
  end loop;

  if p_origem_id is not null then
    select * into v_origem from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) plt_sugestoes where id = p_origem_id for update;
    if not found then
      raise exception 'A sugestão anterior não existe.' using errcode = 'no_data_found';
    end if;
    if v_origem.autor_id <> v_eu then
      raise exception 'Só quem sugeriu devolve a sugestão depois do teste.' using errcode = 'insufficient_privilege';
    end if;
    if v_origem.coluna <> 'finalizada' or v_origem.teste is distinct from 'aguardando' then
      raise exception 'Esta sugestão não está esperando o seu teste.' using errcode = 'check_violation';
    end if;
  end if;

  begin
    insert into public.plt_sugestoes (autor_id, tipo, texto, nivel, anexos, origem_id, chave)
    values (v_eu, p_tipo, v_texto, p_nivel, v_limpos, p_origem_id, v_chave)
    returning id into v_id;
  exception when unique_violation then
    -- dois toques ao mesmo tempo com a mesma chave: vale o primeiro
    select s.id into v_id from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) s where s.autor_id = v_eu and s.chave = v_chave;
    return jsonb_build_object('id', v_id, 'repetido', true);
  end;

  insert into public.plt_sugestao_fatos (sugestao_id, tipo, para, relacionada_id, autor_id)
  values (v_id, 'criada', 'solicitacoes', p_origem_id, v_eu);
  if p_origem_id is not null then
    insert into public.plt_sugestao_fatos (sugestao_id, tipo, relacionada_id, autor_id)
    values (p_origem_id, 'devolvida', v_id, v_eu);
  end if;

  perform plt_privado.fn_sugestao_trilha(
    case when p_origem_id is null then 'sugestao_enviada' else 'sugestao_devolvida' end,
    jsonb_build_object('sugestao_id', v_id, 'tipo', p_tipo, 'nivel', p_nivel, 'origem_id', p_origem_id,
                       'arquivos', jsonb_array_length(v_limpos)));

  return jsonb_build_object('id', v_id, 'repetido', false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_sugestao_mover(p_id bigint, p_para text, p_motivo text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_s      public.plt_sugestoes%rowtype;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
begin
  if not plt_privado.fn_pode('inicio.sugestoes.mover') then
    raise exception 'Você não tem a permissão de aprovar e mover as sugestões.' using errcode = 'insufficient_privilege';
  end if;
  if p_para is null or p_para not in ('solicitacoes', 'backlog', 'fazendo', 'finalizada', 'recusada') then
    raise exception 'Coluna desconhecida.' using errcode = 'check_violation';
  end if;
  select * into v_s from (select * from public.plt_sugestoes where (plt_sugestoes.espiao is null or plt_sugestoes.espiao = plt_privado.fn_espiao_atual())) plt_sugestoes where id = p_id for update;
  if not found then
    raise exception 'Esta sugestão não existe.' using errcode = 'no_data_found';
  end if;
  if v_s.coluna = p_para then
    return jsonb_build_object('id', v_s.id, 'coluna', v_s.coluna, 'repetido', true);
  end if;
  if p_para = 'recusada' and (v_motivo is null or char_length(v_motivo) < 5) then
    raise exception 'Escreva o motivo da recusa (pelo menos 5 letras) — ele vai no aviso para quem sugeriu.'
      using errcode = 'check_violation';
  end if;
  if char_length(coalesce(v_motivo, '')) > 500 then
    raise exception 'O motivo passou de 500 letras — resuma.' using errcode = 'check_violation';
  end if;

  insert into public.plt_sugestao_fatos (sugestao_id, tipo, de, para, motivo, autor_id)
  values (v_s.id, 'movida', v_s.coluna, p_para,
          case when p_para = 'recusada' then v_motivo end, plt_privado.fn_usuario_atual());

  perform plt_privado.fn_sugestao_trilha('sugestao_movida',
    jsonb_build_object('sugestao_id', v_s.id, 'de', v_s.coluna, 'para', p_para));

  return jsonb_build_object('id', v_s.id, 'coluna', p_para, 'repetido', false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tarefa_pausar(p_tarefa_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_t  public.plt_tarefas%rowtype;
begin
  if v_eu is null then
    raise exception 'Só usuário ativo da plataforma pausa tarefa.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_t from (select * from public.plt_tarefas where (plt_tarefas.espiao is null or plt_tarefas.espiao = plt_privado.fn_espiao_atual())) plt_tarefas where id = p_tarefa_id;
  if not found then
    raise exception 'Tarefa não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_t.origem = 'sistema' then
    raise exception 'Tarefa do Sistema se resolve registrando o parecer — ela não tem timer.'
      using errcode = 'check_violation';
  end if;
  if v_t.responsavel_id is distinct from v_eu and not plt_privado.fn_pode('inicio.afazeres.todos') then
    raise exception 'Você não tem a permissão de cuidar dos afazeres de todos.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_t.iniciada_em is null then
    raise exception 'Esta tarefa não está com o tempo rodando.' using errcode = 'check_violation';
  end if;
  if v_t.situacao = 'concluida' then
    raise exception 'Tarefa concluída não se pausa.' using errcode = 'check_violation';
  end if;

  update public.plt_tarefas
     set tempo_acumulado = tempo_acumulado + (now() - iniciada_em),
         iniciada_em = null,
         situacao = 'aberta'
   where id = p_tarefa_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_config_salvar(p_data_oficial date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_antes date;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  if p_data_oficial is null or p_data_oficial < date '2026-01-01' or p_data_oficial > current_date then
    raise exception 'A data oficial é um dia de 2026 em diante, até hoje.' using errcode = 'invalid_parameter_value';
  end if;
  select data_oficial into v_antes from public.plt_tempo_config where id = 1 for update;
  if v_antes = p_data_oficial then
    return;
  end if;
  update public.plt_tempo_config set data_oficial = p_data_oficial, atualizado_em = now(),
         atualizado_por = plt_privado.fn_usuario_atual()
   where id = 1;
  perform plt_privado.fn_tempo_trilha('tempo_regras_alteradas',
    jsonb_build_object('antes', jsonb_build_object('data_oficial', v_antes),
                       'depois', jsonb_build_object('data_oficial', p_data_oficial)));
  perform plt_privado.fn_tempo_pedir_recalculo(null, now(), null, 'classificar', 'Data oficial alterada');
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_decidir(p_passagem_id bigint, p_decisao text, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  p        public.plt_tempo_passagens%rowtype;
  v_quem   uuid := plt_privado.fn_usuario_atual();
  v_motivo text := btrim(coalesce(p_motivo, ''));
  v_max    bigint;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if p_decisao is null or p_decisao not in ('considerar', 'descartar', 'desfazer') then
    raise exception 'A decisão é considerar, descartar ou desfazer.' using errcode = 'invalid_parameter_value';
  end if;
  if length(v_motivo) < 3 then
    raise exception 'Escreva o motivo da decisão.' using errcode = 'invalid_parameter_value';
  end if;
  select * into p from public.plt_tempo_passagens where id = p_passagem_id;
  if p.id is null then
    raise exception 'Esta passagem não existe.' using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_como_gestor('configuracoes.tempo.decidir', p.setor_id) then
    raise exception 'Você não tem a permissão de decidir os tempos duvidosos.' using errcode = 'insufficient_privilege';
  end if;
  if p.saida_em is null then
    raise exception 'O card ainda está no setor — decida depois que ele sair.' using errcode = 'check_violation';
  end if;
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
    values (p.card_id, 'tempo_decisao', v_quem, 'interface', p.setor_id, left(v_motivo, 300),
            jsonb_build_object('passagem_id', p.id, 'setor_id', p.setor_id, 'decisao', p_decisao,
                               'motivo', left(v_motivo, 300), 'situacao_antes', p.situacao));
  -- refaz agora (a resposta já traz a situação nova) e marca o card como feito
  select count(*) into v_max from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e where e.card_id = p.card_id;
  perform set_config('plt.tempo_cards',
    (coalesce(nullif(current_setting('plt.tempo_cards', true), '')::jsonb, '{}'::jsonb)
     || jsonb_build_object(p.card_id::text, v_max))::text, true);
  perform plt_privado.fn_tempo_card_refazer(p.card_id);
  select * into p from public.plt_tempo_passagens where id = p_passagem_id;
  return jsonb_build_object('situacao', p.situacao, 'motivo', p.motivo);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_equipe_salvar(p_setor_id bigint, p_usuario_id uuid, p_papel text, p_letra text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_antes jsonb;
  v_letra text := upper(btrim(coalesce(p_letra, '')));
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  if not exists (select 1 from public.plt_setores s where s.id = p_setor_id and s.papel_no_fluxo = 'producao') then
    raise exception 'O painel de tempos é dos setores de produção.' using errcode = 'invalid_parameter_value';
  end if;
  select to_jsonb(e) into v_antes from public.plt_tempo_equipe e
   where e.setor_id = p_setor_id and e.usuario_id = p_usuario_id for update;
  if p_papel is null then
    delete from public.plt_tempo_equipe where setor_id = p_setor_id and usuario_id = p_usuario_id;
  else
    if p_papel not in ('titular', 'apoio') then
      raise exception 'O papel no painel é titular ou apoio.' using errcode = 'invalid_parameter_value';
    end if;
    if v_letra = '' then
      -- a letra que já era dela, ou a primeira livre no setor
      v_letra := coalesce(v_antes ->> 'letra', (
        select x.l
          from (select chr(64 + g) as l, g from generate_series(1, 26) g) x
         where not exists (select 1 from public.plt_tempo_equipe e
                            where e.setor_id = p_setor_id and e.letra = x.l and e.usuario_id <> p_usuario_id)
         order by x.g limit 1), '');
    end if;
    if v_letra !~ '^[A-Z]{1,2}$' then
      raise exception 'A letra da TV é uma ou duas letras (A a Z).' using errcode = 'invalid_parameter_value';
    end if;
    if exists (select 1 from public.plt_tempo_equipe e
                where e.setor_id = p_setor_id and e.letra = v_letra and e.usuario_id <> p_usuario_id) then
      raise exception 'A letra % já é de outra pessoa neste setor.', v_letra using errcode = 'unique_violation';
    end if;
    insert into public.plt_tempo_equipe (setor_id, usuario_id, papel, letra)
      values (p_setor_id, p_usuario_id, p_papel, v_letra)
      on conflict (setor_id, usuario_id) do update set papel = excluded.papel, letra = excluded.letra, atualizado_em = now();
  end if;
  perform plt_privado.fn_tempo_trilha('tempo_equipe_alterada', jsonb_build_object(
    'setor_id', p_setor_id, 'usuario_id', p_usuario_id, 'antes', v_antes,
    'depois', case when p_papel is null then null
                   else jsonb_build_object('papel', p_papel, 'letra', v_letra) end));
  return jsonb_build_object('papel', p_papel, 'letra', case when p_papel is null then null else v_letra end);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_excecao_remover(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_antes public.plt_tempo_excecoes%rowtype;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  update public.plt_tempo_excecoes set arquivado_em = now(), arquivado_por = plt_privado.fn_usuario_atual()
   where id = p_id and arquivado_em is null
  returning * into v_antes;
  if v_antes.id is null then
    return; -- já removida: nada a fazer
  end if;
  perform plt_privado.fn_tempo_trilha('tempo_calendario_alterado',
    jsonb_build_object('antes', to_jsonb(v_antes) - 'arquivado_em' - 'arquivado_por', 'depois', null));
  perform plt_privado.fn_tempo_calendario_mudou(v_antes.setor_id,
    v_antes.dia::timestamp at time zone 'America/Fortaleza',
    (v_antes.dia + 1)::timestamp at time zone 'America/Fortaleza', 'Calendário alterado');
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_excecao_salvar(p_id bigint, p_setor_id bigint, p_dia date, p_tipo text, p_descricao text, p_faixas jsonb DEFAULT '[]'::jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_antes public.plt_tempo_excecoes%rowtype;
  v_id    bigint;
  v_f     jsonb;
  v_ok    boolean;
  v_dia_antes date;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  if p_dia is null or p_tipo is null or p_tipo not in ('feriado', 'trabalhado', 'parado') then
    raise exception 'Diga o dia e se é feriado, dia trabalhado ou dia parado.' using errcode = 'invalid_parameter_value';
  end if;
  if p_setor_id is not null and not exists (select 1 from public.plt_setores s where s.id = p_setor_id and s.ativo) then
    raise exception 'Setor % não existe.', p_setor_id using errcode = 'no_data_found';
  end if;
  if p_tipo = 'trabalhado' then
    if p_faixas is null or jsonb_typeof(p_faixas) <> 'array' or jsonb_array_length(p_faixas) not between 1 and 6 then
      raise exception 'O dia trabalhado precisa do horário (de 1 a 6 faixas).' using errcode = 'invalid_parameter_value';
    end if;
    for v_f in select * from jsonb_array_elements(p_faixas) loop
      begin
        v_ok := (v_f ->> 1)::time > (v_f ->> 0)::time;
      exception when others then
        v_ok := false;
      end;
      if not coalesce(v_ok, false) then
        raise exception 'Cada faixa termina depois de começar (ex.: 07:30 às 12:00).' using errcode = 'invalid_parameter_value';
      end if;
    end loop;
  end if;
  if p_id is not null then
    select * into v_antes from public.plt_tempo_excecoes where id = p_id and arquivado_em is null for update;
    if v_antes.id is null then
      raise exception 'Esta exceção não existe mais.' using errcode = 'no_data_found';
    end if;
    update public.plt_tempo_excecoes set arquivado_em = now(), arquivado_por = plt_privado.fn_usuario_atual()
     where id = p_id;
    v_dia_antes := v_antes.dia;
  end if;
  if exists (select 1 from public.plt_tempo_excecoes e
              where e.arquivado_em is null and e.dia = p_dia and e.setor_id is not distinct from p_setor_id) then
    raise exception 'Este dia já tem uma exceção para %. Edite a que existe.',
      coalesce((select s.nome from public.plt_setores s where s.id = p_setor_id), 'a fábrica toda')
      using errcode = 'unique_violation';
  end if;
  insert into public.plt_tempo_excecoes (setor_id, dia, tipo, descricao, faixas, criado_por)
    values (p_setor_id, p_dia, p_tipo, left(btrim(coalesce(p_descricao, '')), 120),
            case when p_tipo = 'trabalhado' then p_faixas else '[]'::jsonb end, plt_privado.fn_usuario_atual())
    returning id into v_id;
  perform plt_privado.fn_tempo_trilha('tempo_calendario_alterado', jsonb_build_object(
    'antes', case when v_antes.id is null then null else to_jsonb(v_antes) - 'arquivado_em' - 'arquivado_por' end,
    'depois', jsonb_build_object('id', v_id, 'setor_id', p_setor_id, 'dia', p_dia, 'tipo', p_tipo,
                                 'descricao', p_descricao, 'faixas', p_faixas)));
  perform plt_privado.fn_tempo_calendario_mudou(p_setor_id,
    (least(p_dia, coalesce(v_dia_antes, p_dia))::timestamp at time zone 'America/Fortaleza'),
    ((greatest(p_dia, coalesce(v_dia_antes, p_dia)) + 1)::timestamp at time zone 'America/Fortaleza'),
    'Calendário alterado');
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_expediente_salvar(p_setor_id bigint, p_faixas jsonb, p_copiar_para_todos boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_alvos  bigint[];
  v_alvo   bigint;
  v_antes  jsonb;
  v_f      jsonb;
  v_dia    integer;
  v_ini    time;
  v_fim    time;
  v_n      integer := 0;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  if p_faixas is null or jsonb_typeof(p_faixas) <> 'array' or jsonb_array_length(p_faixas) > 70 then
    raise exception 'Mande as faixas da semana (dia, início, fim).' using errcode = 'invalid_parameter_value';
  end if;
  if not exists (select 1 from public.plt_setores s where s.id = p_setor_id and s.ativo) then
    raise exception 'Setor % não existe.', p_setor_id using errcode = 'no_data_found';
  end if;
  -- cada faixa válida e sem sobrepor outra do mesmo dia
  for v_f in select * from jsonb_array_elements(p_faixas) loop
    begin
      v_dia := (v_f ->> 0)::int; v_ini := (v_f ->> 1)::time; v_fim := (v_f ->> 2)::time;
    exception when others then
      raise exception 'Faixa inválida: use o dia (0 a 6) e as horas no formato 07:30.' using errcode = 'invalid_parameter_value';
    end;
    if v_dia not between 0 and 6 or v_fim <= v_ini then
      raise exception 'Cada faixa termina depois de começar (ex.: 07:30 às 12:00).' using errcode = 'invalid_parameter_value';
    end if;
  end loop;
  if exists (
    select 1
      from jsonb_array_elements(p_faixas) with ordinality a(v, i), jsonb_array_elements(p_faixas) with ordinality b(v, j)
     where a.i < b.j and (a.v ->> 0) = (b.v ->> 0)
       and (a.v ->> 1)::time < (b.v ->> 2)::time and (b.v ->> 1)::time < (a.v ->> 2)::time) then
    raise exception 'Duas faixas do mesmo dia se sobrepõem — o intervalo (almoço) é o espaço entre elas.' using errcode = 'invalid_parameter_value';
  end if;

  v_alvos := case when coalesce(p_copiar_para_todos, false)
                  then (select array_agg(s.id) from public.plt_setores s
                         where s.ativo and s.papel_no_fluxo in ('entrada', 'producao'))
                  else array[p_setor_id] end;
  foreach v_alvo in array v_alvos loop
    select coalesce(jsonb_agg(jsonb_build_array(h.dia_semana, to_char(h.hora_inicio, 'HH24:MI'), to_char(h.hora_fim, 'HH24:MI'))
                              order by h.dia_semana, h.hora_inicio), '[]'::jsonb)
      into v_antes
      from public.plt_horarios_funcionamento h where h.escopo = 'setor' and h.setor_id = v_alvo;
    delete from public.plt_horarios_funcionamento h where h.escopo = 'setor' and h.setor_id = v_alvo;
    insert into public.plt_horarios_funcionamento (escopo, setor_id, dia_semana, hora_inicio, hora_fim)
      select 'setor', v_alvo, (f ->> 0)::int, (f ->> 1)::time, (f ->> 2)::time
        from jsonb_array_elements(p_faixas) f;
    perform plt_privado.fn_tempo_trilha('tempo_expediente_alterado',
      jsonb_build_object('setor_id', v_alvo, 'antes', v_antes, 'depois', p_faixas));
    -- o horário vale para o passado também: refaz desde o começo do uso real
    perform plt_privado.fn_tempo_calendario_mudou(v_alvo, null, now(), 'Expediente alterado');
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('setores', v_n);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_hora_extra_cancelar(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_h public.plt_tempo_horas_extras%rowtype;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_h from public.plt_tempo_horas_extras where id = p_id for update;
  if v_h.id is null then
    raise exception 'Hora extra não encontrada.' using errcode = 'no_data_found';
  end if;
  if not (v_h.setor_id = any (plt_privado.fn_tempo_setores_hora_extra())) then
    raise exception 'Hora extra deste setor é do líder dele ou de um administrador.' using errcode = 'insufficient_privilege';
  end if;
  if v_h.cancelada_em is not null then
    return;
  end if;
  update public.plt_tempo_horas_extras set cancelada_em = now(), cancelada_por = plt_privado.fn_usuario_atual()
   where id = p_id;
  perform plt_privado.fn_tempo_trilha('tempo_hora_extra_cancelada',
    jsonb_build_object('antes', to_jsonb(v_h), 'depois', null));
  perform plt_privado.fn_tempo_calendario_mudou(v_h.setor_id, v_h.inicio, v_h.fim, 'Hora extra cancelada');
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_hora_extra_salvar(p_setor_id bigint, p_usuario_id uuid, p_inicio timestamp with time zone, p_fim timestamp with time zone, p_motivo text DEFAULT ''::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_id bigint;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if p_setor_id is null or not (p_setor_id = any (plt_privado.fn_tempo_setores_hora_extra())) then
    raise exception 'Hora extra deste setor é autorizada pelo líder dele ou por um administrador.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_inicio is null or p_fim is null or p_fim <= p_inicio then
    raise exception 'A hora extra termina depois de começar.' using errcode = 'invalid_parameter_value';
  end if;
  if p_fim - p_inicio > interval '16 hours' then
    raise exception 'Uma hora extra tem no máximo 16 horas — divida em duas.' using errcode = 'invalid_parameter_value';
  end if;
  if p_usuario_id is not null and not exists (
       select 1 from public.plt_usuarios u where u.id = p_usuario_id and u.ativo and not u.conta_tablet) then
    raise exception 'Pessoa não encontrada.' using errcode = 'no_data_found';
  end if;
  insert into public.plt_tempo_horas_extras (setor_id, usuario_id, inicio, fim, motivo, criado_por)
    values (p_setor_id, p_usuario_id, p_inicio, p_fim, left(btrim(coalesce(p_motivo, '')), 200), plt_privado.fn_usuario_atual())
    returning id into v_id;
  perform plt_privado.fn_tempo_trilha('tempo_hora_extra_registrada', jsonb_build_object(
    'antes', null, 'depois', jsonb_build_object('id', v_id, 'setor_id', p_setor_id, 'usuario_id', p_usuario_id,
                                                'inicio', p_inicio, 'fim', p_fim, 'motivo', p_motivo)));
  perform plt_privado.fn_tempo_calendario_mudou(p_setor_id, p_inicio, p_fim, 'Hora extra registrada');
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_modelo_confirmar(p_id bigint, p_nome text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_antes jsonb;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  select to_jsonb(m) into v_antes from public.plt_tempo_modelos m where m.id = p_id and m.arquivado_em is null for update;
  if v_antes is null then
    raise exception 'Este modelo não existe mais.' using errcode = 'no_data_found';
  end if;
  update public.plt_tempo_modelos
     set confirmado = true, nome = coalesce(nullif(left(btrim(p_nome), 160), ''), nome), atualizado_em = now()
   where id = p_id;
  perform plt_privado.fn_tempo_trilha('tempo_modelo_alterado', jsonb_build_object('acao', 'confirmar',
    'antes', v_antes, 'depois', (select to_jsonb(m) from public.plt_tempo_modelos m where m.id = p_id)));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_modelo_juntar(p_destino_id bigint, p_origens bigint[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_origens bigint[];
  v_s       bigint;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  select array_agg(m.id) into v_origens from public.plt_tempo_modelos m
   where m.id = any (coalesce(p_origens, '{}')) and m.id <> p_destino_id and m.arquivado_em is null;
  if not exists (select 1 from public.plt_tempo_modelos m where m.id = p_destino_id and m.arquivado_em is null)
     or coalesce(cardinality(v_origens), 0) = 0 then
    raise exception 'Escolha o modelo que fica e os que entram nele.' using errcode = 'invalid_parameter_value';
  end if;
  update public.plt_tempo_modelo_chaves set modelo_id = p_destino_id where modelo_id = any (v_origens);
  update public.plt_tempo_passagens set modelo_id = p_destino_id where modelo_id = any (v_origens);
  update public.plt_tempo_resumo_modelo_dia set modelo_id = null where modelo_id = any (v_origens); -- refeitos no recálculo
  delete from public.plt_tempo_padrao where modelo_id = any (v_origens);
  update public.plt_tempo_modelos set arquivado_em = now(), atualizado_em = now() where id = any (v_origens);
  update public.plt_tempo_modelos set confirmado = true, atualizado_em = now() where id = p_destino_id;
  for v_s in select distinct x.setor_id from public.plt_tempo_passagens x where x.modelo_id = p_destino_id loop
    perform plt_privado.fn_tempo_padrao_refazer(v_s, p_destino_id);
  end loop;
  perform plt_privado.fn_tempo_trilha('tempo_modelo_alterado',
    jsonb_build_object('acao', 'juntar', 'destino', p_destino_id, 'origens', v_origens));
  perform plt_privado.fn_tempo_pedir_recalculo(null, now(), null, 'classificar', 'Modelos juntados');
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_modelo_separar(p_chave text, p_nome text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_antes bigint;
  v_novo  bigint;
  v_s     bigint;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  select k.modelo_id into v_antes from public.plt_tempo_modelo_chaves k where k.chave = p_chave for update;
  if v_antes is null then
    raise exception 'Este nome de móvel não está em nenhum modelo.' using errcode = 'no_data_found';
  end if;
  if length(btrim(coalesce(p_nome, ''))) < 2 then
    raise exception 'Dê um nome ao modelo novo.' using errcode = 'invalid_parameter_value';
  end if;
  insert into public.plt_tempo_modelos (nome, confirmado) values (left(btrim(p_nome), 160), true) returning id into v_novo;
  update public.plt_tempo_modelo_chaves set modelo_id = v_novo where chave = p_chave;
  update public.plt_tempo_passagens set modelo_id = v_novo where modelo_chave = p_chave;
  for v_s in select distinct x.setor_id from public.plt_tempo_passagens x where x.modelo_id in (v_antes, v_novo) loop
    perform plt_privado.fn_tempo_padrao_refazer(v_s, v_antes);
    perform plt_privado.fn_tempo_padrao_refazer(v_s, v_novo);
  end loop;
  perform plt_privado.fn_tempo_trilha('tempo_modelo_alterado',
    jsonb_build_object('acao', 'separar', 'chave', p_chave, 'de', v_antes, 'para', v_novo));
  perform plt_privado.fn_tempo_pedir_recalculo(null, now(), null, 'classificar', 'Modelo separado');
  return v_novo;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_recalcular(p_de date, p_ate date, p_setor_id bigint DEFAULT NULL::bigint)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_id bigint;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  if p_de is null or p_ate is null or p_ate < p_de then
    raise exception 'Escolha o período a recalcular.' using errcode = 'invalid_parameter_value';
  end if;
  v_id := plt_privado.fn_tempo_pedir_recalculo(p_de::timestamp at time zone 'America/Fortaleza',
                                               (p_ate + 1)::timestamp at time zone 'America/Fortaleza',
                                               p_setor_id, 'tudo', 'Pedido à mão');
  perform plt_privado.fn_tempo_trilha('tempo_recalculo_pedido',
    jsonb_build_object('de', p_de, 'ate', p_ate, 'setor_id', p_setor_id, 'recalculo_id', v_id));
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_regras_salvar(p_setor_id bigint, p_regras jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_antes  jsonb;
  v_depois jsonb;
  v_aviso_antes integer;
  v_r      public.plt_tempo_regras;
  v_chave  text;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  if not exists (select 1 from public.plt_setores s where s.id = p_setor_id and s.papel_no_fluxo = 'producao') then
    raise exception 'As regras de tempo são dos setores de produção.' using errcode = 'invalid_parameter_value';
  end if;
  if p_regras is null or jsonb_typeof(p_regras) <> 'object' then
    raise exception 'Mande as regras a mudar.' using errcode = 'invalid_parameter_value';
  end if;
  for v_chave in select jsonb_object_keys(p_regras) loop
    if v_chave not in ('minimo_min', 'teto_min', 'fator_longo', 'base_minima', 'pausar_fim_expediente',
                       'sem_resposta_min', 'volta_rapida_min', 'retrabalho_fora', 'admin_fora', 'avisar_pulo',
                       'permite_lote', 'faixa_media_pct', 'janela_padrao_dias', 'aviso_esquecido_min') then
      raise exception 'Regra desconhecida: %.', v_chave using errcode = 'invalid_parameter_value';
    end if;
  end loop;
  insert into public.plt_tempo_regras (setor_id) values (p_setor_id) on conflict (setor_id) do nothing;
  select to_jsonb(r) - 'atualizado_em' - 'atualizado_por', s.aviso_esquecido_min
    into v_antes, v_aviso_antes
    from public.plt_tempo_regras r join public.plt_setores s on s.id = r.setor_id
   where r.setor_id = p_setor_id for update of r;
  begin
    update public.plt_tempo_regras r set
      minimo_min            = case when p_regras ? 'minimo_min' then (p_regras ->> 'minimo_min')::int else r.minimo_min end,
      teto_min              = case when p_regras ? 'teto_min' then (p_regras ->> 'teto_min')::int else r.teto_min end,
      fator_longo           = case when p_regras ? 'fator_longo' then (p_regras ->> 'fator_longo')::numeric else r.fator_longo end,
      base_minima           = case when p_regras ? 'base_minima' then (p_regras ->> 'base_minima')::int else r.base_minima end,
      pausar_fim_expediente = case when p_regras ? 'pausar_fim_expediente' then (p_regras ->> 'pausar_fim_expediente')::boolean else r.pausar_fim_expediente end,
      sem_resposta_min      = case when p_regras ? 'sem_resposta_min' then (p_regras ->> 'sem_resposta_min')::int else r.sem_resposta_min end,
      volta_rapida_min      = case when p_regras ? 'volta_rapida_min' then (p_regras ->> 'volta_rapida_min')::int else r.volta_rapida_min end,
      retrabalho_fora       = case when p_regras ? 'retrabalho_fora' then (p_regras ->> 'retrabalho_fora')::boolean else r.retrabalho_fora end,
      admin_fora            = case when p_regras ? 'admin_fora' then (p_regras ->> 'admin_fora')::boolean else r.admin_fora end,
      avisar_pulo           = case when p_regras ? 'avisar_pulo' then (p_regras ->> 'avisar_pulo')::boolean else r.avisar_pulo end,
      permite_lote          = case when p_regras ? 'permite_lote' then (p_regras ->> 'permite_lote')::boolean else r.permite_lote end,
      faixa_media_pct       = case when p_regras ? 'faixa_media_pct' then (p_regras ->> 'faixa_media_pct')::int else r.faixa_media_pct end,
      janela_padrao_dias    = case when p_regras ? 'janela_padrao_dias' then (p_regras ->> 'janela_padrao_dias')::int else r.janela_padrao_dias end,
      atualizado_em = now(), atualizado_por = plt_privado.fn_usuario_atual()
     where r.setor_id = p_setor_id
    returning r.* into v_r;
    if p_regras ? 'aviso_esquecido_min' then
      update public.plt_setores set aviso_esquecido_min = (p_regras ->> 'aviso_esquecido_min')::int
       where id = p_setor_id;
    end if;
  exception
    when check_violation then
      raise exception 'Algum valor está fora do permitido (ex.: o aviso de card esquecido vai de 10 a 1440 minutos; o fator, de 1,2 a 20).'
        using errcode = 'check_violation';
    when invalid_text_representation or numeric_value_out_of_range then
      raise exception 'Algum valor não é um número válido.' using errcode = 'invalid_parameter_value';
  end;
  v_depois := to_jsonb(v_r) - 'atualizado_em' - 'atualizado_por';
  perform plt_privado.fn_tempo_trilha('tempo_regras_alteradas', jsonb_build_object(
    'setor_id', p_setor_id,
    'antes', v_antes || jsonb_build_object('aviso_esquecido_min', v_aviso_antes),
    'depois', v_depois || jsonb_build_object('aviso_esquecido_min',
                (select s.aviso_esquecido_min from public.plt_setores s where s.id = p_setor_id))));
  -- só as regras de CONTA pedem recálculo (o lote e os avisos valem do gesto em diante)
  if exists (select 1 from jsonb_object_keys(p_regras) k
              where k not in ('permite_lote', 'avisar_pulo', 'aviso_esquecido_min', 'sem_resposta_min')) then
    perform plt_privado.fn_tempo_pedir_recalculo(null, now(), p_setor_id,
      case when exists (select 1 from jsonb_object_keys(p_regras) k
                         where k in ('pausar_fim_expediente', 'volta_rapida_min')) then 'tudo' else 'classificar' end,
      'Regras alteradas');
  end if;
  return v_depois;
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_trello_decidir(p_id bigint, p_decisao text, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  t        public.plt_tempo_trello%rowtype;
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if p_decisao is null or p_decisao not in ('considerar', 'descartar', 'desfazer') then
    raise exception 'A decisão é considerar, descartar ou desfazer.' using errcode = 'invalid_parameter_value';
  end if;
  if length(v_motivo) < 3 then
    raise exception 'Escreva o motivo da decisão.' using errcode = 'invalid_parameter_value';
  end if;
  select * into t from public.plt_tempo_trello where id = p_id for update;
  if t.id is null then
    raise exception 'Esta montagem do histórico não existe.' using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_como_gestor('configuracoes.tempo.decidir', t.setor_id) then
    raise exception 'Você não tem a permissão de decidir os tempos duvidosos.' using errcode = 'insufficient_privilege';
  end if;
  update public.plt_tempo_trello
     set decisao = case when p_decisao = 'desfazer' then null else p_decisao end,
         decisao_motivo = case when p_decisao = 'desfazer' then null else left(v_motivo, 300) end,
         decidido_por = case when p_decisao = 'desfazer' then null else plt_privado.fn_usuario_atual() end,
         decidido_em = case when p_decisao = 'desfazer' then null else now() end
   where id = t.id;
  perform plt_privado.fn_tempo_trello_classificar(t.setor_id);
  perform plt_privado.fn_tempo_trilha('tempo_trello_decisao',
    jsonb_build_object('trello_id', t.id, 'cartao', t.cartao_nome, 'setor_id', t.setor_id, 'decisao', p_decisao,
                       'motivo', left(v_motivo, 300), 'situacao_antes', t.situacao));
  perform plt_privado.fn_avisar('setor_' || t.setor_id);
  select * into t from public.plt_tempo_trello where id = p_id;
  return jsonb_build_object('situacao', t.situacao, 'motivo', t.motivo);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempo_trello_ligar(p_chave text, p_modelo_id bigint DEFAULT NULL::bigint, p_nome_novo text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_exemplo text;
  v_modelo  bigint := p_modelo_id;
  v_n       integer;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');
  select min(t.cartao_nome), count(*) into v_exemplo, v_n
    from public.plt_tempo_trello t where t.modelo_chave = p_chave;
  if v_n = 0 then
    raise exception 'Este nome não está no histórico do Trello.' using errcode = 'no_data_found';
  end if;
  if v_modelo is null then
    if length(btrim(coalesce(p_nome_novo, ''))) < 2 then
      raise exception 'Escolha um modelo ou dê um nome ao modelo novo.' using errcode = 'invalid_parameter_value';
    end if;
    insert into public.plt_tempo_modelos (nome, confirmado) values (left(btrim(p_nome_novo), 160), true)
      returning id into v_modelo;
  elsif not exists (select 1 from public.plt_tempo_modelos m where m.id = v_modelo and m.arquivado_em is null) then
    raise exception 'Este modelo não existe mais.' using errcode = 'no_data_found';
  end if;
  -- a chave passa a valer para a plataforma também: card novo com este nome cai no modelo
  insert into public.plt_tempo_modelo_chaves (chave, modelo_id, exemplo)
    values (p_chave, v_modelo, left(v_exemplo, 200))
    on conflict (chave) do update set modelo_id = excluded.modelo_id;
  -- (o gatilho da chave leva as linhas do Trello para o modelo e refaz a situação)
  perform plt_privado.fn_tempo_trilha('tempo_trello_nome_ligado',
    jsonb_build_object('chave', p_chave, 'exemplo', v_exemplo, 'modelo_id', v_modelo, 'cartoes', v_n,
                       'modelo_novo', p_modelo_id is null));
  perform plt_privado.fn_avisar('tempos');
  return jsonb_build_object('modelo_id', v_modelo, 'cartoes', v_n);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tempos_painel_salvar(p_painel jsonb, p_montadores jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_padrao  constant jsonb := plt_privado.fn_tempos_painel_padrao();
  v_antes   jsonb;
  v_depois  jsonb;
  v_novo    jsonb;
  v_chave   text;
  v_valor   jsonb;
  v_mud_a   jsonb := '{}'::jsonb;   -- só as chaves que mudaram: como estavam
  v_mud_d   jsonb := '{}'::jsonb;   -- e como ficaram
  v_frases  text[] := '{}';         -- a mudança em língua de gente (a Auditoria mostra)
  v_mont    jsonb := '[]'::jsonb;   -- os montadores que mudaram
  v_item    jsonb;
  v_setor   bigint;
  v_pessoa  uuid;
  v_ligado  boolean;
  v_eq      record;
  v_ctx     jsonb;
begin
  -- SESSAO-76: muda as regras e os números do tempo de produção — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  perform plt_privado.fn_exigir(array['dashboards.tempos_painel.configurar'], 'Só um administrador mexe nas regras de tempo.');
  if p_painel is not null and jsonb_typeof(p_painel) <> 'object' then
    raise exception 'Mande a configuração do painel a mudar.' using errcode = 'invalid_parameter_value';
  end if;
  if p_montadores is not null and jsonb_typeof(p_montadores) <> 'array' then
    raise exception 'Mande a lista de montadores a ligar ou desligar.' using errcode = 'invalid_parameter_value';
  end if;

  -- uma gravação por vez: a linha única da configuração é a trava
  perform 1 from public.plt_tempo_config c where c.id = 1 for update;
  v_antes := plt_privado.fn_tempos_painel();
  v_depois := v_antes;

  for v_chave, v_valor in select e.key, e.value from jsonb_each(coalesce(p_painel, '{}'::jsonb)) e loop
    if v_chave in ('grafico_periodo', 'grafico_tv') then
      if jsonb_typeof(v_valor) <> 'string' or (v_valor #>> '{}') not in ('empilhadas', 'barras', 'linhas') then
        raise exception 'O tipo de gráfico é barras empilhadas por montador, barras com o total ou linhas.'
          using errcode = 'invalid_parameter_value';
      end if;
    elsif v_chave = 'medida' then
      if jsonb_typeof(v_valor) <> 'string' or (v_valor #>> '{}') not in ('mediana', 'media') then
        raise exception 'O número do tempo médio é a mediana ou a média.' using errcode = 'invalid_parameter_value';
      end if;
    elsif v_chave = 'abrir_periodo' then
      if jsonb_typeof(v_valor) <> 'string' or (v_valor #>> '{}') not in ('hoje', '7', '30') then
        raise exception 'A tela abre em hoje, 7 dias ou 30 dias.' using errcode = 'invalid_parameter_value';
      end if;
    elsif v_chave = 'abrir_setor_id' then
      if jsonb_typeof(v_valor) <> 'null' then
        if jsonb_typeof(v_valor) <> 'number' or (v_valor #>> '{}') !~ '^[0-9]{1,18}$' then
          raise exception 'Escolha um setor de produção para a tela abrir.' using errcode = 'invalid_parameter_value';
        end if;
        if not exists (select 1 from public.plt_setores s
                        where s.id = (v_valor #>> '{}')::bigint and s.ativo and s.papel_no_fluxo = 'producao') then
          raise exception 'Escolha um setor de produção para a tela abrir.' using errcode = 'invalid_parameter_value';
        end if;
      end if;
    elsif v_chave in ('linha_padrao', 'tv_numeros', 'tv_montadores', 'tv_grafico', 'tv_melhor_semana',
                      'tv_relogio', 'tv_dados_ate', 'tv_ao_vivo') then
      if jsonb_typeof(v_valor) <> 'boolean' then
        raise exception 'Esse item da configuração só liga ou desliga.' using errcode = 'invalid_parameter_value';
      end if;
    else
      raise exception 'Esse item não existe na configuração do painel: %.', v_chave
        using errcode = 'invalid_parameter_value';
    end if;
    if (v_antes -> v_chave) is distinct from v_valor then
      v_depois := v_depois || jsonb_build_object(v_chave, v_valor);
      v_mud_a := v_mud_a || jsonb_build_object(v_chave, v_antes -> v_chave);
      v_mud_d := v_mud_d || jsonb_build_object(v_chave, v_valor);
      v_frases := array_append(v_frases, format('%s: %s → %s', plt_privado.fn_tempos_painel_rotulo(v_chave),
                    plt_privado.fn_tempos_painel_texto(v_chave, v_antes -> v_chave),
                    plt_privado.fn_tempos_painel_texto(v_chave, v_valor)));
    end if;
  end loop;

  for v_item in select m.value from jsonb_array_elements(coalesce(p_montadores, '[]'::jsonb)) m loop
    begin
      v_setor := (v_item ->> 'setor_id')::bigint;
      v_pessoa := (v_item ->> 'usuario_id')::uuid;
      v_ligado := (v_item ->> 'ligado')::boolean;
    exception when data_exception then
      raise exception 'A lista de montadores veio com um item que não vale.' using errcode = 'invalid_parameter_value';
    end;
    if v_setor is null or v_pessoa is null or v_ligado is null then
      raise exception 'A lista de montadores veio com um item incompleto.' using errcode = 'invalid_parameter_value';
    end if;
    select e.no_painel, e.letra, u.nome, s.nome as setor into v_eq
      from public.plt_tempo_equipe e
      join public.plt_usuarios u on u.id = e.usuario_id
      join public.plt_setores s on s.id = e.setor_id
     where e.setor_id = v_setor and e.usuario_id = v_pessoa
       for update of e;
    if not found then
      raise exception 'Essa pessoa não está na equipe do painel desse setor.' using errcode = 'no_data_found';
    end if;
    if v_eq.no_painel is distinct from v_ligado then
      update public.plt_tempo_equipe set no_painel = v_ligado, atualizado_em = now()
       where setor_id = v_setor and usuario_id = v_pessoa;
      v_mont := v_mont || jsonb_build_array(jsonb_build_object(
                  'setor_id', v_setor, 'usuario_id', v_pessoa, 'antes', v_eq.no_painel, 'depois', v_ligado));
      v_frases := array_append(v_frases, format('Montador %s (%s) · %s: %s → %s', v_eq.letra, v_eq.nome, v_eq.setor,
                    case when v_eq.no_painel then 'ligado' else 'desligado' end,
                    case when v_ligado then 'ligado' else 'desligado' end));
    end if;
  end loop;

  -- igual ao que já está: nada gravado, nada na trilha, nenhum aviso
  if v_mud_d = '{}'::jsonb and jsonb_array_length(v_mont) = 0 then
    return jsonb_build_object('painel', v_antes, 'mudou', false);
  end if;

  v_ctx := jsonb_build_object('o_que_mudou', to_jsonb(v_frases));
  if v_mud_d <> '{}'::jsonb then
    -- na coluna, só o que difere do padrão
    select coalesce(jsonb_object_agg(d.key, d.value), '{}'::jsonb) into v_novo
      from jsonb_each(v_depois) d
     where d.value is distinct from (v_padrao -> d.key);
    update public.plt_tempo_config
       set painel = v_novo, atualizado_em = now(), atualizado_por = plt_privado.fn_usuario_atual()
     where id = 1;
    v_ctx := v_ctx || jsonb_build_object('antes', v_mud_a, 'depois', v_mud_d);
  end if;
  if jsonb_array_length(v_mont) > 0 then
    v_ctx := v_ctx || jsonb_build_object('montadores_ids', v_mont);
  end if;
  perform plt_privado.fn_tempo_trilha('tempo_painel_alterado', v_ctx);

  -- ao vivo, sem canal novo: a tela de tempos e a TV de cada setor de produção já
  -- ouvem "mudou" no canal do setor e releem a própria porta (que traz o painel novo)
  perform plt_privado.fn_avisar('setor_' || s.id)
     from public.plt_setores s
    where s.ativo and s.papel_no_fluxo = 'producao';

  return jsonb_build_object('painel', plt_privado.fn_tempos_painel(), 'mudou', true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tiny_carga(p_acao text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_quem   uuid := plt_privado.fn_usuario_atual();
  v_rodada text := to_char(now() at time zone 'America/Fortaleza', 'YYYY-MM-DD"T"HH24:MI:SS');
  v_hoje   date := (now() at time zone 'America/Fortaleza')::date;
  v_n      integer := 0;
  c        text;
  v_rec    text;
  v_simples jsonb := jsonb_build_object('pesquisa', '');
  v_marca  jsonb := jsonb_build_object('origem', 'carga', 'carga', v_rodada);
  v_api_fabrica boolean;
begin
  -- SESSAO-76: liga, desliga ou reenvia o que vai para o Tiny — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if v_quem is null or not plt_privado.fn_pode('super.tiny') then
    raise exception 'Você não tem a permissão: integração com o Tiny.' using errcode = 'insufficient_privilege';
  end if;

  if p_acao = 'contar' then
    -- a loja, mês a mês (pedidos, notas e contas a receber — o que se compara por mês)
    v_n := v_n + plt_privado.fn_tiny_enfileirar_janelas('loja', 'pedidos_pesquisa', date '2025-01-01', 'dataInicial', 'dataFinal', 'censo', v_rodada, null, true);
    v_n := v_n + plt_privado.fn_tiny_enfileirar_janelas('loja', 'nf_pesquisa', date '2025-01-01', 'dataInicial', 'dataFinal', 'censo', v_rodada, null, true);
    v_n := v_n + plt_privado.fn_tiny_enfileirar_janelas('loja', 'cr_pesquisa', date '2025-01-01', 'data_ini_emissao', 'data_fim_emissao', 'censo', v_rodada, null, true);
    -- o resto, uma busca só de cada (do piso do plano da conta até hoje — a loja
    -- só deixa pedir os últimos 2 anos; a fábrica, desde 2015)
    foreach c in array array['loja', 'fabrica'] loop
      v_n := v_n + plt_privado.fn_tiny_enfileirar(c, 'cp_pesquisa', 'censo:cp_pesquisa:tudo', 'tudo', 9,
               jsonb_build_object('data_ini_emissao', to_char(plt_privado.fn_tiny_piso(c), 'DD/MM/YYYY'), 'data_fim_emissao', to_char(v_hoje, 'DD/MM/YYYY'),
                                  'pagina', 1, 'janela', 'censo:cp_pesquisa:tudo', 'origem', 'censo', 'censo', v_rodada), true);
      foreach v_rec in array array['contatos_pesquisa', 'produtos_pesquisa', 'vendedores_pesquisa'] loop
        v_n := v_n + plt_privado.fn_tiny_enfileirar(c, v_rec, 'censo:' || v_rec || ':tudo', 'tudo', 9,
                 v_simples || jsonb_build_object('pagina', 1, 'janela', 'censo:' || v_rec || ':tudo',
                                                'origem', 'censo', 'censo', v_rodada), true);
      end loop;
      -- o pedido de compra pela API nova só na fábrica: o aplicativo da loja (o
      -- do Comercial) não tem o módulo — dar a permissão exigiria reautorizá-lo
      if c = 'fabrica' and plt_privado.fn_tiny_api_nova_ligada(c) then
        v_n := v_n + plt_privado.fn_tiny_enfileirar(c, 'v3_ordens_compra', 'censo:v3_ordens_compra:tudo', 'tudo', 9,
                 jsonb_build_object('limit', 1, 'offset', 0, 'janela', 'censo:v3_ordens_compra:tudo',
                                    'origem', 'censo', 'censo', v_rodada), true);
      end if;
    end loop;
    foreach v_rec in array array['pedidos_pesquisa', 'nf_pesquisa'] loop
      v_n := v_n + plt_privado.fn_tiny_enfileirar('fabrica', v_rec, 'censo:' || v_rec || ':tudo', 'tudo', 9,
               jsonb_build_object('dataInicial', to_char(plt_privado.fn_tiny_piso('fabrica'), 'DD/MM/YYYY'), 'dataFinal', to_char(v_hoje, 'DD/MM/YYYY'),
                                  'pagina', 1, 'janela', 'censo:' || v_rec || ':tudo', 'origem', 'censo', 'censo', v_rodada), true);
    end loop;
    v_n := v_n + plt_privado.fn_tiny_enfileirar('fabrica', 'cr_pesquisa', 'censo:cr_pesquisa:tudo', 'tudo', 9,
             jsonb_build_object('data_ini_emissao', to_char(plt_privado.fn_tiny_piso('fabrica'), 'DD/MM/YYYY'), 'data_fim_emissao', to_char(v_hoje, 'DD/MM/YYYY'),
                                'pagina', 1, 'janela', 'censo:cr_pesquisa:tudo', 'origem', 'censo', 'censo', v_rodada), true);
    -- a rodada nova é a que o painel mostra; contar de novo destrava a pausa
    update public.plt_tiny_controle
       set ultima_contagem = v_rodada, carga_pausada = false, atualizado_em = now()
     where id = 1;

  elsif p_acao = 'carregar' then
    -- (as listas grandes vão numa instrução só — fn_tiny_enfileirar_varios — para
    -- o gesto caber no tempo da requisição com o volume ×100; Lei §7)
    -- LOJA — o que falta (os pedidos e as contas a receber estão completos e
    -- conferidos toda noite; o resto chega agora)
    -- clientes alterados desde a carga do histórico (08/09) — relê os que mudaram
    v_n := v_n + plt_privado.fn_tiny_enfileirar('loja', 'contatos_pesquisa', 'carga:contatos:alterados', 'alterados desde 08/09', 9,
             jsonb_build_object('pesquisa', '', 'dataMinimaAtualizacao', '08/09/2026 00:00:00', 'pagina', 1,
                                'janela', 'carga:contatos:alterados', 'origem', 'carga', 'carga', v_rodada, 'reabrir', true), true);
    -- clientes que nasceram só do pedido (sem o cadastro do Tiny): pelo id do
    -- contato quando há; senão, a busca pelo CPF/CNPJ
    v_n := v_n + plt_privado.fn_tiny_enfileirar_varios((
      select jsonb_agg(jsonb_build_object('conta', 'loja', 'recurso', 'contato',
                                          'chave', c.tiny_id_contato::text, 'prioridade', 9, 'params', v_marca))
        from public.clientes c
       where c.raw is null and c.tiny_id_contato is not null));
    v_n := v_n + plt_privado.fn_tiny_enfileirar_varios((
      select jsonb_agg(jsonb_build_object('conta', 'loja', 'recurso', 'contatos_pesquisa',
                                          'chave', 'carga-cpf:' || d.cpf, 'prioridade', 9,
                                          'params', v_marca || jsonb_build_object(
                                            'pesquisa', '', 'cpf_cnpj', d.cpf_cnpj, 'pagina', 1,
                                            'janela', 'carga-cpf:' || d.cpf, 'reabrir', true)))
        from (select distinct on (regexp_replace(c.cpf_cnpj, '\D', '', 'g'))
                     regexp_replace(c.cpf_cnpj, '\D', '', 'g') as cpf, c.cpf_cnpj
                from public.clientes c
               where c.raw is null and c.tiny_id_contato is null
                 and nullif(regexp_replace(coalesce(c.cpf_cnpj, ''), '\D', '', 'g'), '') is not null) d));
    -- as notas que pararam em 08/09: as de setembro em diante e as que algum pedido aponta
    v_n := v_n + plt_privado.fn_tiny_enfileirar_janelas('loja', 'nf_pesquisa', date '2026-09-01', 'dataInicial', 'dataFinal', 'carga', v_rodada, null, false);
    v_n := v_n + plt_privado.fn_tiny_enfileirar_varios((
      select jsonb_agg(jsonb_build_object('conta', 'loja', 'recurso', 'nota_fiscal',
                                          'chave', x.nf::text, 'prioridade', 9, 'params', v_marca))
        from (select distinct nullif(regexp_replace(coalesce(p.raw->>'id_nota_fiscal', ''), '\D', '', 'g'), '')::bigint as nf
                from public.pedidos p
               where nullif(nullif(regexp_replace(coalesce(p.raw->>'id_nota_fiscal', ''), '\D', '', 'g'), ''), '0') is not null) x
       where not exists (select 1 from public.notas_fiscais n where n.tiny_id = x.nf)));
    -- o catálogo da loja (os móveis vendidos, pelo SKU — a ponte entre as contas, A-22)
    v_n := v_n + plt_privado.fn_tiny_enfileirar('loja', 'produtos_pesquisa', 'carga:produtos:tudo', 'tudo', 9,
             v_simples || jsonb_build_object('pagina', 1, 'janela', 'carga:produtos:tudo', 'origem', 'carga', 'carga', v_rodada), true);

    -- FÁBRICA — tudo o que não temos
    foreach v_rec in array array['pedidos_pesquisa', 'nf_pesquisa'] loop
      v_n := v_n + plt_privado.fn_tiny_enfileirar('fabrica', v_rec, 'carga:' || v_rec || ':tudo', 'tudo', 9,
               jsonb_build_object('dataInicial', to_char(plt_privado.fn_tiny_piso('fabrica'), 'DD/MM/YYYY'), 'dataFinal', to_char(v_hoje, 'DD/MM/YYYY'), 'pagina', 1,
                                  'janela', 'carga:' || v_rec || ':tudo', 'origem', 'carga', 'carga', v_rodada), true);
    end loop;
    v_n := v_n + plt_privado.fn_tiny_enfileirar('fabrica', 'cr_pesquisa', 'carga:cr_pesquisa:tudo', 'tudo', 9,
             jsonb_build_object('data_ini_emissao', to_char(plt_privado.fn_tiny_piso('fabrica'), 'DD/MM/YYYY'), 'data_fim_emissao', to_char(v_hoje, 'DD/MM/YYYY'), 'pagina', 1,
                                'janela', 'carga:cr_pesquisa:tudo', 'origem', 'carga', 'carga', v_rodada), true);
    v_n := v_n + plt_privado.fn_tiny_enfileirar('fabrica', 'contatos_pesquisa', 'carga:contatos:tudo', 'tudo', 9,
             v_simples || jsonb_build_object('pagina', 1, 'janela', 'carga:contatos:tudo', 'origem', 'carga', 'carga', v_rodada), true);
    -- a estrutura de cada fabricado (e as etapas, com a API nova) e o estoque
    -- de cada produto, por depósito
    v_api_fabrica := plt_privado.fn_tiny_api_nova_ligada('fabrica');
    v_n := v_n + plt_privado.fn_tiny_enfileirar_varios((
      select jsonb_agg(jsonb_build_object('conta', 'fabrica', 'recurso', r.recurso, 'chave', p.tiny_id::text,
                                          'referencia', p.codigo, 'prioridade', 9, 'params', v_marca))
        from public.produtos p
        cross join lateral (values ('estrutura'), ('v3_producao'), ('estoque')) r(recurso)
       where (r.recurso = 'estoque')
          or (p.classe = 'F' and r.recurso = 'estrutura')
          or (p.classe = 'F' and r.recurso = 'v3_producao' and v_api_fabrica)));

    -- AS DUAS CONTAS — contas a pagar (mês a mês: as somas se conferem por mês)
    -- e os cadastros pequenos
    foreach c in array array['loja', 'fabrica'] loop
      v_n := v_n + plt_privado.fn_tiny_enfileirar_janelas(c, 'cp_pesquisa', date '2025-01-01', 'data_ini_emissao', 'data_fim_emissao', 'carga', v_rodada, null, false);
      v_n := v_n + plt_privado.fn_tiny_enfileirar(c, 'vendedores_pesquisa', 'carga:vendedores', 'tudo', 9,
               v_simples || jsonb_build_object('pagina', 1, 'janela', 'carga:vendedores', 'origem', 'carga', 'carga', v_rodada), true);
      foreach v_rec in array array['formas_recebimento', 'formas_envio', 'listas_precos'] loop
        v_n := v_n + plt_privado.fn_tiny_enfileirar(c, v_rec, 'carga:' || v_rec, 'tudo', 9,
                 jsonb_build_object('pagina', 1, 'janela', 'carga:' || v_rec, 'origem', 'carga', 'carga', v_rodada,
                                    'reabrir', true), true);
      end loop;
      v_n := v_n + plt_privado.fn_tiny_enfileirar(c, 'categorias_produto', 'arvore', 'categorias', 9,
               jsonb_build_object('origem', 'carga', 'carga', v_rodada), true);
      v_n := v_n + plt_privado.fn_tiny_enfileirar(c, 'info', 'empresa', 'dados da empresa', 9,
               jsonb_build_object('origem', 'carga', 'carga', v_rodada), true);
      -- a API nova (onde estiver ligada): depósitos, categorias financeiras,
      -- formas de pagamento, marcas e — só na fábrica — pedidos de compra (o
      -- aplicativo da loja não tem o módulo)
      if plt_privado.fn_tiny_api_nova_ligada(c) then
        foreach v_rec in array array['v3_depositos', 'v3_categorias_financeiras', 'v3_formas_pagamento', 'v3_marcas']
                               || case when c = 'fabrica' then array['v3_ordens_compra'] else array[]::text[] end loop
          v_n := v_n + plt_privado.fn_tiny_enfileirar(c, v_rec, 'carga:' || v_rec, 'tudo', 9,
                   jsonb_build_object('janela', 'carga:' || v_rec, 'origem', 'carga', 'carga', v_rodada), true);
        end loop;
      end if;
    end loop;

    update public.plt_tiny_controle
       set ultima_carga = v_rodada, carga_pausada = false, atualizado_em = now()
     where id = 1;

  elsif p_acao in ('pausar', 'retomar') then
    -- o interruptor (Lei §7 — sem mexer em linha nenhuma da fila): pausada, a
    -- fila não pega a prioridade 9 (a contagem e a carga); o que a venda, a
    -- cascata e a conferência da madrugada pedem continua passando
    update public.plt_tiny_controle
       set carga_pausada = (p_acao = 'pausar'), atualizado_em = now()
     where id = 1 and carga_pausada is distinct from (p_acao = 'pausar');
    get diagnostics v_n = row_count;
  else
    raise exception 'Ação desconhecida: %', p_acao using errcode = 'invalid_parameter_value';
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_quem, 'tiny_carga', jsonb_build_object('acao', p_acao, 'rodada', v_rodada, 'linhas', v_n));

  if p_acao in ('contar', 'carregar', 'retomar') and v_n > 0 then
    perform plt_privado.fn_tiny_fila_acordar();
  end if;
  return jsonb_build_object('acao', p_acao, 'rodada', v_rodada, 'linhas', v_n,
                            'pausada', (select c.carga_pausada from public.plt_tiny_controle c where c.id = 1));
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tiny_entrega_ligar(p_ligar boolean)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-76: liga, desliga ou reenvia o que vai para o Tiny — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('super.tiny') then
    raise exception 'Você não tem a permissão: integração com o Tiny.' using errcode = 'insufficient_privilege';
  end if;
  update public.plt_setores
     set tiny_entrega_desde = case when p_ligar then coalesce(tiny_entrega_desde, now()) end
   where codigo = 'rotas';
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (plt_privado.fn_usuario_atual(), case when p_ligar then 'tiny_entrega_ligada' else 'tiny_entrega_desligada' end, '{}'::jsonb);
  if not p_ligar then
    perform plt_privado.fn_tiny_pedido_agendar(false);
  end if;
  return plt_privado.fn_tiny_entrega_desde();
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tiny_entrega_reenviar(p_pedido_id bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-76: liga, desliga ou reenvia o que vai para o Tiny — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode('super.tiny') then
    raise exception 'Você não tem a permissão: integração com o Tiny.' using errcode = 'insufficient_privilege';
  end if;
  update public.plt_tiny_pedido_fila
     set parado_em = null, tentativas = 0, ultimo_erro = null, proxima_em = now(), versao = versao + 1,
         atualizado_em = now()
   where pedido_id = p_pedido_id;
  if not found then
    raise exception 'Este pedido não está parado na fila do Tiny.' using errcode = 'no_data_found';
  end if;
  return plt_privado.fn_tiny_pedido_chamar(p_pedido_id);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tiny_estoque_desligar()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
begin
  -- SESSAO-76: liga, desliga ou reenvia o que vai para o Tiny — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('configuracoes.estoque.gerir') then
    raise exception 'Você não tem a permissão de configurar o estoque.' using errcode = 'insufficient_privilege';
  end if;
  update public.plt_setores set tiny_sincronizado_desde = null where codigo = 'estoque';
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'estoque_tiny_desligado', '{}'::jsonb);
  return jsonb_build_object('ligado_desde', null);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tiny_estoque_ligar()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_usuario uuid;
  v_desde   timestamptz;
  v_n       integer := 0;
  r         record;
begin
  -- SESSAO-76: liga, desliga ou reenvia o que vai para o Tiny — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('configuracoes.estoque.gerir') then
    raise exception 'Você não tem a permissão de configurar o estoque.' using errcode = 'insufficient_privilege';
  end if;
  v_desde := plt_privado.fn_tiny_estoque_desde();
  if v_desde is not null then
    return jsonb_build_object('ligado_desde', v_desde, 'ja_estava', true);
  end if;
  update public.plt_setores set tiny_sincronizado_desde = now() where codigo = 'estoque'
    returning tiny_sincronizado_desde into v_desde;
  -- D-79: o ponto de partida — cada acabado lê o Tiny uma vez e fica com o saldo dele.
  for r in
    select pr.tiny_id from public.produtos pr
     where pr.situacao = 'A' and pr.tipo_estoque_efetivo = 'movel'
       and not plt_privado.fn_eh_personalizado(pr.descricao)
  loop
    if plt_privado.fn_tiny_estoque_enfileirar(r.tiny_id, false, 'ponto_de_partida', true) then
      v_n := v_n + 1;
    end if;
  end loop;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_usuario, 'estoque_tiny_ligado', jsonb_build_object('desde', v_desde, 'produtos', v_n));
  return jsonb_build_object('ligado_desde', v_desde, 'produtos_para_copiar', v_n);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_tiny_mudancas_ligar(p_ligar boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_job   bigint;
  v_feito text := 'sem_pg_cron';
begin
  -- SESSAO-76: liga, desliga ou reenvia o que vai para o Tiny — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('super.tiny') then
    raise exception 'Você não tem a permissão: integração com o Tiny.' using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    select jobid into v_job from cron.job where jobname = 'plt-tiny-mudancas';
    if p_ligar and v_job is null then
      perform cron.schedule('plt-tiny-mudancas', '17 11-23 * * *', 'select plt_privado.fn_tiny_mudancas()');
      v_feito := 'ligada';
    elsif p_ligar then
      v_feito := 'ja_estava';
    elsif v_job is not null then
      perform cron.unschedule(v_job);
      v_feito := 'desligada';
    else
      v_feito := 'ja_estava_desligada';
    end if;
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (plt_privado.fn_usuario_atual(),
          case when p_ligar then 'tiny_mudancas_ligada' else 'tiny_mudancas_desligada' end,
          jsonb_build_object('resultado', v_feito));
  return jsonb_build_object('resultado', v_feito, 'ligada', p_ligar);
end;
$function$;

CREATE OR REPLACE FUNCTION public.plt_fn_trocar_pecas(p_peca_a bigint, p_peca_b bigint, p_motivo text DEFAULT NULL::text, p_chave text DEFAULT NULL::text, p_tiny text DEFAULT NULL::text, p_numero_a integer DEFAULT NULL::integer, p_numero_b integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_quem   text;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_tiny   text := nullif(btrim(coalesce(p_tiny, '')), '');
  v_ev     bigint;
  v_a      jsonb;
  v_b      jsonb;
  v_par    jsonb;
  v_x      jsonb;
  v_y      jsonb;
  v_ev_x   bigint;
  v_ev_y   bigint;
  v_marca  text;
  v_t      jsonb;
  v_fila   text;
  v_tinys  jsonb := '[]'::jsonb;
  v_mais   jsonb;   -- a peça mais adiantada (o pedido que a recebe é o que adianta)
  v_menos  jsonb;
  v_nome   text;
  r        record;
begin
  if v_eu is null or not plt_privado.fn_pode('producao.card.trocar_pecas') then
    raise exception 'Você não tem a permissão de trocar peças entre pedidos.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_chave is null or length(p_chave) < 8 or length(p_chave) > 80 then
    raise exception 'Chave do gesto inválida.' using errcode = 'check_violation';
  end if;
  if length(v_motivo) > 300 then
    raise exception 'O motivo fica com até 300 letras.' using errcode = 'check_violation';
  end if;
  if v_tiny is not null and v_tiny not in ('aberto', 'preparando_envio', 'deixar') then
    raise exception 'Escolha o que fazer com a situação do pedido no Tiny: voltar para "Em aberto", voltar para "Preparando envio" ou deixar como está.'
      using errcode = 'check_violation';
  end if;
  if p_peca_a is null or p_peca_b is null or p_peca_a = p_peca_b then
    raise exception 'Escolha as duas peças da troca.' using errcode = 'check_violation';
  end if;

  -- Lei §10: o mesmo toque repetido = um efeito só
  select e.id into v_ev from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
   where e.card_id in (p_peca_a, p_peca_b) and e.tipo = 'peca_trocada' and e.dados ->> 'chave' = p_chave
   limit 1;
  if v_ev is not null then
    return jsonb_build_object('feito', false, 'repetido', true);
  end if;

  -- as duas peças e os dois cards de pedido, SEMPRE na mesma ordem (pelo id):
  -- duas trocas ao mesmo tempo esperam uma pela outra, nunca se travam
  perform 1 from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id in (p_peca_a, p_peca_b) and tipo = 'unidade' order by id for update;
  for r in
    select c.id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c
     where c.tipo = 'pedido'
       and c.pedido_id in (select u.pedido_id from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) u where u.id in (p_peca_a, p_peca_b))
     order by c.id
     for update
  loop
    null;
  end loop;

  -- depois de travar: o toque repetido que chegou junto, e tudo de novo
  select e.id into v_ev from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
   where e.card_id in (p_peca_a, p_peca_b) and e.tipo = 'peca_trocada' and e.dados ->> 'chave' = p_chave
   limit 1;
  if v_ev is not null then
    return jsonb_build_object('feito', false, 'repetido', true);
  end if;
  v_a := plt_privado.fn_troca_peca(p_peca_a);
  v_b := plt_privado.fn_troca_peca(p_peca_b);
  if (p_numero_a is not null and (v_a ->> 'numero')::int is distinct from p_numero_a)
     or (p_numero_b is not null and (v_b ->> 'numero')::int is distinct from p_numero_b) then
    raise exception 'Uma das peças acabou de mudar de pedido (outra pessoa trocou agora). Confira de novo antes de trocar.'
      using errcode = 'check_violation';
  end if;
  v_par := plt_privado.fn_troca_par(v_a, v_b);
  if not coalesce((v_par ->> 'ok')::boolean, false) then
    raise exception '%', v_par ->> 'motivo' using errcode = 'check_violation';
  end if;

  -- o pedido adiantado no Tiny que fica com a peça não pronta: a escolha do
  -- mesmo gesto vai pela fila de saída para o Tiny que já existe (só a parte do
  -- Tiny — o pedido não volta ao PCP: a vaga dele continua coberta)
  if v_tiny in ('aberto', 'preparando_envio') and jsonb_array_length(v_par -> 'tiny') > 0 then
    if plt_privado.fn_tiny_entrega_desde() is null then
      raise exception 'A ida ao Tiny está desligada — por aqui não dá para mudar a situação do pedido lá. Escolha "Deixar como está" e mude no Tiny, ou peça a um administrador para ligar "Entregue vai ao Tiny" em Configurações → Caminhões.'
        using errcode = 'check_violation';
    end if;
    for v_t in select * from jsonb_array_elements(v_par -> 'tiny') loop
      v_fila := plt_privado.fn_tiny_pedido_enfileirar((v_t ->> 'pedido_id')::bigint, v_tiny, 'volta_pcp');
      if v_fila in ('desligado', 'sem_pedido') then
        raise exception 'Não deu para pedir a mudança ao Tiny (%).', v_fila using errcode = 'check_violation';
      end if;
      v_tinys := v_tinys || jsonb_build_array(v_t || jsonb_build_object('pedida', v_tiny, 'fila', v_fila));
    end loop;
  end if;

  select u.nome into v_quem from public.plt_usuarios u where u.id = v_eu;

  -- os dois fatos, um em cada peça (na ordem do id); cada um leva o pedido de
  -- antes e o de depois, o k/n de antes e o de depois e a outra peça
  v_marca := current_setting('plt.troca_maquinaria', true);
  perform set_config('plt.troca_maquinaria', 'on', true);
  for v_x, v_y in
    select x, y from (values (v_a, v_b), (v_b, v_a)) t(x, y) order by (x ->> 'peca_id')::bigint
  loop
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
      values ((v_x ->> 'peca_id')::bigint, 'peca_trocada', v_eu, 'interface', (v_x ->> 'setor_id')::bigint,
              format('Trocou de pedido com a peça do pedido %s: era do %s (%s/%s) e passou a ser do %s (%s/%s) — continua em %s.',
                     v_y ->> 'numero', v_x ->> 'numero', v_x ->> 'indice', v_x ->> 'total',
                     v_y ->> 'numero', v_y ->> 'indice', v_y ->> 'total', coalesce(v_x ->> 'onde', 'produção'))
                || coalesce(' Motivo: ' || v_motivo, ''),
              jsonb_strip_nulls(jsonb_build_object(
                'chave',                  p_chave,
                'motivo',                 v_motivo,
                'outra_peca_id',          (v_y ->> 'peca_id')::bigint,
                -- depois: a vaga da outra peça (o retrato do item do pedido novo)
                'pedido_id',              (v_y ->> 'pedido_id')::bigint,
                'numero',                 (v_y ->> 'numero')::int,
                'card_pedido_id',         (v_y ->> 'card_pedido_id')::bigint,
                -- a reposição segue como pai (a vaga dela continua ocupada — D-201)
                'card_pai_id',            case when (v_x ->> 'pai_reposicao')::boolean
                                               then (v_x ->> 'card_pai_id')::bigint
                                               else (v_y ->> 'card_pedido_id')::bigint end,
                'item_seq',               (v_y ->> 'item_seq')::int,
                'indice_unidade',         (v_y ->> 'indice')::int,
                'total_unidades',         (v_y ->> 'total')::int,
                'item_codigo',            v_y ->> 'item_codigo',
                'item_descricao',         v_y ->> 'descricao',
                -- antes
                'pedido_anterior_id',     (v_x ->> 'pedido_id')::bigint,
                'numero_anterior',        (v_x ->> 'numero')::int,
                'card_pedido_anterior_id',(v_x ->> 'card_pedido_id')::bigint,
                'item_seq_anterior',      (v_x ->> 'item_seq')::int,
                'indice_anterior',        (v_x ->> 'indice')::int,
                'total_anterior',         (v_x ->> 'total')::int,
                -- onde a peça está (não muda) e o Tiny pedido no mesmo gesto
                'setor',                  v_x ->> 'setor',
                'etapa',                  v_x ->> 'etapa',
                'pronta',                 (v_x ->> 'pronta')::boolean,
                'tiny',                   case when jsonb_array_length(v_tinys) > 0 then v_tinys end)))
      returning id into v_ev;
    if (v_x ->> 'peca_id')::bigint = p_peca_a then v_ev_x := v_ev; else v_ev_y := v_ev; end if;
  end loop;
  perform set_config('plt.troca_maquinaria', coalesce(v_marca, ''), true);

  -- o sino (logística, PCP e admin): quem trocou, o quê, e quem ficou com qual
  if plt_privado.fn_troca_comparar(v_a -> 'adiantamento', v_b -> 'adiantamento') >= 0 then
    v_mais := v_a; v_menos := v_b;
  else
    v_mais := v_b; v_menos := v_a;
  end if;
  v_nome := coalesce(nullif(btrim(v_a ->> 'descricao'), ''), 'a peça');
  perform plt_privado.fn_avisar_publico(
    'pecas_trocadas', 'pcp', v_ev_x, (v_menos ->> 'card_pedido_id')::bigint,
    format('Peças trocadas entre os pedidos %s e %s', v_a ->> 'numero', v_b ->> 'numero'),
    format('%s trocou %s entre os pedidos %s e %s: o %s ficou com a peça %s %s e o %s com a %s %s.',
           coalesce(v_quem, 'Alguém'), v_nome, v_a ->> 'numero', v_b ->> 'numero',
           v_menos ->> 'numero', case when (v_mais ->> 'pronta')::boolean then 'de' else 'do' end,
           coalesce(v_mais ->> 'onde', 'produção'),
           v_mais ->> 'numero', case when (v_menos ->> 'pronta')::boolean then 'de' else 'do' end,
           coalesce(v_menos ->> 'onde', 'produção'))
      || coalesce(' Motivo: ' || v_motivo || '.', ''));
  -- as telas abertas mudam na hora (o quadro de cada setor já é avisado pelo fato)
  perform plt_privado.fn_avisar('pcp');
  perform plt_privado.fn_avisar('aguardo');

  return jsonb_build_object(
    'feito', true,
    'numero_a', (v_a ->> 'numero')::int, 'numero_b', (v_b ->> 'numero')::int,
    'evento_a', v_ev_x, 'evento_b', v_ev_y,
    'tiny', v_tinys);
end;
$function$;
