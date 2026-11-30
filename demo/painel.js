(function (d, w) {
  'use strict';
  var $ = function (s) { return d.querySelector(s); };
  var DN = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], DL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var ST = { pendente: 'Aguardando sinal', confirmado: 'Confirmado', concluido: 'Concluído', cancelado: 'Cancelado', faltou: 'Faltou' };
  var brl = function (v) { return 'R$ ' + (+v).toFixed(2).replace('.', ','); };
  var dig = function (t) { return String(t || '').replace(/\D/g, ''); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var est, servs = [], ags = [], dia = DB.iso(new Date());
  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('on'); }, 2400); }
  function abrir(h) { $('#mc').innerHTML = h; $('#modal').classList.add('on'); }
  function fechar() { $('#modal').classList.remove('on'); }
  $('#fx').onclick = fechar; $('#modal').onclick = function (e) { if (e.target.id === 'modal') fechar(); };
  function dt(iso) { var p = iso.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }

  /* ---------- login ---------- */
  function entrar(e, s) { DB.entrar(e, s).then(iniciar).catch(function () { toast('E-mail ou senha incorretos'); }); }
  $('#entrar').onclick = function () { entrar($('#em').value, $('#pw').value); };
  $('#pw').onkeydown = function (e) { if (e.key === 'Enter') entrar($('#em').value, $('#pw').value); };
  $('#demo').onclick = function () { entrar('demo@lash.app', 'demo1234'); };
  function iniciar() { $('#login').hidden = true; $('#app').hidden = false; carregar(); }

  /* ---------- abas ---------- */
  d.querySelectorAll('.nav button').forEach(function (b) {
    b.onclick = function () { d.querySelectorAll('.nav button').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on');
      d.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('on'); }); $('#t-' + b.dataset.t).classList.add('on'); w.scrollTo(0, 0); };
  });

  function carregar() {
    return Promise.all([DB.estudio(), DB.servicos(), DB.agendamentos()]).then(function (r) {
      est = r[0]; servs = r[1]; ags = r[2];
      var h = new Date().getHours(); $('#ola').textContent = (h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + ', ' + est.profissional.split(' ')[0];
      $('#nmEst').textContent = est.nome; renderAgenda(); renderServicos(); renderEstudio();
    });
  }

  /* ---------- agenda ---------- */
  function renderAgenda() {
    var hoje = DB.iso(new Date()), mes = hoje.slice(0, 7);
    var deHoje = ags.filter(function (a) { return a.data === hoje && a.status !== 'cancelado'; }).length;
    var pend = ags.filter(function (a) { return a.status === 'pendente' && a.data >= hoje; }).length;
    var fat = ags.filter(function (a) { return a.status === 'concluido' && a.data.slice(0, 7) === mes; }).reduce(function (s, a) { return s + a.preco; }, 0);
    $('#cards').innerHTML = '<div class="cd"><small>Hoje</small><b>' + deHoje + '</b></div><div class="cd"><small>Sinal pendente</small><b>' + pend + '</b></div><div class="cd"><small>No mês</small><b>' + brl(fat).replace(',00', '') + '</b></div>';
    var box = $('#dstrip'), html = '', base = new Date();
    for (var i = -1; i < 21; i++) {
      var x = new Date(base); x.setDate(base.getDate() + i); var k = DB.iso(x);
      var tem = ags.some(function (a) { return a.data === k && a.status !== 'cancelado'; });
      html += '<button class="ds' + (k === dia ? ' on' : '') + '" data-d="' + k + '">' + (tem ? '<i></i>' : '') + '<small>' + (i === 0 ? 'Hoje' : DN[x.getDay()]) + '</small><b>' + x.getDate() + '</b></button>';
    }
    box.innerHTML = html;
    box.querySelectorAll('.ds').forEach(function (b) { b.onclick = function () { dia = b.dataset.d; renderAgenda(); }; });
    var sel = box.querySelector('.on'); if (sel && !box._rolou) { box.scrollLeft = sel.offsetLeft - 20; box._rolou = true; }
    var x2 = dt(dia); $('#dtit').textContent = (dia === hoje ? 'Hoje, ' : DL[x2.getDay()] + ', ') + x2.getDate() + '/' + ('0' + (x2.getMonth() + 1)).slice(-2);
    var l = ags.filter(function (a) { return a.data === dia; });
    $('#lista').innerHTML = l.length ? l.map(function (a, i) {
      var acts = '';
      if (a.status === 'pendente') acts += '<button class="p" data-a="confirmado">Sinal recebido</button>';
      if (a.status === 'confirmado' || a.status === 'pendente') acts += '<button data-a="concluido">Concluir</button><button data-a="faltou">Faltou</button><button data-a="cancelado">Cancelar</button>';
      if (a.status === 'cancelado' || a.status === 'faltou') acts += '<button data-a="confirmado">Reabrir</button>';
      acts += '<a target="_blank" rel="noopener" href="https://wa.me/55' + dig(a.cliente.whatsapp).replace(/^55(?=\d{10,11}$)/, '') + '?text=' + encodeURIComponent('Olá, ' + a.cliente.nome.split(' ')[0] + '! Aqui é do ' + est.nome + '. Seu horário: ' + a.servico + ', ' + DN[dt(a.data).getDay()] + ' ' + a.data.split('-').reverse().slice(0, 2).join('/') + ' às ' + a.hora + '.') + '">WhatsApp</a>';
      return '<div class="ag ' + a.status + '" data-id="' + a.id + '" style="animation-delay:' + i * .05 + 's"><div class="l1"><span class="hora">' + a.hora + '</span><span class="st">' + ST[a.status] + '</span></div><p class="cl">' + esc(a.cliente.nome) + '</p><p class="sv">' + esc(a.servico) + ' · ' + brl(a.preco) + '</p>' +
        (a.status === 'pendente' && a.sinal ? '<p class="pix">Aguardando o comprovante do sinal de ' + brl(a.sinal) + ' no WhatsApp.</p>' : '') + '<div class="acts">' + acts + '</div></div>';
    }).join('') : '<p class="vazio">Nenhum horário marcado neste dia.</p>';
    $('#lista').querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () { var id = b.closest('.ag').dataset.id, s = b.dataset.a;
        if (s === 'cancelado' && !confirm('Cancelar este horário? Ele volta a ficar livre no site.')) return;
        DB.mudarStatus(id, s).then(function () { toast(ST[s]); carregar(); }); };
    });
  }
  $('#novo').onclick = function () {
    abrir('<h3>Novo agendamento</h3><div class="form"><label>Cliente</label><input id="nC" placeholder="Nome"><input id="nW" placeholder="WhatsApp" inputmode="tel"><label>Serviço</label><select id="nS">' +
      servs.map(function (s) { return '<option value="' + s.id + '">' + esc(s.nome) + ' · ' + brl(s.preco) + '</option>'; }).join('') +
      '</select><div class="dois"><div><label>Dia</label><input id="nD" type="date" value="' + dia + '"></div><div><label>Hora</label><input id="nH" type="time" value="10:00" step="900"></div></div>' +
      '<label><input type="checkbox" id="nP" style="display:inline;width:auto;margin:0 8px 0 0">Sinal já recebido</label><button class="bt" id="nOk" style="margin-top:16px">Salvar</button></div>');
    $('#nOk').onclick = function () {
      var s = servs.filter(function (x) { return x.id === $('#nS').value; })[0], n = $('#nC').value.trim();
      if (!n || !$('#nD').value || !$('#nH').value) { toast('Preencha nome, dia e hora'); return; }
      DB.criarAgendamento({ data: $('#nD').value, hora: $('#nH').value, servicoId: s.id, servico: s.nome, preco: s.preco, duracao: s.duracao, sinal: +est.sinal || 0,
        status: $('#nP').checked || !(+est.sinal) ? 'confirmado' : 'pendente', cliente: { nome: n, whatsapp: dig($('#nW').value) } })
        .then(function (a) { dia = a.data; fechar(); toast('Horário salvo'); carregar(); })
        .catch(function () { toast('Já tem cliente nesse horário'); });
    };
  };

  /* ---------- serviços ---------- */
  function renderServicos() {
    $('#servL').innerHTML = servs.map(function (s) {
      return '<button class="si' + (s.ativo ? '' : ' off') + '" data-id="' + s.id + '" style="width:100%;text-align:left"><img src="' + esc(s.foto) + '" alt=""><div><b>' + esc(s.nome) + '</b><small>' + brl(s.preco) + ' · ' + s.duracao + ' min' + (s.ativo ? '' : ' · oculto') + '</small></div><span>›</span></button>';
    }).join('');
    $('#servL').querySelectorAll('.si').forEach(function (b) { b.onclick = function () { editarServico(servs.filter(function (x) { return x.id === b.dataset.id; })[0]); }; });
  }
  function editarServico(s) {
    var novo = !s; s = s || { nome: '', desc: '', preco: 0, duracao: 60, foto: 'img/lash_eye.webp', ativo: true };
    abrir('<h3>' + (novo ? 'Novo serviço' : 'Editar serviço') + '</h3><div class="form"><label>Nome</label><input id="sN" value="' + esc(s.nome) + '"><label>Descrição curta</label><input id="sD" value="' + esc(s.desc) + '">' +
      '<div class="dois"><div><label>Preço (R$)</label><input id="sP" type="number" inputmode="decimal" value="' + s.preco + '"></div><div><label>Duração (min)</label><input id="sM" type="number" inputmode="numeric" step="15" value="' + s.duracao + '"></div></div>' +
      '<label>Foto</label><input id="sF" type="file" accept="image/*"><label><input type="checkbox" id="sA" style="display:inline;width:auto;margin:0 8px 0 0"' + (s.ativo ? ' checked' : '') + '>Mostrar no site</label>' +
      '<button class="bt" id="sOk" style="margin-top:16px">Salvar</button>' + (novo ? '' : '<button class="bt lin" id="sRm">Excluir serviço</button>') + '</div>');
    var foto = s.foto;
    $('#sF').onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () {
      var c = d.createElement('canvas'), L = 480, k = Math.min(1, L / Math.max(im.width, im.height)); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); foto = c.toDataURL('image/jpeg', .78); toast('Foto pronta'); }; im.src = r.result; }; r.readAsDataURL(f); };
    $('#sOk').onclick = function () {
      var n = $('#sN').value.trim(); if (!n) { toast('Dê um nome ao serviço'); return; }
      DB.salvarServico(Object.assign({}, s, { nome: n, desc: $('#sD').value.trim(), preco: Math.max(0, +$('#sP').value || 0), duracao: Math.max(15, +$('#sM').value || 60), foto: foto, ativo: $('#sA').checked }))
        .then(function () { fechar(); toast('Serviço salvo'); carregar(); }).catch(function () { toast('Foto grande demais, tente outra'); });
    };
    if (!novo) $('#sRm').onclick = function () { if (confirm('Excluir ' + s.nome + '?')) DB.removerServico(s.id).then(function () { fechar(); carregar(); }); };
  }
  $('#addS').onclick = function () { editarServico(null); };

  /* ---------- estúdio ---------- */
  function campo(k, rot, tipo, extra) { return '<label>' + rot + '</label><input name="' + k + '" type="' + (tipo || 'text') + '" value="' + esc(est[k]) + '"' + (extra || '') + '>'; }
  function renderEstudio() {
    var hs = est.horarios.map(function (h, i) { return '<div class="hrow"><span>' + DN[i] + '</span><input type="time" name="ha' + i + '" value="' + (h ? h[0] : '09:00') + '"><input type="time" name="hf' + i + '" value="' + (h ? h[1] : '18:00') + '"><input type="checkbox" name="hx' + i + '"' + (h ? ' checked' : '') + ' aria-label="Aberto"></div>'; }).join('');
    $('#fEst').innerHTML = campo('nome', 'Nome do estúdio') + campo('profissional', 'Seu nome') + campo('titulo', 'Título') + '<label>Sobre você</label><textarea name="bio">' + esc(est.bio) + '</textarea>' +
      campo('aviso', 'Faixa de aviso no topo') + campo('whatsapp', 'WhatsApp (com DDD)', 'tel') + campo('instagram', 'Instagram') + campo('endereco', 'Endereço') +
      '<label>Horário de atendimento (marque os dias abertos)</label>' + hs +
      '<div class="dois"><div>' + campo('intervalo', 'Intervalo (min)', 'number', ' step="15"') + '</div><div>' + campo('diasAgenda', 'Dias na agenda', 'number') + '</div></div>' +
      '<div class="dois"><div>' + campo('tolerancia', 'Tolerância (min)', 'number') + '</div><div>' + campo('remarcacao', 'Remarcar até (h)', 'number') + '</div></div>' +
      '<label>Sinal no Pix (R$, 0 = sem sinal)</label><input name="sinal" type="number" value="' + est.sinal + '">' +
      '<label>Tipo da chave Pix</label><select name="tipoChavePix">' + ['telefone', 'cpf', 'cnpj', 'email', 'aleatoria'].map(function (t) { return '<option' + (est.tipoChavePix === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
      campo('chavePix', 'Chave Pix') + campo('titularPix', 'Nome do titular do Pix') + campo('cidadePix', 'Cidade do titular (Pix)') +
      '<label>Pix copia e cola do seu banco (opcional)</label><textarea name="pixCodigo" placeholder="No app do banco: Pix > Receber > QR Code sem valor > Copiar código">' + esc(est.pixCodigo) + '</textarea>' +
      '<label>Foto do QR Code do banco (opcional)</label><input type="file" id="qrF" accept="image/*">' + (est.pixQrImg ? '<img src="' + est.pixQrImg + '" style="width:120px;background:#fff;border-radius:8px;padding:6px"><a href="#" class="lk" id="qrX" style="margin:8px 0">Remover foto do QR</a>' : '') +
      '<button class="bt" type="submit" style="margin-top:18px">Salvar alterações</button><button class="bt lin" type="button" id="sair">Sair</button><a href="#" class="lk" id="rest">Restaurar dados da demonstração</a>';
    $('#qrF').onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var c = d.createElement('canvas'), k = Math.min(1, 600 / Math.max(im.width, im.height)); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); DB.salvarEstudio({ pixQrImg: c.toDataURL('image/jpeg', .85) }).then(function () { toast('QR do banco salvo'); carregar(); }); }; im.src = r.result; }; r.readAsDataURL(f); };
    if ($('#qrX')) $('#qrX').onclick = function (e) { e.preventDefault(); DB.salvarEstudio({ pixQrImg: '' }).then(carregar); };
    $('#sair').onclick = function () { DB.sair().then(function () { location.reload(); }); };
    $('#rest').onclick = function (e) { e.preventDefault(); if (confirm('Apagar tudo e voltar aos dados de exemplo?')) DB.restaurarDemo().then(function () { toast('Demonstração restaurada'); carregar(); }); };
  }
  $('#fEst').onsubmit = function (e) {
    e.preventDefault(); var f = e.target, p = {};
    ['nome', 'profissional', 'titulo', 'bio', 'aviso', 'whatsapp', 'instagram', 'endereco', 'tipoChavePix', 'chavePix', 'titularPix', 'cidadePix', 'pixCodigo'].forEach(function (k) { p[k] = f[k].value.trim(); });
    ['intervalo', 'diasAgenda', 'tolerancia', 'remarcacao', 'sinal'].forEach(function (k) { p[k] = Math.max(0, +f[k].value || 0); });
    p.intervalo = p.intervalo || 30; p.diasAgenda = p.diasAgenda || 14;
    p.horarios = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return f['hx' + i].checked ? [f['ha' + i].value, f['hf' + i].value] : null; });
    if (!p.nome || !p.profissional) { toast('Preencha o nome do estúdio e o seu'); return; }
    DB.salvarEstudio(p).then(function () { toast('Salvo! O site já está atualizado'); carregar(); });
  };

  DB.ouvir(function () { if (DB.usuario()) carregar(); });
  if (DB.usuario()) iniciar();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})(document, window);
