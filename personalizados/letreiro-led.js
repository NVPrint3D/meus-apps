/* NVPrint3d Personalizados — seção "Letreiro LED com palavra" (v18).
   Implementação 100% própria: caixa no contorno da palavra (parede +
   fundo, cavidade interna p/ fita LED) e tampa/difusor separado
   (aba na frente + plugue que entra na cavidade com folga declarada).
   Fita LED, fonte e bateria NÃO fazem parte do arquivo: o app gera só
   a caixa e a tampa p/ imprimir. Motor todo no navegador, sem login,
   nada sai do aparelho. Grade da máscara 0,2 mm (mesma dos chaveiros). */
(function () {
  'use strict';
  var RES = 0.2;
  var MESA = 256;              /* mesa da A1 (mm) */
  var FURO_PENDURAR_R = 2;     /* Ø4 mm no fundo */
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

  /* ---------- máscaras (mesma base dos chaveiros) ---------- */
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
  function medirTexto(texto, familia) {
    var ctx = novoCanvas(8, 8).getContext('2d');
    ctx.font = '100px ' + familia;
    var m = ctx.measureText(texto);
    return { w: m.width, asc: m.actualBoundingBoxAscent || 72,
             desc: m.actualBoundingBoxDescent || 0,
             left: m.actualBoundingBoxLeft != null ? m.actualBoundingBoxLeft : 0,
             right: m.actualBoundingBoxRight != null ? m.actualBoundingBoxRight : m.width };
  }
  function limitar(v, min, max, padrao) {
    v = +v; if (!isFinite(v)) v = padrao;
    return Math.max(min, Math.min(max, v));
  }

  /* ---------- geometria ---------- */
  function gerar(estado) {
    var palavra = String(estado.palavra || '').trim();
    if (!palavra) return { erro: 'Digite a palavra do letreiro.' };
    var avisos = [];
    var largura = limitar(estado.largura, 40, 500, 180);
    var profundidade = limitar(estado.profundidade, 12, 60, 30);
    var parede = limitar(estado.parede, 1.6, 4, 2.4);
    var fundo = limitar(estado.fundo, 1.2, 3, 2);
    var tampaEsp = limitar(estado.tampaEsp, 0.8, 2.4, 1.2);
    var folga = limitar(estado.folga, 0.1, 0.5, 0.2);
    var espacamento = limitar(estado.espacamento, -2, 6, 0);
    var caboPos = ['inferior', 'esquerda', 'direita', 'traseira', 'sem']
      .indexOf(estado.caboPos) >= 0 ? estado.caboPos : 'inferior';
    var caboDiam = limitar(estado.caboDiam, 4, 16, 8);
    var pendurar = !!estado.pendurar;
    if (fundo >= profundidade - 4) {
      fundo = Math.max(1.2, profundidade - 4);
      avisos.push('Fundo limitado a ' + fundo.toFixed(1).replace('.', ',') +
        ' mm p/ sobrar cavidade interna.');
    }
    var med = medirTexto(palavra, estado.familia);
    var caracteres = Array.from(palavra);
    var nEspacos = Math.max(0, caracteres.length - 1);
    var conteudoH100 = med.asc + med.desc;
    /* escala: largura total = palavra + parede dos dois lados */
    var s = (largura - 2 * parede) /
      (med.left + med.right + (espacamento / 0.001) * 0); /* recalculado abaixo */
    for (var it = 0; it < 6; it++) {
      var conteudoW100 = med.left + med.right + (espacamento / s) * nEspacos;
      s = (largura - 2 * parede) / conteudoW100;
    }
    var alturaLetra = conteudoH100 * s;
    var altura = alturaLetra + 2 * parede;
    var cols = Math.round(largura / RES) + 2;
    var rows = Math.ceil(altura / RES) + 2;
    var margem = RES; /* 1 célula de respiro na grade */
    var cTexto = novoCanvas(cols, rows), xTexto = cTexto.getContext('2d');
    xTexto.fillStyle = '#000'; xTexto.textBaseline = 'alphabetic';
    xTexto.font = (100 * s / RES) + 'px ' + estado.familia;
    var textoX0 = margem + parede, baseY = margem + parede + med.asc * s;
    if (espacamento === 0) {
      xTexto.fillText(palavra, (textoX0 + med.left * s) / RES, baseY / RES);
    } else {
      var medCtx = novoCanvas(8, 8).getContext('2d');
      medCtx.font = '100px ' + estado.familia;
      caracteres.forEach(function (ch, idx) {
        var avanco = medCtx.measureText(palavra.slice(0, idx)).width;
        xTexto.fillText(ch,
          (textoX0 + med.left * s + avanco * s + espacamento * idx) / RES,
          baseY / RES);
      });
    }
    var mascTexto = limparMascara(lerMascara(cTexto, cols, rows), cols, rows);
    var distFora = distancias(mascTexto, cols, rows, false);
    var distDentro = distancias(mascTexto, cols, rows, true);
    var mascCaixa = new Uint8Array(cols * rows);
    var mascPlug = new Uint8Array(cols * rows);
    for (var k = 0; k < cols * rows; k++) {
      if (distFora[k] <= parede / RES) mascCaixa[k] = 1;
      if (mascTexto[k] && distDentro[k] > folga / RES) mascPlug[k] = 1;
    }
    limparMascara(mascCaixa, cols, rows);
    limparMascara(mascPlug, cols, rows);
    var bbCaixa = bboxMascara(mascCaixa, cols, rows);
    var bbTexto = bboxMascara(mascTexto, cols, rows);
    var bbPlug = bboxMascara(mascPlug, cols, rows);
    var larguraReal = bbCaixa.w, alturaReal = bbCaixa.h;
    var traco = estimarTraco(mascTexto, cols, rows);
    var profInterna = profundidade - fundo;
    var plugProf = Math.min(5, Math.max(2, profInterna - 3));

    /* pontos internos: célula da cavidade mais longe da borda, por faixa */
    function pontoInterno(xMin, xMax) {
      var melhor = null, melhorD = -1;
      for (var kk = 0; kk < cols * rows; kk++) {
        if (!mascTexto[kk]) continue;
        var i = kk % cols, x = (i + 0.5) * RES;
        if (x < xMin || x > xMax) continue;
        if (distDentro[kk] > melhorD) {
          melhorD = distDentro[kk];
          melhor = { x: x, y: ((kk / cols | 0) + 0.5) * RES, d: melhorD * RES };
        }
      }
      return melhor;
    }
    var xIni = bbCaixa.i0 * RES, xFim = (bbCaixa.i1 + 1) * RES;
    var furosPendurar = [];
    if (pendurar) {
      var p1 = pontoInterno(xIni, xIni + larguraReal / 2);
      var p2 = pontoInterno(xIni + larguraReal / 2, xFim);
      if (p1) furosPendurar.push(p1);
      if (p2 && (!p1 || Math.hypot(p2.x - p1.x, p2.y - p1.y) > 20))
        furosPendurar.push(p2);
    }
    var furoCabo = caboPos === 'traseira' ? pontoInterno(xIni, xFim) : null;
    /* saída lateral: centro da borda da cavidade daquele lado */
    function centroBorda(lado) {
      var xs = [], ys = [];
      for (var kk = 0; kk < cols * rows; kk++) {
        if (!mascTexto[kk]) continue;
        var i = kk % cols, j = (kk / cols) | 0;
        var x = (i + 0.5) * RES, y = (j + 0.5) * RES;
        if (lado === 'inferior' && j <= bbTexto.j0 + 10) xs.push(x);
        if (lado === 'esquerda' && i <= bbTexto.i0 + 10) ys.push(y);
        if (lado === 'direita' && i >= bbTexto.i1 - 10) ys.push(y);
      }
      var lista = lado === 'inferior' ? xs : ys;
      if (!lista.length) return null;
      lista.sort(function (a, b) { return a - b; });
      return lista[Math.floor(lista.length / 2)];
    }
    var caboCentro = (caboPos === 'inferior' || caboPos === 'esquerda' ||
      caboPos === 'direita') ? centroBorda(caboPos) : null;

    /* intervalos Z por célula */
    function emCirculo(x, y, p, r) {
      return p && Math.hypot(x - p.x, y - p.y) < r;
    }
    var ivCaixa = new Array(cols * rows), ivTampa = new Array(cols * rows);
    var volCaixa = 0, volTampa = 0;
    for (k = 0; k < cols * rows; k++) {
      var i2 = k % cols, j2 = (k / cols) | 0;
      var x2 = (i2 + 0.5) * RES, y2 = (j2 + 0.5) * RES;
      if (mascCaixa[k]) {
        if (mascTexto[k]) {
          var furado = furosPendurar.some(function (p) {
            return emCirculo(x2, y2, p, FURO_PENDURAR_R);
          }) || emCirculo(x2, y2, furoCabo, caboDiam / 2);
          ivCaixa[k] = furado ? null : [[0, fundo]];
        } else {
          var entalhe = false;
          if (caboCentro != null) {
            if (caboPos === 'inferior')
              entalhe = Math.abs(x2 - caboCentro) <= caboDiam / 2 &&
                y2 < bbTexto.j0 * RES;
            else if (caboPos === 'esquerda')
              entalhe = Math.abs(y2 - caboCentro) <= caboDiam / 2 &&
                x2 < bbTexto.i0 * RES;
            else if (caboPos === 'direita')
              entalhe = Math.abs(y2 - caboCentro) <= caboDiam / 2 &&
                x2 > (bbTexto.i1 + 1) * RES;
          }
          if (entalhe) {
            ivCaixa[k] = (fundo + caboDiam < profundidade)
              ? [[0, fundo], [fundo + caboDiam, profundidade]]
              : [[0, fundo]];
          } else ivCaixa[k] = [[0, profundidade]];
        }
        if (ivCaixa[k]) ivCaixa[k].forEach(function (par) {
          volCaixa += (par[1] - par[0]) * RES * RES;
        });
      }
      if (mascCaixa[k]) {
        ivTampa[k] = mascPlug[k]
          ? [[0, tampaEsp + plugProf]] : [[0, tampaEsp]];
        volTampa += ivTampa[k][0][1] * RES * RES;
      }
    }

    var pecas = componentes(mascCaixa, cols, rows);
    var bloqueio = '';
    if (larguraReal > MESA || alturaReal > MESA)
      bloqueio = 'Maior que a mesa da A1 (' + MESA + ' mm): reduza a ' +
        'largura ou divida a palavra em duas peças — o download fica ' +
        'travado p/ não gerar arquivo estourado sem você ver.';
    if (profInterna < 12)
      avisos.push('Profundidade interna de ' +
        profInterna.toFixed(0) + ' mm: pode ser pouco p/ a sua fita LED ' +
        'e o conector — confira a medida da fita antes de imprimir.');
    if (traco < 8)
      avisos.push('Traço da letra estimado em ' +
        traco.toFixed(1).replace('.', ',') + ' mm: confira se a sua ' +
        'fita LED cabe dentro da letra (medida interna abaixo); ' +
        'palavra longa em tamanho pequeno deixa o traço fino — ' +
        'aumente a largura ou encurte a palavra.');
    if (alturaLetra < 25)
      avisos.push('Altura da letra de ' + alturaLetra.toFixed(0) +
        ' mm é pequena p/ letreiro LED: o brilho e a fita pedem letra maior.');
    if (pecas > 1)
      avisos.push('A palavra sai em ' + pecas + ' peças separadas ' +
        '(letra solta não liga na vizinha): fonte cursiva costuma ' +
        'ligar as letras; senão, monte alinhando pela tampa e cole ' +
        'numa base sua.');
    if (caboPos !== 'sem' && caboPos !== 'traseira' &&
        caboDiam > profInterna)
      avisos.push('Passagem de cabo de Ø' + caboDiam.toFixed(0) +
        ' mm maior que a profundidade interna: a saída vira entalhe ' +
        'aberto até a frente da caixa.');
    var junto = larguraReal <= MESA && alturaReal * 2 + 10 <= MESA;
    return {
      palavra: palavra, cols: cols, rows: rows,
      mascCaixa: mascCaixa, mascTexto: mascTexto, mascPlug: mascPlug,
      ivCaixa: ivCaixa, ivTampa: ivTampa,
      larguraMm: larguraReal, alturaMm: alturaReal,
      alturaLetraMm: alturaLetra, profundidadeMm: profundidade,
      paredeMm: parede, fundoMm: fundo, tampaEspMm: tampaEsp,
      folgaMm: folga, plugProfMm: plugProf, espacamento: espacamento,
      caboPos: caboPos, caboDiamMm: caboDiam, caboCentro: caboCentro,
      pendurar: pendurar, furosPendurar: furosPendurar, furoCabo: furoCabo,
      internaMm: { w: bbTexto.w, h: bbTexto.h, prof: profInterna },
      plugMm: { w: bbPlug.w, h: bbPlug.h },
      tracoMm: traco, pecas: pecas, junto: junto, mesas: junto ? 1 : 2,
      volCaixaMm3: volCaixa, volTampaMm3: volTampa,
      volumeSolidoMm3: volCaixa + volTampa,
      bloqueio: bloqueio, avisos: avisos
    };
  }

  /* ---------- malha por intervalos de Z (watertight) ---------- */
  function malhaIntervalos(intervalos, cols, rows) {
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
    function segmentosDescobertos(a, b) {
      var segs = [];
      (a || []).forEach(function (par) {
        var trechos = [[par[0], par[1]]];
        (b || []).forEach(function (q) {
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
  function partesExportacao(geo) {
    return {
      caixa: malhaIntervalos(geo.ivCaixa, geo.cols, geo.rows),
      tampa: malhaIntervalos(geo.ivTampa, geo.cols, geo.rows)
    };
  }
  function deslocarTris(tris, dx, dy) {
    var out = new Array(tris.length);
    for (var t = 0; t < tris.length; t += 3) {
      out[t] = tris[t] + dx; out[t + 1] = tris[t + 1] + dy; out[t + 2] = tris[t + 2];
    }
    return out;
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
  /* 3MF: caixa filamento 1, tampa filamento 2. Junto numa mesa se
     couber (largura <= 256 e 2 alturas + 10 <= 256); senão 2 mesas
     nomeadas (estrutura multi-mesa provada no kit). */
  function montar3mf(geo, partes, estado) {
    var cod = new TextEncoder();
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    var dx = (MESA - geo.larguraMm) / 2;
    var mesas;
    if (geo.junto) {
      var dyJunto = (MESA - (geo.alturaMm * 2 + 10)) / 2;
      mesas = [{ nome: 'Letreiro ' + geo.palavra, dx: dx, dy: dyJunto,
        partes: [
          { nome: 'Caixa', extruder: 1, tris: partes.caixa, dx: 0, dy: 0 },
          { nome: 'Tampa', extruder: 2, tris: partes.tampa, dx: 0,
            dy: geo.alturaMm + 10 }
        ] }];
    } else {
      var dy = (MESA - geo.alturaMm) / 2;
      mesas = [
        { nome: 'Caixa — ' + geo.palavra, dx: dx, dy: dy,
          partes: [{ nome: 'Caixa', extruder: 1, tris: partes.caixa, dx: 0, dy: 0 }] },
        { nome: 'Tampa — ' + geo.palavra, dx: dx, dy: dy,
          partes: [{ nome: 'Tampa', extruder: 2, tris: partes.tampa, dx: 0, dy: 0 }] }
      ];
    }
    var arquivos = [], todas = [];
    mesas.forEach(function (mesa, i) {
      mesa.id = 500 + i; mesa.identify = 100 + i;
      mesa.partes.forEach(function (parte) {
        parte.partId = todas.length + 1;
        parte.faces = parte.tris.length / 9;
        todas.push(parte);
        arquivos.push({ nome: '3D/Objects/object_' + parte.partId + '.model',
          dados: cod.encode(modeloObjeto3mf(parte.partId, parte.tris)) });
      });
    });
    var rels = todas.map(function (ob, i) {
      return ' <Relationship Target="/3D/Objects/object_' + ob.partId +
        '.model" Id="rel-' + (i + 1) +
        '" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>';
    }).join('\n');
    var componentes = mesas.map(function (mesa) {
      var comps = mesa.partes.map(function (parte) {
        return '    <component p:path="/3D/Objects/object_' + parte.partId +
          '.model" objectid="' + parte.partId + '" p:UUID="' +
          uuid3mf(parte.partId, 'b206') +
          '" transform="1 0 0 0 1 0 0 0 1 ' + parte.dx.toFixed(4) + ' ' +
          parte.dy.toFixed(4) + ' 0"/>';
      }).join('\n');
      return '  <object id="' + mesa.id + '" p:UUID="' + uuid3mf(mesa.id, '61cb') +
        '" type="model">\n   <components>\n' + comps +
        '\n   </components>\n  </object>';
    }).join('\n');
    var build = mesas.map(function (mesa) {
      return '  <item objectid="' + mesa.id + '" p:UUID="' + uuid3mf(mesa.id, 'b1ec') +
        '" transform="1 0 0 0 1 0 0 0 1 ' + mesa.dx.toFixed(4) + ' ' +
        mesa.dy.toFixed(4) + ' 0" printable="1"/>';
    }).join('\n');
    var modelo = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" ' +
      'xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" ' +
      'unit="millimeter" xml:lang="pt-BR" requiredextensions="p" ' +
      'xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">\n' +
      ' <metadata name="Application">NVPrint3d Personalizados</metadata>\n' +
      ' <metadata name="BambuStudio:3mfVersion">1</metadata>\n' +
      ' <metadata name="Title">Letreiro LED — ' + escXml(geo.palavra) + '</metadata>\n' +
      ' <resources>\n' + componentes + '\n </resources>\n' +
      ' <build p:UUID="' + uuid3mf(9999, '22b5') + '">\n' + build +
      '\n </build>\n</model>\n';
    var cfgObjetos = mesas.map(function (mesa) {
      var facesTotal = mesa.partes.reduce(function (a, p) { return a + p.faces; }, 0);
      var cfgPartes = mesa.partes.map(function (parte, pi) {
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
      return '  <object id="' + mesa.id + '">\n' +
        '    <metadata key="name" value="' + escXml(mesa.nome) + '"/>\n' +
        '    <metadata key="extruder" value="1"/>\n' +
        '    <metadata face_count="' + facesTotal + '"/>\n' + cfgPartes + '\n  </object>';
    }).join('\n');
    var cfgMesas = mesas.map(function (mesa, i) {
      return '  <plate>\n' +
        '    <metadata key="plater_id" value="' + (i + 1) + '"/>\n' +
        '    <metadata key="plater_name" value="' + escXml(mesa.nome) + '"/>\n' +
        '    <metadata key="locked" value="false"/>\n' +
        '    <metadata key="filament_map_mode" value="Auto For Flush"/>\n' +
        '    <metadata key="filament_maps" value="1 1"/>\n' +
        '    <metadata key="filament_volume_maps" value="0 0"/>\n' +
        '    <model_instance>\n      <metadata key="object_id" value="' + mesa.id + '"/>\n' +
        '      <metadata key="instance_id" value="0"/>\n' +
        '      <metadata key="identify_id" value="' + mesa.identify + '"/>\n' +
        '    </model_instance>\n  </plate>';
    }).join('\n');
    var assemble = mesas.map(function (mesa) {
      var vols = mesa.partes.map(function (parte, pi) {
        return '   <assemble_item object_id="' + mesa.id +
          '" volume_id="' + pi + '" transform="1 0 0 0 1 0 0 0 1 ' +
          (mesa.dx + parte.dx).toFixed(4) + ' ' +
          (mesa.dy + parte.dy).toFixed(4) + ' 0"/>';
      }).join('\n');
      return '   <assemble_item object_id="' + mesa.id +
        '" instance_id="0" transform="1 0 0 0 1 0 0 0 1 0 0 0" offset="0 0 0"/>\n' + vols;
    }).join('\n');
    var modelSettings = '<?xml version="1.0" encoding="UTF-8"?>\n<config>\n' +
      cfgObjetos + '\n' + cfgMesas + '\n  <assemble>\n' + assemble +
      '\n  </assemble>\n</config>\n';
    var cores = [estado.corCaixa, estado.corTampa];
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
    var seq = {};
    mesas.forEach(function (mesa, i) {
      seq['plate_' + (i + 1)] = { nozzle_sequence: [], optimal_assignment: [], sequence: [] };
      var altTotal = geo.junto ? geo.alturaMm * 2 + 10 : geo.alturaMm;
      arquivos.push({ nome: 'Metadata/plate_' + (i + 1) + '.json',
        dados: cod.encode(JSON.stringify({
          bbox_all: [mesa.dx, mesa.dy, mesa.dx + geo.larguraMm, mesa.dy + altTotal],
          bbox_objects: [{ area: geo.larguraMm * altTotal,
            bbox: [mesa.dx, mesa.dy, mesa.dx + geo.larguraMm, mesa.dy + altTotal],
            id: mesa.identify, layer_height: 0.2, name: mesa.nome }],
          bed_type: 'textured_plate', filament_colors: cores, filament_ids: [],
          first_extruder: 0, first_layer_time: 0, is_seq_print: false,
          nozzle_diameter: 0.4, version: 2 })) });
    });
    var cut = '<?xml version="1.0" encoding="utf-8"?>\n<objects>\n' +
      todas.map(function (ob) {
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
      { nome: 'Metadata/filament_sequence.json', dados: cod.encode(JSON.stringify(seq)) }
    );
    return montarZipLocal(arquivos);
  }

  /* ---------- estimativas e preço (modelo declarado) ---------- */
  function estimativas(geo, estado) {
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    /* fração sólida declarada: a geometria já é casca (parede/fundo/
       aba finos); o miolo que o preenchimento ocupa é pequeno */
    var fracao = 0.92 + 0.08 * (estado.preenchimento / 100);
    var volImpresso = geo.volumeSolidoMm3 * fracao;
    var pesoG = volImpresso / 1000 * mat.dens;
    /* tempo: fluxo efetivo declarado 7 mm³/s + 2 min de início;
       sem troca de cor (caixa e tampa em filamentos separados) */
    var tempoMin = volImpresso / 7 / 60 + 2;
    return { pesoG: pesoG, tempoMin: tempoMin, trocas: 0,
             volImpressoMm3: volImpresso, fracaoSolida: fracao };
  }
  function preco(est, estado) {
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    var filamento = est.pesoG / 1000 * mat.kg;
    var maquina = est.tempoMin / 60 * 1.50;
    var mao = (estado.maoMin || 0) / 60 * 20;
    var led = estado.custoLed != null && estado.custoLed !== '' &&
      isFinite(+estado.custoLed) && +estado.custoLed > 0 ? +estado.custoLed : 0;
    /* perda 10% só na impressão; fita/fonte entram pelo custo cheio */
    var custo = (filamento + maquina + mao) / 0.90 + led;
    function faixa(mult) {
      var p = custo * mult;
      return { preco: p, margem: p - custo, margemPct: (p - custo) / p * 100,
               cartao: p * 1.05 };
    }
    return { filamento: filamento, maquina: maquina, mao: mao, led: led,
             custo: custo, atacado: faixa(1.7), feira: faixa(2.0),
             encomenda: faixa(2.4), kg: mat.kg };
  }

  /* ---------- tela ---------- */
  var estado = {
    palavra: 'Sofia', fonte: 'cursiva', familia: FONTES[0].familia,
    espacamento: 0, largura: 180, profundidade: 30, parede: 2.4,
    fundo: 2, tampaEsp: 1.2, folga: 0.2, caboPos: 'inferior',
    caboDiam: 8, pendurar: true, corCaixa: '#111827', corTampa: '#ffffff',
    aceso: true, material: 'PLA', preenchimento: 15, maoMin: 15,
    custoLed: ''
  };
  var geoAtual = null, giro = -24, incl = 0.55, zoom = 1;
  var CHAVE = 'nvprint3d_personalizados_letreiro_v1';
  function $(id) { return document.getElementById(id); }
  function fmt(n, casas) {
    return n.toFixed(casas == null ? 1 : casas).replace('.', ',');
  }
  function brl(n) { return 'R$ ' + n.toFixed(2).replace('.', ','); }
  function slug(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'letreiro';
  }
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); }
    catch (e) { /* sem armazenamento: segue na sessão */ }
  }
  function restaurar() {
    try {
      var salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (salvo) Object.assign(estado, salvo);
      var f = FONTES.filter(function (x) { return x.id === estado.fonte; })[0];
      estado.familia = f ? f.familia : FONTES[0].familia;
      if (!f) estado.fonte = 'cursiva';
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
    var canvas = $('ltCanvas'); if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.fillStyle = estado.aceso ? '#1f2430' : '#eef2f7';
    ctx.fillRect(0, 0, W, H);
    if (!geoAtual || geoAtual.erro) {
      ctx.fillStyle = '#6b7280'; ctx.font = '600 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Digite a palavra p/ ver a prévia', W / 2, H / 2);
      return;
    }
    var geo = geoAtual;
    var a = giro * Math.PI / 180;
    var ex = [Math.cos(a), Math.sin(a) * incl];
    var ey = [-Math.sin(a), -Math.cos(a) * incl];
    var Wmm = geo.cols * RES, Hmm = geo.rows * RES;
    var profVisual = Math.min(geo.profundidadeMm, 45);
    var larguraPx = Math.abs(ex[0]) * geo.larguraMm + Math.abs(ey[0]) * geo.alturaMm;
    var alturaPx = Math.abs(ex[1]) * geo.larguraMm + Math.abs(ey[1]) * geo.alturaMm;
    var k = Math.min((W - 90) / Math.max(larguraPx, 1),
                     (H - 150) / Math.max(alturaPx + profVisual * 0.6, 1)) * zoom;
    var cx = W / 2, cy = H / 2 - 14;
    function proj(xMm, yMm, zMm) {
      var dx = xMm - Wmm / 2, dy = yMm - Hmm / 2;
      return [cx + (dx * ex[0] + dy * ey[0]) * k,
              cy + (dx * ex[1] + dy * ey[1]) * k - (zMm || 0) * k * 0.9];
    }
    ctx.strokeStyle = estado.aceso ? '#333a4a' : '#d7dee8'; ctx.lineWidth = 1;
    var gx, gy, p1, p2;
    for (gx = -40; gx <= geo.larguraMm + 40; gx += 20) {
      p1 = proj(gx, -30, 0); p2 = proj(gx, geo.alturaMm + 30, 0);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }
    for (gy = -30; gy <= geo.alturaMm + 30; gy += 20) {
      p1 = proj(-40, gy, 0); p2 = proj(geo.larguraMm + 40, gy, 0);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }
    var bb = bboxMascara(geo.mascCaixa, geo.cols, geo.rows);
    function recorte(m, cor) {
      var c = mascaraCanvas(m, geo.cols, geo.rows, cor);
      var rec = novoCanvas(bb.i1 - bb.i0 + 1, bb.j1 - bb.j0 + 1);
      rec.getContext('2d').drawImage(c, bb.i0, geo.rows - 1 - bb.j1,
        bb.i1 - bb.i0 + 1, bb.j1 - bb.j0 + 1, 0, 0, bb.i1 - bb.i0 + 1, bb.j1 - bb.j0 + 1);
      return rec;
    }
    var imgCaixa = recorte(geo.mascCaixa, estado.corCaixa);
    var imgTampa = recorte(geo.mascTexto, estado.corTampa);
    var imgLateral = recorte(geo.mascCaixa, '#000000');
    var latCtx = imgLateral.getContext('2d');
    latCtx.globalCompositeOperation = 'source-in';
    latCtx.fillStyle = escurecer(estado.corCaixa, 0.65);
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
    var passos = 16;
    for (var passo = 0; passo <= passos; passo++)
      desenharFace(imgLateral, profVisual * passo / passos);
    desenharFace(imgCaixa, profVisual);
    if (estado.aceso) {
      ctx.save();
      ctx.shadowColor = estado.corTampa;
      ctx.shadowBlur = 42;
      desenharFace(imgTampa, profVisual);
      desenharFace(imgTampa, profVisual);
      ctx.restore();
    }
    desenharFace(imgTampa, profVisual);
    ctx.fillStyle = estado.aceso ? '#e5e7eb' : '#374151';
    ctx.font = '600 21px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(fmt(geo.larguraMm, 0) + ' × ' + fmt(geo.alturaMm, 0) + ' × ' +
      fmt(geo.profundidadeMm, 0) + ' mm', 16, H - 44);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(estado.aceso
      ? 'Simulação ACESO (brilho é simulação, não é foto)'
      : 'Simulação APAGADO', 16, H - 16);
    var sec = $('abaLetreiro');
    if (sec) sec.setAttribute('data-giro', String(Math.round(giro)));
  }
  function baixar(blob, nome) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function leiaMe(geo) {
    var caboTxt = { inferior: 'lateral inferior (entalhe na parede de baixo)',
      esquerda: 'lateral esquerda', direita: 'lateral direita',
      traseira: 'traseira (furo no fundo)', sem: 'sem passagem' }[geo.caboPos];
    return 'Letreiro LED com palavra — NVPrint3d Personalizados\n' +
      'Palavra: ' + geo.palavra + '\n' +
      'Caixa: ' + fmt(geo.larguraMm, 0) + ' x ' + fmt(geo.alturaMm, 0) +
      ' x ' + fmt(geo.profundidadeMm, 0) + ' mm (largura x altura x profundidade)\n' +
      'Parede: ' + fmt(geo.paredeMm) + ' mm · fundo: ' + fmt(geo.fundoMm) +
      ' mm · tampa/difusor: aba de ' + fmt(geo.tampaEspMm) +
      ' mm + plugue de ' + fmt(geo.plugProfMm, 0) +
      ' mm que entra na cavidade com folga de ' + fmt(geo.folgaMm) +
      ' mm de cada lado (grade de 0,2 mm).\n' +
      'Medida interna da cavidade: ' + fmt(geo.internaMm.w, 0) + ' x ' +
      fmt(geo.internaMm.h, 0) + ' mm, profundidade interna ' +
      fmt(geo.internaMm.prof, 0) + ' mm; traço da letra estimado ' +
      fmt(geo.tracoMm) + ' mm — confira se a sua fita LED cabe.\n' +
      'Passagem de cabo: ' + caboTxt +
      (geo.caboPos !== 'sem' ? ', Ø' + fmt(geo.caboDiamMm, 0) + ' mm' : '') + '.\n' +
      (geo.pendurar ? 'Furos p/ pendurar: ' + geo.furosPendurar.length +
        ' furo(s) Ø4 mm no fundo (parafuso por dentro da cavidade).\n' : '') +
      'Peças: ' + geo.pecas + ' (letra solta sai separada).\n' +
      'Impressão: caixa com o fundo na mesa (abertura p/ cima), tampa ' +
      'com a aba na mesa (plugue p/ cima) — sem suporte. No 3MF, caixa ' +
      'é o filamento 1 e tampa o filamento 2 (' +
      (geo.junto ? 'juntas numa mesa' : 'mesas separadas, não coube junto') +
      '). Imprima a tampa em filamento translúcido ou branco p/ a luz passar.\n' +
      'ATENÇÃO: fita LED, fonte e bateria NÃO estão inclusas neste ' +
      'arquivo — são compradas/instaladas à parte. A parte elétrica é ' +
      'do cliente/instalador. Teste o encaixe da tampa (cupom ou uma ' +
      'peça) antes de vender lote: folga, cor e brilho só se provam ' +
      'imprimindo. Sem prova física deste gerador ainda.\n';
  }
  function atualizar() {
    geoAtual = gerar(estado);
    var sec = $('abaLetreiro'), msg = $('ltMsg');
    var botoes = ['ltBaixar3mf', 'ltBaixarStl', 'ltBaixarPartes', 'ltPrecoBtn'];
    if (geoAtual.erro) {
      if (msg) { msg.className = 'erro'; msg.textContent = geoAtual.erro; msg.style.display = ''; }
      botoes.forEach(function (id) { if ($(id)) $(id).disabled = true; });
      ['ltTamanho', 'ltPeso', 'ltTempo', 'ltMesas'].forEach(function (id) {
        if ($(id)) $(id).textContent = '—';
      });
      if ($('ltInterna')) $('ltInterna').textContent = '';
      if (sec) sec.setAttribute('data-erro', '1');
      desenharPrevia();
      return;
    }
    var travado = !!geoAtual.bloqueio;
    botoes.forEach(function (id) {
      if ($(id)) $(id).disabled = travado && id !== 'ltPrecoBtn';
    });
    var est = estimativas(geoAtual, estado);
    $('ltTamanho').textContent = fmt(geoAtual.larguraMm, 0) + ' × ' +
      fmt(geoAtual.alturaMm, 0) + ' × ' + fmt(geoAtual.profundidadeMm, 0) + ' mm';
    $('ltPeso').textContent = fmt(est.pesoG, 0) + ' g';
    $('ltTempo').textContent = Math.round(est.tempoMin) + ' min';
    $('ltMesas').textContent = geoAtual.junto
      ? '1 mesa (caixa+tampa)' : '2 mesas (não coube junto)';
    if ($('ltInterna')) $('ltInterna').innerHTML =
      '<strong>Medida interna p/ a fita:</strong> cavidade ' +
      fmt(geoAtual.internaMm.w, 0) + ' × ' + fmt(geoAtual.internaMm.h, 0) +
      ' mm, profundidade interna ' + fmt(geoAtual.internaMm.prof, 0) +
      ' mm, traço da letra ≈ ' + fmt(geoAtual.tracoMm) + ' mm. ' +
      'Parede ' + fmt(geoAtual.paredeMm) + ' mm, fundo ' +
      fmt(geoAtual.fundoMm) + ' mm, tampa ' + fmt(geoAtual.tampaEspMm) +
      ' mm + plugue ' + fmt(geoAtual.plugProfMm, 0) +
      ' mm, folga do encaixe ' + fmt(geoAtual.folgaMm) + ' mm/lado. ' +
      geoAtual.pecas + ' peça(s).';
    var avisos = (geoAtual.avisos || []).slice();
    if (geoAtual.bloqueio) avisos.unshift(geoAtual.bloqueio);
    if (msg) {
      if (avisos.length) {
        msg.className = geoAtual.bloqueio ? 'erro' : 'aviso';
        msg.textContent = avisos.join(' ');
        msg.style.display = '';
      } else msg.style.display = 'none';
    }
    if (sec) {
      sec.removeAttribute('data-erro');
      sec.setAttribute('data-palavra', estado.palavra);
      sec.setAttribute('data-fonte', estado.fonte);
      sec.setAttribute('data-largura', String(estado.largura));
      sec.setAttribute('data-tamanho', fmt(geoAtual.larguraMm) + 'x' +
        fmt(geoAtual.alturaMm) + 'x' + fmt(geoAtual.profundidadeMm));
      sec.setAttribute('data-altura-letra', fmt(geoAtual.alturaLetraMm, 1));
      sec.setAttribute('data-profundidade', fmt(geoAtual.profundidadeMm, 1));
      sec.setAttribute('data-parede', fmt(geoAtual.paredeMm, 2));
      sec.setAttribute('data-fundo', fmt(geoAtual.fundoMm, 2));
      sec.setAttribute('data-tampa-esp', fmt(geoAtual.tampaEspMm, 2));
      sec.setAttribute('data-folga', fmt(geoAtual.folgaMm, 2));
      sec.setAttribute('data-plug-prof', fmt(geoAtual.plugProfMm, 1));
      sec.setAttribute('data-espacamento', fmt(geoAtual.espacamento, 2));
      sec.setAttribute('data-cabo-pos', geoAtual.caboPos);
      sec.setAttribute('data-cabo-diam', fmt(geoAtual.caboDiamMm, 1));
      sec.setAttribute('data-pendurar', geoAtual.pendurar ? '1' : '0');
      sec.setAttribute('data-furos', String(geoAtual.furosPendurar.length));
      sec.setAttribute('data-cor-caixa', estado.corCaixa);
      sec.setAttribute('data-cor-tampa', estado.corTampa);
      sec.setAttribute('data-aceso', estado.aceso ? '1' : '0');
      sec.setAttribute('data-peso', fmt(est.pesoG, 1));
      sec.setAttribute('data-tempo', fmt(est.tempoMin, 1));
      sec.setAttribute('data-traco', fmt(geoAtual.tracoMm, 2));
      sec.setAttribute('data-interna', fmt(geoAtual.internaMm.w, 1) + 'x' +
        fmt(geoAtual.internaMm.h, 1) + 'x' + fmt(geoAtual.internaMm.prof, 1));
      sec.setAttribute('data-mesas', String(geoAtual.mesas));
      sec.setAttribute('data-pecas', String(geoAtual.pecas));
      sec.setAttribute('data-bloqueio', geoAtual.bloqueio ? '1' : '0');
      sec.setAttribute('data-material', estado.material);
      sec.setAttribute('data-preenchimento', String(estado.preenchimento));
    }
    desenharPrevia();
    if ($('ltPreco') && $('ltPreco').style.display !== 'none') mostrarPreco();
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
    $('ltPreco').innerHTML =
      '<p class="meta">Conta visível (padrão Marco): filamento ' + estado.material +
      ' ' + brl(p.kg) + '/kg × ' + fmt(est.pesoG, 0) + ' g = ' + brl(p.filamento) +
      ' · máquina ' + Math.round(est.tempoMin) + ' min × R$ 1,50/h (custo) = ' +
      brl(p.maquina) + ' · mão de obra ' + estado.maoMin + ' min × R$ 20/h = ' +
      brl(p.mao) + ' · sem embalagem · perda 10% (÷0,90) na impressão' +
      (p.led > 0 ? ' · fita LED+fonte ' + brl(p.led) + ' (custo seu, cheio)'
                 : ' · fita LED+fonte NÃO incluídas (campo vazio)') + '.</p>' +
      '<p><strong>Custo total: ' + brl(p.custo) + '</strong></p>' +
      '<div class="tabela-rolavel"><table><tr><th>Preço</th><th>Valor</th>' +
      '<th>Margem</th><th>No cartão (+5%)</th></tr>' +
      linha('Atacado ×1,7', p.atacado) + linha('Feira ×2,0', p.feira) +
      linha('Encomenda ×2,4', p.encomenda) + '</table></div>';
    $('ltPreco').style.display = '';
  }

  function ligar() {
    if (!$('abaLetreiro')) return;
    restaurar();
    $('ltPalavra').value = estado.palavra;
    $('ltFonte').value = estado.fonte;
    $('ltLargura').value = estado.largura;
    $('ltCaboPos').value = estado.caboPos;
    $('ltPendurar').checked = estado.pendurar;
    $('ltAceso').checked = estado.aceso;
    $('ltCorCaixa').value = estado.corCaixa;
    $('ltCorTampa').value = estado.corTampa;
    $('ltMaterial').value = estado.material;
    $('ltPreenchimento').value = String(estado.preenchimento);
    $('ltMaoMin').value = estado.maoMin;
    $('ltCustoLed').value = estado.custoLed;
    var sliders = [
      ['ltEspacamento', 'espacamento', function (v) { return fmt(v, 2) + ' mm'; }],
      ['ltProfundidade', 'profundidade', function (v) { return fmt(v, 0) + ' mm'; }],
      ['ltParede', 'parede', function (v) { return fmt(v) + ' mm'; }],
      ['ltFundo', 'fundo', function (v) { return fmt(v) + ' mm'; }],
      ['ltTampaEsp', 'tampaEsp', function (v) { return fmt(v) + ' mm'; }],
      ['ltFolga', 'folga', function (v) { return fmt(v) + ' mm/lado'; }],
      ['ltCaboDiam', 'caboDiam', function (v) { return 'Ø' + fmt(v, 0) + ' mm'; }]
    ];
    sliders.forEach(function (cfg) {
      var el = $(cfg[0]); if (!el) return;
      el.value = estado[cfg[1]];
      var out = $(cfg[0] + 'Val');
      if (out) out.textContent = cfg[2](+estado[cfg[1]]);
      el.addEventListener('input', function () {
        estado[cfg[1]] = +this.value;
        if (out) out.textContent = cfg[2](+this.value);
        atualizar();
      });
    });
    var PALETA = ['#f8fafc', '#111827', '#0d9488', '#16a34a', '#2563eb',
      '#db2777', '#dc2626', '#f59e0b', '#7c3aed', '#92400e'];
    [['ltPaletaCaixa', 'corCaixa', 'ltCorCaixa'],
     ['ltPaletaTampa', 'corTampa', 'ltCorTampa']].forEach(function (cfg) {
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
    $('ltPalavra').addEventListener('input', function () {
      estado.palavra = this.value; atualizar();
    });
    $('ltFonte').addEventListener('change', function () {
      estado.fonte = this.value;
      var f = FONTES.filter(function (x) { return x.id === estado.fonte; })[0];
      if (f) estado.familia = f.familia;
      atualizar();
    });
    function mudarLargura(v) {
      estado.largura = Math.max(40, Math.min(500, Math.round(v) || 180));
      $('ltLargura').value = estado.largura;
      atualizar();
    }
    $('ltLargura').addEventListener('input', function () { mudarLargura(+this.value); });
    $('ltMenos').addEventListener('click', function () { mudarLargura(estado.largura - 10); });
    $('ltMais').addEventListener('click', function () { mudarLargura(estado.largura + 10); });
    $('ltCaboPos').addEventListener('change', function () {
      estado.caboPos = this.value; atualizar();
    });
    $('ltPendurar').addEventListener('change', function () {
      estado.pendurar = this.checked; atualizar();
    });
    $('ltAceso').addEventListener('change', function () {
      estado.aceso = this.checked; atualizar();
    });
    $('ltCorCaixa').addEventListener('input', function () {
      estado.corCaixa = this.value; atualizar();
    });
    $('ltCorTampa').addEventListener('input', function () {
      estado.corTampa = this.value; atualizar();
    });
    $('ltMaterial').addEventListener('change', function () {
      estado.material = this.value; atualizar();
    });
    $('ltPreenchimento').addEventListener('change', function () {
      estado.preenchimento = +this.value; atualizar();
    });
    $('ltMaoMin').addEventListener('input', function () {
      estado.maoMin = Math.max(0, +this.value || 0); atualizar();
    });
    $('ltCustoLed').addEventListener('input', function () {
      estado.custoLed = this.value; atualizar();
    });
    var canvas = $('ltCanvas'), arrastando = null, ponteiros = new Map();
    var pincaDist = 0;
    canvas.addEventListener('pointerdown', function (e) {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* toque */ }
      ponteiros.set(e.pointerId, [e.clientX, e.clientY]);
      if (ponteiros.size === 2) {
        var pts = Array.from(ponteiros.values());
        pincaDist = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
        arrastando = null; return;
      }
      arrastando = { x: e.clientX, y: e.clientY, giro: giro, incl: incl };
      canvas.style.cursor = 'grabbing';
    });
    canvas.addEventListener('pointermove', function (e) {
      if (ponteiros.has(e.pointerId)) ponteiros.set(e.pointerId, [e.clientX, e.clientY]);
      if (ponteiros.size === 2) {
        var pts = Array.from(ponteiros.values());
        var d2 = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
        if (pincaDist > 0 && d2 > 0) {
          zoom = Math.max(0.6, Math.min(2.2, zoom * d2 / pincaDist));
          desenharPrevia();
        }
        pincaDist = d2; return;
      }
      if (!arrastando) return;
      giro = Math.max(-80, Math.min(80, arrastando.giro + (e.clientX - arrastando.x) * 0.35));
      incl = Math.max(0.18, Math.min(0.95, arrastando.incl + (e.clientY - arrastando.y) * 0.003));
      desenharPrevia();
    });
    function soltar(e) {
      ponteiros.delete(e.pointerId);
      if (ponteiros.size < 2) pincaDist = 0;
      arrastando = null; canvas.style.cursor = 'grab';
    }
    canvas.addEventListener('pointerup', soltar);
    canvas.addEventListener('pointercancel', soltar);
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      zoom = Math.max(0.6, Math.min(2.2, zoom * (e.deltaY < 0 ? 1.08 : 0.93)));
      desenharPrevia();
    }, { passive: false });
    $('ltExpandir').addEventListener('click', function () {
      var alvo = $('ltPreviaCaixa');
      if (alvo.requestFullscreen) alvo.requestFullscreen().catch(function () {});
    });
    $('ltBaixarPng').addEventListener('click', function () {
      canvas.toBlob(function (blob) {
        if (blob) baixar(blob, 'letreiro-' + slug(estado.palavra) + '-previa.png');
      }, 'image/png');
    });
    function nomeArquivo(ext) { return 'letreiro-' + slug(estado.palavra) + ext; }
    $('ltBaixar3mf').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro || geoAtual.bloqueio) return;
      montar3mf(geoAtual, partesExportacao(geoAtual), estado)
        .then(function (blob) { baixar(blob, nomeArquivo('.3mf')); });
    });
    $('ltBaixarStl').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro || geoAtual.bloqueio) return;
      var p = partesExportacao(geoAtual);
      var tampa = deslocarTris(p.tampa, 0, geoAtual.alturaMm + 10);
      baixar(new Blob([stlBinario(p.caixa.concat(tampa))],
        { type: 'model/stl' }), nomeArquivo('.stl'));
    });
    $('ltBaixarPartes').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro || geoAtual.bloqueio) return;
      var p = partesExportacao(geoAtual);
      montarZipLocal([
        { nome: 'caixa.stl', dados: stlBinario(p.caixa) },
        { nome: 'tampa.stl', dados: stlBinario(p.tampa) },
        { nome: 'LEIA-ME.txt', dados: new TextEncoder().encode(leiaMe(geoAtual)) }
      ]).then(function (blob) { baixar(blob, nomeArquivo('-partes.zip')); });
    });
    $('ltPrecoBtn').addEventListener('click', mostrarPreco);
    if (document.fonts && document.fonts.load) {
      Promise.all(FONTES.map(function (f) {
        return document.fonts.load('40px ' + f.familia.split(',')[0]);
      })).then(function () { atualizar(); }).catch(function () {});
    }
    atualizar();
  }

  window.LetreiroLed = {
    gerar: gerar, partesExportacao: partesExportacao,
    estimativas: estimativas, preco: preco, atualizar: atualizar,
    leiaMe: leiaMe,
    estado: function () { return estado; },
    geo: function () { return geoAtual; },
    FONTES: FONTES
  };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
