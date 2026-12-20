/* Maré Boutique — painel administrativo (demonstração, sem servidor) */
(function () {
  'use strict';
  var M = window.Mare;
  var SENHA_DEMO = 'davi1712'; // só demonstração: em site estático qualquer pessoa pode ler este valor
  var d = M.carregar();
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- Avisos ---------- */
  var tToast;
  function toast(msg, erro) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.toggle('erro', !!erro);
    t.classList.add('visivel');
    clearTimeout(tToast);
    tToast = setTimeout(function () { t.classList.remove('visivel'); }, erro ? 5000 : 2600);
  }

  function gravar(msg) {
    try { M.salvar(d); if (msg) toast(msg); renderTudo(); return true; }
    catch (e) { toast(e.message, true); d = M.carregar(); renderTudo(); return false; }
  }

  /* Confirmação em caixa própria; devolve Promise<boolean> */
  function confirmar(titulo, html, textoSim, perigo) {
    return new Promise(function (ok) {
      var dlg = $('#confirmar');
      $('#confirmar-titulo').textContent = titulo;
      $('#confirmar-texto').innerHTML = html;
      var sim = $('#confirmar-sim');
      sim.textContent = textoSim || 'Confirmar';
      sim.classList.toggle('perigo', perigo !== false);
      function fim(r) { dlg.close(); dlg.removeEventListener('close', aoFechar); $$('[data-resposta]', dlg).forEach(function (b) { b.onclick = null; }); ok(r); }
      function aoFechar() { ok(false); }
      $$('[data-resposta]', dlg).forEach(function (b) { b.onclick = function () { fim(b.getAttribute('data-resposta') === 'sim'); }; });
      dlg.addEventListener('close', aoFechar, { once: true });
      dlg.showModal();
      $('[data-resposta=nao]', dlg).focus();
    });
  }

  /* ---------- Entrada ---------- */
  function entrar() {
    $('#entrada').hidden = true;
    $('#app').hidden = false;
    renderTudo();
    abrirAba(location.hash.replace('#', '') || 'painel');
  }
  $('#form-entrada').addEventListener('submit', function (e) {
    e.preventDefault();
    var campo = $('#senha');
    if (campo.value === SENHA_DEMO) {
      try { sessionStorage.setItem('mare.painel', '1'); } catch (er) {}
      campo.value = '';
      $('#erro-senha').textContent = '';
      campo.removeAttribute('aria-invalid');
      entrar();
    } else {
      $('#erro-senha').textContent = campo.value ? 'Senha incorreta. Tente de novo.' : 'Digite a senha.';
      campo.setAttribute('aria-invalid', 'true');
      campo.focus();
    }
  });
  $('#sair').addEventListener('click', function () {
    try { sessionStorage.removeItem('mare.painel'); } catch (e) {}
    $('#app').hidden = true;
    $('#entrada').hidden = false;
    $('#senha').focus();
  });

  /* ---------- Abas ---------- */
  function abrirAba(nome) {
    if (!$('#aba-' + nome)) nome = 'painel';
    $$('.aba').forEach(function (a) { a.hidden = a.id !== 'aba-' + nome; });
    $$('.abas button').forEach(function (b) { if (b.getAttribute('data-aba') === nome) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (location.hash !== '#' + nome) history.replaceState(null, '', '#' + nome);
  }
  $$('.abas button').forEach(function (b) {
    b.addEventListener('click', function () { abrirAba(b.getAttribute('data-aba')); window.scrollTo(0, 0); $('#principal').focus({ preventScroll: true }); });
  });

  /* ---------- Miniaturas ---------- */
  function htmlMini(ref, nome) {
    if (!ref) return '<div class="mini" aria-hidden="true"></div>';
    if (ref.tipo === 'url') return '<div class="mini"><img src="' + esc(ref.src) + '" alt="" loading="lazy"></div>';
    return '<div class="mini"><img alt="" data-local="' + esc(ref.id) + '"></div>';
  }
  function resolverFotos(raiz) {
    $$('img[data-local]', raiz).forEach(function (img) {
      var id = img.getAttribute('data-local');
      img.removeAttribute('data-local');
      M.urlDaFoto({ tipo: 'local', id: id }).then(function (u) { if (u) img.src = u; });
    });
  }

  /* ---------- Início ---------- */
  function renderPainel() {
    var est = d.produtos.map(function (p) { return { p: p, e: M.estado(p) }; });
    var n = function (f) { return est.filter(f).length; };
    var ind = [
      { v: d.produtos.length, t: 'peças cadastradas', f: '', cls: 'principal' },
      { v: n(function (x) { return x.e.pedido; }), t: 'disponíveis', f: 'disponivel' },
      { v: n(function (x) { return x.e.chave === 'esgotada'; }), t: 'esgotadas', f: 'esgotada' },
      { v: n(function (x) { return x.e.chave === 'ultimas'; }), t: 'com estoque baixo', f: 'ultimas' },
      { v: d.produtos.filter(function (p) { return p.destaque && M.estado(p).publica; }).length, t: 'em destaque', f: 'destaque' }
    ];
    $('#indicadores').innerHTML = ind.map(function (i) {
      return '<button type="button" class="indicador ' + (i.cls || '') + '" data-ir="' + i.f + '"><strong>' + i.v + '</strong><span>' + i.t + '</span></button>';
    }).join('');
    var baixos = est.filter(function (x) { return x.e.chave === 'ultimas'; });
    $('#lista-baixo').innerHTML = baixos.length ? baixos.map(function (x) {
      return '<li><span><strong>' + esc(x.p.nome) + '</strong> · ' + esc(x.p.codigo) + ' · ' + M.total(x.p) + (M.total(x.p) === 1 ? ' unidade' : ' unidades') + '</span><button class="btn claro pequeno" type="button" data-editar="' + x.p.id + '">Atualizar estoque</button></li>';
    }).join('') : '<li>Nenhuma peça com estoque baixo agora.</li>';
  }
  $('#indicadores').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ir]');
    if (!b) return;
    var f = b.getAttribute('data-ir');
    $('#filtro-situacao').value = (f === 'destaque') ? '' : f;
    $('#busca-pecas').value = '';
    filtroDestaque = f === 'destaque';
    abrirAba('pecas');
    renderPecas();
  });

  /* ---------- Lista de peças ---------- */
  var filtroDestaque = false;
  function renderPecas() {
    var q = $('#busca-pecas').value.trim().toLowerCase();
    var sit = $('#filtro-situacao').value;
    var cat = $('#filtro-categoria').value;
    var lista = d.produtos.filter(function (p) {
      var e = M.estado(p);
      if (q && (p.nome + ' ' + p.codigo).toLowerCase().indexOf(q) < 0) return false;
      if (sit === 'disponivel' && !e.pedido) return false;
      if (sit && sit !== 'disponivel' && e.chave !== sit) return false;
      if (cat && p.categoriaId !== cat) return false;
      if (filtroDestaque && !p.destaque) return false;
      return true;
    }).sort(function (a, b) { return String(b.criadoEm).localeCompare(String(a.criadoEm)); });
    $('#contagem-pecas').textContent = (filtroDestaque ? 'Peças em destaque: ' : '') + (lista.length === 1 ? '1 peça' : lista.length + ' peças');
    $('#lista-pecas').innerHTML = lista.length ? lista.map(function (p) {
      var e = M.estado(p);
      var principal;
      if (p.situacao === 'rascunho') principal = '<button class="btn claro pequeno" type="button" data-publicar="' + p.id + '">Publicar</button>';
      else if (e.pedido) principal = '<button class="btn claro pequeno" type="button" data-esgotar="' + p.id + '">Marcar esgotada</button>';
      else principal = '<button class="btn claro pequeno" type="button" data-disponivel="' + p.id + '">Voltar para disponível</button>';
      var preco = p.mostrarPreco ? M.dinheiro(M.precoAtual(p)) : 'Preço oculto';
      return '<li class="item-peca">' + htmlMini(p.fotos[0], p.nome) +
        '<div><div class="nome">' + esc(p.nome) + '</div><div class="meta"><span>' + esc(p.codigo) + '</span><span>' + esc(M.nomeDe(d.categorias, p.categoriaId)) + '</span><span>' + preco + '</span><span>' + M.total(p) + ' em estoque</span></div>' +
        '<div style="margin-top:.35rem"><span class="situacao ' + e.chave + '">' + e.rotulo + '</span></div></div>' +
        '<div class="acoes">' + principal +
          '<button class="estrela" type="button" data-destacar="' + p.id + '" aria-pressed="' + (p.destaque ? 'true' : 'false') + '" aria-label="' + (p.destaque ? 'Retirar dos destaques: ' : 'Destacar na página inicial: ') + esc(p.nome) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg></button>' +
          '<button class="btn pequeno" type="button" data-editar="' + p.id + '">Editar</button>' +
          '<div class="mais"><button type="button" aria-haspopup="true" aria-expanded="false" aria-label="Mais ações: ' + esc(p.nome) + '" data-mais>⋯</button>' +
            '<div class="menu-mais" hidden><button type="button" data-duplicar="' + p.id + '">Duplicar</button><button type="button" class="perigo" data-excluir="' + p.id + '">Excluir</button></div></div>' +
        '</div></li>';
    }).join('') : '<li class="vazio">Nenhuma peça encontrada.' + (d.produtos.length ? '' : ' Toque em "+ Nova peça" para cadastrar a primeira.') + '</li>';
    resolverFotos($('#lista-pecas'));
  }
  ['#busca-pecas', '#filtro-situacao', '#filtro-categoria'].forEach(function (s) {
    $(s).addEventListener('input', function () { filtroDestaque = false; renderPecas(); });
  });

  function porId(id) { return d.produtos.filter(function (p) { return p.id === id; })[0]; }

  function esgotar(p) {
    if (M.total(p) > 0) p.estoqueAnterior = p.estoque.map(function (s) { return { tamanho: s.tamanho, quantidade: s.quantidade }; });
    p.estoque.forEach(function (s) { s.quantidade = 0; });
    p.situacao = 'esgotada';
    gravar('"' + p.nome + '" marcada como esgotada.');
  }
  function voltarDisponivel(p) {
    if (M.total(p) === 0 && p.estoqueAnterior && p.estoqueAnterior.reduce(function (s, x) { return s + x.quantidade; }, 0) > 0) {
      p.estoque = p.estoqueAnterior;
      delete p.estoqueAnterior;
    }
    if (M.total(p) === 0) {
      toast('Informe quantas unidades chegaram para deixar a peça disponível.');
      abrirEditor(p, true);
      return;
    }
    p.situacao = 'disponivel';
    gravar('"' + p.nome + '" voltou a ficar disponível.');
  }

  function proximoCodigo() {
    var max = 0;
    d.produtos.forEach(function (p) { var m = /^MB(\d+)$/i.exec(p.codigo); if (m) max = Math.max(max, Number(m[1])); });
    return 'MB' + String(max + 1).padStart(3, '0');
  }

  function duplicar(p) {
    var copia = JSON.parse(JSON.stringify(p));
    copia.id = M.gerarId('p');
    copia.codigo = proximoCodigo();
    copia.nome = p.nome + ' (cópia)';
    copia.situacao = 'rascunho';
    copia.destaque = false;
    copia.criadoEm = new Date().toISOString().slice(0, 10);
    delete copia.estoqueAnterior;
    var copias = copia.fotos.map(function (f) {
      if (f.tipo !== 'local') return Promise.resolve(f);
      return M.lerFoto(f.id).then(function (b) { return b ? M.salvarFoto(b).then(function (nid) { return { tipo: 'local', id: nid, alt: f.alt }; }) : null; });
    });
    Promise.all(copias).then(function (fotos) {
      copia.fotos = fotos.filter(Boolean);
      d.produtos.push(copia);
      if (gravar('Cópia criada como rascunho, com o código ' + copia.codigo + '.')) abrirEditor(copia);
    }).catch(function (e) { toast('Não foi possível copiar as fotos: ' + e.message, true); });
  }

  function excluir(p) {
    confirmar('Excluir esta peça?', '<p><strong>' + esc(p.nome) + '</strong> (' + esc(p.codigo) + ') e as fotos dela serão apagadas. Isso não pode ser desfeito.</p>', 'Excluir', true).then(function (ok) {
      if (!ok) return;
      d.produtos = d.produtos.filter(function (x) { return x.id !== p.id; });
      if (gravar('Peça excluída.')) p.fotos.forEach(function (f) { if (f.tipo === 'local') M.excluirFoto(f.id).catch(function () {}); });
    });
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    $$('.menu-mais').forEach(function (m) { if (!t || !m.parentNode.contains(t)) { m.hidden = true; var b = m.parentNode.querySelector('[data-mais]'); if (b) b.setAttribute('aria-expanded', 'false'); } });
    if (!t) return;
    var a;
    if (t.hasAttribute('data-mais')) { var menu = t.nextElementSibling; menu.hidden = !menu.hidden; t.setAttribute('aria-expanded', String(!menu.hidden)); if (!menu.hidden) menu.querySelector('button').focus(); return; }
    if ((a = t.getAttribute('data-esgotar'))) { esgotar(porId(a)); return; }
    if ((a = t.getAttribute('data-disponivel'))) { voltarDisponivel(porId(a)); return; }
    if ((a = t.getAttribute('data-publicar'))) { var pp = porId(a); pp.situacao = M.total(pp) > 0 ? 'disponivel' : 'esgotada'; gravar('"' + pp.nome + '" publicada no site.'); return; }
    if ((a = t.getAttribute('data-destacar'))) { var pd = porId(a); pd.destaque = !pd.destaque; gravar(pd.destaque ? 'Peça destacada na página inicial.' : 'Peça retirada dos destaques.'); return; }
    if ((a = t.getAttribute('data-editar'))) { abrirEditor(porId(a)); return; }
    if ((a = t.getAttribute('data-duplicar'))) { duplicar(porId(a)); return; }
    if ((a = t.getAttribute('data-excluir'))) { excluir(porId(a)); return; }
    if (t.hasAttribute('data-nova-peca')) { abrirEditor(null); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') $$('.menu-mais').forEach(function (m) { if (!m.hidden) { m.hidden = true; m.parentNode.querySelector('[data-mais]').focus(); } });
  });

  /* ---------- Editor de peça ---------- */
  var ed = null; // { original, fotos[], estoque[], cores[], novasFotos[], removidas[] }

  function opcoes(lista, atual, vazio) {
    return (vazio ? '<option value="">' + vazio + '</option>' : '') + lista.map(function (i) { return '<option value="' + esc(i.id) + '"' + (i.id === atual ? ' selected' : '') + '>' + esc(i.nome) + '</option>'; }).join('');
  }

  function abrirEditor(p, focarEstoque) {
    var novo = !p;
    var base = p || { id: M.gerarId('p'), codigo: proximoCodigo(), nome: '', descricao: '', categoriaId: d.categorias[0] ? d.categorias[0].id : '', colecaoId: '', preco: '', precoPromocional: null, mostrarPreco: true,
      fotos: [], estoque: [{ tamanho: 'P', quantidade: 0 }, { tamanho: 'M', quantidade: 0 }, { tamanho: 'G', quantidade: 0 }], cores: [], condicao: 'nova-etiqueta', nota: null, situacao: 'disponivel', destaque: false, novidade: true, criadoEm: new Date().toISOString().slice(0, 10) };
    ed = { novo: novo, id: base.id, fotos: base.fotos.slice(), estoque: base.estoque.map(function (s) { return { tamanho: s.tamanho, quantidade: s.quantidade }; }), cores: base.cores.slice(), novasFotos: [], removidas: [], criadoEm: base.criadoEm, estoqueAnterior: base.estoqueAnterior };
    $('#titulo-editor').textContent = novo ? 'Nova peça' : 'Editar peça';
    $('#erro-geral').textContent = '';
    $$('#form-peca [aria-invalid]').forEach(function (i) { i.removeAttribute('aria-invalid'); });
    $('#p-nome').value = base.nome;
    $('#p-codigo').value = base.codigo;
    $('#p-categoria').innerHTML = opcoes(d.categorias, base.categoriaId);
    $('#p-colecao').innerHTML = opcoes(d.colecoes, base.colecaoId, 'Sem coleção');
    $('#p-descricao').value = base.descricao || '';
    $('#p-preco').value = base.preco === '' ? '' : base.preco;
    $('#p-promo').value = base.precoPromocional || '';
    $('#p-mostrar-preco').checked = base.mostrarPreco !== false;
    $('#p-condicao').value = base.condicao;
    $('#p-nota').value = base.nota || '';
    $('#p-situacao').value = base.situacao;
    $('#p-destaque').checked = !!base.destaque;
    $('#p-novidade').checked = !!base.novidade;
    $('#bloco-nota').hidden = base.condicao !== 'seminova';
    renderFotosEditor();
    renderEstoque();
    renderCores();
    $('#editor').showModal();
    $('.editor-corpo').scrollTop = 0;
    if (focarEstoque) setTimeout(function () { var i = $('#linhas-estoque input[type=number]'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } }, 60);
    else $('#p-nome').focus();
  }

  function renderFotosEditor() {
    var ul = $('#fotos-editor');
    ul.innerHTML = ed.fotos.map(function (f, i) {
      var img = f.tipo === 'url' ? '<img src="' + esc(f.src) + '" alt="">' : '<img alt="" data-local="' + esc(f.id) + '">';
      return '<li><div class="imagem">' + img + (i === 0 ? '<span class="capa">Capa</span>' : '') + '</div><div class="controles">' +
        '<button type="button" data-foto-capa="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Usar a foto ' + (i + 1) + ' como capa" title="Usar como capa">★</button>' +
        '<button type="button" data-foto-esq="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Mover a foto ' + (i + 1) + ' para a esquerda">←</button>' +
        '<button type="button" data-foto-dir="' + i + '"' + (i === ed.fotos.length - 1 ? ' disabled' : '') + ' aria-label="Mover a foto ' + (i + 1) + ' para a direita">→</button>' +
        '<button type="button" data-foto-remover="' + i + '" aria-label="Remover a foto ' + (i + 1) + '">✕</button></div></li>';
    }).join('') || '<li style="grid-column:1/-1;background:#fff;border-style:dashed;padding:1rem;text-align:center;color:#4f5d61">Nenhuma foto ainda. A peça pode ser salva sem foto, mas fica mais bonita com uma.</li>';
    resolverFotos(ul);
  }
  $('#fotos-editor').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var i;
    function mover(de, para) { var f = ed.fotos.splice(de, 1)[0]; ed.fotos.splice(para, 0, f); }
    if ((i = b.getAttribute('data-foto-capa')) !== null) mover(Number(i), 0);
    else if ((i = b.getAttribute('data-foto-esq')) !== null) mover(Number(i), Number(i) - 1);
    else if ((i = b.getAttribute('data-foto-dir')) !== null) mover(Number(i), Number(i) + 1);
    else if ((i = b.getAttribute('data-foto-remover')) !== null) { var r = ed.fotos.splice(Number(i), 1)[0]; if (r.tipo === 'local') ed.removidas.push(r.id); }
    renderFotosEditor();
  });
  $('#campo-fotos').addEventListener('change', function () {
    var arquivos = Array.prototype.slice.call(this.files || []);
    this.value = '';
    var vagas = M.LIMITE_FOTOS - ed.fotos.length;
    if (vagas <= 0) { toast('Cada peça pode ter até ' + M.LIMITE_FOTOS + ' fotos.', true); return; }
    if (arquivos.length > vagas) toast('Só cabem mais ' + vagas + (vagas === 1 ? ' foto' : ' fotos') + '. As outras foram ignoradas.', true);
    var nome = $('#p-nome').value.trim() || 'Peça';
    var fila = arquivos.slice(0, vagas).reduce(function (prom, arq) {
      return prom.then(function () {
        return M.prepararFoto(arq).then(M.salvarFoto).then(function (id) {
          ed.novasFotos.push(id);
          ed.fotos.push({ tipo: 'local', id: id, alt: nome + ' — foto ' + (ed.fotos.length + 1) });
          renderFotosEditor();
        }).catch(function (er) { toast(er.message || 'Não foi possível guardar a foto.', true); });
      });
    }, Promise.resolve());
    fila.then(function () { $('#campo-fotos').focus(); });
  });

  function renderEstoque() {
    $('#linhas-estoque').innerHTML = ed.estoque.map(function (s, i) {
      return '<tr><td><label class="sr" for="tam-' + i + '">Tamanho</label><input id="tam-' + i + '" data-tam-nome="' + i + '" value="' + esc(s.tamanho) + '" maxlength="10"></td>' +
        '<td><div class="qtd"><button type="button" data-menos="' + i + '" aria-label="Diminuir quantidade do tamanho ' + esc(s.tamanho) + '">−</button><label class="sr" for="qtd-' + i + '">Quantidade do tamanho ' + esc(s.tamanho) + '</label><input id="qtd-' + i + '" type="number" min="0" step="1" inputmode="numeric" data-qtd="' + i + '" value="' + s.quantidade + '"><button type="button" data-mais-qtd="' + i + '" aria-label="Aumentar quantidade do tamanho ' + esc(s.tamanho) + '">+</button></div></td>' +
        '<td><button type="button" class="remover" data-tirar-tam="' + i + '" aria-label="Remover o tamanho ' + esc(s.tamanho) + '">✕</button></td></tr>';
    }).join('');
    atualizarTotal();
  }
  function atualizarTotal() { $('#total-estoque').textContent = ed.estoque.reduce(function (s, x) { return s + (Number(x.quantidade) || 0); }, 0); }
  $('#linhas-estoque').addEventListener('input', function (e) {
    var i = e.target.getAttribute('data-qtd');
    if (i !== null) { ed.estoque[i].quantidade = Math.max(0, Math.floor(Number(e.target.value) || 0)); atualizarTotal(); }
    var n = e.target.getAttribute('data-tam-nome');
    if (n !== null) ed.estoque[n].tamanho = e.target.value.trim();
  });
  $('#linhas-estoque').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var i;
    if ((i = b.getAttribute('data-menos')) !== null) { ed.estoque[i].quantidade = Math.max(0, ed.estoque[i].quantidade - 1); $('#qtd-' + i).value = ed.estoque[i].quantidade; atualizarTotal(); }
    if ((i = b.getAttribute('data-mais-qtd')) !== null) { ed.estoque[i].quantidade += 1; $('#qtd-' + i).value = ed.estoque[i].quantidade; atualizarTotal(); }
    if ((i = b.getAttribute('data-tirar-tam')) !== null) { ed.estoque.splice(Number(i), 1); renderEstoque(); }
  });
  $$('.atalhos-tamanho .chip').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-tam');
      if (t && ed.estoque.some(function (s) { return s.tamanho.toLowerCase() === t.toLowerCase(); })) { toast('O tamanho ' + t + ' já está na lista.'); return; }
      ed.estoque.push({ tamanho: t, quantidade: 0 });
      renderEstoque();
      var ult = ed.estoque.length - 1;
      $(t ? '#qtd-' + ult : '#tam-' + ult).focus();
    });
  });

  function renderCores() {
    $('#cores-lista').innerHTML = ed.cores.map(function (c, i) {
      return '<button type="button" class="chip" data-tirar-cor="' + i + '" aria-label="Remover a cor ' + esc(c) + '">' + esc(c) + ' <span class="x" aria-hidden="true">×</span></button>';
    }).join('') || '<span class="ajuda" style="margin:0">Nenhuma cor cadastrada.</span>';
  }
  $('#cores-lista').addEventListener('click', function (e) { var b = e.target.closest('[data-tirar-cor]'); if (b) { ed.cores.splice(Number(b.getAttribute('data-tirar-cor')), 1); renderCores(); } });
  function adicionarCor() {
    var c = $('#nova-cor').value.trim();
    if (!c) return;
    c = c.charAt(0).toUpperCase() + c.slice(1);
    if (ed.cores.some(function (x) { return x.toLowerCase() === c.toLowerCase(); })) { toast('Essa cor já está na lista.'); return; }
    ed.cores.push(c);
    $('#nova-cor').value = '';
    renderCores();
    $('#nova-cor').focus();
  }
  $('#add-cor').addEventListener('click', adicionarCor);
  $('#nova-cor').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); adicionarCor(); } });
  $('#p-condicao').addEventListener('change', function () { $('#bloco-nota').hidden = this.value !== 'seminova'; });

  function fecharEditor(salvou) {
    if (!salvou && ed) ed.novasFotos.forEach(function (id) { M.excluirFoto(id).catch(function () {}); });
    ed = null;
    $('#editor').close();
  }
  $('[data-cancelar]').addEventListener('click', function () { fecharEditor(false); });
  $('#editor').addEventListener('cancel', function (e) { e.preventDefault(); fecharEditor(false); });

  $('#form-peca').addEventListener('submit', function (e) {
    e.preventDefault();
    var erros = [];
    $$('#form-peca [aria-invalid]').forEach(function (i) { i.removeAttribute('aria-invalid'); });
    function marcar(sel, msg) { $(sel).setAttribute('aria-invalid', 'true'); erros.push({ sel: sel, msg: msg }); }
    var nome = $('#p-nome').value.trim();
    var codigo = $('#p-codigo').value.trim().toUpperCase();
    var preco = Number($('#p-preco').value);
    var promoTxt = $('#p-promo').value;
    var promo = promoTxt === '' ? null : Number(promoTxt);
    var condicao = $('#p-condicao').value;
    var nota = Number($('#p-nota').value);
    if (!nome) marcar('#p-nome', 'Dê um nome para a peça.');
    if (!codigo) marcar('#p-codigo', 'Informe o código da peça.');
    else if (d.produtos.some(function (p) { return p.id !== ed.id && p.codigo.toUpperCase() === codigo; })) marcar('#p-codigo', 'Já existe outra peça com o código ' + codigo + '.');
    if (!$('#p-categoria').value) marcar('#p-categoria', 'Escolha uma categoria.');
    if (!($('#p-preco').value !== '' && preco > 0)) marcar('#p-preco', 'Informe o preço (maior que zero).');
    if (promo !== null && !(promo > 0 && promo < preco)) marcar('#p-promo', 'O preço promocional precisa ser menor que o preço normal.');
    if (condicao === 'seminova' && !(nota >= 1 && nota <= 10 && Math.floor(nota) === nota)) marcar('#p-nota', 'Dê uma nota de 1 a 10 para a peça seminova.');
    var tamanhos = ed.estoque.map(function (s) { return s.tamanho.trim(); });
    if (!ed.estoque.length) erros.push({ sel: '#linhas-estoque', msg: 'Adicione pelo menos um tamanho (use "Único" para acessórios).' });
    if (tamanhos.some(function (t) { return !t; })) erros.push({ sel: '#linhas-estoque input', msg: 'Todos os tamanhos precisam de um nome.' });
    if (tamanhos.some(function (t, i) { return tamanhos.findIndex(function (x) { return x.toLowerCase() === t.toLowerCase(); }) !== i; })) erros.push({ sel: '#linhas-estoque input', msg: 'Há tamanhos repetidos.' });

    if (erros.length) {
      $('#erro-geral').textContent = erros.map(function (x) { return x.msg; }).join(' ');
      $('.editor-corpo').scrollTop = 0;
      var alvo = $(erros[0].sel);
      if (alvo) alvo.focus();
      return;
    }

    var totalEstoque = ed.estoque.reduce(function (s, x) { return s + x.quantidade; }, 0);
    var situacao = $('#p-situacao').value;
    var avisoSituacao = '';
    if (situacao === 'disponivel' && totalEstoque === 0) { situacao = 'esgotada'; avisoSituacao = ' Sem unidades em estoque, ela aparece como esgotada.'; }

    var produto = {
      id: ed.id, codigo: codigo, nome: nome, descricao: $('#p-descricao').value.trim(),
      categoriaId: $('#p-categoria').value, colecaoId: $('#p-colecao').value,
      preco: Math.round(preco * 100) / 100, precoPromocional: promo === null ? null : Math.round(promo * 100) / 100,
      mostrarPreco: $('#p-mostrar-preco').checked,
      fotos: ed.fotos.map(function (f, i) { var c = JSON.parse(JSON.stringify(f)); if (!c.alt || c.tipo === 'local') c.alt = nome + (ed.fotos.length > 1 ? ' — foto ' + (i + 1) : ''); return c; }),
      estoque: ed.estoque.map(function (s) { return { tamanho: s.tamanho.trim(), quantidade: s.quantidade }; }),
      cores: ed.cores.slice(), condicao: condicao, nota: condicao === 'seminova' ? nota : null,
      situacao: situacao, destaque: $('#p-destaque').checked, novidade: $('#p-novidade').checked, criadoEm: ed.criadoEm
    };
    if (totalEstoque === 0 && ed.estoqueAnterior) produto.estoqueAnterior = ed.estoqueAnterior;

    var idx = d.produtos.findIndex(function (p) { return p.id === ed.id; });
    var anterior = idx >= 0 ? d.produtos[idx] : null;
    if (idx >= 0) d.produtos[idx] = produto; else d.produtos.push(produto);
    var removidas = ed.removidas.slice();
    if (gravar((ed.novo ? 'Peça cadastrada.' : 'Alterações salvas.') + avisoSituacao)) {
      removidas.forEach(function (id) { M.excluirFoto(id).catch(function () {}); });
      ed.novasFotos = [];
      fecharEditor(true);
    } else if (anterior) {
      d.produtos[idx] = anterior;
    }
  });

  /* ---------- Categorias e coleções ---------- */
  function renderGrupos() {
    ['categorias', 'colecoes'].forEach(function (g) {
      var campo = g === 'categorias' ? 'categoriaId' : 'colecaoId';
      var rotulo = g === 'categorias' ? 'categoria' : 'coleção';
      $('#lista-' + g).innerHTML = d[g].map(function (item) {
        var n = d.produtos.filter(function (p) { return p[campo] === item.id; }).length;
        return '<li><label class="sr" for="g-' + esc(item.id) + '">Nome da ' + rotulo + '</label><input id="g-' + esc(item.id) + '" value="' + esc(item.nome) + '" data-grupo="' + g + '" data-id="' + esc(item.id) + '">' +
          '<small>' + n + (n === 1 ? ' peça' : ' peças') + '</small><button type="button" class="remover" data-tirar-grupo="' + g + '" data-id="' + esc(item.id) + '" aria-label="Excluir a ' + rotulo + ' ' + esc(item.nome) + '">✕</button></li>';
      }).join('') || '<li class="ajuda">Nenhuma ' + rotulo + ' cadastrada.</li>';
    });
    $('#filtro-categoria').innerHTML = opcoes(d.categorias, $('#filtro-categoria').value, 'Todas as categorias');
  }
  ['#lista-categorias', '#lista-colecoes'].forEach(function (s) {
    $(s).addEventListener('change', function (e) {
      var i = e.target;
      if (!i.hasAttribute('data-grupo')) return;
      var nome = i.value.trim();
      var item = d[i.getAttribute('data-grupo')].filter(function (x) { return x.id === i.getAttribute('data-id'); })[0];
      if (!nome) { toast('O nome não pode ficar vazio.', true); i.value = item.nome; return; }
      item.nome = nome;
      gravar('Nome atualizado.');
    });
    $(s).addEventListener('click', function (e) {
      var b = e.target.closest('[data-tirar-grupo]');
      if (!b) return;
      var g = b.getAttribute('data-tirar-grupo'), id = b.getAttribute('data-id');
      var campo = g === 'categorias' ? 'categoriaId' : 'colecaoId';
      var item = d[g].filter(function (x) { return x.id === id; })[0];
      var ligadas = d.produtos.filter(function (p) { return p[campo] === id; });
      var outros = d[g].filter(function (x) { return x.id !== id; });
      if (g === 'categorias' && ligadas.length && !outros.length) { toast('Crie outra categoria antes: as peças precisam de uma categoria.', true); return; }
      var html = '<p>Excluir <strong>' + esc(item.nome) + '</strong>?</p>';
      if (ligadas.length) {
        html += '<p>' + ligadas.length + (ligadas.length === 1 ? ' peça usa' : ' peças usam') + ' ' + (g === 'categorias' ? 'esta categoria' : 'esta coleção') + '. Para onde ' + (ligadas.length === 1 ? 'ela vai' : 'elas vão') + '?</p>' +
          '<label class="sr" for="destino-grupo">Mover peças para</label><select id="destino-grupo">' + (g === 'colecoes' ? '<option value="">Sem coleção</option>' : '') + outros.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.nome) + '</option>'; }).join('') + '</select>';
      }
      confirmar('Excluir ' + (g === 'categorias' ? 'categoria' : 'coleção'), html, ligadas.length ? 'Mover e excluir' : 'Excluir', true).then(function (ok) {
        if (!ok) return;
        var destino = ligadas.length ? $('#destino-grupo').value : '';
        ligadas.forEach(function (p) { p[campo] = destino; });
        d[g] = outros;
        gravar('Excluída.' + (ligadas.length ? ' As peças foram movidas.' : ''));
      });
    });
  });
  $$('form.adicionar').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var g = f.getAttribute('data-grupo');
      var campo = f.querySelector('input');
      var nome = campo.value.trim();
      if (!nome) { campo.focus(); return; }
      if (d[g].some(function (x) { return x.nome.toLowerCase() === nome.toLowerCase(); })) { toast('Já existe um item com esse nome.', true); return; }
      var id = M.slug(nome);
      while (d[g].some(function (x) { return x.id === id; })) id += '-2';
      d[g].push({ id: id, nome: nome });
      campo.value = '';
      gravar('Adicionado.');
      campo.focus();
    });
  });

  /* ---------- Promoção ---------- */
  function renderPromo() {
    $('#promo-ativa').checked = !!d.promocao.ativa;
    $('#promo-titulo').value = d.promocao.titulo;
    $('#promo-texto').value = d.promocao.texto;
    previaPromo();
  }
  function previaPromo() { $('#previa-titulo').textContent = $('#promo-titulo').value; $('#previa-texto').textContent = $('#promo-texto').value; }
  $('#form-promo').addEventListener('input', previaPromo);
  $('#form-promo').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = $('#promo-titulo').value.trim();
    if (!t) { $('#promo-titulo').setAttribute('aria-invalid', 'true'); $('#promo-titulo').focus(); toast('Escreva um título para a faixa.', true); return; }
    $('#promo-titulo').removeAttribute('aria-invalid');
    d.promocao = { ativa: $('#promo-ativa').checked, titulo: t, texto: $('#promo-texto').value.trim() };
    gravar(d.promocao.ativa ? 'Promoção salva e visível no site.' : 'Promoção salva e escondida do site.');
  });

  /* ---------- Loja ---------- */
  function renderLoja() {
    var z = d.loja.whatsapp || '';
    $('#loja-zap').value = z.replace(/^55/, '');
    $('#loja-insta').value = d.loja.instagram ? '@' + d.loja.instagram : '';
    $('#loja-endereco').value = d.loja.endereco;
    $('#loja-horario').value = d.loja.horario;
    $('#loja-sobre').value = d.loja.sobre;
  }
  $('#form-loja').addEventListener('submit', function (e) {
    e.preventDefault();
    var digitos = $('#loja-zap').value.replace(/\D/g, '');
    if (digitos && digitos.length >= 12 && digitos.indexOf('55') === 0) digitos = digitos.slice(2);
    if (digitos && (digitos.length < 10 || digitos.length > 11)) {
      $('#erro-zap').textContent = 'Use o DDD mais o número, por exemplo 79 99999-0000.';
      $('#loja-zap').setAttribute('aria-invalid', 'true');
      $('#loja-zap').focus();
      return;
    }
    $('#erro-zap').textContent = '';
    $('#loja-zap').removeAttribute('aria-invalid');
    d.loja = {
      nome: d.loja.nome || 'Maré Boutique',
      whatsapp: digitos ? '55' + digitos : '',
      instagram: $('#loja-insta').value.trim().replace(/^@/, '').replace(/\s/g, ''),
      endereco: $('#loja-endereco').value.trim(),
      horario: $('#loja-horario').value.trim(),
      sobre: $('#loja-sobre').value.trim()
    };
    gravar(digitos ? 'Informações salvas.' : 'Informações salvas. Sem número de WhatsApp, os pedidos abrem o WhatsApp para a cliente escolher o contato.');
  });

  /* ---------- Cópia de segurança ---------- */
  function blobParaTexto(b) { return new Promise(function (ok, erro) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { erro(r.error); }; r.readAsDataURL(b); }); }
  function textoParaBlob(t) {
    var partes = String(t).split(','), tipo = (/data:([^;]+);base64/.exec(partes[0]) || [])[1];
    if (!tipo || !partes[1]) throw new Error('foto inválida');
    var bin = atob(partes[1]), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: tipo });
  }
  $('#exportar').addEventListener('click', function () {
    var usadas = {};
    d.produtos.forEach(function (p) { p.fotos.forEach(function (f) { if (f.tipo === 'local') usadas[f.id] = 1; }); });
    M.todasAsFotos().catch(function () { return []; }).then(function (fotos) {
      return Promise.all(fotos.filter(function (f) { return usadas[f.id]; }).map(function (f) { return blobParaTexto(f.blob).then(function (t) { return { id: f.id, dados: t }; }); }));
    }).then(function (fotos) {
      var arquivo = { tipo: 'mare-boutique-copia', versao: 1, geradoEm: new Date().toISOString(), dados: d, fotos: fotos };
      var blob = new Blob([JSON.stringify(arquivo)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'mare-boutique-copia-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      toast('Cópia de segurança baixada.');
    }).catch(function (e) { toast('Não foi possível gerar a cópia: ' + e.message, true); });
  });

  $('#importar').addEventListener('change', function () {
    var arq = this.files && this.files[0];
    this.value = '';
    if (!arq) return;
    var leitor = new FileReader();
    leitor.onload = function () {
      var conteudo;
      try { conteudo = JSON.parse(leitor.result); } catch (e) { toast('Este arquivo não é uma cópia de segurança válida.', true); return; }
      if (!conteudo || conteudo.tipo !== 'mare-boutique-copia' || conteudo.versao !== 1) { toast('Este arquivo não é uma cópia da Maré Boutique.', true); return; }
      var v = M.validar(conteudo.dados);
      if (!v.ok) { toast('A cópia tem um problema (' + v.erro + '). Nada foi alterado.', true); return; }
      var fotos;
      try { fotos = (conteudo.fotos || []).map(function (f) { if (!f.id) throw new Error('foto sem identificação'); return { id: f.id, blob: textoParaBlob(f.dados) }; }); }
      catch (e) { toast('As fotos da cópia estão com problema. Nada foi alterado.', true); return; }
      var ids = {};
      fotos.forEach(function (f) { ids[f.id] = 1; });
      var faltando = conteudo.dados.produtos.some(function (p) { return p.fotos.some(function (f) { return f.tipo === 'local' && !ids[f.id]; }); });
      var data = conteudo.geradoEm ? new Date(conteudo.geradoEm).toLocaleString('pt-BR') : 'data desconhecida';
      confirmar('Restaurar esta cópia?', '<p>Cópia de <strong>' + esc(data) + '</strong>, com ' + conteudo.dados.produtos.length + ' peças.</p><p>Todos os dados atuais deste navegador serão substituídos.</p>' + (faltando ? '<p><strong>Atenção:</strong> algumas fotos não estão no arquivo e vão aparecer em branco.</p>' : ''), 'Restaurar', true).then(function (ok) {
        if (!ok) return;
        var anterior = M.carregar();
        M.limparFotos().then(function () {
          return fotos.reduce(function (p, f) { return p.then(function () { return gravarFotoComId(f.id, f.blob); }); }, Promise.resolve());
        }).then(function () {
          d = conteudo.dados;
          if (gravar('Cópia restaurada com sucesso.')) abrirAba('painel');
          else d = anterior;
        }).catch(function (e) { toast('Não foi possível restaurar as fotos: ' + e.message + '. Os dados das peças não foram alterados.', true); });
      });
    };
    leitor.onerror = function () { toast('Não foi possível ler o arquivo.', true); };
    leitor.readAsText(arq);
  });
  function gravarFotoComId(id, blob) {
    return new Promise(function (ok, erro) {
      var req = indexedDB.open('mare-boutique-fotos', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('fotos'); };
      req.onsuccess = function () {
        var tx = req.result.transaction('fotos', 'readwrite');
        tx.objectStore('fotos').put(blob, id);
        tx.oncomplete = function () { req.result.close(); ok(); };
        tx.onerror = tx.onabort = function () { erro(tx.error || new Error('sem espaço')); };
      };
      req.onerror = function () { erro(req.error); };
    });
  }

  $('#resetar').addEventListener('click', function () {
    confirmar('Voltar aos dados de exemplo?', '<p>Todas as peças, fotos e configurações deste navegador serão apagadas e substituídas pelo exemplo.</p><p>Se quiser guardar o que existe hoje, baixe uma cópia antes.</p>', 'Apagar e restaurar', true).then(function (ok) {
      if (!ok) return;
      M.limparFotos().catch(function () {}).then(function () {
        M.restaurarPadrao();
        d = M.carregar();
        renderTudo();
        toast('Dados de exemplo restaurados.');
        abrirAba('painel');
      });
    });
  });

  /* ---------- Geral ---------- */
  function renderTudo() {
    renderGrupos();
    renderPainel();
    renderPecas();
    if (!$('#aba-promocao').contains(document.activeElement)) renderPromo();
    if (!$('#aba-loja').contains(document.activeElement)) renderLoja();
  }

  M.ouvir(function () { if (ed) return; d = M.carregar(); if (!$('#app').hidden) renderTudo(); });

  var logado = false;
  try { logado = sessionStorage.getItem('mare.painel') === '1'; } catch (e) {}
  if (logado) entrar(); else $('#senha').focus();
})();
