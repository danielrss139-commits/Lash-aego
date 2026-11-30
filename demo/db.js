/* =====================================================================
   Lash AEGO — camada de dados única (site da cliente e painel).
   Modo DEMO: tudo fica no localStorage deste aparelho.
   Todas as funções devolvem Promise; pra usar Firebase depois,
   reescreva só este arquivo mantendo os mesmos nomes.

   DB.estudio() / DB.salvarEstudio(parcial)
   DB.servicos() / DB.salvarServico(s) / DB.removerServico(id)
   DB.agendamentos() / DB.criarAgendamento(d) / DB.mudarStatus(id, st)
   DB.despesas() / DB.salvarDespesa(d) / DB.removerDespesa(id)
   DB.ocupados(dataISO) -> [{ini,fim}] em minutos
   DB.ouvir(cb)  -> atualiza quando outra aba muda os dados
   DB.entrar(email, senha) / DB.sair() / DB.usuario()
   DB.restaurarDemo()
   Status: pendente (aguardando sinal) -> confirmado -> concluido | cancelado | faltou
   ===================================================================== */
(function (w) {
  'use strict';
  var VERSAO = 5, LS = w.localStorage;
  var K = { v: 'la_versao', est: 'la_estudio', serv: 'la_servicos', ag: 'la_agenda', seq: 'la_seq', ses: 'la_sessao', desp: 'la_despesas' };
  function ler(k, p) { try { var v = LS.getItem(k); return v ? JSON.parse(v) : p; } catch (e) { return p; } }
  function gravar(k, v) { LS.setItem(k, JSON.stringify(v)); }
  function P(v) { return Promise.resolve(JSON.parse(JSON.stringify(v))); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  var ESTUDIO = {
    nome: 'Atelier Bella', profissional: 'Camila Santos', titulo: 'Lash Designer',
    bio: 'Há 6 anos criando olhares naturais e marcantes. Cada aplicação é feita fio a fio, no seu tempo e do jeito que combina com você.',
    aviso: 'Agenda aberta para dezembro',
    whatsapp: '5571983901535', instagram: 'atelierbella.lash', endereco: 'Rua Exemplo, 123 — Sala 2',
    sinal: 30, chavePix: 'danielrss139@gmail.com', tipoChavePix: 'email', titularPix: 'Atelier Bella', cidadePix: 'SALVADOR',
    pixCodigo: '', pixQrImg: '',  // copia e cola e/ou foto do QR gerados no app do banco da loja (opcional)
    tolerancia: 15, remarcacao: 24,
    // 0=Dom ... 6=Sáb ; null = fechado
    horarios: [null, ['09:00', '19:00'], ['09:00', '19:00'], ['09:00', '19:00'], ['09:00', '19:00'], ['09:00', '19:00'], ['08:00', '14:00']],
    intervalo: 30, diasAgenda: 14
  };
  var SERVICOS = [
    { id: 's1', nome: 'Fio a fio', desc: 'Natural e leve, pro dia a dia', preco: 120, duracao: 120, foto: 'img/sv1_fioafio.webp', ativo: true },
    { id: 's2', nome: 'Volume brasileiro', desc: 'Mais cheio, com fios em Y', preco: 140, duracao: 120, foto: 'img/sv2_volbr.webp', ativo: true },
    { id: 's3', nome: 'Volume russo', desc: 'Marcante e volumoso', preco: 170, duracao: 150, foto: 'img/sv3_volru.webp', ativo: true },
    { id: 's4', nome: 'Efeito molhado', desc: 'Fios marcados, efeito rímel', preco: 150, duracao: 120, foto: 'img/sv4_molhado.webp', ativo: true },
    { id: 's5', nome: 'Manutenção', desc: 'Até 21 dias depois da aplicação', preco: 80, duracao: 90, foto: 'img/sv5_manut.webp', ativo: true },
    { id: 's6', nome: 'Remoção', desc: 'Retirada segura dos fios', preco: 30, duracao: 30, foto: 'img/sv6_remocao.webp', ativo: true }
  ];
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  // Dados de exemplo: ~40 dias de movimento pra agenda, agendamentos e financeiro ficarem cheios.
  function exemplos() {
    var r = 7; function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    var nomes = ['Juliana Rocha', 'Patrícia Melo', 'Larissa Souza', 'Bianca Lima', 'Amanda Costa', 'Fernanda Alves', 'Carol Nunes', 'Gabriela Reis', 'Tainá Oliveira', 'Mariana Dias', 'Jéssica Ramos', 'Débora Freitas', 'Vitória Matos', 'Raíssa Pinto'];
    var pesos = ['s1', 's1', 's2', 's2', 's2', 's3', 's4', 's5', 's5', 's5', 's6'], hrs = ['09:00', '10:30', '13:30', '16:00', '17:30'], pg = ['pix', 'pix', 'pix', 'dinheiro', 'cartao'];
    var out = [], hoje = new Date(); hoje.setHours(12, 0, 0, 0);
    for (var o = -65; o <= 12; o++) {
      var d = new Date(hoje); d.setDate(hoje.getDate() + o); var h = ESTUDIO.horarios[d.getDay()]; if (!h) continue;
      var lista;
      if (o === 0) lista = [['09:00', 's2', 'concluido'], ['13:30', 's5', 'confirmado'], ['16:00', 's3', 'pendente']];
      else { var n = 1 + Math.floor(rnd() * 3), usados = {}; lista = [];
        for (var k = 0; k < n; k++) { var hh = hrs[Math.floor(rnd() * (d.getDay() === 6 ? 3 : 5))]; if (usados[hh]) continue; usados[hh] = 1;
          var st = o < 0 ? (rnd() < .08 ? 'faltou' : rnd() < .06 ? 'cancelado' : 'concluido') : (o < 4 && rnd() < .3 ? 'pendente' : 'confirmado');
          lista.push([hh, pesos[Math.floor(rnd() * pesos.length)], st]); } }
      lista.forEach(function (x) {
        var sv = SERVICOS.filter(function (y) { return y.id === x[1]; })[0];
        out.push({ data: iso(d), hora: x[0], servicoId: sv.id, servico: sv.nome, preco: sv.preco, duracao: sv.duracao, sinal: sv.preco >= 60 ? 30 : 0,
          cliente: { nome: nomes[Math.floor(rnd() * nomes.length)], whatsapp: '7199' + (1000000 + Math.floor(rnd() * 8999999)) }, status: x[2],
          pagamento: x[2] === 'concluido' ? pg[Math.floor(rnd() * pg.length)] : '', criadoEm: d.getTime() - 3 * 86400000 });
      });
    }
    out.sort(function (a, b) { return (a.data + a.hora).localeCompare(b.data + b.hora); });
    return out.map(function (a, i) { a.id = 'a' + i; a.numero = i + 1; return a; });
  }
  function despesasEx() {
    var m = iso(new Date()).slice(0, 8), a = new Date(); a.setMonth(a.getMonth() - 1); var p = iso(a).slice(0, 8);
    return [['Aluguel da sala', 450, m + '05', 'fixo'], ['Fios e cola', 180, m + '08', 'material'], ['Descartáveis', 60, m + '15', 'material'], ['Internet', 100, m + '10', 'fixo'],
      ['Aluguel da sala', 450, p + '05', 'fixo'], ['Fios, cola e pinças', 260, p + '12', 'material'], ['Internet', 100, p + '10', 'fixo']]
      .map(function (x, i) { return { id: 'd' + i, desc: x[0], valor: x[1], data: x[2], cat: x[3] }; });
  }
  function semear(forcar) {
    if (!forcar && ler(K.v, 0) === VERSAO) return;
    gravar(K.est, ESTUDIO); gravar(K.serv, SERVICOS); var ex = exemplos(); gravar(K.ag, ex); gravar(K.seq, ex.length); gravar(K.desp, despesasEx()); gravar(K.v, VERSAO);
  }
  semear();
  function min(h) { var p = h.split(':'); return +p[0] * 60 + +p[1]; }

  var DB = {
    iso: iso, min: min,
    estudio: function () { return P(ler(K.est, ESTUDIO)); },
    salvarEstudio: function (p) { var e = Object.assign(ler(K.est, ESTUDIO), p); gravar(K.est, e); return P(e); },
    servicos: function () { return P(ler(K.serv, SERVICOS)); },
    salvarServico: function (s) { var l = ler(K.serv, []); if (!s.id) { s.id = uid(); l.push(s); } else l = l.map(function (x) { return x.id === s.id ? Object.assign(x, s) : x; }); gravar(K.serv, l); return P(s); },
    removerServico: function (id) { gravar(K.serv, ler(K.serv, []).filter(function (x) { return x.id !== id; })); return P(true); },
    agendamentos: function () { return P(ler(K.ag, []).sort(function (a, b) { return (a.data + a.hora).localeCompare(b.data + b.hora); })); },
    ocupados: function (data) {
      return P(ler(K.ag, []).filter(function (a) { return a.data === data && a.status !== 'cancelado'; })
        .map(function (a) { return { ini: min(a.hora), fim: min(a.hora) + (a.duracao || 60) }; }));
    },
    criarAgendamento: function (d) {
      var l = ler(K.ag, []), choque = l.some(function (a) {
        return a.data === d.data && a.status !== 'cancelado' && min(d.hora) < min(a.hora) + a.duracao && min(a.hora) < min(d.hora) + d.duracao; });
      if (choque) return Promise.reject(new Error('ocupado'));
      var seq = ler(K.seq, 0) + 1; gravar(K.seq, seq);
      var a = Object.assign({ id: uid(), numero: seq, status: 'pendente', criadoEm: Date.now() }, d); l.push(a); gravar(K.ag, l); return P(a);
    },
    agendamento: function (id) { return P(ler(K.ag, []).filter(function (a) { return a.id === id; })[0] || null); },
    mudarStatus: function (id, st, extra) { var l = ler(K.ag, []), r; l.forEach(function (a) { if (a.id === id) { a.status = st; Object.assign(a, extra || {}); r = a; } }); gravar(K.ag, l); return P(r); },
    despesas: function () { return P(ler(K.desp, []).sort(function (a, b) { return b.data.localeCompare(a.data); })); },
    salvarDespesa: function (x) { var l = ler(K.desp, []); x.id = x.id || uid(); l.push(x); gravar(K.desp, l); return P(x); },
    removerDespesa: function (id) { gravar(K.desp, ler(K.desp, []).filter(function (x) { return x.id !== id; })); return P(true); },
    informarSinal: function (id) { var l = ler(K.ag, []), r; l.forEach(function (a) { if (a.id === id) { a.sinalInformado = Date.now(); r = a; } }); gravar(K.ag, l); return P(r); },
    ouvir: function (cb) { function f(e) { if (!e.key || e.key.indexOf('la_') === 0) cb(); } w.addEventListener('storage', f); return function () { w.removeEventListener('storage', f); }; },
    entrar: function (email, senha) {
      if (String(email).trim().toLowerCase() === 'demo@lash.app' && senha === 'demo1234') { var u = { email: 'demo@lash.app' }; gravar(K.ses, u); return P(u); }
      return Promise.reject(new Error('login'));
    },
    sair: function () { LS.removeItem(K.ses); return P(true); },
    usuario: function () { return ler(K.ses, null); },
    restaurarDemo: function () { semear(true); return P(true); }
  };
  w.DB = DB;
})(window);
