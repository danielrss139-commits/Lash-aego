(function (d, w) {
  'use strict';
  var $ = function (s) { return d.querySelector(s); };
  var est, servs = [], st = { s: null, d: null, h: null };
  var DN = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var brl = function (v) { return 'R$ ' + (+v).toFixed(2).replace('.', ',').replace(',00', ''); };
  var dig = function (t) { return String(t || '').replace(/\D/g, ''); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var hm = function (m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
  function dur(m) { return m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? ('0' + m % 60).slice(-2) : '') : m + 'min'; }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('on'); }, 2600); }
  function dataBR(iso) { var p = iso.split('-'), x = new Date(+p[0], p[1] - 1, +p[2]); return DN[x.getDay()] + ' ' + p[2] + '/' + p[1]; }

  /* ---------- reveal ---------- */
  var io = 'IntersectionObserver' in w ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } });
  }, { threshold: .15, rootMargin: '0px 0px -40px 0px' }) : null;
  function observar(el) { if (io) io.observe(el); else el.classList.add('vis'); }

  function preencher() {
    d.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = est[e.dataset.t] || ''; });
    d.title = est.nome + ' · ' + est.titulo;
    var a = (est.aviso || '').toUpperCase() + ' · ', r = ''; for (var i = 0; i < 8; i++) r += a;
    $('#aviso1').textContent = r; $('#aviso2').textContent = r;
    var wa = 'https://wa.me/' + dig(est.whatsapp); $('#wa').href = wa; $('#wa2').href = wa;
    $('#ig').href = 'https://instagram.com/' + String(est.instagram || '').replace('@', '');
    $('#notasinal').textContent = est.sinal > 0 ? 'Sinal de ' + brl(est.sinal) + ' no Pix pra garantir o horário, descontado no valor final.' : '';
    $('#go').textContent = est.sinal > 0 ? 'Reservar com sinal de ' + brl(est.sinal) + ' no Pix' : 'Reservar horário';
    var pol = [];
    if (est.sinal > 0) pol.push('Sinal de <b>' + brl(est.sinal) + '</b> pelo Pix pra confirmar o horário.');
    pol.push('Tolerância de <b>' + est.tolerancia + ' minutos</b> de atraso.', 'Remarcação grátis com <b>' + est.remarcacao + 'h</b> de antecedência.', 'Venha sem maquiagem nos olhos e sem rímel.');
    $('#polL').innerHTML = pol.map(function (p, i) { return '<li class="rv" style="--d:' + i * .08 + 's">' + p + '</li>'; }).join('');
    d.querySelectorAll('#polL .rv').forEach(observar);
  }

  function renderServicos() {
    $('#svc').innerHTML = servs.filter(function (s) { return s.ativo; }).map(function (s, i) {
      return '<button class="sv" data-id="' + s.id + '" style="transition-delay:' + (i % 2) * .08 + 's"><div class="fi"><img src="' + esc(s.foto || 'img/lash_eye.webp') + '" alt="" loading="lazy"></div><b>' + esc(s.nome) + '</b><small>' + esc(s.desc) + '</small><span>' + brl(s.preco) + '<em>' + dur(s.duracao) + '</em></span></button>';
    }).join('');
    d.querySelectorAll('.sv').forEach(function (b) {
      observar(b);
      b.onclick = function () { d.querySelectorAll('.sv').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); st.s = b.dataset.id; st.h = null; renderHoras(); upd(); };
    });
  }
  function renderDias() {
    var box = $('#dias'), hoje = new Date(); box.innerHTML = '';
    for (var i = 0, c = 0; c < (est.diasAgenda || 14) && i < 60; i++) {
      var x = new Date(hoje); x.setDate(hoje.getDate() + i);
      if (!est.horarios[x.getDay()]) continue; c++;
      var b = d.createElement('button'); b.className = 'dia'; b.dataset.d = DB.iso(x);
      b.innerHTML = '<small>' + (i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : DN[x.getDay()]) + '</small><b>' + x.getDate() + '</b>';
      b.onclick = function () { box.querySelectorAll('.dia').forEach(function (y) { y.classList.remove('on'); }); this.classList.add('on'); st.d = this.dataset.d; st.h = null; renderHoras(); upd(); };
      box.appendChild(b);
    }
  }
  function renderHoras() {
    var box = $('#horas');
    if (!st.s || !st.d) { box.innerHTML = '<p class="vaz">Escolha o serviço e o dia.</p>'; return; }
    var s = servs.filter(function (x) { return x.id === st.s; })[0], p = st.d.split('-'), dt = new Date(+p[0], p[1] - 1, +p[2]), hr = est.horarios[dt.getDay()];
    DB.ocupados(st.d).then(function (oc) {
      var ini = DB.min(hr[0]), fim = DB.min(hr[1]), agora = new Date(), lista = [];
      var limite = st.d === DB.iso(agora) ? agora.getHours() * 60 + agora.getMinutes() + 60 : -1;
      for (var m = ini; m + s.duracao <= fim; m += (est.intervalo || 30)) {
        if (m < limite) continue;
        if (oc.some(function (o) { return m < o.fim && o.ini < m + s.duracao; })) continue;
        lista.push(hm(m));
      }
      box.innerHTML = lista.length ? lista.map(function (h, i) { return '<button class="hr" style="animation-delay:' + i * .03 + 's">' + h + '</button>'; }).join('') : '<p class="vaz">Sem horários livres nesse dia. Tente outro.</p>';
      box.querySelectorAll('.hr').forEach(function (b) { b.onclick = function () { box.querySelectorAll('.hr').forEach(function (y) { y.classList.remove('on'); }); b.classList.add('on'); st.h = b.textContent; upd(); }; });
    });
  }
  function upd() {
    var s = servs.filter(function (x) { return x.id === st.s; })[0];
    var ok = s && st.d && st.h; $('#go').disabled = !ok;
    $('#res').textContent = ok ? s.nome + ' · ' + dataBR(st.d) + ' às ' + st.h + ' · ' + brl(s.preco) : 'Escolha o serviço, o dia e o horário';
  }

  /* ---------- Pix (BR Code estático) ---------- */
  function semAc(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase(); }
  function emv(id, v) { v = String(v); return id + (v.length < 10 ? '0' : '') + v.length + v; }
  function crc16(t) { var c = 0xFFFF; for (var i = 0; i < t.length; i++) { c ^= t.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; c &= 0xFFFF; } return ('000' + c.toString(16).toUpperCase()).slice(-4); }
  function chave() { var k = String(est.chavePix || '').trim(), t = est.tipoChavePix; if (t === 'telefone') { var n = dig(k); if (n.length <= 11) n = '55' + n; return '+' + n; } if (t === 'cpf' || t === 'cnpj') return dig(k); return k; }
  // QR estático sem valor, igual ao "Receber com QR Code" dos bancos. Se a loja colar o copia e cola do banco, usa o do banco.
  function pixCodigo() {
    if (String(est.pixCodigo || '').trim().indexOf('000201') === 0) return est.pixCodigo.trim();
    var c = emv('00', '01') + emv('26', emv('00', 'br.gov.bcb.pix') + emv('01', chave())) + emv('52', '0000') + emv('53', '986') + emv('58', 'BR') +
      emv('59', semAc(est.titularPix || est.nome).slice(0, 25)) + emv('60', semAc(est.cidadePix || 'SALVADOR').slice(0, 15)) + emv('62', emv('05', '***')) + '6304';
    return c + crc16(c);
  }
  function qrSvg(t) { try { var q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { return ''; } }

  function abrir(html) { $('#mc').innerHTML = html; $('#modal').classList.add('on'); $('#modal').setAttribute('aria-hidden', 'false'); d.body.style.overflow = 'hidden'; }
  function fechar() { $('#modal').classList.remove('on'); $('#modal').setAttribute('aria-hidden', 'true'); d.body.style.overflow = ''; }
  $('#fx').onclick = fechar; $('#modal').onclick = function (e) { if (e.target.id === 'modal') fechar(); };
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });

  function msgWa(a, pago) {
    return 'https://wa.me/' + dig(est.whatsapp) + '?text=' + encodeURIComponent('Olá! Agendei pelo site:\n' + a.servico + '\n' + dataBR(a.data) + ' às ' + a.hora + '\nNome: ' + a.cliente.nome +
      (a.sinal ? '\n' + (pago ? 'Fiz o Pix do sinal de ' + brl(a.sinal) + ', segue o comprovante.' : 'Vou fazer o Pix do sinal de ' + brl(a.sinal) + '.') : ''));
  }
  $('#go').onclick = function () {
    var nm = $('#nm'), wp = $('#wp'), ok = true;
    [nm, wp].forEach(function (e) { e.classList.remove('err'); });
    if (nm.value.trim().length < 2) { nm.classList.add('err'); ok = false; }
    if (dig(wp.value).length < 10) { wp.classList.add('err'); ok = false; }
    if (!ok) { toast('Preencha seu nome e WhatsApp'); return; }
    var s = servs.filter(function (x) { return x.id === st.s; })[0], btn = this; btn.disabled = true;
    DB.criarAgendamento({ data: st.d, hora: st.h, servicoId: s.id, servico: s.nome, preco: s.preco, duracao: s.duracao, sinal: +est.sinal || 0, cliente: { nome: nm.value.trim(), whatsapp: dig(wp.value) } })
      .then(function (a) {
        var info = '<div class="kv"><span>Serviço</span><b>' + esc(a.servico) + '</b></div><div class="kv"><span>Quando</span><b>' + dataBR(a.data) + ' às ' + a.hora + '</b></div><div class="kv"><span>Valor</span><b>' + brl(a.preco) + '</b></div>';
        if (a.sinal > 0) {
          var cod = pixCodigo(), img = est.pixQrImg ? '<img src="' + est.pixQrImg + '" alt="QR Code Pix">' : qrSvg(cod);
          abrir('<h3>Falta só o sinal</h3><p class="sub">Faça um Pix de <b>' + brl(a.sinal) + '</b> pra garantir o seu horário. O valor é descontado no dia.</p>' + info +
            '<div class="qr">' + img + '</div>' +
            '<p class="pxk"><span>Chave Pix</span><b>' + esc(est.chavePix) + '</b><small>' + esc(est.titularPix || est.nome) + '</small></p>' +
            '<div class="cc"><button id="cpk" class="cta sec" style="margin:0">Copiar chave</button><button id="cpc" class="cta sec" style="margin:0">Copiar Pix copia e cola</button></div>' +
            '<ol class="pss"><li>Copie a chave ou o código, ou leia o QR Code no app do seu banco.</li><li>Pague <b>' + brl(a.sinal) + '</b> e salve o comprovante.</li><li>Envie o comprovante no WhatsApp do estúdio. Pronto!</li></ol>' +
            '<a class="cta" id="env" style="margin-top:14px" href="' + msgWa(a, true) + '" target="_blank" rel="noopener">Enviar comprovante no WhatsApp</a>');
          function copiar(t, ok) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast(ok); }).catch(function () { var i = d.createElement('textarea'); i.value = t; d.body.appendChild(i); i.select(); d.execCommand('copy'); i.remove(); toast(ok); }); }
          $('#cpk').onclick = function () { copiar(est.chavePix, 'Chave Pix copiada'); };
          $('#cpc').onclick = function () { copiar(cod, 'Pix copia e cola copiado'); };
          $('#env').addEventListener('click', function () { setTimeout(function () { concluido(a, true); }, 400); });
        } else concluido(a, false);
        st.h = null; renderHoras(); upd(); btn.disabled = false;
      }).catch(function () { toast('Esse horário acabou de ser preenchido. Escolha outro.'); st.h = null; renderHoras(); upd(); btn.disabled = false; });
  };
  function concluido(a, pago) {
    abrir('<div class="ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h3>Horário reservado!</h3><p class="sub">' + (pago ? 'Assim que a ' + esc(est.profissional.split(' ')[0]) + ' conferir o comprovante, o seu horário fica confirmado.' : 'Te esperamos!') + '</p>' +
      '<div class="kv"><span>Serviço</span><b>' + esc(a.servico) + '</b></div><div class="kv"><span>Quando</span><b>' + dataBR(a.data) + ' às ' + a.hora + '</b></div>' +
      (pago ? '' : '<a class="cta" style="margin-top:18px" href="' + msgWa(a, false) + '" target="_blank" rel="noopener">Avisar no WhatsApp</a>') + '<button class="cta sec" id="fc" style="margin-top:14px">Fechar</button>');
    $('#fc').onclick = fechar;
  }

  /* ---------- depoimentos ---------- */
  var DEP = [['Amei demais! Os fios ficaram super naturais e duraram muito.', 'Juliana R.'], ['Atendimento impecável e o ambiente é lindo. Já marquei a manutenção.', 'Patrícia M.'], ['Agendei pelo site em 1 minuto, sem ficar esperando resposta.', 'Larissa S.']];
  function depo() {
    $('#dep').innerHTML = DEP.map(function (x, i) { return '<div class="dq' + (i ? '' : ' on') + '"><p>“' + x[0] + '”</p><small>★★★★★ · ' + x[1].toUpperCase() + '</small></div>'; }).join('');
    $('#pts').innerHTML = DEP.map(function (x, i) { return '<button aria-label="Depoimento ' + (i + 1) + '"' + (i ? '' : ' class="on"') + '></button>'; }).join('');
    var at = 0, qs = d.querySelectorAll('.dq'), ps = d.querySelectorAll('#pts button'), t;
    function ir(n) { qs[at].classList.remove('on'); ps[at].classList.remove('on'); at = (n + qs.length) % qs.length; qs[at].classList.add('on'); ps[at].classList.add('on'); }
    function loop() { clearInterval(t); t = setInterval(function () { ir(at + 1); }, 5000); }
    ps.forEach(function (p, i) { p.onclick = function () { ir(i); loop(); }; });
    var x0 = null; $('#dep').addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    $('#dep').addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { ir(at + (dx < 0 ? 1 : -1)); loop(); } x0 = null; });
    loop();
  }

  /* ---------- topo ao rolar ---------- */
  var topo = $('#topo'), hero = d.querySelector('.hero');
  w.addEventListener('scroll', function () { topo.classList.toggle('on', w.scrollY > hero.offsetHeight * .7); }, { passive: true });

  function carregar() {
    return Promise.all([DB.estudio(), DB.servicos()]).then(function (r) { est = r[0]; servs = r[1]; preencher(); renderServicos(); renderDias(); renderHoras(); upd(); });
  }
  carregar().then(function () { d.querySelectorAll('.rv').forEach(observar); depo(); });
  DB.ouvir(function () { var s = st.s, dd = st.d; carregar().then(function () {
    if (s) { var b = d.querySelector('.sv[data-id="' + s + '"]'); if (b) { b.classList.add('on', 'vis'); } else st.s = null; }
    if (dd) { var c = d.querySelector('.dia[data-d="' + dd + '"]'); if (c) c.classList.add('on'); else st.d = null; }
    d.querySelectorAll('.sv').forEach(function (b) { b.classList.add('vis'); }); renderHoras(); upd(); }); });
})(document, window);
