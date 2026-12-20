/*
  Maré Boutique — dados compartilhados entre o site (index.html) e o painel (admin.html)

  Estrutura guardada no localStorage, chave "mare.boutique.dados.v1":
  {
    versao: 1,
    loja: { nome, whatsapp, instagram, sobre, horario, endereco },
    promocao: { ativa, titulo, texto },
    categorias: [{ id, nome }],
    colecoes:   [{ id, nome }],
    produtos: [{
      id, codigo, nome, descricao, categoriaId, colecaoId,
      preco, precoPromocional (número ou null), mostrarPreco (true/false),
      fotos: [{ tipo: "url", src, alt } | { tipo: "local", id, alt }],   // a primeira é a capa
      estoque: [{ tamanho, quantidade }],
      cores: ["Areia", ...],
      condicao: "nova-etiqueta" | "nova-sem-etiqueta" | "seminova",
      nota: 1 a 10 (só para seminova) ou null,
      situacao: "disponivel" | "reservada" | "esgotada" | "rascunho",
      destaque, novidade, criadoEm (data ISO),
      estoqueAnterior (guardado ao marcar como esgotada, para poder voltar)
    }]
  }

  Fotos enviadas pelo painel ficam no IndexedDB (banco "mare-boutique-fotos"),
  já redimensionadas e comprimidas. No produto fica só a referência { tipo: "local", id }.
*/
(function () {
  'use strict';

  var CHAVE = 'mare.boutique.dados.v1';
  var CANAL = 'mare-boutique';
  var LIMITE_FOTOS = 6;

  function foto(id, alt) {
    return { tipo: 'url', src: 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=900&q=70', alt: alt };
  }

  var SEMENTE = {
    versao: 1,
    loja: {
      nome: 'Maré Boutique',
      whatsapp: '',
      instagram: 'mareboutique',
      sobre: 'A Maré Boutique nasceu em Aracaju com uma ideia simples: roupa de verão precisa ser leve, bonita e fácil de usar do café da manhã ao fim de tarde na orla. Escolhemos cada peça pensando em tecidos que respiram, cores tiradas do mar e da areia e modelagens que acompanham o corpo sem apertar.',
      horario: 'Segunda a sábado, das 9h às 18h',
      endereco: 'Aracaju, Sergipe'
    },
    promocao: {
      ativa: true,
      titulo: 'Liquidação de verão',
      texto: 'Peças selecionadas com condições especiais em janeiro. Consulte pelo WhatsApp.'
    },
    categorias: [
      { id: 'vestidos', nome: 'Vestidos' },
      { id: 'saidas', nome: 'Saídas de praia' },
      { id: 'blusas', nome: 'Blusas' },
      { id: 'saias', nome: 'Saias' },
      { id: 'conjuntos', nome: 'Conjuntos' },
      { id: 'acessorios', nome: 'Acessórios' }
    ],
    colecoes: [
      { id: 'verao-2027', nome: 'Verão 2027' },
      { id: 'liquidacao', nome: 'Liquidação de verão' },
      { id: 'basicos', nome: 'Básicos da Maré' }
    ],
    produtos: [
      { id: 'p1', codigo: 'MB001', nome: 'Vestido Brisa', descricao: 'Vestido reto de linho em tom areia, com decote canoa e comprimento midi. Fresco para os dias mais quentes e elegante o bastante para um jantar.', categoriaId: 'vestidos', colecaoId: 'verao-2027', preco: 289.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1747396206869-75ea57b325ce', 'Mulher usando vestido reto de linho em tom areia, sem mangas, sobre fundo claro')],
        estoque: [{ tamanho: 'P', quantidade: 1 }, { tamanho: 'M', quantidade: 3 }, { tamanho: 'G', quantidade: 2 }], cores: ['Areia'], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: true, novidade: true, criadoEm: '2026-12-18' },
      { id: 'p2', codigo: 'MB002', nome: 'Vestido Jardim', descricao: 'Vestido curto verde-oliva com botões na frente e cinto de corda. Tecido leve com caimento solto.', categoriaId: 'vestidos', colecaoId: 'liquidacao', preco: 259.9, precoPromocional: 199.9, mostrarPreco: true,
        fotos: [foto('1789110853844-d1a86b2c5b9b', 'Vestido curto verde-oliva com botões e cinto de corda, visto de frente')],
        estoque: [{ tamanho: 'P', quantidade: 0 }, { tamanho: 'M', quantidade: 1 }, { tamanho: 'G', quantidade: 0 }], cores: ['Verde-oliva'], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: true, novidade: false, criadoEm: '2026-11-20' },
      { id: 'p3', codigo: 'MB003', nome: 'Vestido Sálvia', descricao: 'Vestido longo de alças finas em verde-sálvia, com franzido na cintura.', categoriaId: 'vestidos', colecaoId: 'basicos', preco: 239.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1789110519607-6176d668fb72', 'Vestido longo verde-sálvia de alças finas, visto de costas')],
        estoque: [{ tamanho: 'P', quantidade: 0 }, { tamanho: 'M', quantidade: 0 }, { tamanho: 'G', quantidade: 0 }], cores: ['Verde-sálvia'], condicao: 'nova-etiqueta', nota: null, situacao: 'esgotada', destaque: false, novidade: false, criadoEm: '2026-10-02' },
      { id: 'p4', codigo: 'MB004', nome: 'Vestido Coral', descricao: 'Vestido de mangas curtas em terracota, com faixa na cintura. Cor quente que combina com pele bronzeada.', categoriaId: 'vestidos', colecaoId: 'verao-2027', preco: 269.9, precoPromocional: null, mostrarPreco: false,
        fotos: [foto('1789110853833-bc1a883da2d6', 'Vestido terracota de mangas curtas com faixa na cintura, visto de costas')],
        estoque: [{ tamanho: 'P', quantidade: 2 }, { tamanho: 'M', quantidade: 2 }, { tamanho: 'G', quantidade: 1 }], cores: ['Terracota'], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: false, novidade: true, criadoEm: '2026-12-15' },
      { id: 'p5', codigo: 'MB005', nome: 'Vestido Lavanda', descricao: 'Vestido midi rodado em lilás, de mangas curtas. Peça seminova, revisada pela loja, sem marcas de uso aparentes.', categoriaId: 'vestidos', colecaoId: 'basicos', preco: 149.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1659297949927-06fa02629af0', 'Mulher girando com vestido midi rodado lilás em um gramado')],
        estoque: [{ tamanho: 'M', quantidade: 1 }], cores: ['Lilás'], condicao: 'seminova', nota: 9, situacao: 'disponivel', destaque: false, novidade: false, criadoEm: '2026-12-10' },
      { id: 'p6', codigo: 'MB006', nome: 'Saída de praia Espuma', descricao: 'Saída de praia longa e branca, de tecido leve e transparência suave. Feita para ir da areia ao quiosque.', categoriaId: 'saidas', colecaoId: 'verao-2027', preco: 199.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1643740010339-a8e70ad9608b', 'Mulher na beira do mar usando saída de praia longa e branca')],
        estoque: [{ tamanho: 'Único', quantidade: 4 }], cores: ['Branco'], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: true, novidade: false, criadoEm: '2026-12-01' },
      { id: 'p7', codigo: 'MB007', nome: 'Saída de praia Florada', descricao: 'Saída de praia curta e estampada, com amarração na frente. Leve para levar na bolsa.', categoriaId: 'saidas', colecaoId: 'liquidacao', preco: 179.9, precoPromocional: 139.9, mostrarPreco: true,
        fotos: [foto('1630557802095-838465e86620', 'Mulher na praia usando saída de praia curta estampada de flores')],
        estoque: [{ tamanho: 'Único', quantidade: 2 }], cores: ['Estampado floral'], condicao: 'nova-sem-etiqueta', nota: null, situacao: 'disponivel', destaque: false, novidade: false, criadoEm: '2026-11-12' },
      { id: 'p8', codigo: 'MB008', nome: 'Blusa Franzida', descricao: 'Blusa off-white de mangas bufantes e franzido no decote. Combina com saia, short ou calça de linho.', categoriaId: 'blusas', colecaoId: 'basicos', preco: 149.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1685278463760-cd2134ab9d8a', 'Detalhe de blusa off-white com mangas bufantes e franzido')],
        estoque: [{ tamanho: 'P', quantidade: 2 }, { tamanho: 'M', quantidade: 2 }, { tamanho: 'G', quantidade: 1 }], cores: ['Off-white'], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: false, novidade: true, criadoEm: '2026-12-16' },
      { id: 'p9', codigo: 'MB009', nome: 'Blusa Ombro a Ombro', descricao: 'Blusa branca ombro a ombro, de tecido leve. Reservada para uma cliente; pergunte pela lista de espera.', categoriaId: 'blusas', colecaoId: 'verao-2027', preco: 129.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1758636663292-6b5f98c653f7', 'Mulher sentada usando blusa branca, encostada em uma porta azul')],
        estoque: [{ tamanho: 'M', quantidade: 1 }], cores: ['Branco'], condicao: 'nova-etiqueta', nota: null, situacao: 'reservada', destaque: false, novidade: false, criadoEm: '2026-12-05' },
      { id: 'p10', codigo: 'MB010', nome: 'Saia Girassol', descricao: 'Saia midi amarela de tecido fluido, com cintura alta. A cor do verão em uma peça.', categoriaId: 'saias', colecaoId: 'verao-2027', preco: 189.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1509087859087-a384654eca4d', 'Mulher usando saia midi amarela e blusa branca, segurando uma bolsa pequena')],
        estoque: [{ tamanho: 'P', quantidade: 1 }, { tamanho: 'M', quantidade: 2 }, { tamanho: 'G', quantidade: 2 }], cores: ['Amarelo'], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: true, novidade: true, criadoEm: '2026-12-17' },
      { id: 'p11', codigo: 'MB011', nome: 'Conjunto Lilás', descricao: 'Conjunto de blusa e calça em malha macia lilás. Confortável para viagem e bonito para o dia a dia.', categoriaId: 'conjuntos', colecaoId: 'verao-2027', preco: 319.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1728485300027-80860d09951b', 'Mulher sentada em escada usando conjunto lilás de blusa e calça'), foto('1728485300250-e6cb77500295', 'Mulher em pé usando conjunto lilás de blusa e calça, de corpo inteiro')],
        estoque: [{ tamanho: 'P', quantidade: 1 }, { tamanho: 'M', quantidade: 1 }, { tamanho: 'G', quantidade: 1 }], cores: ['Lilás'], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: true, novidade: false, criadoEm: '2026-12-08' },
      { id: 'p12', codigo: 'MB012', nome: 'Chapéu de palha Duna', descricao: 'Chapéu de palha de aba larga, natural. Protege do sol e fecha qualquer produção de praia.', categoriaId: 'acessorios', colecaoId: 'basicos', preco: 99.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1518061124653-4b85d51931f1', 'Chapéus de palha empilhados sobre fundo branco')],
        estoque: [{ tamanho: 'Único', quantidade: 6 }], cores: ['Natural'], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: false, novidade: false, criadoEm: '2026-11-25' },
      { id: 'p13', codigo: 'MB013', nome: 'Bolsa de palha Maré', descricao: 'Bolsa de palha com alça de couro, cabe tudo o que você leva para a praia.', categoriaId: 'acessorios', colecaoId: 'verao-2027', preco: 159.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1641934777532-d277296b111c', 'Bolsa de palha clara com alça pendurada em fundo creme')],
        estoque: [{ tamanho: 'Único', quantidade: 3 }], cores: ['Natural'], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: false, novidade: true, criadoEm: '2026-12-14' },
      { id: 'p14', codigo: 'MB014', nome: 'Saia Terra', descricao: 'Saia midi marrom acetinada. Ainda em preparação para entrar no site.', categoriaId: 'saias', colecaoId: 'verao-2027', preco: 209.9, precoPromocional: null, mostrarPreco: true,
        fotos: [foto('1618244942912-7351be026e8b', 'Mulher em rua de pedra usando saia midi marrom acetinada e blusa branca')],
        estoque: [{ tamanho: 'P', quantidade: 1 }, { tamanho: 'M', quantidade: 1 }], cores: ['Marrom'], condicao: 'nova-etiqueta', nota: null, situacao: 'rascunho', destaque: false, novidade: false, criadoEm: '2026-12-19' }
    ]
  };

  var CONDICOES = {
    'nova-etiqueta': 'Nova com etiqueta',
    'nova-sem-etiqueta': 'Nova sem etiqueta',
    'seminova': 'Seminova'
  };

  function copiar(obj) { return JSON.parse(JSON.stringify(obj)); }

  function carregar() {
    var bruto = null;
    try { bruto = localStorage.getItem(CHAVE); } catch (e) { /* navegador sem armazenamento */ }
    if (!bruto) return copiar(SEMENTE);
    try {
      var d = JSON.parse(bruto);
      if (!validar(d).ok) return copiar(SEMENTE);
      return d;
    } catch (e) { return copiar(SEMENTE); }
  }

  function salvar(d) {
    var v = validar(d);
    if (!v.ok) throw new Error('Dados inválidos: ' + v.erro);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(d));
    } catch (e) {
      throw new Error('Não foi possível salvar: o espaço de armazenamento deste navegador acabou. Exclua fotos ou peças que não usa mais.');
    }
    avisar();
  }

  function restaurarPadrao() {
    try { localStorage.removeItem(CHAVE); } catch (e) {}
    avisar();
  }

  function validar(d) {
    if (!d || typeof d !== 'object') return { ok: false, erro: 'arquivo vazio' };
    if (d.versao !== 1) return { ok: false, erro: 'versão desconhecida' };
    if (!d.loja || typeof d.loja !== 'object') return { ok: false, erro: 'faltam os dados da loja' };
    if (!d.promocao || typeof d.promocao !== 'object') return { ok: false, erro: 'falta a promoção' };
    if (!Array.isArray(d.categorias) || !Array.isArray(d.colecoes) || !Array.isArray(d.produtos)) return { ok: false, erro: 'faltam listas de categorias, coleções ou peças' };
    for (var i = 0; i < d.produtos.length; i++) {
      var p = d.produtos[i];
      if (!p || !p.id || !p.codigo || !p.nome) return { ok: false, erro: 'peça sem nome ou código' };
      if (!Array.isArray(p.estoque) || !Array.isArray(p.fotos) || !Array.isArray(p.cores)) return { ok: false, erro: 'peça ' + p.codigo + ' com estoque, fotos ou cores inválidos' };
      if (['disponivel', 'reservada', 'esgotada', 'rascunho'].indexOf(p.situacao) < 0) return { ok: false, erro: 'situação inválida na peça ' + p.codigo };
    }
    return { ok: true };
  }

  function total(p) {
    return (p.estoque || []).reduce(function (s, e) { return s + (Number(e.quantidade) || 0); }, 0);
  }

  /* Regra única de disponibilidade, usada pelo site e pelo painel.
     Ordem de prioridade: rascunho > reservada > esgotada (ou estoque zero) > últimas unidades (até 2) > disponível */
  function estado(p) {
    var t = total(p);
    if (p.situacao === 'rascunho') return { chave: 'rascunho', rotulo: 'Rascunho', pedido: false, publica: false };
    if (p.situacao === 'reservada') return { chave: 'reservada', rotulo: 'Reservada', pedido: false, publica: true };
    if (p.situacao === 'esgotada' || t === 0) return { chave: 'esgotada', rotulo: 'Esgotada', pedido: false, publica: true };
    if (t <= 2) return { chave: 'ultimas', rotulo: t === 1 ? 'Última unidade' : 'Últimas unidades', pedido: true, publica: true };
    return { chave: 'disponivel', rotulo: 'Disponível', pedido: true, publica: true };
  }

  function precoAtual(p) {
    return (p.precoPromocional && p.precoPromocional < p.preco) ? p.precoPromocional : p.preco;
  }

  function dinheiro(v) {
    return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function condicaoTexto(p) {
    var t = CONDICOES[p.condicao] || '';
    if (p.condicao === 'seminova' && p.nota) t += ' · nota ' + p.nota + '/10';
    return t;
  }

  function nomeDe(lista, id) {
    var x = lista.filter(function (i) { return i.id === id; })[0];
    return x ? x.nome : '';
  }

  function linkWhatsApp(numero, texto) {
    var n = String(numero || '').replace(/\D/g, '');
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(texto);
  }

  function gerarId(prefixo) {
    return (prefixo || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function slug(t) {
    return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || gerarId('item');
  }

  /* ---------- Fotos no IndexedDB ---------- */
  var bdPromessa = null;
  function abrirBD() {
    if (bdPromessa) return bdPromessa;
    bdPromessa = new Promise(function (ok, erro) {
      if (!('indexedDB' in window)) { erro(new Error('Este navegador não guarda fotos.')); return; }
      var req = indexedDB.open('mare-boutique-fotos', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('fotos'); };
      req.onsuccess = function () { ok(req.result); };
      req.onerror = function () { erro(req.error || new Error('Não foi possível abrir o banco de fotos.')); };
    });
    return bdPromessa;
  }

  function operacao(modo, fn) {
    return abrirBD().then(function (bd) {
      return new Promise(function (ok, erro) {
        var tx = bd.transaction('fotos', modo);
        var resultado;
        tx.oncomplete = function () { ok(resultado); };
        tx.onerror = function () { erro(tx.error || new Error('Falha ao acessar as fotos.')); };
        tx.onabort = function () { erro(tx.error || new Error('Sem espaço para guardar a foto.')); };
        fn(tx.objectStore('fotos'), function (r) { resultado = r; });
      });
    });
  }

  function salvarFoto(blob) {
    var id = gerarId('foto');
    return operacao('readwrite', function (st, fim) { st.put(blob, id); fim(id); });
  }
  function lerFoto(id) {
    return operacao('readonly', function (st, fim) { var r = st.get(id); r.onsuccess = function () { fim(r.result || null); }; });
  }
  function excluirFoto(id) {
    return operacao('readwrite', function (st) { st.delete(id); });
  }
  function todasAsFotos() {
    return operacao('readonly', function (st, fim) {
      var lista = [];
      var c = st.openCursor();
      c.onsuccess = function () { var cur = c.result; if (cur) { lista.push({ id: cur.key, blob: cur.value }); cur.continue(); } else fim(lista); };
    });
  }
  function limparFotos() {
    return operacao('readwrite', function (st) { st.clear(); });
  }

  var cacheUrls = {};
  function urlDaFoto(ref) {
    if (!ref) return Promise.resolve('');
    if (ref.tipo === 'url') return Promise.resolve(ref.src);
    if (cacheUrls[ref.id]) return Promise.resolve(cacheUrls[ref.id]);
    return lerFoto(ref.id).then(function (blob) {
      if (!blob) return '';
      cacheUrls[ref.id] = URL.createObjectURL(blob);
      return cacheUrls[ref.id];
    }).catch(function () { return ''; });
  }

  /* Redimensiona para no máximo 1200 px e comprime (WebP quando possível, senão JPEG) */
  function prepararFoto(arquivo) {
    return new Promise(function (ok, erro) {
      if (!arquivo || !/^image\//.test(arquivo.type)) { erro(new Error('O arquivo "' + (arquivo && arquivo.name) + '" não é uma imagem.')); return; }
      if (arquivo.size > 15 * 1024 * 1024) { erro(new Error('A foto "' + arquivo.name + '" passa de 15 MB. Escolha uma menor.')); return; }
      var img = new Image();
      var url = URL.createObjectURL(arquivo);
      img.onload = function () {
        var max = 1200;
        var escala = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) {
          if (b && b.type === 'image/webp') { ok(b); return; }
          c.toBlob(function (j) { j ? ok(j) : erro(new Error('Não foi possível processar a foto.')); }, 'image/jpeg', 0.82);
        }, 'image/webp', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); erro(new Error('Não foi possível ler a foto "' + arquivo.name + '".')); };
      img.src = url;
    });
  }

  /* ---------- Avisos de mudança entre abas ---------- */
  var canal = ('BroadcastChannel' in window) ? new BroadcastChannel(CANAL) : null;
  function avisar() { if (canal) canal.postMessage('mudou'); }
  function ouvir(cb) {
    window.addEventListener('storage', function (e) { if (e.key === CHAVE || e.key === null) cb(); });
    if (canal) canal.onmessage = function () { cb(); };
  }

  window.Mare = {
    CHAVE: CHAVE, LIMITE_FOTOS: LIMITE_FOTOS, CONDICOES: CONDICOES,
    carregar: carregar, salvar: salvar, validar: validar, restaurarPadrao: restaurarPadrao,
    total: total, estado: estado, precoAtual: precoAtual, dinheiro: dinheiro, condicaoTexto: condicaoTexto,
    nomeDe: nomeDe, linkWhatsApp: linkWhatsApp, gerarId: gerarId, slug: slug,
    salvarFoto: salvarFoto, lerFoto: lerFoto, excluirFoto: excluirFoto, todasAsFotos: todasAsFotos, limparFotos: limparFotos,
    urlDaFoto: urlDaFoto, prepararFoto: prepararFoto, ouvir: ouvir, avisar: avisar
  };
})();
