(function (d, w) {
  'use strict';
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var DN = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], DL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var MS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var ST = { pendente: 'Aguardando sinal', confirmado: 'Confirmado', concluido: 'Concluído', cancelado: 'Cancelado', faltou: 'Faltou' };
  var PG = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão' };
  var brl = function (v) { return 'R$ ' + (+v || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var brl0 = function (v) { return brl(v).replace(',00', ''); };
  var dig = function (t) { return String(t || '').replace(/\D/g, ''); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var est, servs = [], ags = [], desp = [], dia = DB.iso(new Date()), filtro = 'prox', periodo = 'mes';

  /* ícones (traço fino, herdam a cor) */
  var I = {
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    feito: '<circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.3l2.6 2.6 5-5.2"/>',
    faltou: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.6-3.6 3.2-5.5 6.5-5.5M16 15l5 5M21 15l-5 5"/>',
    cancelar: '<path d="M6 6l12 12M18 6L6 18"/>',
    reabrir: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/>',
    wa: '<path d="M4 20l1.2-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.6-1.9-.9-.8.9c-1-.4-1.9-1.3-2.3-2.3l.9-.8-.9-1.9z"/>',
    lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
  };
  function ico(n) { return '<svg viewBox="0 0 24 24">' + I[n] + '</svg>'; }
  function rb(acao, n, rot, cls) { return '<button class="ib' + (cls ? ' ' + cls : '') + '" data-a="' + acao + '" aria-label="' + rot + '"><span>' + ico(n) + '</span><small>' + rot + '</small></button>'; }

  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('on'); }, 2400); }
  function abrir(h) { $('#mc').innerHTML = h; $('#modal').classList.add('on'); }
  function fechar() { $('#modal').classList.remove('on'); }
  $('#fx').onclick = fechar; $('#modal').onclick = function (e) { if (e.target.id === 'modal') fechar(); };
  function dt(iso) { var p = iso.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function dCurta(iso) { var x = dt(iso); return DN[x.getDay()] + ', ' + x.getDate() + ' ' + MS[x.getMonth()]; }
  function hoje() { return DB.iso(new Date()); }
  function addDias(iso, n) { var x = dt(iso); x.setDate(x.getDate() + n); return DB.iso(x); }

  /* ---------- login ---------- */
  function entrar(e, s) { DB.entrar(e, s).then(iniciar).catch(function () { toast('E-mail ou senha incorretos'); }); }
  $('#entrar').onclick = function () { entrar($('#em').value, $('#pw').value); };
  $('#pw').onkeydown = function (e) { if (e.key === 'Enter') entrar($('#em').value, $('#pw').value); };
  $('#demo').onclick = function () { entrar('demo@lash.app', 'demo1234'); };
  function iniciar() { $('#login').hidden = true; $('#app').hidden = false; carregar(); }

  /* ---------- abas ---------- */
  function irPara(t) {
    $$('.nav button').forEach(function (x) { x.classList.toggle('on', x.dataset.t === t); });
    $$('.tab').forEach(function (x) { x.classList.toggle('on', x.id === 't-' + t); }); w.scrollTo(0, 0);
  }
  $$('.nav button').forEach(function (b) { b.onclick = function () { irPara(b.dataset.t); }; });

  function carregar() {
    return Promise.all([DB.estudio(), DB.servicos(), DB.agendamentos(), DB.despesas()]).then(function (r) {
      est = r[0]; servs = r[1]; ags = r[2]; desp = r[3];
      var h = new Date().getHours(); $('#ola').textContent = (h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + ', ' + est.profissional.split(' ')[0];
      $('#nmEst').textContent = est.nome; renderAgenda(); renderLista(); renderFin(); renderServicos(); renderConfig();
    });
  }

  /* ---------- cartão de agendamento (usado na agenda e na lista) ---------- */
  function linkWa(a) {
    var n = dig(a.cliente.whatsapp); if (n.length <= 11) n = '55' + n;
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent('Olá, ' + a.cliente.nome.split(' ')[0] + '! Aqui é do ' + est.nome + '. Seu horário: ' + a.servico + ', ' + dCurta(a.data) + ' às ' + a.hora + '.');
  }
  function acoes(a) {
    var h = '';
    if (a.status === 'pendente') h += rb('confirmado', 'ok', 'Sinal ok', 'dest');
    if (a.status === 'confirmado' || a.status === 'pendente') h += rb('concluido', 'feito', 'Concluir') + rb('faltou', 'faltou', 'Faltou') + rb('cancelado', 'cancelar', 'Cancelar');
    if (a.status === 'cancelado' || a.status === 'faltou' || a.status === 'concluido') h += rb('confirmado', 'reabrir', 'Reabrir');
    return h + '<a class="ib" target="_blank" rel="noopener" href="' + linkWa(a) + '" aria-label="WhatsApp"><span>' + ico('wa') + '</span><small>WhatsApp</small></a>';
  }
  function cartao(a, i, comData) {
    return '<div class="ag ' + a.status + '" data-id="' + a.id + '" style="animation-delay:' + Math.min(i, 8) * .04 + 's"><div class="l1"><span class="hora">' + (comData ? '<em>' + dCurta(a.data) + '</em>' : '') + a.hora + '</span><span class="st">' + ST[a.status] + '</span></div>' +
      '<p class="cl">' + esc(a.cliente.nome) + '</p><p class="sv">' + esc(a.servico) + ' · ' + brl(a.preco) + (a.pagamento && a.status === 'concluido' ? ' · ' + PG[a.pagamento] : '') + '</p>' +
      (a.status === 'pendente' && a.sinal ? '<p class="pix">Aguardando o comprovante do sinal de ' + brl(a.sinal) + ' no WhatsApp.</p>' : '') + '<div class="acts">' + acoes(a) + '</div></div>';
  }
  function ligarAcoes(box) {
    $$('[data-a]', box).forEach(function (b) {
      b.onclick = function () {
        var id = b.closest('.ag').dataset.id, s = b.dataset.a;
        if (s === 'cancelado' && !confirm('Cancelar este horário? Ele volta a ficar livre no site.')) return;
        if (s === 'concluido') { perguntarPagamento(id); return; }
        DB.mudarStatus(id, s, s === 'confirmado' ? { pagamento: '' } : null).then(function () { toast(ST[s]); carregar(); });
      };
    });
  }
  function perguntarPagamento(id) {
    var a = ags.filter(function (x) { return x.id === id; })[0];
    abrir('<h3>Como ela pagou?</h3><p class="sub">' + esc(a.cliente.nome) + ' · ' + esc(a.servico) + ' · ' + brl(a.preco) + (a.sinal ? ' (sinal de ' + brl(a.sinal) + ' já incluso)' : '') + '</p>' +
      '<div class="pgs">' + Object.keys(PG).map(function (k) { return '<button class="ib grande" data-pg="' + k + '"><span>' + (k === 'pix' ? '<b>PIX</b>' : k === 'dinheiro' ? '<b>R$</b>' : '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/></svg>') + '</span><small>' + PG[k] + '</small></button>'; }).join('') + '</div>');
    $$('[data-pg]', $('#mc')).forEach(function (b) { b.onclick = function () { DB.mudarStatus(id, 'concluido', { pagamento: b.dataset.pg }).then(function () { fechar(); toast('Atendimento concluído'); carregar(); }); }; });
  }

  /* ---------- agenda do dia ---------- */
  function renderAgenda() {
    var h = hoje(), mes = h.slice(0, 7);
    var deHoje = ags.filter(function (a) { return a.data === h && a.status !== 'cancelado'; }).length;
    var pend = ags.filter(function (a) { return a.status === 'pendente' && a.data >= h; }).length;
    var fat = ags.filter(function (a) { return a.status === 'concluido' && a.data.slice(0, 7) === mes; }).reduce(function (s, a) { return s + a.preco; }, 0);
    $('#cards').innerHTML = '<div class="cd"><small>Hoje</small><b>' + deHoje + '</b></div><button class="cd" id="cdPend"><small>Sinal pendente</small><b>' + pend + '</b></button><button class="cd" id="cdMes"><small>No mês</small><b>' + brl0(fat) + '</b></button>';
    $('#cdPend').onclick = function () { filtro = 'pend'; marcarSeg('#fAg', 'f', filtro); renderLista(); irPara('agend'); };
    $('#cdMes').onclick = function () { irPara('fin'); };
    var box = $('#dstrip'), html = '', base = new Date();
    for (var i = -1; i < 21; i++) {
      var x = new Date(base); x.setDate(base.getDate() + i); var k = DB.iso(x);
      var tem = ags.some(function (a) { return a.data === k && a.status !== 'cancelado'; });
      html += '<button class="ds' + (k === dia ? ' on' : '') + '" data-d="' + k + '">' + (tem ? '<i></i>' : '') + '<small>' + (i === 0 ? 'Hoje' : DN[x.getDay()]) + '</small><b>' + x.getDate() + '</b></button>';
    }
    box.innerHTML = html;
    $$('.ds', box).forEach(function (b) { b.onclick = function () { dia = b.dataset.d; renderAgenda(); }; });
    var sel = $('.on', box); if (sel && !box._rolou) { box.scrollLeft = sel.offsetLeft - 20; box._rolou = true; }
    var x2 = dt(dia); $('#dtit').textContent = (dia === h ? 'Hoje, ' : DL[x2.getDay()] + ', ') + x2.getDate() + '/' + ('0' + (x2.getMonth() + 1)).slice(-2);
    var l = ags.filter(function (a) { return a.data === dia; });
    $('#lista').innerHTML = l.length ? l.map(function (a, i) { return cartao(a, i); }).join('') : '<p class="vazio">Nenhum horário marcado neste dia.</p>';
    ligarAcoes($('#lista'));
  }

  /* ---------- agendamentos (lista completa) ---------- */
  function marcarSeg(sel, k, v) { $$(sel + ' button').forEach(function (b) { b.classList.toggle('on', b.dataset[k] === v); }); }
  $$('#fAg button').forEach(function (b) { b.onclick = function () { filtro = b.dataset.f; marcarSeg('#fAg', 'f', filtro); renderLista(); }; });
  $('#q').oninput = function () { renderLista(); };
  function renderLista() {
    var h = hoje(), q = $('#q').value.trim().toLowerCase(), l = ags.slice();
    if (filtro === 'prox') l = l.filter(function (a) { return a.data >= h && (a.status === 'pendente' || a.status === 'confirmado'); });
    if (filtro === 'pend') l = l.filter(function (a) { return a.data >= h && a.status === 'pendente'; });
    if (filtro === 'hist') l = l.filter(function (a) { return a.data < h || a.status === 'concluido' || a.status === 'cancelado' || a.status === 'faltou'; }).reverse();
    if (filtro === 'todos') l = l.reverse();
    if (q) l = l.filter(function (a) { return (a.cliente.nome + ' ' + a.servico).toLowerCase().indexOf(q) >= 0; });
    var tot = l.length; l = l.slice(0, 60);
    var html = '', ult = '';
    l.forEach(function (a, i) {
      if (a.data !== ult) { ult = a.data; html += '<p class="gd">' + (a.data === h ? 'Hoje' : a.data === addDias(h, 1) ? 'Amanhã' : dCurta(a.data)) + '</p>'; }
      html += cartao(a, i);
    });
    $('#agList').innerHTML = (tot ? '<p class="cont">' + tot + ' agendamento' + (tot > 1 ? 's' : '') + (tot > 60 ? ', mostrando os 60 mais recentes' : '') + '</p>' + html : '<p class="vazio">Nada por aqui.</p>');
    ligarAcoes($('#agList'));
  }

  function novoAgendamento() {
    abrir('<h3>Novo agendamento</h3><div class="form"><label>Cliente</label><input id="nC" placeholder="Nome"><input id="nW" placeholder="WhatsApp" inputmode="tel"><label>Serviço</label><select id="nS">' +
      servs.map(function (s) { return '<option value="' + s.id + '">' + esc(s.nome) + ' · ' + brl(s.preco) + '</option>'; }).join('') +
      '</select><div class="dois"><div><label>Dia</label><input id="nD" type="date" value="' + dia + '"></div><div><label>Hora</label><input id="nH" type="time" value="10:00" step="900"></div></div>' +
      '<label class="sw"><input type="checkbox" id="nP"><i></i>Sinal já recebido</label><button class="bt" id="nOk">Salvar</button></div>');
    $('#nOk').onclick = function () {
      var s = servs.filter(function (x) { return x.id === $('#nS').value; })[0], n = $('#nC').value.trim();
      if (!n || !$('#nD').value || !$('#nH').value) { toast('Preencha nome, dia e hora'); return; }
      DB.criarAgendamento({ data: $('#nD').value, hora: $('#nH').value, servicoId: s.id, servico: s.nome, preco: s.preco, duracao: s.duracao, sinal: +est.sinal || 0,
        status: $('#nP').checked || !(+est.sinal) ? 'confirmado' : 'pendente', cliente: { nome: n, whatsapp: dig($('#nW').value) } })
        .then(function (a) { dia = a.data; fechar(); toast('Horário salvo'); carregar(); })
        .catch(function () { toast('Já tem cliente nesse horário'); });
    };
  }
  $('#novo').onclick = novoAgendamento; $('#novo2').onclick = novoAgendamento;

  /* ---------- financeiro ---------- */
  $$('#fPer button').forEach(function (b) { b.onclick = function () { periodo = b.dataset.p; marcarSeg('#fPer', 'p', periodo); renderFin(); }; });
  function intervalo() {
    var h = hoje(), x = new Date();
    if (periodo === 'hoje') return [h, h, 'hoje'];
    if (periodo === '7') return [addDias(h, -6), h, 'nos últimos 7 dias'];
    if (periodo === 'mesant') { var a = new Date(x.getFullYear(), x.getMonth() - 1, 1), b = new Date(x.getFullYear(), x.getMonth(), 0); return [DB.iso(a), DB.iso(b), 'em ' + MS[a.getMonth()]]; }
    var f = new Date(x.getFullYear(), x.getMonth() + 1, 0); return [h.slice(0, 8) + '01', DB.iso(f), 'em ' + MS[x.getMonth()]];
  }
  function renderFin() {
    var r = intervalo(), ini = r[0], fim = r[1], h = hoje(), ate = fim < h ? fim : h;
    var noP = ags.filter(function (a) { return a.data >= ini && a.data <= fim; });
    var feitos = noP.filter(function (a) { return a.status === 'concluido'; });
    var faltas = noP.filter(function (a) { return a.status === 'faltou'; });
    var fat = feitos.reduce(function (s, a) { return s + a.preco; }, 0);
    var retido = faltas.reduce(function (s, a) { return s + (a.sinal || 0); }, 0);
    var receita = fat + retido;
    var dsp = desp.filter(function (x) { return x.data >= ini && x.data <= fim; });
    var tDesp = dsp.reduce(function (s, x) { return s + x.valor; }, 0);
    var prev = noP.filter(function (a) { return a.data >= h && (a.status === 'confirmado' || a.status === 'pendente'); });
    var tPrev = prev.reduce(function (s, a) { return s + a.preco; }, 0);
    var sinaisPend = prev.filter(function (a) { return a.status === 'pendente'; }).reduce(function (s, a) { return s + (a.sinal || 0); }, 0);
    var ticket = feitos.length ? fat / feitos.length : 0;
    var lucro = receita - tDesp;

    var html = '<div class="hero"><small>Recebido ' + r[2] + '</small><b>' + brl(receita) + '</b><p>' + feitos.length + ' atendimento' + (feitos.length === 1 ? '' : 's') + (retido ? ' · ' + brl0(retido) + ' de sinal retido em faltas' : '') + '</p></div>';
    html += '<div class="cards c2"><div class="cd"><small>Despesas</small><b>' + brl0(tDesp) + '</b></div><div class="cd"><small>Lucro</small><b class="' + (lucro < 0 ? 'neg' : 'pos') + '">' + brl0(lucro) + '</b></div>' +
      '<div class="cd"><small>Ticket médio</small><b>' + brl0(ticket) + '</b></div><div class="cd"><small>A receber</small><b>' + brl0(tPrev) + '</b>' + (sinaisPend ? '<em>' + brl0(sinaisPend) + ' em sinais pendentes</em>' : '') + '</div></div>';

    // gráfico por dia
    if (periodo !== 'hoje') {
      var dias = [], k = ini;
      while (k <= ate) { dias.push(k); k = addDias(k, 1); }
      var vals = dias.map(function (dd) { return feitos.filter(function (a) { return a.data === dd; }).reduce(function (s, a) { return s + a.preco; }, 0) + faltas.filter(function (a) { return a.data === dd; }).reduce(function (s, a) { return s + (a.sinal || 0); }, 0); });
      var mx = Math.max.apply(null, vals.concat([1]));
      if (dias.length) html += '<div class="bloco"><p class="bt2">Por dia</p><div class="graf' + (dias.length > 12 ? ' denso' : '') + '">' + dias.map(function (dd, i) {
        return '<div class="col" title="' + dCurta(dd) + ': ' + brl(vals[i]) + '"><i style="--h:' + Math.max(vals[i] ? 4 : 0, vals[i] / mx * 100) + '%;--d:' + i * .02 + 's"></i><small>' + (dias.length > 12 ? (i % 5 === 0 || i === dias.length - 1 ? dt(dd).getDate() : '') : DN[dt(dd).getDay()].slice(0, 1)) + '</small></div>';
      }).join('') + '</div></div>';
    }
    // por serviço
    var porS = {}; feitos.forEach(function (a) { porS[a.servico] = porS[a.servico] || { n: 0, v: 0 }; porS[a.servico].n++; porS[a.servico].v += a.preco; });
    var ls = Object.keys(porS).sort(function (a, b) { return porS[b].v - porS[a].v; }), mS = ls.length ? porS[ls[0]].v : 1;
    if (ls.length) html += '<div class="bloco"><p class="bt2">Por serviço</p>' + ls.map(function (n, i) {
      return '<div class="hb"><div class="hl"><span>' + esc(n) + ' <em>' + porS[n].n + 'x</em></span><b>' + brl0(porS[n].v) + '</b></div><div class="tr"><i style="--w:' + porS[n].v / mS * 100 + '%;--d:' + i * .06 + 's"></i></div></div>';
    }).join('') + '</div>';
    // forma de pagamento
    var porP = { pix: 0, dinheiro: 0, cartao: 0 }; feitos.forEach(function (a) { porP[a.pagamento || 'pix'] += a.preco; });
    if (fat) html += '<div class="bloco"><p class="bt2">Forma de pagamento</p><div class="pbar">' + Object.keys(porP).filter(function (k2) { return porP[k2]; }).map(function (k2) { return '<i class="' + k2 + '" style="flex:' + porP[k2] + '"></i>'; }).join('') + '</div><div class="pleg">' +
      Object.keys(porP).map(function (k2) { return '<span><i class="' + k2 + '"></i>' + PG[k2] + ' ' + Math.round(porP[k2] / fat * 100) + '%</span>'; }).join('') + '</div></div>';
    // indicadores
    var tot = feitos.length + faltas.length;
    html += '<div class="bloco"><p class="bt2">Resumo</p><div class="kv"><span>Atendimentos concluídos</span><b>' + feitos.length + '</b></div><div class="kv"><span>Faltas</span><b>' + faltas.length + (tot ? ' (' + Math.round(faltas.length / tot * 100) + '%)' : '') + '</b></div>' +
      '<div class="kv"><span>Cancelamentos</span><b>' + noP.filter(function (a) { return a.status === 'cancelado'; }).length + '</b></div><div class="kv"><span>Clientes diferentes</span><b>' + Object.keys(feitos.reduce(function (o, a) { o[a.cliente.nome] = 1; return o; }, {})).length + '</b></div></div>';
    // despesas
    html += '<div class="bloco"><div class="bth"><p class="bt2">Despesas</p><button class="rd peq" id="addD" aria-label="Nova despesa" title="Nova despesa"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button></div>' +
      (dsp.length ? dsp.map(function (x) { return '<div class="dp" data-id="' + x.id + '"><div><b>' + esc(x.desc) + '</b><small>' + dCurta(x.data) + ' · ' + (x.cat === 'fixo' ? 'Fixa' : x.cat === 'material' ? 'Material' : 'Outros') + '</small></div><span>' + brl(x.valor) + '</span><button class="rm" aria-label="Excluir">' + ico('lixo') + '</button></div>'; }).join('') : '<p class="vazio p">Nenhuma despesa nesse período.</p>') + '</div>';
    $('#fin').innerHTML = html;
    $('#addD').onclick = novaDespesa;
    $$('.dp .rm', $('#fin')).forEach(function (b) { b.onclick = function () { if (confirm('Excluir esta despesa?')) DB.removerDespesa(b.closest('.dp').dataset.id).then(carregar); }; });
  }
  function novaDespesa() {
    abrir('<h3>Nova despesa</h3><div class="form"><label>Descrição</label><input id="xD" placeholder="Ex.: fios, cola, aluguel"><div class="dois"><div><label>Valor (R$)</label><input id="xV" type="number" inputmode="decimal"></div><div><label>Data</label><input id="xT" type="date" value="' + hoje() + '"></div></div>' +
      '<label>Tipo</label><div class="seg" id="xC"><button data-c="material" class="on">Material</button><button data-c="fixo">Fixa</button><button data-c="outros">Outros</button></div><button class="bt" id="xOk">Salvar</button></div>');
    var cat = 'material'; $$('#xC button').forEach(function (b) { b.onclick = function () { cat = b.dataset.c; marcarSeg('#xC', 'c', cat); }; });
    $('#xOk').onclick = function () { var v = +$('#xV').value, n = $('#xD').value.trim(); if (!n || !(v > 0)) { toast('Preencha descrição e valor'); return; }
      DB.salvarDespesa({ desc: n, valor: v, data: $('#xT').value || hoje(), cat: cat }).then(function () { fechar(); toast('Despesa salva'); carregar(); }); };
  }

  /* ---------- serviços ---------- */
  function renderServicos() {
    $('#servL').innerHTML = servs.map(function (s) {
      return '<button class="si' + (s.ativo ? '' : ' off') + '" data-id="' + s.id + '"><img src="' + esc(s.foto) + '" alt=""><div><b>' + esc(s.nome) + '</b><small>' + brl(s.preco) + ' · ' + s.duracao + ' min' + (s.ativo ? '' : ' · oculto') + '</small></div><span>›</span></button>';
    }).join('');
    $$('.si', $('#servL')).forEach(function (b) { b.onclick = function () { editarServico(servs.filter(function (x) { return x.id === b.dataset.id; })[0]); }; });
  }
  function editarServico(s) {
    var novo = !s; s = s || { nome: '', desc: '', preco: 0, duracao: 60, foto: 'img/sv1_fioafio.webp', ativo: true };
    abrir('<h3>' + (novo ? 'Novo serviço' : 'Editar serviço') + '</h3><div class="form"><label>Nome</label><input id="sN" value="' + esc(s.nome) + '"><label>Descrição curta</label><input id="sD" value="' + esc(s.desc) + '">' +
      '<div class="dois"><div><label>Preço (R$)</label><input id="sP" type="number" inputmode="decimal" value="' + s.preco + '"></div><div><label>Duração (min)</label><input id="sM" type="number" inputmode="numeric" step="15" value="' + s.duracao + '"></div></div>' +
      '<label>Foto</label><div class="fot"><img id="sImg" src="' + esc(s.foto) + '" alt=""><input id="sF" type="file" accept="image/*"></div><label class="sw"><input type="checkbox" id="sA"' + (s.ativo ? ' checked' : '') + '><i></i>Mostrar no site</label>' +
      '<button class="bt" id="sOk">Salvar</button>' + (novo ? '' : '<a href="#" class="lk" id="sRm">Excluir serviço</a>') + '</div>');
    var foto = s.foto;
    $('#sF').onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () {
      var c = d.createElement('canvas'), L = 480, k = Math.min(1, L / Math.max(im.width, im.height)); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); foto = c.toDataURL('image/jpeg', .78); $('#sImg').src = foto; }; im.src = r.result; }; r.readAsDataURL(f); };
    $('#sOk').onclick = function () {
      var n = $('#sN').value.trim(); if (!n) { toast('Dê um nome ao serviço'); return; }
      DB.salvarServico(Object.assign({}, s, { nome: n, desc: $('#sD').value.trim(), preco: Math.max(0, +$('#sP').value || 0), duracao: Math.max(15, +$('#sM').value || 60), foto: foto, ativo: $('#sA').checked }))
        .then(function () { fechar(); toast('Serviço salvo'); carregar(); }).catch(function () { toast('Foto grande demais, tente outra'); });
    };
    if (!novo) $('#sRm').onclick = function (e) { e.preventDefault(); if (confirm('Excluir ' + s.nome + '?')) DB.removerServico(s.id).then(function () { fechar(); carregar(); }); };
  }
  $('#addS').onclick = function () { editarServico(null); };

  /* ---------- configurações (recolhidas no fim de Serviços) ---------- */
  function campo(k, rot, tipo, extra) { return '<label>' + rot + '</label><input name="' + k + '" type="' + (tipo || 'text') + '" value="' + esc(est[k]) + '"' + (extra || '') + '>'; }
  var salvar = '<button class="bt" type="submit">Salvar</button>';
  function renderConfig() {
    $('#fPerfil').innerHTML = campo('nome', 'Nome do estúdio') + campo('profissional', 'Seu nome') + campo('titulo', 'Título') + '<label>Sobre você</label><textarea name="bio">' + esc(est.bio) + '</textarea>' +
      campo('aviso', 'Faixa de aviso no topo') + campo('whatsapp', 'WhatsApp (com DDD)', 'tel') + campo('instagram', 'Instagram') + campo('endereco', 'Endereço') + salvar;
    $('#fHor').innerHTML = est.horarios.map(function (h, i) { return '<div class="hrow' + (h ? '' : ' fech') + '"><label class="sw"><input type="checkbox" name="hx' + i + '"' + (h ? ' checked' : '') + '><i></i>' + DN[i] + '</label><input type="time" name="ha' + i + '" value="' + (h ? h[0] : '09:00') + '"><input type="time" name="hf' + i + '" value="' + (h ? h[1] : '18:00') + '"></div>'; }).join('') +
      '<div class="dois"><div>' + campo('intervalo', 'Intervalo (min)', 'number', ' step="15"') + '</div><div>' + campo('diasAgenda', 'Dias na agenda', 'number') + '</div></div>' +
      '<div class="dois"><div>' + campo('tolerancia', 'Tolerância (min)', 'number') + '</div><div>' + campo('remarcacao', 'Remarcar até (h)', 'number') + '</div></div>' + salvar;
    $$('#fHor .hrow input[type=checkbox]').forEach(function (c) { c.onchange = function () { c.closest('.hrow').classList.toggle('fech', !c.checked); }; });
    $('#fPix').innerHTML = '<label>Sinal no Pix (R$, 0 = sem sinal)</label><input name="sinal" type="number" value="' + est.sinal + '">' +
      '<label>Tipo da chave Pix</label><select name="tipoChavePix">' + ['telefone', 'cpf', 'cnpj', 'email', 'aleatoria'].map(function (t) { return '<option' + (est.tipoChavePix === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
      campo('chavePix', 'Chave Pix') + campo('titularPix', 'Nome do titular do Pix') + campo('cidadePix', 'Cidade do titular (Pix)') +
      '<label>Pix copia e cola do seu banco (opcional)</label><textarea name="pixCodigo" placeholder="No app do banco: Pix > Receber > QR Code sem valor > Copiar código">' + esc(est.pixCodigo) + '</textarea>' +
      '<label>Foto do QR Code do banco (opcional)</label><input type="file" id="qrF" accept="image/*">' + (est.pixQrImg ? '<img src="' + est.pixQrImg + '" class="qrp" alt=""><a href="#" class="lk" id="qrX">Remover foto do QR</a>' : '') + salvar;
    $('#qrF').onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var c = d.createElement('canvas'), k = Math.min(1, 600 / Math.max(im.width, im.height)); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); DB.salvarEstudio({ pixQrImg: c.toDataURL('image/jpeg', .85) }).then(function () { toast('QR do banco salvo'); carregar(); }); }; im.src = r.result; }; r.readAsDataURL(f); };
    if ($('#qrX')) $('#qrX').onclick = function (e) { e.preventDefault(); DB.salvarEstudio({ pixQrImg: '' }).then(carregar); };
  }
  function enviar(form, montar) { form.onsubmit = function (e) { e.preventDefault(); var p = montar(e.target); if (!p) return; DB.salvarEstudio(p).then(function () { toast('Salvo! O site já está atualizado'); carregar(); }); }; }
  enviar($('#fPerfil'), function (f) { var p = {}; ['nome', 'profissional', 'titulo', 'bio', 'aviso', 'whatsapp', 'instagram', 'endereco'].forEach(function (k) { p[k] = f[k].value.trim(); });
    if (!p.nome || !p.profissional) { toast('Preencha o nome do estúdio e o seu'); return null; } return p; });
  enviar($('#fHor'), function (f) { var p = {}; ['intervalo', 'diasAgenda', 'tolerancia', 'remarcacao'].forEach(function (k) { p[k] = Math.max(0, +f[k].value || 0); });
    p.intervalo = p.intervalo || 30; p.diasAgenda = p.diasAgenda || 14;
    p.horarios = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return f['hx' + i].checked ? [f['ha' + i].value, f['hf' + i].value] : null; }); return p; });
  enviar($('#fPix'), function (f) { var p = {}; ['tipoChavePix', 'chavePix', 'titularPix', 'cidadePix', 'pixCodigo'].forEach(function (k) { p[k] = f[k].value.trim(); }); p.sinal = Math.max(0, +f.sinal.value || 0); return p; });
  $('#sair').onclick = function () { DB.sair().then(function () { location.reload(); }); };
  $('#rest').onclick = function (e) { e.preventDefault(); if (confirm('Apagar tudo e voltar aos dados de exemplo?')) DB.restaurarDemo().then(function () { toast('Demonstração restaurada'); carregar(); }); };

  DB.ouvir(function () { if (DB.usuario()) carregar(); });
  if (DB.usuario()) iniciar();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})(document, window);
