/* Maré Boutique — site público. Lê os mesmos dados do painel (assets/js/dados.js). */
(function () {
  'use strict';
  var M = window.Mare;
  var d = M.carregar();
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function publicos() { return d.produtos.filter(function (p) { return M.estado(p).publica; }); }

  /* ---------- Fotos: resolve fotos locais (IndexedDB) e trata falhas ---------- */
  function htmlFoto(ref, nome, extra) {
    if (!ref) return '<div class="foto-falhou">' + esc(nome) + '</div>';
    var alt = esc(ref.alt || nome);
    if (ref.tipo === 'url') return '<img src="' + esc(ref.src) + '" alt="' + alt + '" loading="lazy" data-falha="' + esc(nome) + '"' + (extra || '') + '>';
    return '<img alt="' + alt + '" data-local="' + esc(ref.id) + '" data-falha="' + esc(nome) + '"' + (extra || '') + '>';
  }
  function resolverFotos(raiz) {
    $$('img[data-local]', raiz).forEach(function (img) {
      var id = img.getAttribute('data-local');
      img.removeAttribute('data-local');
      M.urlDaFoto({ tipo: 'local', id: id }).then(function (u) { if (u) img.src = u; else falhou(img); });
    });
  }
  function falhou(img) {
    if (!img.parentNode || img.dataset.trocada) return;
    img.dataset.trocada = '1';
    var div = document.createElement('div');
    div.className = 'foto-falhou';
    div.setAttribute('role', 'img');
    div.setAttribute('aria-label', img.alt || 'Foto indisponível');
    div.textContent = img.getAttribute('data-falha') || 'Maré Boutique';
    img.replaceWith(div);
  }
  document.addEventListener('error', function (e) { if (e.target.tagName === 'IMG' && e.target.hasAttribute('data-falha')) falhou(e.target); }, true);
  function conferirFalhas() { $$('img[data-falha]').forEach(function (img) { if (img.complete && img.getAttribute('src') && img.naturalWidth === 0) falhou(img); }); }
  window.addEventListener('load', conferirFalhas);

  /* ---------- Cartão de peça ---------- */
  function htmlPreco(p) {
    if (!p.mostrarPreco) return '<span class="consulte">Consulte pelo WhatsApp</span>';
    if (p.precoPromocional && p.precoPromocional < p.preco) return '<s>' + M.dinheiro(p.preco) + '</s>' + M.dinheiro(p.precoPromocional);
    return M.dinheiro(p.preco);
  }
  function cartao(p) {
    var e = M.estado(p);
    var selos = '';
    if (e.chave === 'esgotada') selos += '<span class="selo esgotada">Esgotada</span>';
    else if (e.chave === 'reservada') selos += '<span class="selo reservada">Reservada</span>';
    else if (e.chave === 'ultimas') selos += '<span class="selo ultimas">' + e.rotulo + '</span>';
    if (p.novidade) selos += '<span class="selo novidade">Novidade</span>';
    if (p.mostrarPreco && p.precoPromocional && p.precoPromocional < p.preco && e.pedido) selos += '<span class="selo promo">Liquidação</span>';
    if (p.condicao === 'seminova') selos += '<span class="selo">Seminova</span>';
    return '<a class="cartao' + (e.pedido ? '' : ' indisponivel') + '" role="listitem" href="#/peca/' + encodeURIComponent(p.codigo) + '">' +
      '<div class="foto"><div class="selos">' + selos + '</div>' + htmlFoto(p.fotos[0], p.nome) + '</div>' +
      '<div class="info"><span class="cat">' + esc(M.nomeDe(d.categorias, p.categoriaId)) + '</span><h3>' + esc(p.nome) + '</h3>' +
      '<span class="preco">' + htmlPreco(p) + '</span><span class="sr">. Situação: ' + e.rotulo + '</span></div></a>';
  }

  /* ---------- Dados da loja em todo o site ---------- */
  function zapGeral(texto) { return M.linkWhatsApp(d.loja.whatsapp, texto || 'Olá! Vim pelo site da Maré Boutique e gostaria de atendimento.'); }
  function preencherLoja() {
    $('#zap-topo').href = zapGeral();
    $('#zap-local').href = zapGeral();
    $('#zap-envio').href = zapGeral('Olá! Vim pelo site da Maré Boutique. Vocês enviam para a minha cidade?');
    $('#rodape-zap').href = zapGeral();
    $('#texto-sobre').textContent = d.loja.sobre;
    $('#local-endereco').textContent = d.loja.endereco;
    $('#local-horario').textContent = d.loja.horario;
    $('#rodape-endereco').textContent = d.loja.endereco;
    $('#rodape-horario').textContent = d.loja.horario;
    var ig = String(d.loja.instagram || '').replace(/^@/, '');
    ['#local-insta', '#rodape-insta'].forEach(function (s) {
      var a = $(s);
      a.textContent = ig ? '@' + ig : 'Instagram';
      a.href = ig ? 'https://www.instagram.com/' + encodeURIComponent(ig) + '/' : '#';
    });
    var promo = d.promocao;
    $('#faixa-promo').hidden = !promo.ativa;
    $('#baixa-mar').hidden = !promo.ativa;
    $('#faixa-titulo').textContent = promo.titulo;
    $('#faixa-texto').textContent = promo.texto;
    $('#titulo-baixa-mar').textContent = promo.titulo;
    $('#texto-baixa-mar').textContent = promo.texto;
  }

  /* ---------- Página inicial ---------- */
  function renderInicio() {
    var pub = publicos();
    $('#num-pecas').textContent = pub.filter(function (p) { return M.estado(p).pedido; }).length;
    var dest = pub.filter(function (p) { return p.destaque; });
    $('#lista-destaques').innerHTML = dest.length ? dest.map(cartao).join('') : '<p class="vazio">Nenhuma peça em destaque no momento.</p>';
    var nov = pub.filter(function (p) { return p.novidade; }).sort(function (a, b) { return String(b.criadoEm).localeCompare(String(a.criadoEm)); }).slice(0, 4);
    $('#lista-novidades').innerHTML = nov.length ? nov.map(cartao).join('') : '<p class="vazio">As novidades aparecem aqui assim que chegarem.</p>';
    $('#mosaico-categorias').innerHTML = d.categorias.map(function (c) {
      var daCat = pub.filter(function (p) { return p.categoriaId === c.id; });
      var comFoto = daCat.filter(function (p) { return p.fotos.length; })[0];
      var n = daCat.filter(function (p) { return M.estado(p).pedido; }).length;
      return '<a href="#/catalogo?categoria=' + encodeURIComponent(c.id) + '">' + (comFoto ? htmlFoto(comFoto.fotos[0], c.nome, ' aria-hidden="true" alt=""') : '') +
        '<span>' + esc(c.nome) + '<small>' + n + (n === 1 ? ' peça disponível' : ' peças disponíveis') + '</small></span></a>';
    }).join('');
    $$('#mosaico-categorias img').forEach(function (i) { i.alt = ''; });
    resolverFotos($('#vista-inicio'));
  }

  /* ---------- Catálogo ---------- */
  var filtro = { q: '', categorias: [], colecoes: [], tamanhos: [], cores: [], min: '', max: '', disponivel: false, ordem: 'novidades' };

  function lerParametros(query) {
    var ps = new URLSearchParams(query || '');
    filtro = { q: ps.get('q') || '', categorias: ps.getAll('categoria'), colecoes: ps.getAll('colecao'), tamanhos: ps.getAll('tamanho'), cores: ps.getAll('cor'),
      min: ps.get('min') || '', max: ps.get('max') || '', disponivel: ps.get('disponivel') === '1', ordem: ps.get('ordem') || 'novidades' };
  }
  function escreverParametros() {
    var ps = new URLSearchParams();
    if (filtro.q) ps.set('q', filtro.q);
    filtro.categorias.forEach(function (v) { ps.append('categoria', v); });
    filtro.colecoes.forEach(function (v) { ps.append('colecao', v); });
    filtro.tamanhos.forEach(function (v) { ps.append('tamanho', v); });
    filtro.cores.forEach(function (v) { ps.append('cor', v); });
    if (filtro.min) ps.set('min', filtro.min);
    if (filtro.max) ps.set('max', filtro.max);
    if (filtro.disponivel) ps.set('disponivel', '1');
    if (filtro.ordem !== 'novidades') ps.set('ordem', filtro.ordem);
    var nova = '#/catalogo' + (ps.toString() ? '?' + ps.toString() : '');
    if (location.hash !== nova) history.replaceState(null, '', nova);
  }

  function montarFiltros() {
    var pub = publicos();
    var tamanhos = [], cores = [];
    pub.forEach(function (p) {
      p.estoque.forEach(function (e) { if (tamanhos.indexOf(e.tamanho) < 0) tamanhos.push(e.tamanho); });
      p.cores.forEach(function (c) { if (cores.indexOf(c) < 0) cores.push(c); });
    });
    var ordemTam = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'Único'];
    tamanhos.sort(function (a, b) { var ia = ordemTam.indexOf(a), ib = ordemTam.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b); });
    cores.sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); });
    function caixa(nome, valor, texto, marcado) { return '<label class="opcao"><input type="checkbox" name="' + nome + '" value="' + esc(valor) + '"' + (marcado ? ' checked' : '') + '> ' + esc(texto) + '</label>'; }
    $('#f-categorias').innerHTML = d.categorias.map(function (c) { return caixa('categoria', c.id, c.nome, filtro.categorias.indexOf(c.id) >= 0); }).join('');
    $('#f-colecoes').innerHTML = d.colecoes.map(function (c) { return caixa('colecao', c.id, c.nome, filtro.colecoes.indexOf(c.id) >= 0); }).join('');
    $('#f-cores').innerHTML = cores.map(function (c) { return caixa('cor', c, c, filtro.cores.indexOf(c) >= 0); }).join('');
    $('#f-tamanhos').innerHTML = tamanhos.map(function (t) { return '<label><input type="checkbox" name="tamanho" value="' + esc(t) + '"' + (filtro.tamanhos.indexOf(t) >= 0 ? ' checked' : '') + '><span>' + esc(t) + '</span></label>'; }).join('');
    $('#f-min').value = filtro.min;
    $('#f-max').value = filtro.max;
    $('[name=disponivel]', $('#filtros')).checked = filtro.disponivel;
    $('#busca-catalogo').value = filtro.q;
    $('#ordem').value = filtro.ordem;
  }

  function lerFormulario() {
    var f = $('#filtros');
    function marcados(n) { return $$('input[name=' + n + ']:checked', f).map(function (i) { return i.value; }); }
    filtro.categorias = marcados('categoria');
    filtro.colecoes = marcados('colecao');
    filtro.tamanhos = marcados('tamanho');
    filtro.cores = marcados('cor');
    filtro.min = $('#f-min').value;
    filtro.max = $('#f-max').value;
    filtro.disponivel = $('[name=disponivel]', f).checked;
    filtro.q = $('#busca-catalogo').value.trim();
    filtro.ordem = $('#ordem').value;
  }

  function normal(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  function renderGrade() {
    var q = normal(filtro.q);
    var lista = publicos().filter(function (p) {
      var e = M.estado(p);
      if (q && normal(p.nome + ' ' + p.codigo + ' ' + M.nomeDe(d.categorias, p.categoriaId)).indexOf(q) < 0) return false;
      if (filtro.categorias.length && filtro.categorias.indexOf(p.categoriaId) < 0) return false;
      if (filtro.colecoes.length && filtro.colecoes.indexOf(p.colecaoId) < 0) return false;
      if (filtro.tamanhos.length && !p.estoque.some(function (s) { return filtro.tamanhos.indexOf(s.tamanho) >= 0 && (!filtro.disponivel || s.quantidade > 0); })) return false;
      if (filtro.cores.length && !p.cores.some(function (c) { return filtro.cores.indexOf(c) >= 0; })) return false;
      var preco = M.precoAtual(p);
      if (filtro.min !== '' && (!p.mostrarPreco || preco < Number(filtro.min))) return false;
      if (filtro.max !== '' && (!p.mostrarPreco || preco > Number(filtro.max))) return false;
      if (filtro.disponivel && !e.pedido) return false;
      return true;
    });
    lista.sort(function (a, b) {
      if (filtro.ordem === 'menor') return (a.mostrarPreco ? M.precoAtual(a) : 1e9) - (b.mostrarPreco ? M.precoAtual(b) : 1e9);
      if (filtro.ordem === 'maior') return (b.mostrarPreco ? M.precoAtual(b) : -1) - (a.mostrarPreco ? M.precoAtual(a) : -1);
      var pa = M.estado(a).pedido ? 0 : 1, pb = M.estado(b).pedido ? 0 : 1;
      return pa - pb || String(b.criadoEm).localeCompare(String(a.criadoEm));
    });
    var titulo = 'Todas as peças';
    if (filtro.categorias.length === 1) titulo = M.nomeDe(d.categorias, filtro.categorias[0]);
    else if (filtro.colecoes.length === 1 && !filtro.categorias.length) titulo = M.nomeDe(d.colecoes, filtro.colecoes[0]);
    $('#titulo-catalogo').textContent = titulo;
    document.title = titulo + ' | Maré Boutique';
    $('#contagem').textContent = lista.length === 1 ? '1 peça encontrada' : lista.length + ' peças encontradas';
    $('#grade').innerHTML = lista.length ? lista.map(cartao).join('') :
      '<div class="vazio" style="grid-column:1/-1"><h3>Nenhuma peça com esses filtros</h3><p>Tente tirar algum filtro ou fale com a loja: pode ser que a peça esteja chegando.</p><button class="botao vazado" type="button" data-limpar>Limpar filtros</button></div>';
    resolverFotos($('#grade'));
    escreverParametros();
    dadosCatalogo(lista);
  }

  function dadosCatalogo(lista) {
    $('#dados-pagina').textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'ItemList', name: 'Catálogo Maré Boutique',
      itemListElement: lista.slice(0, 30).map(function (p, i) { return { '@type': 'ListItem', position: i + 1, url: location.origin + location.pathname + '#/peca/' + p.codigo, name: p.nome }; })
    });
  }

  /* ---------- Página da peça ---------- */
  var escolha = { tamanho: '', cor: '' };

  function renderPeca(codigo) {
    var p = publicos().filter(function (x) { return x.codigo === codigo; })[0];
    var alvo = $('#conteudo-peca');
    if (!p) {
      alvo.innerHTML = '<div class="vazio" style="margin:4rem 0"><h1 style="font-size:2.2rem">Peça não encontrada</h1><p>Ela pode ter saído do catálogo.</p><a class="botao" href="#/catalogo">Voltar ao catálogo</a></div>';
      document.title = 'Peça não encontrada | Maré Boutique';
      return;
    }
    var e = M.estado(p);
    var tamanhosDisp = p.estoque.filter(function (s) { return s.quantidade > 0; });
    escolha = { tamanho: tamanhosDisp.length === 1 && e.pedido ? tamanhosDisp[0].tamanho : '', cor: p.cores.length === 1 ? p.cores[0] : '' };
    var cat = M.nomeDe(d.categorias, p.categoriaId), col = M.nomeDe(d.colecoes, p.colecaoId);
    var miniaturas = p.fotos.length > 1 ? '<div class="miniaturas" role="group" aria-label="Fotos da peça">' + p.fotos.map(function (f, i) {
      return '<button type="button" data-foto="' + i + '" aria-label="Ver foto ' + (i + 1) + ' de ' + p.fotos.length + '"' + (i === 0 ? ' aria-current="true"' : '') + '>' + htmlFoto(f, p.nome, ' alt=""') + '</button>';
    }).join('') + '</div>' : '';
    var tamanhosHtml = p.estoque.map(function (s) {
      var dis = s.quantidade <= 0 || !e.pedido;
      return '<label><input type="radio" name="tamanho" value="' + esc(s.tamanho) + '"' + (dis ? ' disabled' : '') + (escolha.tamanho === s.tamanho ? ' checked' : '') + '><span>' + esc(s.tamanho) +
        (s.quantidade > 0 && s.quantidade <= 2 && e.pedido ? '<small>' + (s.quantidade === 1 ? 'última' : 'últimas') + '</small>' : '') + (s.quantidade <= 0 ? '<span class="sr"> (esgotado)</span>' : '') + '</span></label>';
    }).join('');
    var coresHtml = p.cores.map(function (c) {
      return '<label><input type="radio" name="cor" value="' + esc(c) + '"' + (!e.pedido ? ' disabled' : '') + (escolha.cor === c ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
    }).join('');
    var botao;
    if (e.pedido) botao = '<button class="botao zap" type="button" id="pedir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20z"/></svg>Pedir pelo WhatsApp</button><small>Você confirma disponibilidade, pagamento e entrega na conversa.</small>';
    else if (e.chave === 'reservada') botao = '<a class="botao vazado" target="_blank" rel="noopener" href="' + zapGeral('Olá! A peça ' + p.nome + ' (código ' + p.codigo + ') está reservada. Posso entrar na lista de espera?') + '">Entrar na lista de espera</a><small>Esta peça está separada para outra cliente.</small>';
    else botao = '<a class="botao vazado" target="_blank" rel="noopener" href="' + zapGeral('Olá! A peça ' + p.nome + ' (código ' + p.codigo + ') está esgotada. Vai chegar de novo?') + '">Avisar quando chegar</a><small>Esta peça está esgotada no momento.</small>';

    alvo.innerHTML =
      '<nav class="trilha" aria-label="Você está em"><a href="#/">Início</a> / <a href="#/catalogo">Catálogo</a> / <a href="#/catalogo?categoria=' + encodeURIComponent(p.categoriaId) + '">' + esc(cat) + '</a> / <span aria-current="page">' + esc(p.nome) + '</span></nav>' +
      '<article class="peca">' +
        '<div class="galeria"><div class="principal" id="foto-principal"><span class="ilustrativa">Foto ilustrativa</span>' + htmlFoto(p.fotos[0], p.nome) + '</div>' + miniaturas + '</div>' +
        '<div class="detalhes">' +
          '<span class="codigo">Código ' + esc(p.codigo) + (p.novidade ? ' · Novidade' : '') + '</span>' +
          '<h1>' + esc(p.nome) + '</h1>' +
          '<div class="preco">' + htmlPreco(p) + '</div>' +
          '<div class="estado ' + e.chave + '" role="status">' + e.rotulo + (e.pedido ? ' · ' + M.total(p) + (M.total(p) === 1 ? ' unidade' : ' unidades') : '') + '</div>' +
          '<p class="descricao">' + esc(p.descricao) + '</p>' +
          '<dl class="ficha"><dt>Categoria</dt><dd>' + esc(cat) + '</dd><dt>Coleção</dt><dd>' + esc(col) + '</dd><dt>Condição</dt><dd>' + esc(M.condicaoTexto(p)) + '</dd></dl>' +
          '<form class="escolha" id="form-escolha" novalidate>' +
            (p.estoque.length ? '<fieldset><legend>Tamanho</legend><div class="pills">' + tamanhosHtml + '</div><p class="aviso-campo" id="aviso-tamanho" aria-live="polite"></p></fieldset>' : '') +
            (p.cores.length ? '<fieldset><legend>Cor</legend><div class="pills">' + coresHtml + '</div><p class="aviso-campo" id="aviso-cor" aria-live="polite"></p></fieldset>' : '') +
          '</form>' +
          '<div class="pedido">' + botao + '</div>' +
        '</div>' +
      '</article>';
    resolverFotos(alvo);
    document.title = p.nome + ' | Maré Boutique';
    var desc = $('meta[name=description]');
    desc.setAttribute('content', (p.descricao || p.nome).slice(0, 155));
    var disponibilidade = { disponivel: 'InStock', ultimas: 'LimitedAvailability', esgotada: 'OutOfStock', reservada: 'OutOfStock' }[e.chave];
    var produto = { '@context': 'https://schema.org', '@type': 'Product', name: p.nome, sku: p.codigo, description: p.descricao, category: cat,
      itemCondition: p.condicao === 'seminova' ? 'https://schema.org/UsedCondition' : 'https://schema.org/NewCondition',
      brand: { '@type': 'Brand', name: 'Maré Boutique' } };
    var fotoUrl = p.fotos.filter(function (f) { return f.tipo === 'url'; })[0];
    if (fotoUrl) produto.image = fotoUrl.src;
    if (p.mostrarPreco) produto.offers = { '@type': 'Offer', priceCurrency: 'BRL', price: M.precoAtual(p).toFixed(2), availability: 'https://schema.org/' + disponibilidade };
    $('#dados-pagina').textContent = JSON.stringify(produto);

    $$('.miniaturas button', alvo).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = Number(b.getAttribute('data-foto'));
        $$('.miniaturas button', alvo).forEach(function (x) { x.removeAttribute('aria-current'); });
        b.setAttribute('aria-current', 'true');
        $('#foto-principal').innerHTML = '<span class="ilustrativa">Foto ilustrativa</span>' + htmlFoto(p.fotos[i], p.nome);
        resolverFotos($('#foto-principal'));
      });
    });
    var form = $('#form-escolha');
    form.addEventListener('change', function (ev) {
      if (ev.target.name === 'tamanho') { escolha.tamanho = ev.target.value; $('#aviso-tamanho').textContent = ''; }
      if (ev.target.name === 'cor') { escolha.cor = ev.target.value; $('#aviso-cor').textContent = ''; }
    });
    var pedir = $('#pedir');
    if (pedir) pedir.addEventListener('click', function () {
      var ok = true;
      if (p.estoque.length && !escolha.tamanho) { $('#aviso-tamanho').textContent = 'Escolha um tamanho para continuar.'; ok = false; }
      if (p.cores.length && !escolha.cor) { $('#aviso-cor').textContent = 'Escolha uma cor para continuar.'; ok = false; }
      var lin = p.estoque.filter(function (s) { return s.tamanho === escolha.tamanho; })[0];
      if (ok && lin && lin.quantidade <= 0) { $('#aviso-tamanho').textContent = 'Este tamanho acabou. Escolha outro.'; ok = false; }
      if (!ok) { var primeiro = form.querySelector('input:not(:disabled)'); if (primeiro) primeiro.focus(); return; }
      var texto = 'Olá! Tenho interesse na peça ' + p.nome + ', código ' + p.codigo + '. Gostaria de consultar a disponibilidade' +
        (escolha.tamanho ? ' no tamanho ' + escolha.tamanho : '') + (escolha.cor ? (escolha.tamanho ? ' e' : '') + ' na cor ' + escolha.cor.toLowerCase() : '') + '.';
      var a = document.createElement('a');
      a.href = M.linkWhatsApp(d.loja.whatsapp, texto);
      a.target = '_blank';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }

  /* ---------- Rotas ---------- */
  function mostrar(vista) {
    ['inicio', 'catalogo', 'peca'].forEach(function (v) { $('#vista-' + v).classList.toggle('oculto', v !== vista); });
    $$('.menu a').forEach(function (a) { a.removeAttribute('aria-current'); });
    if (vista === 'catalogo') $('.menu a[data-rota=catalogo]').setAttribute('aria-current', 'page');
  }
  var ultimaVista = '';
  function rotear() {
    var h = location.hash || '#/';
    fecharMenu();
    if (h.indexOf('#/peca/') === 0) {
      mostrar('peca');
      renderPeca(decodeURIComponent(h.slice(7)));
      window.scrollTo(0, 0);
      $('#conteudo').focus({ preventScroll: true });
      ultimaVista = 'peca';
    } else if (h.indexOf('#/catalogo') === 0) {
      var q = h.split('?')[1] || '';
      var vindo = ultimaVista !== 'catalogo';
      lerParametros(q);
      mostrar('catalogo');
      montarFiltros();
      renderGrade();
      if (vindo) { window.scrollTo(0, 0); $('#conteudo').focus({ preventScroll: true }); }
      ultimaVista = 'catalogo';
    } else {
      var estavaFora = ultimaVista !== 'inicio';
      mostrar('inicio');
      renderInicio();
      document.title = 'Maré Boutique | Moda feminina de verão em Aracaju';
      $('#dados-pagina').textContent = '';
      ultimaVista = 'inicio';
      if (h.length > 2 && h.indexOf('#/') !== 0) {
        var alvo = document.getElementById(h.slice(1));
        if (alvo) setTimeout(function () { alvo.scrollIntoView(); }, estavaFora ? 30 : 0);
      } else if (estavaFora) window.scrollTo(0, 0);
    }
  }
  window.addEventListener('hashchange', rotear);

  /* ---------- Interações ---------- */
  var filtros = $('#filtros');
  filtros.addEventListener('change', function () { lerFormulario(); renderGrade(); });
  filtros.addEventListener('input', function (e) { if (e.target.type === 'number') { lerFormulario(); renderGrade(); } });
  filtros.addEventListener('submit', function (e) { e.preventDefault(); });
  $('#busca-catalogo').addEventListener('input', function () { lerFormulario(); renderGrade(); });
  $('#ordem').addEventListener('change', function () { lerFormulario(); renderGrade(); });
  function limpar() { filtro = { q: '', categorias: [], colecoes: [], tamanhos: [], cores: [], min: '', max: '', disponivel: false, ordem: filtro.ordem }; montarFiltros(); renderGrade(); }
  $('#limpar-filtros').addEventListener('click', limpar);
  $('#grade').addEventListener('click', function (e) { if (e.target.closest('[data-limpar]')) limpar(); });

  function abrirFiltros() { filtros.classList.add('aberto'); $('#sombra-menu').hidden = false; $('#abrir-filtros').setAttribute('aria-expanded', 'true'); setTimeout(function () { var i = filtros.querySelector('input'); if (i) i.focus(); }, 50); }
  function fecharFiltros() { if (!filtros.classList.contains('aberto')) return; filtros.classList.remove('aberto'); $('#sombra-menu').hidden = true; $('#abrir-filtros').setAttribute('aria-expanded', 'false'); $('#abrir-filtros').focus(); }
  $('#abrir-filtros').addEventListener('click', abrirFiltros);
  $$('[data-fechar-filtros]').forEach(function (b) { b.addEventListener('click', fecharFiltros); });

  var menu = $('#menu');
  function abrirMenu() { menu.classList.add('aberto'); $('#sombra-menu').hidden = false; $('#abrir-menu').setAttribute('aria-expanded', 'true'); $('[data-fechar-menu]').focus(); }
  function fecharMenu() { if (!menu.classList.contains('aberto')) return; menu.classList.remove('aberto'); $('#sombra-menu').hidden = true; $('#abrir-menu').setAttribute('aria-expanded', 'false'); }
  $('#abrir-menu').addEventListener('click', abrirMenu);
  $('[data-fechar-menu]').addEventListener('click', function () { fecharMenu(); $('#abrir-menu').focus(); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) fecharMenu(); });
  $('#sombra-menu').addEventListener('click', function () { fecharMenu(); fecharFiltros(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (menu.classList.contains('aberto')) { fecharMenu(); $('#abrir-menu').focus(); }
    fecharFiltros();
    if (!$('#busca-topo').hidden) { $('#busca-topo').hidden = true; $('#abrir-busca').setAttribute('aria-expanded', 'false'); $('#abrir-busca').focus(); }
  });

  $('#abrir-busca').addEventListener('click', function () {
    var aberta = $('#busca-topo').hidden;
    $('#busca-topo').hidden = !aberta;
    this.setAttribute('aria-expanded', String(aberta));
    if (aberta) $('#campo-busca').focus();
  });
  $('#form-busca').addEventListener('submit', function (e) {
    e.preventDefault();
    var q = $('#campo-busca').value.trim();
    $('#busca-topo').hidden = true;
    $('#abrir-busca').setAttribute('aria-expanded', 'false');
    location.hash = '#/catalogo' + (q ? '?q=' + encodeURIComponent(q) : '');
  });
  $('#abrir-privacidade').addEventListener('click', function () {
    var p = $('#privacidade');
    p.hidden = !p.hidden;
    if (!p.hidden) p.scrollIntoView({ block: 'nearest' });
  });

  /* ---------- Atualiza quando o painel muda os dados ---------- */
  M.ouvir(function () { d = M.carregar(); preencherLoja(); rotear(); });

  preencherLoja();
  rotear();
  conferirFalhas();
})();
