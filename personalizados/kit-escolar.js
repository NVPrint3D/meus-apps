/* NVPrint3d Personalizados (app separado, sem login) — Kit Escolar
   Volta às Aulas. Gerador próprio: grade de alturas de 0,25 mm, base e
   letras em STLs separados por cor (multipartes sem AMS, colar as letras
   sobre a base). Roda no navegador, sem servidor; dados só neste aparelho
   (chave nvprint3d_personalizados_*). O visor mockup (mockup.js) desenha
   a partir das mesmas máscaras que geram o STL. Próximos geradores (QR
   útil, topo de bolo, casa e quarto, empresa e evento) entram depois,
   um por vez. */
(function () {
  'use strict';
  var RES = 0.25;
  var TRACO_MIN = 1.5;
  var CHAVE_LOCAL = 'nvprint3d_personalizados_kit_escolar';

  var ITENS = [
    { id: 'tag-mochila', nome: 'Tag de mochila', W: 88, H: 34, base: 2.6, letra: 1.2, olhal: { cx: 6.5, cy: 17, r: 6.5 } },
    { id: 'chaveiro', nome: 'Chaveiro com nome', W: 78, H: 20, base: 2.4, letra: 1.2, olhal: { cx: 5.5, cy: 10, r: 5.5 } },
    { id: 'tag-lapis', nome: 'Tag de lápis/caneta (garra)', W: 78, H: 20, base: 3.2, letra: 1.0, garra: true, medidaMm: 7, acabamento: 'relevo', formato: 'redondo' },
    { id: 'regua', nome: 'Régua 15 cm com nome', W: 160, H: 30, base: 2.4, letra: 1.0 },
    { id: 'marcador-livro', nome: 'Marcador de livro', W: 140, H: 34, base: 1.8, letra: 0.9, olhal: { cx: 6, cy: 17, r: 6 } },
    { id: 'plaquinha-estojo', nome: 'Plaquinha de estojo', W: 84, H: 26, base: 2.4, letra: 1.2 }
  ];

  function slug(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'sem-nome';
  }
  function nomesDaLista(texto) {
    return String(texto || '').split(/\r?\n/).map(function (n) { return n.trim().replace(/\s+/g, ' '); })
      .filter(Boolean).slice(0, 200);
  }
  /* Itens pequenos levam primeiro nome + inicial do sobrenome: nome
     completo neles derruba o traço da letra abaixo de 1,5 mm. */
  function nomeCurto(nome) {
    var partes = String(nome || '').trim().split(/\s+/).filter(Boolean);
    if (partes.length < 2) return nome;
    return partes[0] + ' ' + partes[partes.length - 1].charAt(0).toUpperCase() + '.';
  }
  function brl(v) { return 'R$ ' + (Math.round(v * 100) / 100).toFixed(2).replace('.', ','); }

  /* Preço no padrão Marco (24/12/2026): material + hora-máquina CUSTO
     R$1,50/h + mão de obra R$30/h, perda 10% (÷0,90), sem embalagem. */
  function precoKit(o) {
    var material = (o.pesoG / 1000) * o.custoKg;
    var maquina = (o.tempoMin / 60) * 1.5;
    var mao = (o.maoMin / 60) * 30;
    var subtotal = material + maquina + mao;
    var custo = subtotal / 0.9;
    return {
      material: material, maquina: maquina, mao: mao, subtotal: subtotal, custo: custo,
      atacado: custo * 1.7, feira: custo * 2.0, encomenda: custo * 2.4
    };
  }

  /* ---------- máscaras (canvas em células da grade) ---------- */
  function novoCanvas(cols, rows) {
    var c = document.createElement('canvas'); c.width = cols; c.height = rows;
    return c;
  }
  function retArredondado(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  var FONTE = '700 %px Arial, Helvetica, sans-serif';
  /* Desenha texto cabendo na caixa (mm). Devolve a altura da fonte em mm. */
  function textoNaCaixa(ctx, texto, caixa, alinhamento) {
    var med = document.createElement('canvas').getContext('2d');
    med.font = FONTE.replace('%', 100);
    var m = med.measureText(texto);
    var larg100 = Math.max(m.width, 1);
    var subida100 = m.actualBoundingBoxAscent || 72;
    var descida100 = m.actualBoundingBoxDescent || 0;
    var escala = Math.min(caixa.w / larg100, caixa.h / Math.max(subida100 + descida100, 1));
    var fonteMm = 100 * escala;
    ctx.font = FONTE.replace('%', fonteMm / RES);
    ctx.textAlign = alinhamento || 'center';
    ctx.textBaseline = 'alphabetic';
    var x = alinhamento === 'left' ? caixa.x / RES : (caixa.x + caixa.w / 2) / RES;
    var baselineMm = caixa.y + caixa.h / 2 + (subida100 - descida100) * escala / 2;
    ctx.fillText(texto, x, baselineMm / RES);
    return fonteMm;
  }

  function mascaraBase(item) {
    var cols = Math.round(item.W / RES), rows = Math.round(item.H / RES);
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    if (item.garra) {
      /* Garra própria dimensionada pela medida do corpo (lápis/caneta):
         furo interno = medida − 0,4 mm (encaixe por pressão, as lâminas
         do C flexionam na abertura), parede de 1,8 mm em volta. */
      var universal = item.formato === 'universal-p' ? { rCav: 5.6, rLam: 3.9, esp: 1.0 }
        : item.formato === 'universal-g' ? { rCav: 7.4, rLam: 5.4, esp: 1.1 } : null;
      var lados = item.formato === 'triangular' ? 3 : item.formato === 'pentagonal' ? 5 : item.formato === 'hexagonal' ? 6 : 0;
      /* Medida = distância entre faces opostas (nos de faces) ou diâmetro
         (redondo). Cavidade 0,4 mm menor p/ pressão, seguindo o polígono:
         círculo forçado em lápis hexagonal trava no vértice e racha. */
      var rFaces = Math.max(2.2, (item.medidaMm - 0.4) / 2);
      /* Triangular: medida é a altura do triângulo (vértice à face oposta),
         raio interno = altura/3. Pentagonal/hexagonal: entre faces opostas. */
      var rInt = universal ? universal.rCav
        : lados === 3 ? 2 * (item.medidaMm - 0.4) / 3
        : lados ? rFaces / Math.cos(Math.PI / lados) : rFaces;
      var rExt = rInt + 1.8;
      var cx = rExt / RES, cy = (item.H / 2) / RES;
      ctx.beginPath();
      ctx.arc(cx, cy, rExt / RES, 0, Math.PI * 2);
      ctx.fill();
      var placaX = rExt + rInt + 0.6;
      retArredondado(ctx, placaX / RES, 0, (item.W - placaX) / RES, item.H / RES, 4 / RES);
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      if (lados) {
        for (var v = 0; v < lados; v++) {
          var ang = (lados === 3 || lados === 5 ? -Math.PI / 2 : 0) + v * 2 * Math.PI / lados; /* face plana em cima/embaixo */
          var px = cx + (rInt / RES) * Math.cos(ang), py = cy + (rInt / RES) * Math.sin(ang);
          if (v === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.arc(cx, cy, rInt / RES, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.beginPath(); /* abertura do C */
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, (rExt + 1) / RES, Math.PI * 0.82, Math.PI * 1.18);
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      if (universal) {
        /* 3 lâminas flexíveis em arco (cima, direita, baixo): abraçam o
           corpo e flexionam para o espaço atrás delas, compensando
           formato e diâmetro dentro da faixa. PETG recomendado. */
        ctx.strokeStyle = '#000';
        ctx.lineCap = 'round';
        [-Math.PI / 2, 0, Math.PI / 2].forEach(function (centro) {
          ctx.beginPath();
          ctx.lineWidth = universal.esp / RES;
          ctx.arc(cx, cy, universal.rLam / RES, centro - 0.72, centro + 0.72);
          ctx.stroke();
        });
      }
    } else {
      var x0 = item.olhal ? item.olhal.cx : 0;
      retArredondado(ctx, x0 / RES, 0, (item.W - x0) / RES, item.H / RES,
        Math.min(6, item.H / 2 - 0.5) / RES);
      ctx.fill();
      if (item.olhal) {
        ctx.beginPath();
        ctx.arc(item.olhal.cx / RES, item.olhal.cy / RES, item.olhal.r / RES, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath(); /* furo do olhal: 3 mm, parede = r - 1,5 ≥ 1,8 */
        ctx.arc(item.olhal.cx / RES, item.olhal.cy / RES, 1.5 / RES, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    return lerMascara(c, cols, rows);
  }

  function mascaraLetras(item, nome, turma) {
    var cols = Math.round(item.W / RES), rows = Math.round(item.H / RES);
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    var fonteMm = 0;
    if (item.id === 'tag-mochila') {
      if (turma) {
        fonteMm = textoNaCaixa(ctx, nome, { x: 17, y: 2.5, w: item.W - 21, h: 18 });
        textoNaCaixa(ctx, turma, { x: 17, y: 22, w: item.W - 21, h: 9 });
      } else {
        fonteMm = textoNaCaixa(ctx, nome, { x: 17, y: 5, w: item.W - 21, h: 24 });
      }
    } else if (item.id === 'chaveiro') {
      fonteMm = textoNaCaixa(ctx, nomeCurto(nome), { x: 15, y: 4, w: item.W - 18, h: item.H - 8 });
    } else if (item.id === 'tag-lapis') {
      if (item.acabamento === 'liso') {
        fonteMm = 0; /* liso: superfície limpa, sem nome nem desenho */
      } else if (item.acabamento === 'desenho') {
        fonteMm = textoNaCaixa(ctx, nomeCurto(nome), { x: 30, y: 4, w: item.W - 33, h: item.H - 8 });
        desenharEstrela(ctx, 25.5, item.H / 2, 3.4);
      } else {
        fonteMm = textoNaCaixa(ctx, nomeCurto(nome), { x: item.textoX || 14, y: 4, w: item.W - (item.textoX || 14) - 3, h: item.H - 8 });
      }
    } else if (item.id === 'regua') {
      /* Escala de 0 a 15 cm a partir de x=5 mm: traço a cada mm,
         maior a cada 5 mm e a cada cm, número a cada cm. */
      for (var mm = 0; mm <= 150; mm++) {
        var comp = mm % 10 === 0 ? 7 : (mm % 5 === 0 ? 5 : 3);
        var larg = mm % 10 === 0 ? 0.7 : 0.5;
        ctx.fillRect((5 + mm - larg / 2) / RES, 0, larg / RES, comp / RES);
      }
      for (var cm = 0; cm <= 15; cm++) {
        ctx.font = FONTE.replace('%', 4.6 / RES);
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(String(cm), (5 + cm * 10) / RES, 12.4 / RES);
      }
      fonteMm = textoNaCaixa(ctx, nome, { x: 8, y: 15, w: item.W - 16, h: 12 });
    } else if (item.id === 'marcador-livro') {
      fonteMm = textoNaCaixa(ctx, nome, { x: 17, y: 6, w: item.W - 22, h: item.H - 12 });
    } else { /* plaquinha-estojo: nome em duas linhas p/ letra grossa */
      var partes = nome.trim().split(/\s+/);
      if (partes.length >= 2 && nome.length > 14) {
        var corte = Math.ceil(partes.length / 2);
        fonteMm = textoNaCaixa(ctx, partes.slice(0, corte).join(' '), { x: 5, y: 2.5, w: item.W - 10, h: 9.5 });
        textoNaCaixa(ctx, partes.slice(corte).join(' '), { x: 5, y: 14, w: item.W - 10, h: 9.5 });
      } else {
        fonteMm = textoNaCaixa(ctx, nome, { x: 5, y: 4, w: item.W - 10, h: item.H - 8 });
      }
    }
    return { mascara: lerMascara(c, cols, rows), fonteMm: fonteMm };
  }

  function desenharEstrela(ctx, cxMm, cyMm, rMm) {
    ctx.beginPath();
    for (var k = 0; k < 10; k++) {
      var r = (k % 2 === 0 ? rMm : rMm * 0.48) / RES;
      var a = -Math.PI / 2 + k * Math.PI / 5;
      var x = cxMm / RES + r * Math.cos(a), y = cyMm / RES + r * Math.sin(a);
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  }

  /* Contato só na diagonal entre células gera aresta não-manifold no STL.
     Ponte de 1 célula nesses pontos e remoção de resíduo isolado. */
  function limparMascara(m, cols, rows) {
    for (var rodada = 0; rodada < 3; rodada++) {
      var mudou = false;
      for (var j = 0; j < rows - 1; j++) for (var i = 0; i < cols - 1; i++) {
        var a = m[j * cols + i], b = m[j * cols + i + 1];
        var c = m[(j + 1) * cols + i], d = m[(j + 1) * cols + i + 1];
        if (a && d && !b && !c) { m[j * cols + i + 1] = 1; mudou = true; }
        else if (b && c && !a && !d) { m[j * cols + i] = 1; mudou = true; }
      }
      if (!mudou) break;
    }
    return m;
  }

  function lerMascara(canvas, cols, rows) {
    var img = canvas.getContext('2d').getImageData(0, 0, cols, rows).data;
    var m = new Uint8Array(cols * rows);
    for (var j = 0; j < rows; j++)
      for (var i = 0; i < cols; i++)
        m[j * cols + i] = img[((rows - 1 - j) * cols + i) * 4 + 3] > 128 ? 1 : 0;
    return m;
  }

  /* Traço típico da letra: 2 × percentil 92 da distância interna. */
  function estimarTraco(mascara, cols, rows) {
    var INF = 1e6, d = new Float64Array(cols * rows), total = 0, k, i, j;
    for (k = 0; k < cols * rows; k++) { d[k] = mascara[k] ? INF : 0; if (mascara[k]) total++; }
    if (!total) return 0;
    var SQ2 = Math.SQRT2;
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      k = j * cols + i; if (!mascara[k]) continue;
      if (i > 0) d[k] = Math.min(d[k], d[k - 1] + 1);
      if (j > 0) d[k] = Math.min(d[k], d[k - cols] + 1);
      if (i > 0 && j > 0) d[k] = Math.min(d[k], d[k - cols - 1] + SQ2);
      if (i < cols - 1 && j > 0) d[k] = Math.min(d[k], d[k - cols + 1] + SQ2);
    }
    for (j = rows - 1; j >= 0; j--) for (i = cols - 1; i >= 0; i--) {
      k = j * cols + i; if (!mascara[k]) continue;
      if (i < cols - 1) d[k] = Math.min(d[k], d[k + 1] + 1);
      if (j < rows - 1) d[k] = Math.min(d[k], d[k + cols] + 1);
      if (i < cols - 1 && j < rows - 1) d[k] = Math.min(d[k], d[k + cols + 1] + SQ2);
      if (i > 0 && j < rows - 1) d[k] = Math.min(d[k], d[k + cols - 1] + SQ2);
    }
    var vals = [];
    for (k = 0; k < cols * rows; k++) if (mascara[k]) vals.push(d[k]);
    vals.sort(function (a, b) { return a - b; });
    return 2 * vals[Math.min(vals.length - 1, Math.floor(0.92 * vals.length))] * RES;
  }

  /* ---------- malha de colunas (watertight, Z=0) ---------- */
  function malha(h, cols, rows) {
    var quads = [];
    function quad(a, b, c, d) { quads.push([a, b, c, d]); }
    [false, true].forEach(function (fundo) {
      var feito = new Uint8Array(cols * rows);
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
        var k = j * cols + i;
        if (h[k] <= 0 || feito[k]) continue;
        var nivel = fundo ? -1 : h[k];
        var i1 = i;
        while (i1 + 1 < cols && h[j * cols + i1 + 1] > 0 && !feito[j * cols + i1 + 1] &&
               (fundo || h[j * cols + i1 + 1] === nivel)) i1++;
        var j1 = j, ok = true;
        while (ok && j1 + 1 < rows) {
          for (var i2 = i; i2 <= i1; i2++) {
            var k2 = (j1 + 1) * cols + i2;
            if (h[k2] <= 0 || feito[k2] || (!fundo && h[k2] !== nivel)) { ok = false; break; }
          }
          if (ok) j1++;
        }
        for (var j2 = j; j2 <= j1; j2++) for (var i3 = i; i3 <= i1; i3++) feito[j2 * cols + i3] = 1;
        var x0 = i * RES, x1 = (i1 + 1) * RES, y0 = j * RES, y1 = (j1 + 1) * RES;
        var z = fundo ? 0 : nivel;
        if (fundo) quad([x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z]);
        else quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
      }
    });
    var i, j;
    for (j = 0; j <= rows; j++) {
      i = 0;
      while (i < cols) {
        var abaixo = j > 0 ? h[(j - 1) * cols + i] : 0;
        var acima = j < rows ? h[j * cols + i] : 0;
        if (abaixo === acima) { i++; continue; }
        var i1 = i;
        while (i1 + 1 < cols) {
          var a2 = j > 0 ? h[(j - 1) * cols + i1 + 1] : 0;
          var b2 = j < rows ? h[j * cols + i1 + 1] : 0;
          if (a2 !== abaixo || b2 !== acima) break;
          i1++;
        }
        var A = [i * RES, j * RES, Math.min(abaixo, acima)], B = [(i1 + 1) * RES, j * RES, Math.min(abaixo, acima)];
        var C = [(i1 + 1) * RES, j * RES, Math.max(abaixo, acima)], D = [i * RES, j * RES, Math.max(abaixo, acima)];
        if (abaixo > acima) quad(A, D, C, B); else quad(A, B, C, D);
        i = i1 + 1;
      }
    }
    for (i = 0; i <= cols; i++) {
      j = 0;
      while (j < rows) {
        var esq = i > 0 ? h[j * cols + i - 1] : 0;
        var dir = i < cols ? h[j * cols + i] : 0;
        if (esq === dir) { j++; continue; }
        var j1 = j;
        while (j1 + 1 < rows) {
          var e2 = i > 0 ? h[(j1 + 1) * cols + i - 1] : 0;
          var d2 = i < cols ? h[(j1 + 1) * cols + i] : 0;
          if (e2 !== esq || d2 !== dir) break;
          j1++;
        }
        var A2 = [i * RES, j * RES, Math.min(esq, dir)], B2 = [i * RES, (j1 + 1) * RES, Math.min(esq, dir)];
        var C2 = [i * RES, (j1 + 1) * RES, Math.max(esq, dir)], D2 = [i * RES, j * RES, Math.max(esq, dir)];
        if (esq > dir) quad(A2, B2, C2, D2); else quad(A2, D2, C2, B2);
        j = j1 + 1;
      }
    }
    /* Triangulação conforme (junções em T divididas nos vértices vizinhos). */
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
        var p = q[e], s = q[(e + 1) % 4];
        perimetro.push(p);
        var eixo = [0, 1, 2].find(function (a) { return Math.abs(p[a] - s[a]) > 1e-9; });
        var outros = [0, 1, 2].filter(function (a) { return a !== eixo; });
        var candidatos = linhas[eixo].get(chave(p[outros[0]]) + ',' + chave(p[outros[1]])) || [];
        var meio = candidatos.filter(function (v) {
          return v[eixo] > Math.min(p[eixo], s[eixo]) + 1e-9 &&
                 v[eixo] < Math.max(p[eixo], s[eixo]) - 1e-9;
        }).sort(function (a, b) { return (a[eixo] - b[eixo]) * Math.sign(s[eixo] - p[eixo]); });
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

  function stlBinario(tris) {
    var n = tris.length / 9;
    var buf = new ArrayBuffer(84 + n * 50);
    var dv = new DataView(buf);
    dv.setUint32(80, n, true);
    var o = 84;
    for (var t = 0; t < n; t++) {
      var a = tris.slice(t * 9, t * 9 + 9);
      var ux = a[3] - a[0], uy = a[4] - a[1], uz = a[5] - a[2];
      var vx = a[6] - a[0], vy = a[7] - a[1], vz = a[8] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
      dv.setFloat32(o, nx, true); dv.setFloat32(o + 4, ny, true); dv.setFloat32(o + 8, nz, true);
      for (var k = 0; k < 9; k++) dv.setFloat32(o + 12 + k * 4, a[k], true);
      dv.setUint16(o + 48, 0, true);
      o += 50;
    }
    return new Uint8Array(buf);
  }

  /* Gera base + letras de um item p/ um aluno. */
  function gerarItem(item, nome, turma) {
    var cols = Math.round(item.W / RES), rows = Math.round(item.H / RES);
    var baseM = mascaraBase(item);
    var let_ = mascaraLetras(item, nome, turma);
    var letrasM = let_.mascara;
    var hBase = new Float64Array(cols * rows);
    var hLetras = new Float64Array(cols * rows);
    var celBase = 0, celLetras = 0;
    for (var k = 0; k < cols * rows; k++) if (!baseM[k]) letrasM[k] = 0;
    limparMascara(letrasM, cols, rows);
    for (var k2 = 0; k2 < cols * rows; k2++) if (!baseM[k2]) letrasM[k2] = 0;
    for (var k3 = 0; k3 < cols * rows; k3++) {
      if (baseM[k3]) { hBase[k3] = item.base; celBase++; }
      if (letrasM[k3]) { hLetras[k3] = item.letra; celLetras++; }
    }
    var volumeMm3 = (celBase * item.base + celLetras * item.letra) * RES * RES;
    return {
      item: item, cols: cols, rows: rows, baseM: baseM, letrasM: letrasM,
      fonteMm: let_.fonteMm, volumeMm3: volumeMm3,
      traco: estimarTraco(letrasM, cols, rows),
      stlBase: function () { return stlBinario(malha(hBase, cols, rows)); },
      stlLetras: function () { return stlBinario(malha(hLetras, cols, rows)); }
    };
  }

  /* ---------- ZIP (deflate do navegador, reserva sem compressão) ---------- */
  var TABELA_CRC = null;
  function crc32(bytes) {
    if (!TABELA_CRC) {
      TABELA_CRC = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        TABELA_CRC[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) crc = TABELA_CRC[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function deflatar(bytes) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve(null);
    try {
      var cs = new CompressionStream('deflate-raw');
      var escritor = cs.writable.getWriter();
      escritor.write(bytes); escritor.close();
      return new Response(cs.readable).arrayBuffer()
        .then(function (b) { return new Uint8Array(b); })
        .catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function montarZip(arquivos) {
    /* arquivos: [{nome, dados:Uint8Array}] -> Promise<Blob> */
    var partes = [], central = [], desloc = 0;
    var cod = new TextEncoder();
    var fila = Promise.resolve();
    arquivos.forEach(function (arq) {
      fila = fila.then(function () { return deflatar(arq.dados); }).then(function (comp) {
        var metodo = comp && comp.length < arq.dados.length ? 8 : 0;
        var corpo = metodo === 8 ? comp : arq.dados;
        var nomeBytes = cod.encode(arq.nome);
        var crc = crc32(arq.dados);
        var cab = new DataView(new ArrayBuffer(30));
        cab.setUint32(0, 0x04034b50, true); cab.setUint16(4, 20, true);
        cab.setUint16(6, 0x0800, true); /* UTF-8 */
        cab.setUint16(8, metodo, true);
        cab.setUint32(14, crc, true);
        cab.setUint32(18, corpo.length, true);
        cab.setUint32(22, arq.dados.length, true);
        cab.setUint16(26, nomeBytes.length, true);
        partes.push(new Uint8Array(cab.buffer), nomeBytes, corpo);
        var cen = new DataView(new ArrayBuffer(46));
        cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true);
        cen.setUint16(8, 0x0800, true); cen.setUint16(10, metodo, true);
        cen.setUint32(16, crc, true);
        cen.setUint32(20, corpo.length, true);
        cen.setUint32(24, arq.dados.length, true);
        cen.setUint16(28, nomeBytes.length, true);
        cen.setUint32(42, desloc, true);
        central.push(new Uint8Array(cen.buffer), nomeBytes);
        desloc += 30 + nomeBytes.length + corpo.length;
      });
    });
    return fila.then(function () {
      var tamCentral = central.reduce(function (s, p) { return s + p.length; }, 0);
      var fim = new DataView(new ArrayBuffer(22));
      fim.setUint32(0, 0x06054b50, true);
      fim.setUint16(8, arquivos.length, true);
      fim.setUint16(10, arquivos.length, true);
      fim.setUint32(12, tamCentral, true);
      fim.setUint32(16, desloc, true);
      return new Blob(partes.concat(central, [new Uint8Array(fim.buffer)]), { type: 'application/zip' });
    });
  }

  /* ---------- tela ---------- */
  function $(id) { return document.getElementById(id); }

  function lerTela() {
    var medidaMm = Math.min(16, Math.max(4,
      parseFloat(String($('kitTagMedidaMm') ? $('kitTagMedidaMm').value : '7').replace(',', '.')) || 7));
    var acabamento = $('kitTagAcabamento') ? $('kitTagAcabamento').value : 'relevo';
    var formato = $('kitTagFormato') ? $('kitTagFormato').value : 'redondo';
    var rotuloFormato = formato === 'universal-p' ? 'universal P ajustável ≈7–10,5 mm'
      : formato === 'universal-g' ? 'universal G ajustável ≈10–14 mm'
      : formato === 'triangular' ? 'triangular 3 lados'
      : formato === 'pentagonal' ? 'pentagonal 5 lados'
      : formato === 'hexagonal' ? 'hexagonal 6 lados' : 'redondo/liso';
    var itens = ITENS.filter(function (it) {
      var cx = $('kitItem-' + it.id);
      return cx && cx.checked;
    }).map(function (it) {
      if (!it.garra) return it;
      var ladosF = formato === 'triangular' ? 3 : formato === 'pentagonal' ? 5 : formato === 'hexagonal' ? 6 : 0;
      var rCavU = formato === 'universal-p' ? 5.6 : formato === 'universal-g' ? 7.4 : 0;
      var rIntF = rCavU || (ladosF === 3 ? 2 * (medidaMm - 0.4) / 3
        : Math.max(2.2, (medidaMm - 0.4) / 2) / (ladosF ? Math.cos(Math.PI / ladosF) : 1));
      var rExt = rIntF + 1.8;
      return Object.assign({}, it, {
        medidaMm: medidaMm, acabamento: acabamento, formato: formato,
        textoX: Math.max(14, rExt + rIntF + 1.6),
        H: Math.max(20, Math.ceil((rExt * 2 + 1) * 2) / 2),
        nome: 'Tag de lápis/caneta ' + rotuloFormato +
          (rCavU ? '' : ' ' + String(medidaMm).replace('.', ',') + ' mm') +
          (acabamento === 'liso' ? ' lisa' : acabamento === 'desenho' ? ' nome + estrela' : ' nome em relevo')
      });
    });
    return {
      nomes: nomesDaLista($('kitNomes') ? $('kitNomes').value : ''),
      turma: ($('kitTurma') ? $('kitTurma').value : '').trim(),
      corBaseNome: ($('kitCorBaseNome') ? $('kitCorBaseNome').value : '').trim() || 'azul',
      corLetrasNome: ($('kitCorLetrasNome') ? $('kitCorLetrasNome').value : '').trim() || 'branco',
      corBaseHex: $('kitCorBaseHex') ? $('kitCorBaseHex').value : '#2563eb',
      corLetrasHex: $('kitCorLetrasHex') ? $('kitCorLetrasHex').value : '#ffffff',
      material: $('kitMaterial') ? $('kitMaterial').value : 'PLA',
      custoKg: parseFloat(String($('kitCustoKg') ? $('kitCustoKg').value : '').replace(',', '.')) || 0,
      tempoMin: parseFloat(String($('kitTempo') ? $('kitTempo').value : '').replace(',', '.')) || 0,
      maoMin: parseFloat(String($('kitMao') ? $('kitMao').value : '').replace(',', '.')) || 0,
      itens: itens, medidaMm: medidaMm, acabamento: acabamento, formato: formato
    };
  }

  function salvarLocal() {
    try {
      var t = lerTela();
      localStorage.setItem(CHAVE_LOCAL, JSON.stringify({
        nomes: $('kitNomes').value, turma: t.turma,
        corBaseNome: t.corBaseNome, corLetrasNome: t.corLetrasNome,
        corBaseHex: t.corBaseHex, corLetrasHex: t.corLetrasHex,
        material: t.material, custoKg: t.custoKg, tempoMin: t.tempoMin, maoMin: t.maoMin,
        itens: t.itens.map(function (i) { return i.id; }), medidaMm: t.medidaMm, acabamento: t.acabamento, formato: t.formato
      }));
    } catch (e) { /* sem armazenamento: segue sem salvar */ }
  }
  function carregarLocal() {
    try {
      var d = JSON.parse(localStorage.getItem(CHAVE_LOCAL) || 'null');
      if (!d) return;
      if ($('kitNomes')) $('kitNomes').value = d.nomes || '';
      if ($('kitTurma')) $('kitTurma').value = d.turma || '';
      if ($('kitCorBaseNome')) $('kitCorBaseNome').value = d.corBaseNome || 'azul';
      if ($('kitCorLetrasNome')) $('kitCorLetrasNome').value = d.corLetrasNome || 'branco';
      if ($('kitCorBaseHex')) $('kitCorBaseHex').value = d.corBaseHex || '#2563eb';
      if ($('kitCorLetrasHex')) $('kitCorLetrasHex').value = d.corLetrasHex || '#ffffff';
      if ($('kitMaterial')) $('kitMaterial').value = d.material || 'PLA';
      if ($('kitCustoKg') && d.custoKg) $('kitCustoKg').value = d.custoKg;
      if ($('kitTempo') && d.tempoMin) $('kitTempo').value = d.tempoMin;
      if ($('kitMao') && d.maoMin != null) $('kitMao').value = d.maoMin;
      if ($('kitTagMedidaMm') && d.medidaMm) $('kitTagMedidaMm').value = d.medidaMm;
      if ($('kitTagAcabamento') && d.acabamento) $('kitTagAcabamento').value = d.acabamento;
      if ($('kitTagFormato') && d.formato) $('kitTagFormato').value = d.formato;
      /* preset acompanha formato+medida salvos (senão a tela mente) */
      var presetEl = $('kitTagMedidaPreset');
      if (presetEl && d.formato) {
        var alvo = d.formato + '|' + d.medidaMm;
        var achou = false;
        for (var pi = 0; pi < presetEl.options.length; pi++)
          if (presetEl.options[pi].value === alvo) achou = true;
        presetEl.value = achou ? alvo : 'livre';
      }
      if (Array.isArray(d.itens)) ITENS.forEach(function (it) {
        var cx = $('kitItem-' + it.id);
        if (cx) cx.checked = d.itens.indexOf(it.id) >= 0;
      });
    } catch (e) { /* ignora */ }
  }

  function hexParaRgb(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return [37, 99, 235];
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function desenharPrevia(t, gerados) {
    var cv = $('kitPrevia');
    if (!cv) return;
    var largura = 920, margem = 14, alturaItem = 0;
    var escalas = gerados.map(function (g) {
      var esc = Math.min((largura - margem * 2) / g.item.W, 150 / g.item.H);
      alturaItem += g.item.H * esc + 34;
      return esc;
    });
    cv.width = largura;
    cv.height = Math.max(80, Math.ceil(alturaItem + margem));
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    var rgbBase = hexParaRgb(t.corBaseHex), rgbLetras = hexParaRgb(t.corLetrasHex);
    var y = margem;
    gerados.forEach(function (g, idx) {
      var esc = escalas[idx];
      var mini = novoCanvas(g.cols, g.rows);
      var mctx = mini.getContext('2d');
      var img = mctx.createImageData(g.cols, g.rows);
      for (var j = 0; j < g.rows; j++) for (var i = 0; i < g.cols; i++) {
        var k = j * g.cols + i;
        var destino = ((g.rows - 1 - j) * g.cols + i) * 4;
        var rgb = null;
        if (g.letrasM[k] && g.baseM[k]) rgb = rgbLetras;
        else if (g.baseM[k]) rgb = rgbBase;
        if (rgb) {
          img.data[destino] = rgb[0]; img.data[destino + 1] = rgb[1];
          img.data[destino + 2] = rgb[2]; img.data[destino + 3] = 255;
        }
      }
      mctx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(mini, margem, y, g.item.W * esc, g.item.H * esc);
      ctx.imageSmoothingEnabled = true;
      ctx.fillStyle = '#374151';
      ctx.font = '600 15px Arial, sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(g.item.nome + ' — ' + g.item.W + ' × ' + g.item.H + ' × ' +
        (g.item.base + g.item.letra).toFixed(1).replace('.', ',') + ' mm',
        margem, y + g.item.H * esc + 22);
      y += g.item.H * esc + 34;
    });
  }

  function atualizar() {
    if (!$('kitNomes')) return;
    var t = lerTela();
    salvarLocal();
    var msg = $('kitMsg'), resumo = $('kitResumo'), precoEl = $('kitPreco');
    var avisos = [];
    if (!t.nomes.length) {
      if (msg) msg.innerHTML = '<div class="aviso">Digite pelo menos um nome (um por linha) para ver a prévia, o preço e gerar o ZIP.</div>';
      if (resumo) resumo.innerHTML = '';
      if (precoEl) precoEl.innerHTML = '';
      desenharPrevia(t, []);
      avisarVisor(null);
      return;
    }
    if (!t.itens.length) avisos.push('Nenhum item ligado: marque pelo menos um item do kit.');
    var primeiro = t.nomes[0];
    var gerados = t.itens.map(function (it) { return gerarItem(it, primeiro, t.turma); });
    desenharPrevia(t, gerados);
    gerados.forEach(function (g) {
      if (g.item.id !== 'regua' && g.traco > 0 && g.traco < TRACO_MIN)
        avisos.push(g.item.nome + ': traço da letra ≈ ' + g.traco.toFixed(2).replace('.', ',') +
          ' mm para "' + primeiro + '", abaixo dos 1,5 mm — nome longo demais para esse item, pode sair frágil. Encurte (só o primeiro nome) ou tire o item.');
      if (g.fonteMm < 4.5)
        avisos.push(g.item.nome + ': letra com ' + g.fonteMm.toFixed(1).replace('.', ',') + ' mm de altura, pequena para criança ler.');
    });
    if (t.formato === 'universal-p' || t.formato === 'universal-g')
      avisos.push('Tag universal ajustável: as 3 lâminas internas compensam formato e diâmetro dentro da faixa, mas retenção real só com teste físico no material do aluno (lápis redondo, hexagonal, triangular e caneta). Um tamanho único de 7 a 14 mm ficaria frouxo no fino ou duro demais no grosso — por isso P e G separados. Imprima em PETG, deitada, pela flexão das lâminas.');
    if (t.itens.some(function (i) { return i.id === 'tag-lapis'; }))
      avisos.push('Tag de lápis/caneta de ' + String(t.medidaMm).replace('.', ',') + ' mm: confira a medida do corpo com paquímetro/régua, imprima UMA de teste em PETG e prove na mão (encaixar e tirar várias vezes) antes de vender o lote. Em PLA a garra pode quebrar — isso ainda não foi provado fisicamente.');
    if (msg) msg.innerHTML = avisos.length
      ? '<div class="aviso">' + avisos.map(function (a) {
          return a.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        }).join('<br>') + '</div>'
      : '<div class="ok">Prévia de "' + primeiro.replace(/</g, '&lt;') + '" dentro do padrão. Confira os nomes antes de gerar o ZIP.</div>';

    /* Peso estimado: média do lote (volume da geometria × densidade). */
    var densidade = t.material === 'PETG' ? 1.27 : 1.24;
    var volumeKit = gerados.reduce(function (s, g) { return s + g.volumeMm3; }, 0);
    var pesoKitG = volumeKit / 1000 * densidade;
    var p = precoKit({ pesoG: pesoKitG, custoKg: t.custoKg, tempoMin: t.tempoMin, maoMin: t.maoMin });
    var n = t.nomes.length;
    if (resumo) resumo.innerHTML =
      '<p><strong>' + n + (n === 1 ? ' aluno' : ' alunos') + '</strong> · ' + t.itens.length +
      ' itens por kit · base ' + t.corBaseNome + ' / letras ' + t.corLetrasNome +
      (t.turma ? ' · turma ' + t.turma.replace(/</g, '&lt;') : '') + '</p>' +
      '<p class="meta">Peso estimado por kit: ' + pesoKitG.toFixed(1).replace('.', ',') + ' g de ' + t.material +
      ' (volume da geometria × densidade ' + String(densidade).replace('.', ',') + ' g/cm³ — estimativa, confira no fatiador). ' +
      'Tempo de impressão e minutos de mão de obra são editáveis acima.</p>';
    if (precoEl) precoEl.innerHTML =
      '<div class="tabela-rolavel"><table>' +
      '<tr><th>Conta por kit</th><th>Valor</th></tr>' +
      '<tr><td>Material (' + pesoKitG.toFixed(1).replace('.', ',') + ' g × ' + brl(t.custoKg) + '/kg)</td><td>' + brl(p.material) + '</td></tr>' +
      '<tr><td>Máquina (' + t.tempoMin + ' min × R$ 1,50/h de custo)</td><td>' + brl(p.maquina) + '</td></tr>' +
      '<tr><td>Mão de obra (' + t.maoMin + ' min × R$ 30,00/h)</td><td>' + brl(p.mao) + '</td></tr>' +
      '<tr><td>Subtotal ÷ 0,90 (perda de 10%, sem embalagem) = custo</td><td><strong>' + brl(p.custo) + '</strong></td></tr>' +
      '<tr><td>Atacado ×1,7 — por kit / lote de ' + n + '</td><td><strong>' + brl(p.atacado) + '</strong> / ' + brl(p.atacado * n) + '</td></tr>' +
      '<tr><td>Feira ×2,0 — por kit / lote de ' + n + '</td><td><strong>' + brl(p.feira) + '</strong> / ' + brl(p.feira * n) + '</td></tr>' +
      '<tr><td>Encomenda ×2,4 — por kit / lote de ' + n + '</td><td><strong>' + brl(p.encomenda) + '</strong> / ' + brl(p.encomenda * n) + '</td></tr>' +
      '</table></div>';
    var zap = $('kitWhatsApp');
    if (zap) {
      var tipoPreco = $('kitTipoPreco') ? $('kitTipoPreco').value : 'feira';
      var unit = p[tipoPreco] || p.feira;
      var texto = 'Kit Escolar Volta às Aulas personalizado — NVPrint3d\n' +
        n + (n === 1 ? ' kit' : ' kits') + ' com ' + t.itens.map(function (i) { return i.nome.toLowerCase(); }).join(', ') +
        '\nCores: base ' + t.corBaseNome + ', letras ' + t.corLetrasNome +
        (t.turma ? '\nTurma: ' + t.turma : '') +
        '\nValor: ' + brl(unit) + ' por kit — total ' + brl(unit * n) +
        '\nQualquer dúvida é só chamar. Obrigado!';
      zap.href = 'https://wa.me/?text=' + encodeURIComponent(texto);
    }
    var estado = { t: t, preco: p, pesoKitG: pesoKitG };
    avisarVisor(estado);
    return estado;
  }

  function avisarVisor(estado) {
    try {
      window.dispatchEvent(new CustomEvent('kit-atualizado', { detail: estado }));
    } catch (e) { /* visor é opcional */ }
  }

  function baixarZip() {
    var estado = atualizar();
    if (!estado || !estado.t.nomes.length || !estado.t.itens.length) return;
    var t = estado.t;
    var btn = $('kitBaixarZip');
    if (btn) { btn.disabled = true; btn.textContent = 'Gerando ZIP…'; }
    var arquivos = [];
    var usados = {};
    var linhasCsv = ['aluno;item;cor_base;cor_letras;qtd_base;qtd_letras;dimensoes_mm'];
    var linhasTxt = ['KIT ESCOLAR — LISTA DE CONFERÊNCIA', 'Turma: ' + (t.turma || '-'),
      'Base: ' + t.corBaseNome + ' · Letras: ' + t.corLetrasNome, ''];
    var fila = Promise.resolve();
    t.nomes.forEach(function (nome, idx) {
      fila = fila.then(function () {
        return new Promise(function (resolve) { setTimeout(resolve, 0); });
      }).then(function () {
        var baseSlug = slug(nome);
        if (usados[baseSlug]) { usados[baseSlug]++; baseSlug = baseSlug + '-' + usados[baseSlug]; }
        else usados[baseSlug] = 1;
        linhasTxt.push((idx + 1) + '. ' + nome);
        t.itens.forEach(function (it) {
          var g = gerarItem(it, nome, t.turma);
          arquivos.push({
            nome: 'cor-base-' + slug(t.corBaseNome) + '/' + baseSlug + '_' + it.id + '_base.stl',
            dados: g.stlBase()
          });
          var temLetras = !(it.garra && it.acabamento === 'liso');
          if (temLetras) arquivos.push({
            nome: 'cor-letras-' + slug(t.corLetrasNome) + '/' + baseSlug + '_' + it.id + '_letras.stl',
            dados: g.stlLetras()
          });
          linhasCsv.push([nome, it.nome, t.corBaseNome, temLetras ? t.corLetrasNome : '-', 1, temLetras ? 1 : 0,
            it.W + 'x' + it.H + 'x' + (it.base + it.letra).toFixed(1)].join(';'));
          linhasTxt.push('   - ' + it.nome + ' (' + it.W + 'x' + it.H + ' mm) base ' +
            t.corBaseNome + (temLetras ? ' + letras ' + t.corLetrasNome : ' (lisa, sem letras)'));
        });
        if (btn) btn.textContent = 'Gerando ZIP… ' + (idx + 1) + '/' + t.nomes.length;
      });
    });
    fila.then(function () {
      var cod = new TextEncoder();
      arquivos.push({ nome: 'conferencia.csv', dados: cod.encode('﻿' + linhasCsv.join('\r\n')) });
      arquivos.push({ nome: 'conferencia.txt', dados: cod.encode(linhasTxt.join('\n')) });
      arquivos.push({ nome: 'LEIA-ME.txt', dados: cod.encode(
        'KIT ESCOLAR NVPrint3d — como imprimir\n\n' +
        '1. Pasta cor-base-*: imprima todas as bases juntas, placa por placa.\n' +
        '2. Pasta cor-letras-*: imprima as letras na outra cor.\n' +
        '3. Cole as letras sobre a base (cola instantânea), alinhando pelo contorno.\n' +
        '4. Confira aluno por aluno na lista conferencia.txt antes de entregar.\n\n' +
        'ATENÇÃO tag de lápis: imprima uma de teste em PETG e prove a garra na mão\n' +
        '(encaixar e tirar várias vezes) antes de produzir o lote. Em PLA pode quebrar.\n') });
      return montarZip(arquivos);
    }).then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'kit-escolar' + (t.turma ? '-' + slug(t.turma) : '') + '.zip';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (btn) { btn.disabled = false; btn.textContent = 'Baixar ZIP com os STLs'; }
    }).catch(function (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'Baixar ZIP com os STLs'; }
      var msg = $('kitMsg');
      if (msg) msg.innerHTML = '<div class="erro">Não consegui gerar o ZIP: ' +
        String(e && e.message || e).replace(/</g, '&lt;') + '. Tente com menos nomes por vez.</div>';
    });
  }

  function textoOrcamento(estado) {
    var t = estado.t;
    var tipoPreco = $('kitTipoPreco') ? $('kitTipoPreco').value : 'feira';
    var rotulo = tipoPreco === 'atacado' ? 'atacado' : tipoPreco === 'encomenda' ? 'encomenda' : 'feira';
    var unit = Math.round((estado.preco[tipoPreco] || estado.preco.feira) * 100) / 100;
    var cliente = ($('kitClienteNome') ? $('kitClienteNome').value : '').trim();
    var linhas = [
      'ORÇAMENTO — Kit Escolar Volta às Aulas personalizado (NVPrint3d)',
      cliente ? 'Cliente: ' + cliente : null,
      t.turma ? 'Turma: ' + t.turma : null,
      'Quantidade: ' + t.nomes.length + (t.nomes.length === 1 ? ' kit' : ' kits'),
      'Itens por kit: ' + t.itens.map(function (i) { return i.nome.toLowerCase(); }).join(', '),
      'Cores: base ' + t.corBaseNome + ', letras ' + t.corLetrasNome + ' · Material: ' + t.material,
      'Valor (' + rotulo + '): ' + brl(unit) + ' por kit — total ' + brl(unit * t.nomes.length),
      'Nomes: ' + t.nomes.join(', '),
      'Validade: 7 dias. Qualquer dúvida é só chamar. Obrigado!'
    ].filter(Boolean);
    return { texto: linhas.join('\n'), unit: unit, total: unit * t.nomes.length };
  }

  function copiarOrcamentoKit() {
    var estado = atualizar();
    if (!estado || !estado.t.nomes.length || !estado.t.itens.length) return;
    var orc = textoOrcamento(estado);
    var msg = $('kitMsg');
    function feito() {
      if (msg) msg.innerHTML = '<div class="ok">Texto do orçamento copiado: ' +
        estado.t.nomes.length + ' kits × ' + brl(orc.unit) + ' = <strong>' + brl(orc.total) +
        '</strong>. Cole onde quiser (WhatsApp, e-mail, bloco de notas).</div>';
    }
    function reserva() {
      var ta = document.createElement('textarea');
      ta.value = orc.texto;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); feito(); }
      catch (e) {
        if (msg) msg.innerHTML = '<div class="aviso">Não consegui copiar sozinho. Copie o texto abaixo:<br><pre style="white-space:pre-wrap">' +
          orc.texto.replace(/</g, '&lt;') + '</pre></div>';
      }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(orc.texto).then(feito).catch(reserva);
    else reserva();
  }

  function ligar() {
    if (!$('kitNomes')) return;
    carregarLocal();
    ['kitNomes', 'kitTurma', 'kitCorBaseNome', 'kitCorLetrasNome', 'kitCorBaseHex',
     'kitCorLetrasHex', 'kitMaterial', 'kitCustoKg', 'kitTempo', 'kitMao', 'kitTipoPreco',
     'kitTagMedidaMm', 'kitTagAcabamento', 'kitTagFormato']
      .forEach(function (id) {
        var el = $(id);
        if (el) el.addEventListener('input', function () {
          if (id === 'kitMaterial' && $('kitCustoKg')) {
            var atual = parseFloat(String($('kitCustoKg').value).replace(',', '.'));
            if (atual === 100 || atual === 80 || !atual)
              $('kitCustoKg').value = el.value === 'PETG' ? 80 : 100;
          }
          atualizar();
        });
      });
    ITENS.forEach(function (it) {
      var cx = $('kitItem-' + it.id);
      if (cx) cx.addEventListener('change', atualizar);
    });
    var preset = $('kitTagMedidaPreset');
    if (preset) preset.addEventListener('change', function () {
      if (preset.value !== 'livre') {
        var partes = preset.value.split('|');
        if ($('kitTagFormato')) $('kitTagFormato').value = partes[0];
        if ($('kitTagMedidaMm')) $('kitTagMedidaMm').value = partes[1];
      }
      atualizar();
    });
    if ($('kitBaixarZip')) $('kitBaixarZip').addEventListener('click', baixarZip);
    if ($('kitCopiarOrcamento')) $('kitCopiarOrcamento').addEventListener('click', copiarOrcamentoKit);
    atualizar();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
    else ligar();
  }

  var api = {
    ITENS: ITENS, precoKit: precoKit, nomesDaLista: nomesDaLista, slug: slug,
    gerarItem: gerarItem, montarZip: montarZip, atualizar: atualizar,
    lerTela: lerTela, nomeCurto: nomeCurto, brl: brl, textoOrcamento: textoOrcamento
  };
  if (typeof window !== 'undefined') window.KitEscolar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
