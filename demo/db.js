/* =====================================================================
   Lash AEGO — camada de dados única (site da cliente e painel).
   Modo DEMO: tudo fica no localStorage deste aparelho.
   Todas as funções devolvem Promise; pra usar Firebase depois,
   reescreva só este arquivo mantendo os mesmos nomes.

   DB.estudio() / DB.salvarEstudio(parcial)
   DB.servicos() / DB.salvarServico(s) / DB.removerServico(id)
   DB.agendamentos() / DB.criarAgendamento(d) / DB.mudarStatus(id, st)
   DB.ocupados(dataISO) -> [{ini,fim}] em minutos
   DB.ouvir(cb)  -> atualiza quando outra aba muda os dados
   DB.entrar(email, senha) / DB.sair() / DB.usuario()
   DB.restaurarDemo()
   Status: pendente (aguardando sinal) -> confirmado -> concluido | cancelado | faltou
   ===================================================================== */
(function (w) {
  'use strict';
  var VERSAO = 3, LS = w.localStorage;
  var K = { v: 'la_versao', est: 'la_estudio', serv: 'la_servicos', ag: 'la_agenda', seq: 'la_seq', ses: 'la_sessao' };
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
    { id: 's1', nome: 'Fio a fio', desc: 'Natural e leve, pro dia a dia', preco: 120, duracao: 120, foto: 'img/lash_eye.webp', ativo: true },
    { id: 's2', nome: 'Volume brasileiro', desc: 'Mais cheio, com fios em Y', preco: 140, duracao: 120, foto: 'img/lash_closed.webp', ativo: true },
    { id: 's3', nome: 'Volume russo', desc: 'Marcante e volumoso', preco: 170, duracao: 150, foto: 'img/lash_noir.webp', ativo: true },
    { id: 's4', nome: 'Efeito molhado', desc: 'Fios marcados, efeito rímel', preco: 150, duracao: 120, foto: 'img/lash_eye.webp', ativo: true },
    { id: 's5', nome: 'Manutenção', desc: 'Até 21 dias depois da aplicação', preco: 80, duracao: 90, foto: 'img/lash_closed.webp', ativo: true },
    { id: 's6', nome: 'Remoção', desc: 'Retirada segura dos fios', preco: 30, duracao: 30, foto: 'img/lash_noir.webp', ativo: true }
  ];
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function exemplos() {
    var hoje = new Date(), am = new Date(); am.setDate(hoje.getDate() + 1);
    var n = ['Juliana Rocha', 'Patrícia Melo', 'Larissa Souza', 'Bianca Lima'];
    return [
      { d: hoje, h: '09:00', s: 's2', st: 'concluido' }, { d: hoje, h: '13:30', s: 's5', st: 'confirmado' },
      { d: hoje, h: '16:00', s: 's3', st: 'pendente' }, { d: am, h: '10:00', s: 's1', st: 'confirmado' }
    ].map(function (x, i) {
      var s = SERVICOS.filter(function (y) { return y.id === x.s; })[0];
      return { id: uid() + i, numero: i + 1, data: iso(x.d), hora: x.h, servicoId: s.id, servico: s.nome, preco: s.preco, duracao: s.duracao,
        cliente: { nome: n[i], whatsapp: '719990000' + (10 + i) }, status: x.st, sinal: 30, criadoEm: Date.now() - 86400000 };
    });
  }
  function semear(forcar) {
    if (!forcar && ler(K.v, 0) === VERSAO) return;
    gravar(K.est, ESTUDIO); gravar(K.serv, SERVICOS); var ex = exemplos(); gravar(K.ag, ex); gravar(K.seq, ex.length); gravar(K.v, VERSAO);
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
    mudarStatus: function (id, st) { var l = ler(K.ag, []), r; l.forEach(function (a) { if (a.id === id) { a.status = st; r = a; } }); gravar(K.ag, l); return P(r); },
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
