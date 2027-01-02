/* NVPrint3d Personalizados — seção "Chaveiro com nome" (v15).
   Implementação 100% própria (comportamento/fluxo inspirados na tela de
   referência que o Marco mandou em print; nenhum código/asset/ícone de
   terceiro — ícones desenhados aqui em canvas, cores nossas).
   Geometria: base = contorno do nome+ícone com offset + olhal reforçado;
   nome embutido 1,0 mm, total 3,0 mm; arquivo VIRADO (nome encostado na
   mesa, Z=0 na face do nome — por isso as máscaras saem espelhadas em X:
   ao virar a peça pronta, o nome lê certo e o olhal fica à esquerda).
   Motor todo no navegador, sem servidor e sem login. */
(function () {
  'use strict';
  var RES = 0.2;              /* grade da máscara (mm) */
  var NOME_Z = 1.0;           /* profundidade do nome embutido */
  var TOTAL_Z = 3.0;          /* espessura total */
  var FURO_R = 1.5;           /* furo do olhal: Ø3 mm */
  var PAREDE_MIN = 1.8;       /* parede mínima do olhal (padrão Marco) */
  var TRACO_MIN = 1.5;
  var CAMADA = 0.2;

  var FONTES = [
    { id: 'cursiva', nome: 'Cursiva (Pacifico)', familia: "'NV Cursiva', cursive" },
    { id: 'forte', nome: 'Forte', familia: "'NV Forte', Arial, sans-serif" },
    { id: 'moderna', nome: 'Moderna', familia: "'NV Moderna', Arial, sans-serif" },
    { id: 'larga', nome: 'Larga', familia: "'NV Larga', Arial, sans-serif" },
    { id: 'classica', nome: 'Clássica', familia: "'NV Classica', Georgia, serif" },
    { id: 'estreita', nome: 'Estreita', familia: "'NV Estreita', Arial, sans-serif" }
  ];
  var MATERIAIS = {
    'PLA': { dens: 1.24, kg: 100, temp: 220, mesa: 65 },
    'PETG': { dens: 1.27, kg: 80, temp: 255, mesa: 80 },
    'Silk': { dens: 1.24, kg: 120, temp: 220, mesa: 65 }
  };

  /* ---------- ícones próprios (silhueta em caixa [-1,1], furos com
     destination-out; desenhados por nós, sem asset de terceiro) ---------- */
  function circulo(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function elipse(ctx, x, y, rx, ry, rot) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); ctx.fill();
  }
  function poli(ctx, pts) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.closePath(); ctx.fill();
  }
  function retArred(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath(); ctx.fill();
  }
  function furo(ctx, fn) {
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; fn(); ctx.restore();
  }
  function estrelaPts(n, rFora, rDentro, rot) {
    var pts = [];
    for (var i = 0; i < n * 2; i++) {
      var r = i % 2 === 0 ? rFora : rDentro, a = (rot || -Math.PI / 2) + i * Math.PI / n;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  }
  var ICONES = [
    { id: 'estrela', nome: 'Estrela', d: function (c) { poli(c, estrelaPts(5, 0.95, 0.42)); } },
    { id: 'coracao', nome: 'Coração', d: function (c) {
      c.beginPath(); c.moveTo(0, 0.85);
      c.bezierCurveTo(-1.15, 0.05, -0.72, -0.85, 0, -0.32);
      c.bezierCurveTo(0.72, -0.85, 1.15, 0.05, 0, 0.85); c.closePath(); c.fill(); } },
    { id: 'bola', nome: 'Bola', d: function (c) {
      circulo(c, 0, 0, 0.92);
      furo(c, function () { poli(c, estrelaPts(5, 0.34, 0.34)); });
      furo(c, function () { for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / 5;
        circulo(c, Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.13); } }); } },
    { id: 'coroa', nome: 'Coroa', d: function (c) {
      poli(c, [[-0.9, 0.65], [-0.95, -0.55], [-0.42, -0.05], [0, -0.8], [0.42, -0.05], [0.95, -0.55], [0.9, 0.65]]);
      retArred(c, -0.9, 0.68, 1.8, 0.24, 0.1);
      circulo(c, -0.95, -0.68, 0.14); circulo(c, 0, -0.92, 0.14); circulo(c, 0.95, -0.68, 0.14); } },
    { id: 'raio', nome: 'Raio', d: function (c) {
      poli(c, [[0.25, -0.95], [-0.55, 0.18], [-0.02, 0.18], [-0.28, 0.95], [0.58, -0.2], [0.05, -0.2]]); } },
    { id: 'nota', nome: 'Nota musical', d: function (c) {
      elipse(c, -0.38, 0.62, 0.42, 0.3, -0.35); retArred(c, 0.0, -0.85, 0.17, 1.45, 0.06);
      c.beginPath(); c.moveTo(0.0, -0.85);
      c.bezierCurveTo(0.65, -0.75, 0.8, -0.3, 0.72, 0.12);
      c.bezierCurveTo(0.55, -0.28, 0.3, -0.42, 0.0, -0.45); c.closePath(); c.fill(); } },
    { id: 'controle', nome: 'Controle', d: function (c) {
      retArred(c, -0.95, -0.42, 1.9, 0.95, 0.42);
      furo(c, function () { retArred(c, -0.72, -0.08, 0.52, 0.17, 0.05);
        retArred(c, -0.545, -0.255, 0.17, 0.52, 0.05);
        circulo(c, 0.42, -0.16, 0.11); circulo(c, 0.66, 0.08, 0.11); }); } },
    { id: 'pata', nome: 'Pata', d: function (c) {
      elipse(c, 0, 0.38, 0.52, 0.42);
      elipse(c, -0.68, -0.18, 0.2, 0.27, -0.4); elipse(c, -0.25, -0.48, 0.21, 0.29, -0.12);
      elipse(c, 0.25, -0.48, 0.21, 0.29, 0.12); elipse(c, 0.68, -0.18, 0.2, 0.27, 0.4); } },
    { id: 'flor', nome: 'Flor', d: function (c) {
      for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3;
        elipse(c, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.34, 0.34); }
      furo(c, function () { circulo(c, 0, 0, 0.24); }); } },
    { id: 'borboleta', nome: 'Borboleta', d: function (c) {
      elipse(c, -0.52, -0.38, 0.48, 0.34, -0.6); elipse(c, 0.52, -0.38, 0.48, 0.34, 0.6);
      elipse(c, -0.46, 0.42, 0.4, 0.3, 0.55); elipse(c, 0.46, 0.42, 0.4, 0.3, -0.55);
      elipse(c, 0, 0.05, 0.13, 0.62); circulo(c, 0, -0.68, 0.16); } },
    { id: 'lua', nome: 'Lua', d: function (c) {
      circulo(c, -0.1, 0, 0.88);
      furo(c, function () { circulo(c, 0.38, -0.28, 0.74); }); } },
    { id: 'sol', nome: 'Sol', d: function (c) {
      circulo(c, 0, 0, 0.52);
      for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4;
        poli(c, [[Math.cos(a - 0.16) * 0.62, Math.sin(a - 0.16) * 0.62],
                 [Math.cos(a) * 0.98, Math.sin(a) * 0.98],
                 [Math.cos(a + 0.16) * 0.62, Math.sin(a + 0.16) * 0.62]]); } } },
    { id: 'foguete', nome: 'Foguete', d: function (c) {
      c.beginPath(); c.moveTo(0, -0.98);
      c.bezierCurveTo(0.5, -0.45, 0.52, 0.25, 0.4, 0.62);
      c.lineTo(-0.4, 0.62); c.bezierCurveTo(-0.52, 0.25, -0.5, -0.45, 0, -0.98);
      c.closePath(); c.fill();
      poli(c, [[-0.4, 0.3], [-0.85, 0.85], [-0.38, 0.78]]);
      poli(c, [[0.4, 0.3], [0.85, 0.85], [0.38, 0.78]]);
      poli(c, [[-0.18, 0.68], [0, 0.98], [0.18, 0.68]]);
      furo(c, function () { circulo(c, 0, -0.18, 0.2); }); } },
    { id: 'peixe', nome: 'Peixe', d: function (c) {
      elipse(c, -0.12, 0, 0.68, 0.42);
      poli(c, [[0.42, 0], [0.95, -0.5], [0.95, 0.5]]);
      furo(c, function () { circulo(c, -0.52, -0.1, 0.1); }); } },
    { id: 'gato', nome: 'Gato', d: function (c) {
      poli(c, [[-0.72, -0.25], [-0.78, -0.92], [-0.28, -0.62]]);
      poli(c, [[0.72, -0.25], [0.78, -0.92], [0.28, -0.62]]);
      elipse(c, 0, 0.12, 0.78, 0.72);
      furo(c, function () { elipse(c, -0.3, 0.02, 0.09, 0.14); elipse(c, 0.3, 0.02, 0.09, 0.14);
        poli(c, [[-0.09, 0.34], [0.09, 0.34], [0, 0.48]]); }); } },
    { id: 'ancora', nome: 'Âncora', d: function (c) {
      c.lineWidth = 0.2; c.lineCap = 'round';
      c.beginPath(); c.arc(0, -0.68, 0.24, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(0, -0.44); c.lineTo(0, 0.72); c.stroke();
      c.beginPath(); c.moveTo(-0.42, -0.18); c.lineTo(0.42, -0.18); c.stroke();
      c.beginPath(); c.arc(0, 0.08, 0.68, Math.PI * 0.12, Math.PI * 0.88); c.stroke();
      poli(c, [[-0.68, 0.3], [-0.92, 0.02], [-0.44, 0.05]]);
      poli(c, [[0.68, 0.3], [0.92, 0.02], [0.44, 0.05]]); } },
    { id: 'aviao', nome: 'Avião', d: function (c) {
      poli(c, [[0.95, 0.1], [0.25, -0.08], [0.05, -0.72], [-0.18, -0.72], [-0.12, -0.1],
               [-0.62, -0.05], [-0.85, -0.42], [-1.0, -0.4], [-0.82, 0.12], [-0.95, 0.55],
               [-0.78, 0.58], [-0.55, 0.3], [0.1, 0.32], [0.55, 0.3]]); } },
    { id: 'carro', nome: 'Carro', d: function (c) {
      retArred(c, -0.95, 0.02, 1.9, 0.52, 0.2);
      poli(c, [[-0.55, 0.05], [-0.32, -0.48], [0.38, -0.48], [0.62, 0.05]]);
      circulo(c, -0.55, 0.56, 0.24); circulo(c, 0.55, 0.56, 0.24);
      furo(c, function () { circulo(c, -0.55, 0.56, 0.1); circulo(c, 0.55, 0.56, 0.1);
        retArred(c, -0.3, -0.36, 0.55, 0.3, 0.06); }); } },
    { id: 'maca', nome: 'Maçã', d: function (c) {
      circulo(c, -0.34, 0.28, 0.55); circulo(c, 0.34, 0.28, 0.55);
      elipse(c, 0.3, -0.55, 0.34, 0.17, -0.6);
      c.lineWidth = 0.14; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, -0.18); c.quadraticCurveTo(0.05, -0.55, 0.22, -0.78); c.stroke(); } },
    { id: 'nuvem', nome: 'Nuvem', d: function (c) {
      circulo(c, -0.48, 0.28, 0.42); circulo(c, 0.05, -0.05, 0.58); circulo(c, 0.55, 0.3, 0.4);
      retArred(c, -0.88, 0.18, 1.76, 0.52, 0.24); } },
    { id: 'trofeu', nome: 'Troféu', d: function (c) {
      poli(c, [[-0.52, -0.8], [0.52, -0.8], [0.42, 0.05], [0.14, 0.32], [-0.14, 0.32], [-0.42, 0.05]]);
      c.lineWidth = 0.16;
      c.beginPath(); c.arc(-0.62, -0.42, 0.3, Math.PI * 0.55, Math.PI * 1.45); c.stroke();
      c.beginPath(); c.arc(0.62, -0.42, 0.3, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
      retArred(c, -0.13, 0.32, 0.26, 0.34, 0.05);
      retArred(c, -0.48, 0.66, 0.96, 0.24, 0.08); } },
    { id: 'balao', nome: 'Balão', d: function (c) {
      elipse(c, 0, -0.28, 0.68, 0.66);
      poli(c, [[-0.3, 0.28], [0.3, 0.28], [0.16, 0.62], [-0.16, 0.62]]);
      retArred(c, -0.24, 0.62, 0.48, 0.34, 0.06);
      furo(c, function () { elipse(c, -0.28, -0.5, 0.13, 0.24, -0.4); }); } },
    { id: 'pipa', nome: 'Pipa', d: function (c) {
      poli(c, [[0, -0.95], [0.62, -0.1], [0, 0.55], [-0.62, -0.1]]);
      c.lineWidth = 0.1; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0.55); c.quadraticCurveTo(0.3, 0.8, 0.05, 0.98); c.stroke();
      poli(c, [[0.12, 0.72], [0.34, 0.62], [0.3, 0.86]]); } }
  ];
  function iconePorId(id) {
    for (var i = 0; i < ICONES.length; i++) if (ICONES[i].id === id) return ICONES[i];
    return null;
  }
  /* desenha ícone centrado em (cx,cy) px, raio r px, cor dada */
  function desenharIcone(ctx, icone, cx, cy, r, cor) {
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(r, r);
    ctx.fillStyle = cor; ctx.strokeStyle = cor;
    icone.d(ctx);
    ctx.restore();
  }

  /* ---------- máscaras ---------- */
  function novoCanvas(w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function lerMascara(canvas, cols, rows) {
    var img = canvas.getContext('2d').getImageData(0, 0, cols, rows).data;
    var m = new Uint8Array(cols * rows);
    for (var j = 0; j < rows; j++)
      for (var i = 0; i < cols; i++)
        m[j * cols + i] = img[((rows - 1 - j) * cols + i) * 4 + 3] > 128 ? 1 : 0;
    return m;
  }
  /* contato só na diagonal gera aresta não-manifold: ponte de 1 célula */
  function limparMascara(m, cols, rows) {
    for (var rodada = 0; rodada < 3; rodada++) {
      var mudou = false;
      for (var j = 0; j < rows - 1; j++) for (var i = 0; i < cols - 1; i++) {
        var a = m[j * cols + i], b = m[j * cols + i + 1];
        var cc = m[(j + 1) * cols + i], d = m[(j + 1) * cols + i + 1];
        if (a && d && !b && !cc) { m[j * cols + i + 1] = 1; mudou = true; }
        else if (b && cc && !a && !d) { m[j * cols + i] = 1; mudou = true; }
      }
      if (!mudou) break;
    }
    return m;
  }
  /* distância (em células) de cada célula vazia até a máscara — p/ offset */
  function distancias(m, cols, rows, dentro) {
    var INF = 1e6, d = new Float64Array(cols * rows), k, i, j, SQ2 = Math.SQRT2;
    for (k = 0; k < cols * rows; k++) d[k] = (m[k] === (dentro ? 1 : 0)) ? INF : 0;
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      k = j * cols + i; if (d[k] === 0) continue;
      if (i > 0) d[k] = Math.min(d[k], d[k - 1] + 1);
      if (j > 0) d[k] = Math.min(d[k], d[k - cols] + 1);
      if (i > 0 && j > 0) d[k] = Math.min(d[k], d[k - cols - 1] + SQ2);
      if (i < cols - 1 && j > 0) d[k] = Math.min(d[k], d[k - cols + 1] + SQ2);
    }
    for (j = rows - 1; j >= 0; j--) for (i = cols - 1; i >= 0; i--) {
      k = j * cols + i; if (d[k] === 0) continue;
      if (i < cols - 1) d[k] = Math.min(d[k], d[k + 1] + 1);
      if (j < rows - 1) d[k] = Math.min(d[k], d[k + cols] + 1);
      if (i < cols - 1 && j < rows - 1) d[k] = Math.min(d[k], d[k + cols + 1] + SQ2);
      if (i > 0 && j < rows - 1) d[k] = Math.min(d[k], d[k + cols - 1] + SQ2);
    }
    return d;
  }
  function estimarTraco(m, cols, rows) {
    var d = distancias(m, cols, rows, true), vals = [];
    for (var k = 0; k < cols * rows; k++) if (m[k]) vals.push(d[k]);
    if (!vals.length) return 0;
    vals.sort(function (a, b) { return a - b; });
    return 2 * vals[Math.min(vals.length - 1, Math.floor(0.92 * vals.length))] * RES;
  }
  function componentes(m, cols, rows) {
    var rot = new Int32Array(cols * rows).fill(-1), n = 0;
    for (var s = 0; s < cols * rows; s++) {
      if (!m[s] || rot[s] >= 0) continue;
      n++; var pilha = [s]; rot[s] = n;
      while (pilha.length) {
        var k = pilha.pop(), i = k % cols, j = (k / cols) | 0;
        var viz = [i > 0 ? k - 1 : -1, i < cols - 1 ? k + 1 : -1,
                   j > 0 ? k - cols : -1, j < rows - 1 ? k + cols : -1];
        for (var v = 0; v < 4; v++)
          if (viz[v] >= 0 && m[viz[v]] && rot[viz[v]] < 0) { rot[viz[v]] = n; pilha.push(viz[v]); }
      }
    }
    return n;
  }
  function espelharX(m, cols, rows) {
    var out = new Uint8Array(cols * rows);
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++)
      out[j * cols + (cols - 1 - i)] = m[j * cols + i];
    return out;
  }
  function bboxMascara(m, cols, rows) {
    var i0 = cols, i1 = -1, j0 = rows, j1 = -1;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      if (!m[j * cols + i]) continue;
      if (i < i0) i0 = i; if (i > i1) i1 = i;
      if (j < j0) j0 = j; if (j > j1) j1 = j;
    }
    return { i0: i0, i1: i1, j0: j0, j1: j1,
             w: (i1 - i0 + 1) * RES, h: (j1 - j0 + 1) * RES };
  }

  /* ---------- geometria da peça ---------- */
  function medirTexto(texto, familia) {
    var ctx = novoCanvas(8, 8).getContext('2d');
    ctx.font = '100px ' + familia;
    var m = ctx.measureText(texto);
    return {
      w: m.width,
      asc: m.actualBoundingBoxAscent || 72,
      desc: m.actualBoundingBoxDescent || 0,
      left: m.actualBoundingBoxLeft != null ? m.actualBoundingBoxLeft : 0,
      right: m.actualBoundingBoxRight != null ? m.actualBoundingBoxRight : m.width
    };
  }
  function limitar(v, min, max, padrao) {
    v = +v; if (!isFinite(v)) v = padrao;
    return Math.max(min, Math.min(max, v));
  }
  function gerar(estado) {
    var texto = String(estado.texto || '').trim();
    if (!texto) return { erro: 'Digite o texto do chaveiro.' };
    var avisos = [];
    var familia = estado.familia;
    var med = medirTexto(texto, familia);
    var icone = iconePorId(estado.icone);
    var iconeProprio = (estado.icone === 'minha' && estado.imagemPropria)
      ? estado.imagemPropria : null;
    var temImagem = !!(icone || iconeProprio);
    /* --- ajustes v15 (pedido do Marco no gate; padrão = v14) --- */
    var furoDiam = limitar(estado.furoDiametro, 2, 8, 3);
    var furoR = furoDiam / 2;
    var furoLado = estado.furoLado === 'direita' ? 'direita' : 'esquerda';
    var furoDXped = limitar(estado.furoDX, -60, 60, 0); /* v16: arrastar na previa pode ir alem dos +-6 antigos */
    var furoDYped = limitar(estado.furoDY, -60, 60, 0);
    var espacamento = limitar(estado.espacamento, -2, 4, 0);
    var bordaPedida = limitar(estado.borda, 0, 4, 0); /* 0 = automática (v14) */
    var espessura = limitar(estado.espessuraBase, 2, 5, 3);
    var nomeZ = limitar(estado.alturaLetra, 0.4, 3, 1);
    if (nomeZ > espessura - 0.8) {
      nomeZ = Math.max(0.4, espessura - 0.8);
      avisos.push('Altura da letra limitada a ' + nomeZ.toFixed(1).replace('.', ',') +
        ' mm p/ sobrar base atrás do nome.');
    }
    var imagemPosicao = estado.imagemPosicao === 'antes' ? 'antes' : 'depois';
    var imagemTamanho = limitar(estado.imagemTamanho, 50, 150, 100);
    var formatoBase = estado.formatoBase === 'retangular' ? 'retangular' : 'contorno';
    var caracteres = Array.from(texto);
    var nEspacos = Math.max(0, caracteres.length - 1);
    var iconeLado100 = temImagem ? med.asc * 1.02 * imagemTamanho / 100 : 0;
    var vao100 = temImagem ? med.asc * 0.07 : 0;
    var textoW100 = med.left + med.right;
    var conteudoH100 = Math.max(med.asc + med.desc, iconeLado100);
    var L = Math.max(30, Math.min(120, +estado.comprimento || 50));
    var s = L / (textoW100 + vao100 + iconeLado100), d = 1.6, rOut = 4, conteudoX0 = 6, k;
    var conteudoW100 = textoW100 + vao100 + iconeLado100;
    for (k = 0; k < 8; k++) {
      d = bordaPedida > 0 ? bordaPedida
        : Math.max(1.4, Math.min(2.2, 0.075 * conteudoH100 * s));
      rOut = Math.max(furoR + PAREDE_MIN + 0.3, /* +0,3 margem da grade 0,2: parede real >=1,8 */
        Math.min(9.0, 0.22 * (conteudoH100 * s + 2 * d)));
      conteudoX0 = furoLado === 'esquerda' ? rOut * 1.45 : d;
      conteudoW100 = textoW100 + (espacamento / s) * nEspacos + vao100 + iconeLado100;
      var margemDir = furoLado === 'direita' ? rOut * 1.45 : d;
      var totalW = conteudoX0 + conteudoW100 * s + margemDir;
      s *= L / totalW;
    }
    d = bordaPedida > 0 ? bordaPedida
      : Math.max(1.4, Math.min(2.2, 0.075 * conteudoH100 * s));
    rOut = Math.max(furoR + PAREDE_MIN + 0.3, /* +0,3 margem da grade 0,2: parede real >=1,8 */
      Math.min(9.0, 0.22 * (conteudoH100 * s + 2 * d)));
    conteudoX0 = furoLado === 'esquerda' ? rOut * 1.45 : d;
    conteudoW100 = textoW100 + (espacamento / s) * nEspacos + vao100 + iconeLado100;
    var cols = Math.round(L / RES);
    var conteudoHmm = conteudoH100 * s;
    var olhalCxPadrao = furoLado === 'esquerda' ? rOut : L - rOut;
    var olhalCyPadrao = d + conteudoHmm / 2;
    var olhalCx = olhalCxPadrao + furoDXped;
    var olhalCy = olhalCyPadrao + furoDYped;
    var cxLimitado = Math.max(rOut, Math.min(L - rOut, olhalCx));
    if (cxLimitado !== olhalCx) {
      olhalCx = cxLimitado;
      avisos.push('Posição do furo limitada: ele não pode sair da peça.');
    }
    var deslocY = Math.max(0, rOut + 0.2 - olhalCy);
    olhalCy += deslocY; olhalCyPadrao += deslocY;
    var topoConteudo = deslocY + d;
    var rowsMm = Math.max(deslocY + conteudoHmm + 2 * d, olhalCy + rOut + 0.2);
    if (Math.abs(furoDYped) > 0.01 && rowsMm > deslocY + conteudoHmm + 2 * d + 0.01)
      avisos.push('Furo deslocado na vertical: a peça cresceu p/ acompanhar o olhal — confira o tamanho final.');
    var rows = Math.ceil(rowsMm / RES) + 2;
    var baseYmm = topoConteudo + med.asc * s;
    var textoX0 = conteudoX0 + (temImagem && imagemPosicao === 'antes'
      ? (iconeLado100 + vao100) * s : 0);
    var cTexto = novoCanvas(cols, rows), xTexto = cTexto.getContext('2d');
    xTexto.fillStyle = '#000'; xTexto.textBaseline = 'alphabetic';
    xTexto.font = (100 * s / RES) + 'px ' + familia;
    if (espacamento === 0) {
      xTexto.fillText(texto, (textoX0 + med.left * s) / RES, baseYmm / RES);
    } else {
      var medCtx = novoCanvas(8, 8).getContext('2d');
      medCtx.font = '100px ' + familia;
      caracteres.forEach(function (ch, idx) {
        var avanco = medCtx.measureText(texto.slice(0, idx)).width;
        xTexto.fillText(ch,
          (textoX0 + med.left * s + avanco * s + espacamento * idx) / RES,
          baseYmm / RES);
      });
    }
    var mascTexto = limparMascara(lerMascara(cTexto, cols, rows), cols, rows);
    var mascIcone = new Uint8Array(cols * rows);
    if (temImagem) {
      var cIc = novoCanvas(cols, rows), xIc = cIc.getContext('2d');
      var icCxMm = imagemPosicao === 'antes'
        ? conteudoX0 + iconeLado100 * s / 2
        : textoX0 + textoW100 * s + espacamento * nEspacos + vao100 * s +
          iconeLado100 * s / 2;
      var icCyMm = imagemTamanho === 100
        ? topoConteudo + med.asc * s / 2
        : topoConteudo + conteudoHmm / 2;
      if (icone) {
        desenharIcone(xIc, icone, icCxMm / RES, icCyMm / RES,
          iconeLado100 * s / 2 / RES, '#000');
      } else {
        /* SVG proprio do usuario: mascara rasterizada, encaixada na caixa */
        var caixaMm = iconeLado100 * s, asp = iconeProprio.aspecto || 1;
        var largMm = asp >= 1 ? caixaMm : caixaMm * asp;
        var altMm = asp >= 1 ? caixaMm / asp : caixaMm;
        var cFonte = novoCanvas(iconeProprio.cols, iconeProprio.rows);
        var xFonte = cFonte.getContext('2d');
        var imgFonte = xFonte.createImageData(iconeProprio.cols, iconeProprio.rows);
        for (var kf = 0; kf < iconeProprio.mascara.length; kf++) {
          if (!iconeProprio.mascara[kf]) continue;
          imgFonte.data[kf * 4 + 3] = 255;
        }
        xFonte.putImageData(imgFonte, 0, 0);
        xIc.imageSmoothingEnabled = true;
        xIc.drawImage(cFonte, (icCxMm - largMm / 2) / RES,
          (icCyMm - altMm / 2) / RES, largMm / RES, altMm / RES);
      }
      mascIcone = limparMascara(lerMascara(cIc, cols, rows), cols, rows);
    }
    var mascNome = new Uint8Array(cols * rows);
    for (k = 0; k < cols * rows; k++) mascNome[k] = (mascTexto[k] || mascIcone[k]) ? 1 : 0;
    function nomeApagado(cx, cy) {
      var n = 0, raio = furoR + PAREDE_MIN;
      for (var k2 = 0; k2 < cols * rows; k2++) {
        if (!mascNome[k2]) continue;
        var i2 = k2 % cols, j2 = (k2 / cols) | 0;
        if (Math.hypot((i2 + 0.5) * RES - cx, (rows - j2 - 0.5) * RES - cy) < raio) n++;
      }
      return n;
    }
    var totalNome = 0;
    for (k = 0; k < cols * rows; k++) totalNome += mascNome[k];
    var apagadoPadrao = nomeApagado(olhalCxPadrao, olhalCyPadrao);
    var tetoApagado = apagadoPadrao + Math.max(10, totalNome * 0.005);
    if ((furoDXped || furoDYped) && nomeApagado(olhalCx, olhalCy) > tetoApagado) {
      var t = 1;
      while (t > 0 && nomeApagado(olhalCx, olhalCy) > tetoApagado) {
        t -= 0.1;
        olhalCx = olhalCxPadrao + (olhalCx - olhalCxPadrao) * 0.9;
        olhalCy = olhalCyPadrao + (olhalCy - olhalCyPadrao) * 0.9;
      }
      avisos.push('Posição do furo limitada p/ não invadir a letra.');
    }
    var furoDX = olhalCx - olhalCxPadrao, furoDY = olhalCy - olhalCyPadrao;
    for (k = 0; k < cols * rows; k++) {
      if (!mascNome[k]) continue;
      var i = k % cols, j = (k / cols) | 0;
      var xMm = (i + 0.5) * RES, yMmBaixo = (rows - j - 0.5) * RES;
      if (Math.hypot(xMm - olhalCx, yMmBaixo - olhalCy) < furoR + PAREDE_MIN) mascNome[k] = 0;
    }
    limparMascara(mascNome, cols, rows);
    var dist = distancias(mascNome, cols, rows, false);
    function montarBase(offsetMm) {
      var m = new Uint8Array(cols * rows), raioCel = offsetMm / RES;
      var retY0 = topoConteudo - d, retY1 = topoConteudo + conteudoHmm + d;
      for (var k2 = 0; k2 < cols * rows; k2++) {
        var i2 = k2 % cols, j2 = (k2 / cols) | 0;
        var x2 = (i2 + 0.5) * RES, y2 = (rows - j2 - 0.5) * RES;
        var dOlhal = Math.hypot(x2 - olhalCx, y2 - olhalCy);
        var dentro;
        if (formatoBase === 'retangular') {
          var canto = 3;
          var qx = Math.max(canto - x2, x2 - (L - canto), 0);
          var qy = Math.max((retY0 + canto) - y2, y2 - (retY1 - canto), 0);
          dentro = x2 >= 0 && x2 <= L && y2 >= retY0 && y2 <= retY1 &&
            Math.hypot(qx, qy) <= canto;
          dentro = dentro || dOlhal <= rOut;
        } else {
          dentro = dist[k2] <= raioCel || dOlhal <= rOut;
        }
        if (dentro && dOlhal >= furoR) m[k2] = 1;
      }
      return limparMascara(m, cols, rows);
    }
    var mascBase = montarBase(d), offsetUsado = d;
    while (formatoBase === 'contorno' && componentes(mascBase, cols, rows) > 1 &&
           offsetUsado < Math.max(2.8, d)) {
      offsetUsado += 0.3;
      mascBase = montarBase(offsetUsado);
    }
    if (bordaPedida > 0 && offsetUsado > bordaPedida + 0.01)
      avisos.push('Borda aumentou p/ ' + offsetUsado.toFixed(1).replace('.', ',') +
        ' mm p/ a peça não sair em ilhas soltas.');
    var ligacao = false;
    if (componentes(mascBase, cols, rows) > 1) {
      ligacao = true;
      var yTopo = baseYmm - 0.30 * med.asc * s, yBaixo = baseYmm + 0.10 * med.asc * s;
      var xIni = Math.min(olhalCx, conteudoX0);
      var xFim = Math.max(olhalCx, conteudoX0 + conteudoW100 * s);
      for (k = 0; k < cols * rows; k++) {
        var i3 = k % cols, j3 = (k / cols) | 0;
        var x3 = (i3 + 0.5) * RES, y3 = (rows - j3 - 0.5) * RES;
        var dOlhal3 = Math.hypot(x3 - olhalCx, y3 - olhalCy);
        if (x3 >= xIni && x3 <= xFim && y3 >= yTopo && y3 <= yBaixo && dOlhal3 >= furoR)
          mascBase[k] = 1;
      }
      limparMascara(mascBase, cols, rows);
    }
    var bb = bboxMascara(mascBase, cols, rows);
    var areaBase = 0, areaNome = 0;
    for (k = 0; k < cols * rows; k++) { areaBase += mascBase[k]; areaNome += mascNome[k]; }
    areaBase *= RES * RES; areaNome *= RES * RES;
    return {
      texto: texto, cols: cols, rows: rows,
      mascBase: mascBase, mascNome: mascNome,
      mascTexto: mascTexto, mascIcone: mascIcone,
      larguraMm: bb.w, alturaMm: bb.h, espessuraMm: espessura,
      nomeZ: nomeZ, totalZ: espessura,
      areaBaseMm2: areaBase, areaNomeMm2: areaNome,
      volumeSolidoMm3: areaBase * espessura,
      tracoMm: estimarTraco(mascTexto, cols, rows),
      alturaLetraMm: conteudoHmm, ligacao: ligacao, offsetMm: offsetUsado,
      componentesBase: componentes(mascBase, cols, rows),
      furoDiametro: furoDiam, furoLado: furoLado,
      furoCx: olhalCx, furoCy: olhalCy, furoDX: furoDX, furoDY: furoDY,
      furoCxPadrao: olhalCxPadrao, furoCyPadrao: olhalCyPadrao,
      comprimentoMm: L, iconeProprio: !!iconeProprio,
      paredeOlhal: rOut - furoR, raioOlhal: rOut,
      espacamento: espacamento, bordaPedida: bordaPedida,
      imagemPosicao: imagemPosicao, imagemTamanho: imagemTamanho,
      formatoBase: formatoBase, avisos: avisos
    };
  }

  /* ---------- malha por intervalos de Z (watertight) ---------- */
  function malhaIntervalos(intervalos, cols, rows) {
    /* intervalos[k] = [[z0,z1],...] ou null. Quads horizontais mesclados
       em retângulos; paredes por aresta; triangulação conforme (junções
       em T divididas nos vértices vizinhos). */
    var quads = [];
    function quad(a, b, c, d) { quads.push([a, b, c, d]); }
    var niveis = {};
    intervalos.forEach(function (iv) {
      if (iv) iv.forEach(function (par) { niveis[par[0]] = 1; niveis[par[1]] = 1; });
    });
    Object.keys(niveis).map(Number).forEach(function (z) {
      [true, false].forEach(function (paraCima) {
        var feito = new Uint8Array(cols * rows);
        function tem(i, j) {
          var iv = intervalos[j * cols + i];
          if (!iv) return false;
          return iv.some(function (par) {
            if (paraCima) return par[1] === z && !iv.some(function (q) { return q[0] === z; });
            return par[0] === z && !iv.some(function (q) { return q[1] === z; });
          });
        }
        for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
          if (feito[j * cols + i] || !tem(i, j)) continue;
          var i1 = i;
          while (i1 + 1 < cols && !feito[j * cols + i1 + 1] && tem(i1 + 1, j)) i1++;
          var j1 = j, ok = true;
          while (ok && j1 + 1 < rows) {
            for (var i2 = i; i2 <= i1; i2++)
              if (feito[(j1 + 1) * cols + i2] || !tem(i2, j1 + 1)) { ok = false; break; }
            if (ok) j1++;
          }
          for (var j2 = j; j2 <= j1; j2++) for (var i3 = i; i3 <= i1; i3++) feito[j2 * cols + i3] = 1;
          var x0 = i * RES, x1 = (i1 + 1) * RES, y0 = j * RES, y1 = (j1 + 1) * RES;
          if (paraCima) quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
          else quad([x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z]);
        }
      });
    });
    function cobertura(iv) { return iv || []; }
    function segmentosDescobertos(a, b) {
      /* trechos de z cobertos por a e não por b */
      var segs = [];
      cobertura(a).forEach(function (par) {
        var trechos = [[par[0], par[1]]];
        cobertura(b).forEach(function (q) {
          var novos = [];
          trechos.forEach(function (t) {
            if (q[1] <= t[0] || q[0] >= t[1]) { novos.push(t); return; }
            if (q[0] > t[0]) novos.push([t[0], q[0]]);
            if (q[1] < t[1]) novos.push([q[1], t[1]]);
          });
          trechos = novos;
        });
        trechos.forEach(function (t) { if (t[1] > t[0]) segs.push(t); });
      });
      return segs;
    }
    var i, j;
    for (j = 0; j <= rows; j++) for (i = 0; i < cols; i++) {
      var abaixo = j > 0 ? intervalos[(j - 1) * cols + i] : null;
      var acima = j < rows ? intervalos[j * cols + i] : null;
      segmentosDescobertos(abaixo, acima).forEach(function (sg) {
        quad([i * RES, j * RES, sg[0]], [i * RES, j * RES, sg[1]],
             [(i + 1) * RES, j * RES, sg[1]], [(i + 1) * RES, j * RES, sg[0]]);
      });
      segmentosDescobertos(acima, abaixo).forEach(function (sg) {
        quad([(i + 1) * RES, j * RES, sg[0]], [(i + 1) * RES, j * RES, sg[1]],
             [i * RES, j * RES, sg[1]], [i * RES, j * RES, sg[0]]);
      });
    }
    for (i = 0; i <= cols; i++) for (j = 0; j < rows; j++) {
      var esq = i > 0 ? intervalos[j * cols + i - 1] : null;
      var dir = i < cols ? intervalos[j * cols + i] : null;
      segmentosDescobertos(esq, dir).forEach(function (sg) {
        quad([i * RES, (j + 1) * RES, sg[0]], [i * RES, (j + 1) * RES, sg[1]],
             [i * RES, j * RES, sg[1]], [i * RES, j * RES, sg[0]]);
      });
      segmentosDescobertos(dir, esq).forEach(function (sg) {
        quad([i * RES, j * RES, sg[0]], [i * RES, j * RES, sg[1]],
             [i * RES, (j + 1) * RES, sg[1]], [i * RES, (j + 1) * RES, sg[0]]);
      });
    }
    function chave(v) { return v.toFixed(4); }
    var linhas = [new Map(), new Map(), new Map()], vistos = new Set();
    quads.forEach(function (q) {
      q.forEach(function (v) {
        var id = v.map(chave).join(',');
        if (vistos.has(id)) return;
        vistos.add(id);
        for (var eixo = 0; eixo < 3; eixo++) {
          var outros = [0, 1, 2].filter(function (a) { return a !== eixo; });
          var kk = chave(v[outros[0]]) + ',' + chave(v[outros[1]]);
          if (!linhas[eixo].has(kk)) linhas[eixo].set(kk, []);
          linhas[eixo].get(kk).push(v);
        }
      });
    });
    var tris = [];
    quads.forEach(function (q) {
      var perimetro = [];
      for (var e = 0; e < 4; e++) {
        var p = q[e], s2 = q[(e + 1) % 4];
        perimetro.push(p);
        var eixo = [0, 1, 2].find(function (a) { return Math.abs(p[a] - s2[a]) > 1e-9; });
        var outros = [0, 1, 2].filter(function (a) { return a !== eixo; });
        var candidatos = linhas[eixo].get(chave(p[outros[0]]) + ',' + chave(p[outros[1]])) || [];
        var meio = candidatos.filter(function (v) {
          return v[eixo] > Math.min(p[eixo], s2[eixo]) + 1e-9 &&
                 v[eixo] < Math.max(p[eixo], s2[eixo]) - 1e-9;
        }).sort(function (a, b) { return (a[eixo] - b[eixo]) * Math.sign(s2[eixo] - p[eixo]); });
        perimetro.push.apply(perimetro, meio);
      }
      var centro = [0, 1, 2].map(function (a) { return (q[0][a] + q[2][a]) / 2; });
      for (var e2 = 0; e2 < perimetro.length; e2++) {
        var a = perimetro[e2], b = perimetro[(e2 + 1) % perimetro.length];
        tris.push(centro[0], centro[1], centro[2], a[0], a[1], a[2], b[0], b[1], b[2]);
      }
    });
    return tris;
  }
  /* partes p/ exportar (máscaras espelhadas: arquivo virado) */
  function partesExportacao(geo) {
    var cols = geo.cols, rows = geo.rows;
    var base = espelharX(geo.mascBase, cols, rows);
    var nome = espelharX(geo.mascNome, cols, rows);
    var texto = espelharX(geo.mascTexto, cols, rows);
    var iconeM = espelharX(geo.mascIcone, cols, rows);
    function intervalos(fn) {
      var iv = new Array(cols * rows);
      for (var k = 0; k < cols * rows; k++) iv[k] = fn(k);
      return iv;
    }
    var nomeZ = geo.nomeZ || NOME_Z, totalZ = geo.totalZ || TOTAL_Z;
    return {
      base: malhaIntervalos(intervalos(function (k) {
        if (!base[k]) return null;
        return nome[k] ? [[nomeZ, totalZ]] : [[0, totalZ]];
      }), cols, rows),
      nome: malhaIntervalos(intervalos(function (k) {
        return nome[k] ? [[0, nomeZ]] : null;
      }), cols, rows),
      texto: malhaIntervalos(intervalos(function (k) {
        return texto[k] ? [[0, nomeZ]] : null;
      }), cols, rows),
      icone: malhaIntervalos(intervalos(function (k) {
        return iconeM[k] ? [[0, nomeZ]] : null;
      }), cols, rows)
    };
  }

  /* ---------- escritores STL / ZIP / 3MF (próprios) ---------- */
  function stlBinario(tris) {
    var n = tris.length / 9;
    var buf = new ArrayBuffer(84 + n * 50);
    var dv = new DataView(buf);
    dv.setUint32(80, n, true);
    var off = 84;
    for (var t = 0; t < tris.length; t += 9) {
      var ax = tris[t], ay = tris[t + 1], az = tris[t + 2];
      var ux = tris[t + 3] - ax, uy = tris[t + 4] - ay, uz = tris[t + 5] - az;
      var vx = tris[t + 6] - ax, vy = tris[t + 7] - ay, vz = tris[t + 8] - az;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var len = Math.hypot(nx, ny, nz) || 1;
      dv.setFloat32(off, nx / len, true); dv.setFloat32(off + 4, ny / len, true);
      dv.setFloat32(off + 8, nz / len, true);
      for (var v = 0; v < 9; v++) dv.setFloat32(off + 12 + v * 4, tris[t + v], true);
      off += 50;
    }
    return new Uint8Array(buf);
  }
  function montarZipLocal(arquivos) {
    if (window.KitEscolar && window.KitEscolar.montarZip)
      return window.KitEscolar.montarZip(arquivos);
    return Promise.reject(new Error('montador de ZIP indisponível'));
  }
  function escXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function uuid3mf(n, tag) {
    var h = ('00000000' + n.toString(16)).slice(-8);
    return h + '-' + tag + '-4c4c-8c4c-4e565052494e';
  }
  function modeloObjeto3mf(id, tris) {
    var mapa = new Map(), verts = [], faces = [];
    function fmt(n) {
      var v = n.toFixed(6);
      return v.charAt(0) === '-' && parseFloat(v) === 0 ? v.slice(1) : v;
    }
    function vid(x, y, z) {
      var fx = fmt(x), fy = fmt(y), fz = fmt(z);
      var k = fx + ',' + fy + ',' + fz;
      var v = mapa.get(k);
      if (v === undefined) {
        v = verts.length; mapa.set(k, v);
        verts.push('<vertex x="' + fx + '" y="' + fy + '" z="' + fz + '"/>');
      }
      return v;
    }
    for (var t = 0; t < tris.length; t += 9)
      faces.push('<triangle v1="' + vid(tris[t], tris[t + 1], tris[t + 2]) +
        '" v2="' + vid(tris[t + 3], tris[t + 4], tris[t + 5]) +
        '" v3="' + vid(tris[t + 6], tris[t + 7], tris[t + 8]) + '"/>');
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<model unit="millimeter" xml:lang="pt-BR" ' +
      'xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" ' +
      'xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" ' +
      'xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" ' +
      'requiredextensions="p">\n <metadata name="BambuStudio:3mfVersion">1</metadata>\n' +
      ' <resources>\n  <object id="' + id + '" p:UUID="' + uuid3mf(id, '81cb') +
      '" type="model">\n   <mesh>\n    <vertices>\n' + verts.join('\n') +
      '\n    </vertices>\n    <triangles>\n' + faces.join('\n') +
      '\n    </triangles>\n   </mesh>\n  </object>\n </resources>\n' +
      ' <build p:UUID="' + uuid3mf(id, 'b1ec') + '"/>\n</model>\n';
  }
  /* projeto 3MF 1 mesa, 1 objeto, 2 partes (base filamento 1,
     nome+ícone filamento 2) — mesma estrutura provada no kit */
  function montar3mf(geo, partes, estado) {
    var cod = new TextEncoder();
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    var lista = [
      { nome: 'Base', extruder: 1, tris: partes.base },
      { nome: 'Nome', extruder: 2, tris: partes.nome }
    ];
    var arquivos = lista.map(function (parte, i) {
      parte.partId = i + 1; parte.faces = parte.tris.length / 9;
      return { nome: '3D/Objects/object_' + parte.partId + '.model',
               dados: cod.encode(modeloObjeto3mf(parte.partId, parte.tris)) };
    });
    var dx = (256 - geo.larguraMm) / 2, dy = (256 - geo.alturaMm) / 2;
    var rels = lista.map(function (ob, i) {
      return ' <Relationship Target="/3D/Objects/object_' + ob.partId +
        '.model" Id="rel-' + (i + 1) +
        '" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>';
    }).join('\n');
    var comps = lista.map(function (parte) {
      return '    <component p:path="/3D/Objects/object_' + parte.partId +
        '.model" objectid="' + parte.partId + '" p:UUID="' +
        uuid3mf(parte.partId, 'b206') +
        '" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>';
    }).join('\n');
    var modelo = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" ' +
      'xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" ' +
      'unit="millimeter" xml:lang="pt-BR" requiredextensions="p" ' +
      'xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">\n' +
      ' <metadata name="Application">NVPrint3d Personalizados</metadata>\n' +
      ' <metadata name="BambuStudio:3mfVersion">1</metadata>\n' +
      ' <metadata name="Title">Chaveiro com nome — ' + escXml(geo.texto) + '</metadata>\n' +
      ' <resources>\n  <object id="500" p:UUID="' + uuid3mf(500, '61cb') +
      '" type="model">\n   <components>\n' + comps + '\n   </components>\n  </object>\n' +
      ' </resources>\n <build p:UUID="' + uuid3mf(9999, '22b5') + '">\n' +
      '  <item objectid="500" p:UUID="' + uuid3mf(500, 'b1ec') +
      '" transform="1 0 0 0 1 0 0 0 1 ' + dx.toFixed(4) + ' ' + dy.toFixed(4) +
      ' 0" printable="1"/>\n </build>\n</model>\n';
    var cfgPartes = lista.map(function (parte, pi) {
      return '    <part id="' + parte.partId + '" subtype="normal_part" uuid="' +
        uuid3mf(parte.partId, '3813') + '">\n' +
        '      <metadata key="name" value="' + escXml(parte.nome) + '"/>\n' +
        '      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>\n' +
        '      <metadata key="source_object_id" value="0"/>\n' +
        '      <metadata key="source_volume_id" value="' + pi + '"/>\n' +
        '      <metadata key="source_offset_x" value="0"/>\n' +
        '      <metadata key="source_offset_y" value="0"/>\n' +
        '      <metadata key="source_offset_z" value="0"/>\n' +
        (parte.extruder > 1 ? '      <metadata key="extruder" value="' + parte.extruder + '"/>\n' : '') +
        '      <mesh_stat face_count="' + parte.faces +
        '" edges_fixed="0" degenerate_facets="0" facets_removed="0" ' +
        'facets_reversed="0" backwards_edges="0"/>\n    </part>';
    }).join('\n');
    var facesTotal = lista.reduce(function (a, p) { return a + p.faces; }, 0);
    var modelSettings = '<?xml version="1.0" encoding="UTF-8"?>\n<config>\n' +
      '  <object id="500">\n' +
      '    <metadata key="name" value="Chaveiro ' + escXml(geo.texto) + '"/>\n' +
      '    <metadata key="extruder" value="1"/>\n' +
      '    <metadata face_count="' + facesTotal + '"/>\n' + cfgPartes + '\n  </object>\n' +
      '  <plate>\n    <metadata key="plater_id" value="1"/>\n' +
      '    <metadata key="plater_name" value="Chaveiro ' + escXml(geo.texto) + '"/>\n' +
      '    <metadata key="locked" value="false"/>\n' +
      '    <metadata key="filament_map_mode" value="Auto For Flush"/>\n' +
      '    <metadata key="filament_maps" value="1 1"/>\n' +
      '    <metadata key="filament_volume_maps" value="0 0"/>\n' +
      '    <model_instance>\n      <metadata key="object_id" value="500"/>\n' +
      '      <metadata key="instance_id" value="0"/>\n' +
      '      <metadata key="identify_id" value="100"/>\n    </model_instance>\n  </plate>\n' +
      '  <assemble>\n   <assemble_item object_id="500" instance_id="0" ' +
      'transform="1 0 0 0 1 0 0 0 1 0 0 0" offset="0 0 0"/>\n' +
      lista.map(function (parte, pi) {
        return '   <assemble_item object_id="500" volume_id="' + pi +
          '" transform="1 0 0 0 1 0 0 0 1 ' + dx.toFixed(4) + ' ' + dy.toFixed(4) +
          ' 0"/>';
      }).join('\n') + '\n  </assemble>\n</config>\n';
    var cores = [estado.corBase, estado.corNome];
    var projeto = {
      name: 'project_settings', printer_model: 'Bambu Lab A1',
      printer_settings_id: 'Bambu Lab A1 0.4 nozzle', printer_variant: '0.4',
      nozzle_diameter: ['0.4'],
      printable_area: ['0x0', '256x0', '256x256', '0x256'], printable_height: '256',
      curr_bed_type: 'Textured PEI Plate',
      print_settings_id: '0.20mm Standard @BBL A1',
      layer_height: '0.2', initial_layer_print_height: '0.2',
      wall_loops: '3',
      sparse_infill_density: String(estado.preenchimento) + '%',
      sparse_infill_pattern: 'gyroid', enable_support: '0',
      enable_prime_tower: '1', prime_tower_width: '35',
      wipe_tower_x: ['15'], wipe_tower_y: ['200'],
      single_extruder_multi_material: '1', filament_map_mode: 'Auto For Flush',
      filament_colour: cores,
      filament_type: cores.map(function () { return estado.material === 'Silk' ? 'PLA' : estado.material; }),
      filament_settings_id: cores.map(function () {
        return 'Generic ' + (estado.material === 'Silk' ? 'PLA' : estado.material) + ' @BBL A1';
      }),
      filament_diameter: cores.map(function () { return '1.75'; }),
      nozzle_temperature: cores.map(function () { return String(mat.temp); }),
      nozzle_temperature_initial_layer: cores.map(function () { return String(mat.temp); }),
      textured_plate_temp: cores.map(function () { return String(mat.mesa); }),
      textured_plate_temp_initial_layer: cores.map(function () { return String(mat.mesa); }),
      hot_plate_temp: cores.map(function () { return String(mat.mesa); }),
      hot_plate_temp_initial_layer: cores.map(function () { return String(mat.mesa); })
    };
    var cut = '<?xml version="1.0" encoding="utf-8"?>\n<objects>\n' +
      lista.map(function (ob) {
        return ' <object id="' + ob.partId + '">\n' +
          '  <cut_id id="0" check_sum="1" connectors_cnt="0"/>\n </object>';
      }).join('\n') + '\n</objects>\n';
    arquivos.push(
      { nome: '[Content_Types].xml', dados: cod.encode(
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n' +
        ' <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n' +
        ' <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>\n' +
        ' <Default Extension="png" ContentType="image/png"/>\n' +
        ' <Default Extension="gcode" ContentType="text/x.gcode"/>\n</Types>\n') },
      { nome: '_rels/.rels', dados: cod.encode(
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n' +
        ' <Relationship Target="/3D/3dmodel.model" Id="rel-1" ' +
        'Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n' +
        '</Relationships>\n') },
      { nome: '3D/3dmodel.model', dados: cod.encode(modelo) },
      { nome: '3D/_rels/3dmodel.model.rels', dados: cod.encode(
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n' +
        rels + '\n</Relationships>\n') },
      { nome: 'Metadata/model_settings.config', dados: cod.encode(modelSettings) },
      { nome: 'Metadata/project_settings.config', dados: cod.encode(JSON.stringify(projeto, null, 4)) },
      { nome: 'Metadata/cut_information.xml', dados: cod.encode(cut) },
      { nome: 'Metadata/slice_info.config', dados: cod.encode(
        '<?xml version="1.0" encoding="UTF-8"?>\n<config>\n  <header>\n' +
        '    <header_item key="X-BBL-Client-Type" value="slicer"/>\n' +
        '  </header>\n</config>\n') },
      { nome: 'Metadata/filament_sequence.json', dados: cod.encode(
        JSON.stringify({ plate_1: { nozzle_sequence: [], optimal_assignment: [], sequence: [] } })) },
      { nome: 'Metadata/plate_1.json', dados: cod.encode(JSON.stringify({
        bbox_all: [dx, dy, dx + geo.larguraMm, dy + geo.alturaMm],
        bbox_objects: [{ area: geo.larguraMm * geo.alturaMm,
          bbox: [dx, dy, dx + geo.larguraMm, dy + geo.alturaMm],
          id: 100, layer_height: 0.2, name: 'Chaveiro ' + geo.texto }],
        bed_type: 'textured_plate', filament_colors: cores, filament_ids: [],
        first_extruder: 0, first_layer_time: 0, is_seq_print: false,
        nozzle_diameter: 0.4, version: 2 })) }
    );
    return montarZipLocal(arquivos);
  }

  /* ---------- estimativas e preço (modelo declarado) ---------- */
  function estimativas(geo, estado) {
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    /* fração sólida declarada: peça fina de 3 mm (15 camadas) — topo/fundo
       sólidos + 3 paredes ocupam ≈78%; o miolo segue o preenchimento */
    var fracao = 0.78 + 0.22 * (estado.preenchimento / 100);
    var volImpresso = geo.volumeSolidoMm3 * fracao;
    var pesoG = volImpresso / 1000 * mat.dens;
    var trocas = Math.round((geo.nomeZ || NOME_Z) / CAMADA); /* 1 por camada do nome embutido */
    /* tempo: fluxo efetivo declarado 2,3 mm³/s + 36 s por troca + 1 min início */
    var tempoMin = volImpresso / 2.3 / 60 + trocas * 0.6 + 1;
    return { pesoG: pesoG, tempoMin: tempoMin, trocas: trocas,
             volImpressoMm3: volImpresso, fracaoSolida: fracao };
  }
  function preco(est, estado) {
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    var filamento = est.pesoG / 1000 * mat.kg;
    var maquina = est.tempoMin / 60 * 1.50;         /* hora-máquina CUSTO */
    var mao = (estado.maoMin || 5) / 60 * 20;       /* mão de obra R$20/h */
    var custo = (filamento + maquina + mao) / 0.90; /* perda 10%, sem embalagem */
    function faixa(mult) {
      var p = custo * mult;
      return { preco: p, margem: p - custo, margemPct: (p - custo) / p * 100,
               cartao: p * 1.05 };
    }
    return { filamento: filamento, maquina: maquina, mao: mao, custo: custo,
             atacado: faixa(1.7), feira: faixa(2.0), encomenda: faixa(2.4),
             kg: mat.kg };
  }

  /* ---------- tela ---------- */
  var estado = {
    texto: 'Sofia', icone: 'sem', oque: 'chaveiro', letra: 'cursiva',
    familia: FONTES[0].familia, comprimento: 50, material: 'PLA',
    preenchimento: 20, corBase: '#f8fafc', corNome: '#0d9488', maoMin: 5,
    furoDiametro: 3, furoLado: 'esquerda', furoDX: 0, furoDY: 0,
    espacamento: 0, borda: 0, espessuraBase: 3, alturaLetra: 1,
    imagemPosicao: 'depois', imagemTamanho: 100, formatoBase: 'contorno',
    fontePropria: null, imagemPropria: null
  };
  var geoAtual = null, giro = -24, incl = 0.55, zoom = 1, projAtual = null;
  var CHAVE = 'nvprint3d_personalizados_chaveiro_v1';
  function $(id) { return document.getElementById(id); }
  function fmt(n, casas) {
    return n.toFixed(casas == null ? 1 : casas).replace('.', ',');
  }
  function brl(n) { return 'R$ ' + n.toFixed(2).replace('.', ','); }
  function slug(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'chaveiro';
  }
  function salvar() {
    try {
      var copia = Object.assign({}, estado);
      delete copia.fontePropria; delete copia.imagemPropria;
      if (copia.icone === 'minha') copia.icone = 'sem';
      if (copia.letra === 'minha') { copia.letra = 'cursiva'; copia.familia = FONTES[0].familia; }
      localStorage.setItem(CHAVE, JSON.stringify(copia));
    } catch (e) { /* sem armazenamento: segue na sessão */ }
  }
  function restaurar() {
    try {
      var salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (salvo) Object.assign(estado, salvo);
      if (estado.icone === 'minha' && !estado.imagemPropria) estado.icone = 'sem';
    } catch (e) { /* padrão declarado */ }
  }

  function mascaraCanvas(m, cols, rows, cor) {
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    var img = ctx.createImageData(cols, rows);
    var rgb = [parseInt(cor.slice(1, 3), 16), parseInt(cor.slice(3, 5), 16),
               parseInt(cor.slice(5, 7), 16)];
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      if (!m[j * cols + i]) continue;
      var p = ((rows - 1 - j) * cols + i) * 4;
      img.data[p] = rgb[0]; img.data[p + 1] = rgb[1]; img.data[p + 2] = rgb[2];
      img.data[p + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }
  function escurecer(cor, f) {
    var rgb = [1, 3, 5].map(function (o) {
      return Math.round(parseInt(cor.slice(o, o + 2), 16) * f);
    });
    return 'rgb(' + rgb.join(',') + ')';
  }
  function desenharPrevia() {
    var canvas = $('cnCanvas'); if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#eef2f7'; ctx.fillRect(0, 0, W, H);
    var sec = $('abaChaveiro');
    if (!geoAtual || geoAtual.erro) {
      ctx.fillStyle = '#6b7280'; ctx.font = '600 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Digite o texto p/ ver a prévia', W / 2, H / 2);
      return;
    }
    var geo = geoAtual;
    var a = giro * Math.PI / 180;
    var ex = [Math.cos(a), Math.sin(a) * incl];
    var ey = [-Math.sin(a), -Math.cos(a) * incl]; /* y da peca p/ longe = cima da tela */
    var Wmm = geo.cols * RES, Hmm = geo.rows * RES;
    var larguraPx = Math.abs(ex[0]) * geo.larguraMm + Math.abs(ey[0]) * geo.alturaMm;
    var alturaPx = Math.abs(ex[1]) * geo.larguraMm + Math.abs(ey[1]) * geo.alturaMm;
    var k = Math.min((W - 90) / Math.max(larguraPx, 1), (H - 130) / Math.max(alturaPx, 1)) * zoom;
    var cx = W / 2, cy = H / 2 - 8;
    function proj(xMm, yMm, zMm) {
      var dx = xMm - Wmm / 2, dy = yMm - Hmm / 2;
      return [cx + (dx * ex[0] + dy * ey[0]) * k,
              cy + (dx * ex[1] + dy * ey[1]) * k - (zMm || 0) * k * 0.9];
    }
    projAtual = { ex: ex, ey: ey, k: k, cx: cx, cy: cy, Wmm: Wmm, Hmm: Hmm };
    /* grade da mesa (10 mm) */
    ctx.strokeStyle = '#d7dee8'; ctx.lineWidth = 1;
    var gx, gy, p1, p2;
    for (gx = -40; gx <= geo.larguraMm + 40; gx += 10) {
      p1 = proj(gx, -30, 0); p2 = proj(gx, geo.alturaMm + 30, 0);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }
    for (gy = -30; gy <= geo.alturaMm + 30; gy += 10) {
      p1 = proj(-40, gy, 0); p2 = proj(geo.larguraMm + 40, gy, 0);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }
    /* peça pronta vista pela face do nome: base + nome embutido.
       Silhueta extrudada em passos (lateral), depois a face. */
    var bb = bboxMascara(geo.mascBase, geo.cols, geo.rows);
    function recorte(m, cor) {
      var c = mascaraCanvas(m, geo.cols, geo.rows, cor);
      var rec = novoCanvas(bb.i1 - bb.i0 + 1, bb.j1 - bb.j0 + 1);
      rec.getContext('2d').drawImage(c, bb.i0, geo.rows - 1 - bb.j1,
        bb.i1 - bb.i0 + 1, bb.j1 - bb.j0 + 1, 0, 0, bb.i1 - bb.i0 + 1, bb.j1 - bb.j0 + 1);
      return rec;
    }
    var imgBase = recorte(geo.mascBase, estado.corBase);
    var imgNome = recorte(geo.mascNome, estado.corNome);
    var imgLateral = recorte(geo.mascBase, '#000000');
    /* tinge a lateral com a cor da base escurecida */
    var latCtx = imgLateral.getContext('2d');
    latCtx.globalCompositeOperation = 'source-in';
    latCtx.fillStyle = escurecer(estado.corBase, 0.72);
    latCtx.fillRect(0, 0, imgLateral.width, imgLateral.height);
    function desenharFace(img, zMm) {
      var origem = proj(bb.i0 * RES, (bb.j1 + 1) * RES, zMm);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.setTransform(ex[0] * k * RES, ex[1] * k * RES,
                       -ey[0] * k * RES, -ey[1] * k * RES,
                       origem[0], origem[1]);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }
    var passos = 14;
    for (var passo = 0; passo <= passos; passo++)
      desenharFace(imgLateral, geo.espessuraMm * passo / passos);
    desenharFace(imgBase, geo.espessuraMm);
    desenharFace(imgNome, geo.espessuraMm);
    /* cotas */
    ctx.fillStyle = '#374151'; ctx.font = '600 21px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(fmt(geo.larguraMm) + ' × ' + fmt(geo.alturaMm, 0) + ' × ' +
      fmt(geo.espessuraMm, 0) + ' mm', 16, H - 16);
    /* marcador do furo arrastavel (v16, pedido do Marco) */
    var furoTela = proj(geo.furoCx, geo.rows * RES - geo.furoCy, geo.espessuraMm);
    ctx.save();
    ctx.strokeStyle = '#0d9488'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(furoTela[0], furoTela[1], Math.max(15, geo.raioOlhal * k), 0, Math.PI * 2);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#0d9488';
    ctx.beginPath(); ctx.arc(furoTela[0], furoTela[1], 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (sec) {
      sec.setAttribute('data-giro', String(Math.round(giro)));
      sec.setAttribute('data-furo-tela', Math.round(furoTela[0]) + ',' +
        Math.round(furoTela[1]) + ',' + Math.round(Math.max(15, geo.raioOlhal * k)));
    }
  }

  function baixar(blob, nome) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function atualizar() {
    geoAtual = gerar(estado);
    var sec = $('abaChaveiro'), msg = $('cnMsg');
    var botoes = ['cnBaixar3mf', 'cnBaixarStl', 'cnBaixarPartes', 'cnPrecoBtn'];
    if (geoAtual.erro) {
      if (msg) { msg.className = 'erro'; msg.textContent = geoAtual.erro; msg.style.display = ''; }
      botoes.forEach(function (id) { if ($(id)) $(id).disabled = true; });
      ['cnTamanho', 'cnPeso', 'cnTempo', 'cnTrocas'].forEach(function (id) {
        if ($(id)) $(id).textContent = '—';
      });
      if (sec) { sec.setAttribute('data-erro', '1'); }
      desenharPrevia();
      return;
    }
    botoes.forEach(function (id) { if ($(id)) $(id).disabled = false; });
    var est = estimativas(geoAtual, estado);
    $('cnTamanho').textContent = fmt(geoAtual.larguraMm) + ' × ' +
      fmt(geoAtual.alturaMm, 0) + ' × ' + fmt(geoAtual.espessuraMm, 0) + ' mm';
    $('cnPeso').textContent = fmt(est.pesoG) + ' g';
    $('cnTempo').textContent = Math.round(est.tempoMin) + ' min';
    $('cnTrocas').textContent = String(est.trocas);
    var avisos = (geoAtual.avisos || []).slice();
    if (geoAtual.paredeOlhal < PAREDE_MIN - 0.01)
      avisos.push('Parede do olhal fina: ' + fmt(geoAtual.paredeOlhal) + ' mm.');
    if (geoAtual.tracoMm < TRACO_MIN)
      avisos.push('Traço da letra estimado em ' + fmt(geoAtual.tracoMm) +
        ' mm (abaixo de 1,5 mm): aumente o comprimento ou encurte o texto.');
    if (geoAtual.ligacao)
      avisos.push('Incluímos uma barra de ligação atrás do nome p/ a peça ' +
        'não sair em ilhas soltas (solução nossa).');
    if (msg) {
      if (avisos.length) {
        msg.className = 'aviso'; msg.textContent = avisos.join(' ');
        msg.style.display = '';
      } else msg.style.display = 'none';
    }
    if (sec) {
      sec.removeAttribute('data-erro');
      sec.setAttribute('data-texto', estado.texto);
      sec.setAttribute('data-icone', estado.icone);
      sec.setAttribute('data-imagem-propria',
        estado.imagemPropria ? estado.imagemPropria.nome : '');
      sec.setAttribute('data-letra', estado.letra);
      sec.setAttribute('data-comprimento', String(estado.comprimento));
      sec.setAttribute('data-tamanho', fmt(geoAtual.larguraMm) + 'x' +
        fmt(geoAtual.alturaMm) + 'x' + fmt(geoAtual.espessuraMm));
      sec.setAttribute('data-peso', fmt(est.pesoG, 2));
      sec.setAttribute('data-tempo', fmt(est.tempoMin, 1));
      sec.setAttribute('data-trocas', String(est.trocas));
      sec.setAttribute('data-traco', fmt(geoAtual.tracoMm, 2));
      sec.setAttribute('data-material', estado.material);
      sec.setAttribute('data-preenchimento', String(estado.preenchimento));
      sec.setAttribute('data-furo', fmt(geoAtual.furoDiametro, 1));
      sec.setAttribute('data-furo-lado', geoAtual.furoLado);
      sec.setAttribute('data-furo-cx', fmt(geoAtual.furoCx, 2));
      sec.setAttribute('data-furo-cy', fmt(geoAtual.furoCy, 2));
      sec.setAttribute('data-furo-dx', fmt(geoAtual.furoDX, 2));
      sec.setAttribute('data-furo-dy', fmt(geoAtual.furoDY, 2));
      sec.setAttribute('data-parede-olhal', fmt(geoAtual.paredeOlhal, 2));
      sec.setAttribute('data-espacamento', fmt(geoAtual.espacamento, 2));
      sec.setAttribute('data-borda', fmt(geoAtual.bordaPedida, 2));
      sec.setAttribute('data-offset', fmt(geoAtual.offsetMm, 2));
      sec.setAttribute('data-espessura', fmt(geoAtual.espessuraMm, 2));
      sec.setAttribute('data-altura-letra', fmt(geoAtual.nomeZ, 2));
      sec.setAttribute('data-imagem-posicao', geoAtual.imagemPosicao);
      sec.setAttribute('data-imagem-tamanho', String(geoAtual.imagemTamanho));
      sec.setAttribute('data-formato-base', geoAtual.formatoBase);
      sec.setAttribute('data-cor-base', estado.corBase);
      sec.setAttribute('data-cor-nome', estado.corNome);
    }
    desenharPrevia();
    if ($('cnPreco') && $('cnPreco').style.display !== 'none') mostrarPreco();
    salvar();
  }
  function mostrarPreco() {
    if (!geoAtual || geoAtual.erro) return;
    var est = estimativas(geoAtual, estado);
    var p = preco(est, estado);
    function linha(nome, f) {
      return '<tr><td>' + nome + '</td><td><strong>' + brl(f.preco) + '</strong></td>' +
        '<td>' + brl(f.margem) + ' (' + fmt(f.margemPct, 0) + '%)</td>' +
        '<td>' + brl(f.cartao) + '</td></tr>';
    }
    $('cnPreco').innerHTML =
      '<p class="meta">Conta visível (padrão Marco): filamento ' + estado.material +
      ' ' + brl(p.kg) + '/kg × ' + fmt(est.pesoG) + ' g = ' + brl(p.filamento) +
      ' · máquina ' + Math.round(est.tempoMin) + ' min × R$ 1,50/h (custo) = ' +
      brl(p.maquina) + ' · mão de obra ' + estado.maoMin + ' min × R$ 20/h = ' +
      brl(p.mao) + ' · sem embalagem · perda 10% (÷0,90).</p>' +
      '<p><strong>Custo total: ' + brl(p.custo) + '</strong></p>' +
      '<div class="tabela-rolavel"><table><tr><th>Preço</th><th>Valor</th>' +
      '<th>Margem</th><th>No cartão (+5%)</th></tr>' +
      linha('Atacado ×1,7', p.atacado) + linha('Feira ×2,0', p.feira) +
      linha('Encomenda ×2,4', p.encomenda) + '</table></div>';
    $('cnPreco').style.display = '';
  }

  function montarGradeIcones() {
    var grade = $('cnIcones'); if (!grade) return;
    grade.innerHTML = '';
    function botao(id, nome, icone) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cn-icone'; b.title = nome;
      b.setAttribute('data-icone', id);
      b.setAttribute('aria-label', 'Imagem depois do nome: ' + nome);
      if (icone) {
        var c = novoCanvas(72, 72);
        desenharIcone(c.getContext('2d'), icone, 36, 36, 30, '#111827');
        b.appendChild(c);
      } else b.textContent = 'Sem';
      if (estado.icone === id) b.classList.add('selecionado');
      b.addEventListener('click', function () {
        estado.icone = id;
        grade.querySelectorAll('.cn-icone').forEach(function (x) {
          x.classList.toggle('selecionado', x.getAttribute('data-icone') === id);
        });
        atualizar();
      });
      grade.appendChild(b);
    }
    botao('sem', 'Sem imagem', null);
    if (estado.imagemPropria) {
      var bMinha = document.createElement('button');
      bMinha.type = 'button'; bMinha.className = 'cn-icone';
      bMinha.title = 'Minha imagem SVG: ' + estado.imagemPropria.nome;
      bMinha.setAttribute('data-icone', 'minha');
      bMinha.setAttribute('aria-label', 'Imagem depois do nome: minha imagem SVG');
      var cMinha = novoCanvas(72, 72), xMinha = cMinha.getContext('2d');
      var fonte = novoCanvas(estado.imagemPropria.cols, estado.imagemPropria.rows);
      var xFonte2 = fonte.getContext('2d');
      var imgF = xFonte2.createImageData(fonte.width, fonte.height);
      for (var k2 = 0; k2 < estado.imagemPropria.mascara.length; k2++)
        if (estado.imagemPropria.mascara[k2]) {
          imgF.data[k2 * 4] = 17; imgF.data[k2 * 4 + 1] = 24;
          imgF.data[k2 * 4 + 2] = 39; imgF.data[k2 * 4 + 3] = 255;
        }
      xFonte2.putImageData(imgF, 0, 0);
      xMinha.drawImage(fonte, 6, 6, 60, 60);
      bMinha.appendChild(cMinha);
      if (estado.icone === 'minha') bMinha.classList.add('selecionado');
      bMinha.addEventListener('click', function () {
        estado.icone = 'minha'; montarGradeIcones(); atualizar();
      });
      grade.appendChild(bMinha);
    }
    ICONES.forEach(function (ic) { botao(ic.id, ic.nome, ic); });
  }

  function mostrarAba(qual) {
    var mapa = { kit: 'abaKit', chaveiro: 'abaChaveiro',
                 'chaveiro-imagem': 'abaChaveiroImagem', caneca: 'abaCaneca',
                 letreiro: 'abaLetreiro', 'placa-qr': 'abaPlacaQr' };
    Object.keys(mapa).forEach(function (chave) {
      var el = $(mapa[chave]);
      if (el) el.style.display = chave === qual ? '' : 'none';
    });
    document.querySelectorAll('nav.abas button[data-aba]').forEach(function (b) {
      var ativa = b.getAttribute('data-aba') === qual;
      b.classList.toggle('ativa', ativa);
      if (ativa) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    if (qual === 'chaveiro') atualizar();
    if (qual === 'chaveiro-imagem' && window.ChaveiroImagem)
      window.ChaveiroImagem.atualizar();
    if (qual === 'caneca' && window.Caneca) window.Caneca.atualizar();
    if (qual === 'letreiro' && window.LetreiroLed) window.LetreiroLed.atualizar();
    if (qual === 'placa-qr' && window.PlacaQr) window.PlacaQr.atualizar();
  }

  /* ---------- SVG proprio do usuario (v16, pedido do Marco:
     "buscar imagem svg em outro lugar no computador") ----------
     Tudo local; script/link externo/imagem embutida removidos
     (mesmo criterio do Kit Escolar); contorno simples vira relevo
     na cor do nome; complexo demais e recusado com aviso claro. */
  function statusSvgNome(texto, erro) {
    var el = $('cnSvgStatus');
    if (el) {
      el.textContent = texto;
      el.style.color = erro ? '#b91c1c' : '';
      el.style.fontWeight = erro ? '700' : '';
    }
    var rem = $('cnSvgRemover');
    if (rem) rem.style.display = estado.imagemPropria ? '' : 'none';
  }
  function processarSvgNome(arquivo) {
    if (!arquivo) return;
    if (!/\.svg$/i.test(arquivo.name) && arquivo.type !== 'image/svg+xml') {
      statusSvgNome('Arquivo não aceito: busque um arquivo .svg do computador.', true);
      return;
    }
    arquivo.text().then(function (texto) {
      var doc = new DOMParser().parseFromString(texto, 'image/svg+xml');
      var raiz = doc.documentElement;
      if (!raiz || raiz.tagName.toLowerCase() !== 'svg' ||
          doc.querySelector('parsererror'))
        throw new Error('arquivo não é um SVG válido');
      if (raiz.querySelector('image, text, foreignObject'))
        throw new Error('esse SVG tem foto/imagem embutida ou texto convertido ' +
          'em imagem — aqui ele precisa ser desenho em vetor (contorno simples). ' +
          'Exporte como vetor, sem foto e sem texto, e busque de novo');
      var permitidas = ['svg', 'g', 'path', 'rect', 'circle', 'ellipse',
        'polygon', 'polyline', 'line'];
      var formas = 0, comandos = 0;
      Array.prototype.slice.call(raiz.querySelectorAll('*')).forEach(function (el) {
        var tag = el.tagName.toLowerCase();
        if (permitidas.indexOf(tag) < 0) { el.remove(); return; }
        if (tag !== 'g' && tag !== 'svg') formas++;
        if (tag === 'path')
          comandos += ((el.getAttribute('d') || '')
            .match(/[MmLlHhVvCcSsQqTtAaZz]/g) || []).length;
        Array.prototype.slice.call(el.attributes).forEach(function (at) {
          var nomeAt = at.name.toLowerCase();
          if (nomeAt.indexOf('on') === 0 || nomeAt === 'href' ||
              nomeAt.indexOf('xlink') === 0 || nomeAt === 'style' ||
              /url\s*\(/i.test(at.value))
            el.removeAttribute(at.name);
        });
        if (tag !== 'g' && tag !== 'svg') {
          var preench = (el.getAttribute('fill') || '').toLowerCase();
          var traco = (el.getAttribute('stroke') || '').toLowerCase();
          if (preench !== 'none') el.setAttribute('fill', '#000');
          if (traco && traco !== 'none') {
            el.setAttribute('stroke', '#000');
            if (!el.getAttribute('stroke-width'))
              el.setAttribute('stroke-width', '2');
          }
          if (preench === 'none' && (!traco || traco === 'none'))
            el.setAttribute('stroke', '#000');
        }
      });
      if (!formas)
        throw new Error('não achei desenho em vetor nesse SVG (só contorno ' +
          'simples serve aqui)');
      if (formas > 80 || comandos > 3000)
        throw new Error('esse SVG é complexo demais p/ virar relevo limpo ' +
          '(' + formas + ' formas). Simplifique o desenho (menos detalhes, ' +
          'traço grosso) ou use a aba Chaveiro com imagem, que separa cores');
      raiz.setAttribute('width', '400'); raiz.setAttribute('height', '400');
      raiz.style.position = 'fixed'; raiz.style.left = '-9999px';
      raiz.style.top = '0'; raiz.style.opacity = '0';
      document.body.appendChild(raiz);
      var caixa;
      try { caixa = raiz.getBBox(); } catch (e) { caixa = null; }
      document.body.removeChild(raiz);
      if (!caixa || !(caixa.width > 0) || !(caixa.height > 0))
        throw new Error('não consegui medir as formas do SVG');
      var aspecto = caixa.width / caixa.height;
      var largPx = 480, altPx = Math.max(24, Math.round(480 / aspecto));
      if (altPx > 480) { altPx = 480; largPx = Math.max(24, Math.round(480 * aspecto)); }
      raiz.removeAttribute('style');
      raiz.setAttribute('viewBox',
        caixa.x + ' ' + caixa.y + ' ' + caixa.width + ' ' + caixa.height);
      raiz.setAttribute('width', String(largPx));
      raiz.setAttribute('height', String(altPx));
      var serial = new XMLSerializer().serializeToString(raiz);
      var url = URL.createObjectURL(new Blob([serial], { type: 'image/svg+xml' }));
      var img = new Image();
      img.onload = function () {
        try {
          var c = novoCanvas(largPx, altPx);
          var ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, largPx, altPx);
          var dados = ctx.getImageData(0, 0, largPx, altPx).data;
          var mascara = new Uint8Array(largPx * altPx), acesos = 0;
          for (var k = 0; k < largPx * altPx; k++) {
            mascara[k] = dados[k * 4 + 3] > 128 ? 1 : 0;
            if (mascara[k]) acesos++;
          }
          if (!acesos) throw new Error('a imagem ficou vazia ao converter');
          estado.imagemPropria = { nome: arquivo.name, mascara: mascara,
            cols: largPx, rows: altPx, aspecto: aspecto };
          estado.icone = 'minha';
          montarGradeIcones();
          statusSvgNome('Imagem SVG "' + arquivo.name + '" aplicada em relevo ' +
            'na cor do nome. Posição (antes/depois) e tamanho ficam nos Ajustes ' +
            'da peça. Fica só nesta sessão, nada foi enviado. P/ trocar, busque ' +
            'outro SVG; p/ tirar, toque em Remover imagem SVG.');
          atualizar();
        } catch (e) {
          statusSvgNome('Não consegui usar esse SVG: ' + e.message, true);
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        statusSvgNome('Não consegui desenhar esse SVG. Tente uma figura ' +
          'simples de silhueta, exportada como vetor.', true);
      };
      img.src = url;
    }).catch(function (e) {
      statusSvgNome('Não consegui usar esse arquivo: ' + e.message + '.', true);
    });
  }

  function ligar() {
    restaurar();
    /* controles a partir do estado salvo/padrão */
    $('cnTexto').value = estado.texto;
    $('cnLetra').value = estado.letra;
    $('cnComprimento').value = estado.comprimento;
    $('cnMaterial').value = estado.material;
    $('cnPreenchimento').value = String(estado.preenchimento);
    $('cnCorBase').value = estado.corBase;
    $('cnCorNome').value = estado.corNome;
    $('cnMaoMin').value = estado.maoMin;
    /* ajustes v15: sliders/selects a partir do estado */
    function mostrarValor(id, texto) { if ($(id)) $(id).textContent = texto; }
    function textoMm(v, casas) { return fmt(+v, casas == null ? 1 : casas) + ' mm'; }
    var RANGES = [
      ['cnFuroDiam', 'furoDiametro', function (v) { return 'Ø ' + textoMm(v); }],
      ['cnFuroDX', 'furoDX', function (v) { return textoMm(v); }],
      ['cnFuroDY', 'furoDY', function (v) { return textoMm(v); }],
      ['cnEspacamento', 'espacamento', function (v) {
        return (+v > 0 ? '+' : '') + textoMm(v, 2); }],
      ['cnBorda', 'borda', function (v) {
        return +v === 0 ? 'automática' : textoMm(v); }],
      ['cnEspessura', 'espessuraBase', textoMm],
      ['cnAlturaLetra', 'alturaLetra', textoMm],
      ['cnImagemTamanho', 'imagemTamanho', function (v) { return v + '%'; }]
    ];
    RANGES.forEach(function (r) {
      var el = $(r[0]); if (!el) return;
      el.value = estado[r[1]];
      mostrarValor(r[0] + 'Val', r[2](estado[r[1]]));
      el.addEventListener('input', function () {
        estado[r[1]] = +this.value;
        mostrarValor(r[0] + 'Val', r[2](this.value));
        atualizar();
      });
    });
    [['cnFuroLado', 'furoLado'], ['cnImagemPosicao', 'imagemPosicao'],
     ['cnFormatoBase', 'formatoBase']].forEach(function (r) {
      var el = $(r[0]); if (!el) return;
      el.value = estado[r[1]];
      el.addEventListener('change', function () {
        estado[r[1]] = this.value; atualizar();
      });
    });
    /* paleta rápida de cores (base/nome) + cor livre nos inputs */
    var PALETA = ['#f8fafc', '#111827', '#0d9488', '#16a34a', '#2563eb',
      '#db2777', '#dc2626', '#f59e0b', '#7c3aed', '#92400e'];
    [['cnPaletaBase', 'corBase', 'cnCorBase'],
     ['cnPaletaNome', 'corNome', 'cnCorNome']].forEach(function (cfg) {
      var caixa = $(cfg[0]); if (!caixa) return;
      PALETA.forEach(function (cor) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'cn-cor-amostra';
        b.style.background = cor; b.title = cor;
        b.setAttribute('data-cor', cor);
        b.setAttribute('aria-label', 'Cor ' + cor);
        b.addEventListener('click', function () {
          estado[cfg[1]] = cor; $(cfg[2]).value = cor; atualizar();
        });
        caixa.appendChild(b);
      });
    });
    montarGradeIcones();

    document.querySelectorAll('nav.abas button[data-aba]').forEach(function (b) {
      b.addEventListener('click', function () {
        var qual = b.getAttribute('data-aba');
        if (history.replaceState)
          history.replaceState(null, '', '#' + qual);
        mostrarAba(qual);
      });
    });
    $('cnTexto').addEventListener('input', function () {
      estado.texto = this.value; atualizar();
    });
    $('cnOque').addEventListener('change', function () { estado.oque = this.value; });
    $('cnLetra').addEventListener('change', function () {
      estado.letra = this.value;
      var f = FONTES.filter(function (x) { return x.id === estado.letra; })[0];
      if (f) estado.familia = f.familia;
      else if (estado.letra === 'minha' && estado.fontePropria)
        estado.familia = estado.fontePropria;
      atualizar();
    });
    function mudarComprimento(v) {
      estado.comprimento = Math.max(30, Math.min(120, Math.round(v) || 50));
      $('cnComprimento').value = estado.comprimento;
      atualizar();
    }
    $('cnComprimento').addEventListener('input', function () {
      mudarComprimento(+this.value);
    });
    $('cnMenos').addEventListener('click', function () { mudarComprimento(estado.comprimento - 5); });
    $('cnMais').addEventListener('click', function () { mudarComprimento(estado.comprimento + 5); });
    $('cnMaterial').addEventListener('change', function () {
      estado.material = this.value; atualizar();
    });
    $('cnPreenchimento').addEventListener('change', function () {
      estado.preenchimento = +this.value; atualizar();
    });
    $('cnCorBase').addEventListener('input', function () {
      estado.corBase = this.value; atualizar();
    });
    $('cnCorNome').addEventListener('input', function () {
      estado.corNome = this.value; atualizar();
    });
    $('cnMaoMin').addEventListener('input', function () {
      estado.maoMin = Math.max(0, +this.value || 0); atualizar();
    });
    /* usar minha fonte: local, sem servidor */
    $('cnFonteBtn').addEventListener('click', function () { $('cnFonteArquivo').click(); });
    $('cnFonteArquivo').addEventListener('change', function () {
      var arq = this.files && this.files[0];
      var msg = $('cnMsg');
      if (!arq) return;
      if (!/\.(ttf|otf|woff2?)$/i.test(arq.name)) {
        msg.className = 'erro'; msg.style.display = '';
        msg.textContent = 'Fonte não aceita: envie um arquivo .ttf, .otf ou .woff.';
        return;
      }
      arq.arrayBuffer().then(function (buf) {
        var ff = new FontFace('NV Fonte Minha', buf);
        return ff.load().then(function (carregada) {
          document.fonts.add(carregada);
          estado.fontePropria = "'NV Fonte Minha'";
          estado.familia = estado.fontePropria;
          estado.letra = 'minha';
          var sel = $('cnLetra');
          if (!sel.querySelector('option[value="minha"]')) {
            var op = document.createElement('option');
            op.value = 'minha'; op.textContent = 'Minha fonte (' + arq.name + ')';
            sel.appendChild(op);
          }
          sel.value = 'minha';
          atualizar();
        });
      }).catch(function () {
        msg.className = 'erro'; msg.style.display = '';
        msg.textContent = 'Não consegui ler essa fonte. Confira se o arquivo ' +
          'é uma fonte válida (.ttf/.otf/.woff) e tente outra.';
      });
      this.value = '';
    });
    /* buscar SVG no computador (v16) */
    if ($('cnSvgBtn')) $('cnSvgBtn').addEventListener('click', function () {
      $('cnSvgArquivo').click();
    });
    if ($('cnSvgArquivo')) $('cnSvgArquivo').addEventListener('change', function () {
      processarSvgNome(this.files && this.files[0]);
      this.value = '';
    });
    if ($('cnSvgRemover')) $('cnSvgRemover').addEventListener('click', function () {
      estado.imagemPropria = null;
      if (estado.icone === 'minha') estado.icone = 'sem';
      montarGradeIcones();
      statusSvgNome('Imagem SVG removida. Voltaram os desenhos da grade. ' +
        'P/ usar outra, toque em Buscar SVG no computador.');
      atualizar();
    });
    /* prévia (v16): arrastar NO furo move o olhal (pedido do Marco),
       arrastar FORA gira, roda/pinça dá zoom */
    var canvas = $('cnCanvas'), arrastando = null, ponteiros = new Map();
    var pincaDist = 0;
    function posCanvas(e) {
      var r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) * canvas.width / r.width,
              (e.clientY - r.top) * canvas.height / r.height];
    }
    function pertoDoFuro(px, py) {
      if (!geoAtual || geoAtual.erro || !projAtual) return false;
      var sec = $('abaChaveiro');
      var ft = (sec.getAttribute('data-furo-tela') || '').split(',').map(Number);
      if (ft.length < 3) return false;
      return Math.hypot(px - ft[0], py - ft[1]) <= Math.max(30, ft[2] * 1.2);
    }
    function sincronizarFuroUI() {
      if ($('cnFuroLado')) $('cnFuroLado').value = estado.furoLado;
      [['cnFuroDX', estado.furoDX], ['cnFuroDY', estado.furoDY]].forEach(function (r) {
        var el = $(r[0]); if (!el) return;
        el.value = r[1];
        mostrarValor(r[0] + 'Val', textoMm(r[1]));
      });
    }
    function moverFuroPara(px, py) {
      if (!geoAtual || geoAtual.erro || !projAtual) return;
      var pr = projAtual;
      var u = (px - pr.cx) / pr.k;
      var v = (py - pr.cy + geoAtual.espessuraMm * pr.k * 0.9) / pr.k;
      var det = pr.ex[0] * pr.ey[1] - pr.ex[1] * pr.ey[0];
      if (Math.abs(det) < 1e-6) return;
      var dx = (u * pr.ey[1] - v * pr.ey[0]) / det;
      var dy = (pr.ex[0] * v - pr.ex[1] * u) / det;
      var xMm = dx + pr.Wmm / 2;
      var yProj = dy + pr.Hmm / 2; /* proj Y cresce p/ o topo da peca */
      var cyTopo = geoAtual.rows * RES - yProj; /* furoCy e medido do topo */
      estado.furoLado = xMm < geoAtual.comprimentoMm / 2 ? 'esquerda' : 'direita';
      var padraoCx = estado.furoLado === 'esquerda'
        ? geoAtual.raioOlhal : geoAtual.comprimentoMm - geoAtual.raioOlhal;
      estado.furoDX = Math.max(-30, Math.min(30,
        Math.round((xMm - padraoCx) * 2) / 2));
      estado.furoDY = Math.max(-30, Math.min(30,
        Math.round((cyTopo - geoAtual.furoCyPadrao) * 2) / 2));
      sincronizarFuroUI();
      atualizar();
      /* se o limite cortou o arrasto, sliders voltam ao efetivo (sync 2 vias) */
      if (geoAtual && !geoAtual.erro &&
          (Math.abs(estado.furoDX - geoAtual.furoDX) > 0.01 ||
           Math.abs(estado.furoDY - geoAtual.furoDY) > 0.01)) {
        estado.furoDX = Math.round(geoAtual.furoDX * 2) / 2;
        estado.furoDY = Math.round(geoAtual.furoDY * 2) / 2;
        sincronizarFuroUI();
      }
    }
    canvas.addEventListener('pointerdown', function (e) {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* toque sintetico */ }
      var pos = posCanvas(e);
      ponteiros.set(e.pointerId, pos);
      if (ponteiros.size === 2) {
        var pts = Array.from(ponteiros.values());
        pincaDist = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
        arrastando = null;
        return;
      }
      if (pertoDoFuro(pos[0], pos[1])) {
        arrastando = { modo: 'furo' };
        canvas.style.cursor = 'grabbing';
      } else {
        arrastando = { modo: 'giro', x: e.clientX, y: e.clientY, giro: giro, incl: incl };
        canvas.style.cursor = 'grabbing';
      }
    });
    canvas.addEventListener('pointermove', function (e) {
      var pos = posCanvas(e);
      if (ponteiros.has(e.pointerId)) ponteiros.set(e.pointerId, pos);
      if (ponteiros.size === 2) {
        var pts = Array.from(ponteiros.values());
        var d2 = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
        if (pincaDist > 0 && d2 > 0) {
          zoom = Math.max(0.6, Math.min(2.2, zoom * d2 / pincaDist));
          desenharPrevia();
        }
        pincaDist = d2;
        return;
      }
      if (!arrastando) {
        canvas.style.cursor = pertoDoFuro(pos[0], pos[1]) ? 'move' : 'grab';
        return;
      }
      if (arrastando.modo === 'furo') { moverFuroPara(pos[0], pos[1]); return; }
      giro = Math.max(-80, Math.min(80, arrastando.giro + (e.clientX - arrastando.x) * 0.35));
      incl = Math.max(0.18, Math.min(0.95, arrastando.incl + (e.clientY - arrastando.y) * 0.003));
      desenharPrevia();
    });
    function soltarPonteiro(e) {
      ponteiros.delete(e.pointerId);
      if (ponteiros.size < 2) pincaDist = 0;
      if (arrastando && arrastando.modo === 'furo') {
        atualizar();
        if (geoAtual && !geoAtual.erro) {
          estado.furoDX = Math.round(geoAtual.furoDX * 2) / 2;
          estado.furoDY = Math.round(geoAtual.furoDY * 2) / 2;
          sincronizarFuroUI();
        }
      }
      arrastando = null;
      canvas.style.cursor = 'grab';
    }
    canvas.addEventListener('pointerup', soltarPonteiro);
    canvas.addEventListener('pointercancel', soltarPonteiro);
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      zoom = Math.max(0.6, Math.min(2.2, zoom * (e.deltaY < 0 ? 1.08 : 0.93)));
      desenharPrevia();
    }, { passive: false });
    $('cnExpandir').addEventListener('click', function () {
      var alvo = $('cnPreviaCaixa');
      if (alvo.requestFullscreen) alvo.requestFullscreen().catch(function () {});
    });
    $('cnBaixarPng').addEventListener('click', function () {
      canvas.toBlob(function (blob) {
        if (blob) baixar(blob, 'chaveiro-' + slug(estado.texto) + '-previa.png');
      }, 'image/png');
    });
    /* downloads */
    function nomeArquivo(ext) { return 'chaveiro-' + slug(estado.texto) + ext; }
    $('cnBaixar3mf').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro) return;
      montar3mf(geoAtual, partesExportacao(geoAtual), estado)
        .then(function (blob) { baixar(blob, nomeArquivo('.3mf')); });
    });
    $('cnBaixarStl').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro) return;
      var p = partesExportacao(geoAtual);
      baixar(new Blob([stlBinario(p.base.concat(p.nome))],
        { type: 'model/stl' }), nomeArquivo('.stl'));
    });
    $('cnBaixarPartes').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro) return;
      var p = partesExportacao(geoAtual);
      var arquivos = [
        { nome: 'base.stl', dados: stlBinario(p.base) },
        { nome: 'nome.stl', dados: stlBinario(p.texto) }
      ];
      if (estado.icone !== 'sem')
        arquivos.push({ nome: 'icone.stl', dados: stlBinario(p.icone) });
      arquivos.push({ nome: 'LEIA-ME.txt', dados: new TextEncoder().encode(
        'Chaveiro com nome — NVPrint3d Personalizados\n' +
        'Um STL por parte: base.stl (cor 1), nome.stl' +
        (estado.icone !== 'sem' ? ' e icone.stl' : '') + ' (cor 2).\n' +
        'Arquivo virado: o nome sai encostado na mesa (Z=0), a face fica ' +
        'lisa e imprime sem suporte. Abra as partes JUNTAS no OrcaSlicer/' +
        'Bambu Studio, na mesma posição, e atribua um filamento p/ cada ' +
        'parte — ou use o 3MF, que já vem montado com as cores separadas.\n' +
        'Nome embutido exige impressora com troca automática de cor.\n') });
      montarZipLocal(arquivos).then(function (blob) {
        baixar(blob, nomeArquivo('-partes.zip'));
      });
    });
    $('cnPrecoBtn').addEventListener('click', mostrarPreco);
    /* fontes embutidas: redesenha quando carregarem de verdade */
    if (document.fonts && document.fonts.load) {
      Promise.all(FONTES.map(function (f) {
        return document.fonts.load('40px ' + f.familia.split(',')[0]);
      })).then(function () { atualizar(); }).catch(function () {});
    }
    mostrarAba(location.hash === '#chaveiro' ? 'chaveiro'
      : location.hash === '#chaveiro-imagem' ? 'chaveiro-imagem'
      : location.hash === '#caneca' ? 'caneca'
      : location.hash === '#letreiro' ? 'letreiro'
      : location.hash === '#placa-qr' ? 'placa-qr' : 'kit');
    atualizar();
  }

  window.ChaveiroNome = {
    gerar: gerar, partesExportacao: partesExportacao,
    estimativas: estimativas, preco: preco, atualizar: atualizar,
    mostrarAba: mostrarAba,
    estado: function () { return estado; },
    geo: function () { return geoAtual; },
    ICONES: ICONES.map(function (i) { return i.id; }),
    FONTES: FONTES
  };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
