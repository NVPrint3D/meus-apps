/* NVPrint3d Personalizados — seção "Chaveiro com imagem" (v16).
   Implementação 100% própria, tudo no navegador: a imagem do cliente
   nunca sai do aparelho. Separação de cores por quantização k-means
   determinística reaproveitando o conceito/código nosso da ferramenta
   "Logo por cores" das Ferramentas NVPrint3D (fundo branco = branco
   ligado à borda, sementes espalhadas), adaptado p/ chaveiro com base,
   olhal e camadas embutidas. Geometria/3MF/preço seguem os padrões
   provados do chaveiro-nome.js (grade 0,2 mm, arquivo virado face lisa
   Z=0, extruders por cor, fórmula de preço do Marco). */
(function () {
  'use strict';
  var RES = 0.2;              /* grade da máscara (mm) */
  var PAREDE_MIN = 1.8;       /* parede mínima do olhal (padrão Marco) */
  var CAMADA = 0.2;
  var MAX_ARQUIVO_MB = 20;    /* acima disso recusa com aviso claro */
  var MATERIAIS = {
    'PLA': { dens: 1.24, kg: 100, temp: 220, mesa: 65 },
    'PETG': { dens: 1.27, kg: 80, temp: 255, mesa: 80 },
    'Silk': { dens: 1.24, kg: 120, temp: 220, mesa: 65 }
  };
  var CORES_NOME = [
    ['preto', 0, 0, 0], ['branco', 255, 255, 255], ['cinza', 128, 128, 128],
    ['vermelho', 220, 38, 38], ['laranja', 249, 115, 22], ['amarelo', 250, 204, 21],
    ['verde', 22, 163, 74], ['verde-agua', 13, 148, 136], ['azul', 37, 99, 235],
    ['azul-claro', 56, 189, 248], ['roxo', 124, 58, 237], ['rosa', 219, 39, 119],
    ['marrom', 146, 64, 14], ['bege', 214, 188, 150]
  ];
  function nomeCor(r, g, b) {
    var melhor = 'cor', bd = 1e12;
    CORES_NOME.forEach(function (c) {
      var d = (r - c[1]) * (r - c[1]) + (g - c[2]) * (g - c[2]) + (b - c[3]) * (b - c[3]);
      if (d < bd) { bd = d; melhor = c[0]; }
    });
    return melhor;
  }
  function hexRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16),
            parseInt(hex.slice(5, 7), 16)];
  }

  /* ---------- máscaras (mesmos padrões do chaveiro com nome) ---------- */
  function novoCanvas(w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; return c;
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
  function estimarTraco(m, cols, rows) {
    var d = distancias(m, cols, rows, true), vals = [];
    for (var k = 0; k < cols * rows; k++) if (m[k]) vals.push(d[k]);
    if (!vals.length) return 0;
    vals.sort(function (a, b) { return a - b; });
    return 2 * vals[Math.min(vals.length - 1, Math.floor(0.92 * vals.length))] * RES;
  }
  function limitar(v, min, max, padrao) {
    v = +v; if (!isFinite(v)) v = padrao;
    return Math.max(min, Math.min(max, v));
  }

  /* ---------- separação de cores (quantização própria) ---------- */
  var quantCache = { chave: '', resultado: null };
  function quantizar(fonte, imgCols, imgRows, nCores, ignorarFundo) {
    var c = novoCanvas(imgCols, imgRows);
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, imgCols, imgRows);
    ctx.drawImage(fonte, 0, 0, imgCols, imgRows);
    var data = ctx.getImageData(0, 0, imgCols, imgRows).data;
    var total = imgCols * imgRows;
    /* fundo branco = branco ligado à borda (branco dentro do desenho fica) */
    var bgWhite = new Uint8Array(total), brancoInterior = 0;
    function nearWhite(i) {
      return data[i * 4] > 242 && data[i * 4 + 1] > 242 &&
             data[i * 4 + 2] > 242 && data[i * 4 + 3] >= 128;
    }
    if (ignorarFundo) {
      var pilha = [], bx, by;
      for (bx = 0; bx < imgCols; bx++) pilha.push(bx, (imgRows - 1) * imgCols + bx);
      for (by = 0; by < imgRows; by++) pilha.push(by * imgCols, by * imgCols + imgCols - 1);
      while (pilha.length) {
        var cur = pilha.pop();
        if (bgWhite[cur] || !nearWhite(cur)) continue;
        bgWhite[cur] = 1;
        var cx2 = cur % imgCols, cy2 = (cur - cx2) / imgCols;
        if (cx2 > 0) pilha.push(cur - 1);
        if (cx2 < imgCols - 1) pilha.push(cur + 1);
        if (cy2 > 0) pilha.push(cur - imgCols);
        if (cy2 < imgRows - 1) pilha.push(cur + imgCols);
      }
      for (var bi = 0; bi < total; bi++)
        if (nearWhite(bi) && !bgWhite[bi]) brancoInterior++;
    }
    var pts = [];
    for (var i = 0; i < total; i++) {
      if (data[i * 4 + 3] < 128) continue;
      if (bgWhite[i]) continue;
      pts.push(i);
    }
    if (pts.length < 20)
      return { erro: 'Quase nada sobrou da imagem depois de ignorar o fundo. ' +
        'Se o desenho é branco sobre fundo colorido, desligue “Ignorar fundo ' +
        'branco”. Se a imagem é quase toda branca/transparente, envie outra.' };
    /* k-means determinístico: sementes = cores dominantes do histograma
       (bins de 16 níveis), bem espalhadas — antialias de borda não rouba
       uma camada de cor de verdade (conceito da ferramenta de logo nossa,
       sementes melhoradas na v16 depois do teste pegar camada bege) */
    var k = Math.min(nCores, pts.length), centers = [];
    var bins = {};
    pts.forEach(function (idx) {
      var chaveBin = (data[idx * 4] >> 4) + ',' + (data[idx * 4 + 1] >> 4) +
        ',' + (data[idx * 4 + 2] >> 4);
      if (!bins[chaveBin]) bins[chaveBin] = { n: 0, r: 0, g: 0, b: 0 };
      bins[chaveBin].n++;
      bins[chaveBin].r += data[idx * 4];
      bins[chaveBin].g += data[idx * 4 + 1];
      bins[chaveBin].b += data[idx * 4 + 2];
    });
    var binsOrdenados = Object.keys(bins).map(function (ch) { return bins[ch]; })
      .sort(function (a, b) { return b.n - a.n; });
    binsOrdenados.forEach(function (bin) {
      if (centers.length >= k) return;
      var cen = [bin.r / bin.n, bin.g / bin.n, bin.b / bin.n];
      var longe = centers.every(function (c2) {
        return Math.hypot(cen[0] - c2[0], cen[1] - c2[1], cen[2] - c2[2]) > 55;
      });
      if (longe) centers.push(cen);
    });
    while (centers.length < k) {
      var bestI = pts[0], bestD = -1, passo = Math.max(1, Math.floor(pts.length / 4000));
      for (var s2 = 0; s2 < pts.length; s2 += passo) {
        var idx2 = pts[s2], md = 1e12;
        centers.forEach(function (cen2) {
          var d = Math.pow(data[idx2 * 4] - cen2[0], 2) +
                  Math.pow(data[idx2 * 4 + 1] - cen2[1], 2) +
                  Math.pow(data[idx2 * 4 + 2] - cen2[2], 2);
          if (d < md) md = d;
        });
        if (md > bestD) { bestD = md; bestI = idx2; }
      }
      centers.push([data[bestI * 4], data[bestI * 4 + 1], data[bestI * 4 + 2]]);
    }
    var assign = new Int16Array(total).fill(-1);
    for (var iter = 0; iter < 16; iter++) {
      var sums = centers.map(function () { return [0, 0, 0, 0]; });
      pts.forEach(function (idx) {
        var bd = 1e12, bi2 = 0;
        centers.forEach(function (cen, ci) {
          var d = Math.pow(data[idx * 4] - cen[0], 2) +
                  Math.pow(data[idx * 4 + 1] - cen[1], 2) +
                  Math.pow(data[idx * 4 + 2] - cen[2], 2);
          if (d < bd) { bd = d; bi2 = ci; }
        });
        assign[idx] = bi2;
        sums[bi2][0] += data[idx * 4]; sums[bi2][1] += data[idx * 4 + 1];
        sums[bi2][2] += data[idx * 4 + 2]; sums[bi2][3]++;
      });
      centers = centers.map(function (cen, ci) {
        return sums[ci][3] ? [sums[ci][0] / sums[ci][3], sums[ci][1] / sums[ci][3],
                              sums[ci][2] / sums[ci][3]] : cen;
      });
    }
    var counts = centers.map(function () { return 0; });
    pts.forEach(function (idx) { counts[assign[idx]]++; });
    var order = centers.map(function (cen, ci) { return ci; })
      .filter(function (ci) { return counts[ci] > 0; })
      .sort(function (a, b) { return counts[b] - counts[a]; });
    var remap = {};
    order.forEach(function (oldI, newI) { remap[oldI] = newI; });
    var finalAssign = new Int16Array(total).fill(-1);
    pts.forEach(function (idx) { finalAssign[idx] = remap[assign[idx]]; });
    /* remove ilhas minúsculas (<4 células = 0,16 mm²): viram fundo */
    var removidas = 0;
    var visto = new Uint8Array(total);
    for (var s3 = 0; s3 < total; s3++) {
      if (finalAssign[s3] < 0 || visto[s3]) continue;
      var cor = finalAssign[s3], comp = [s3], pilha2 = [s3];
      visto[s3] = 1;
      while (pilha2.length) {
        var k3 = pilha2.pop(), ix = k3 % imgCols, jy = (k3 / imgCols) | 0;
        var viz = [ix > 0 ? k3 - 1 : -1, ix < imgCols - 1 ? k3 + 1 : -1,
                   jy > 0 ? k3 - imgCols : -1, jy < imgRows - 1 ? k3 + imgCols : -1];
        for (var v = 0; v < 4; v++)
          if (viz[v] >= 0 && !visto[viz[v]] && finalAssign[viz[v]] === cor) {
            visto[viz[v]] = 1; comp.push(viz[v]); pilha2.push(viz[v]);
          }
      }
      if (comp.length < 4) {
        /* funde na cor vizinha majoritaria (borda antialias); sem vizinho, fundo */
        var vizinhos = {};
        comp.forEach(function (cel) {
          var ix2 = cel % imgCols, jy2 = (cel / imgCols) | 0;
          [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) {
            var nx2 = ix2 + d[0], ny2 = jy2 + d[1];
            if (nx2 < 0 || nx2 >= imgCols || ny2 < 0 || ny2 >= imgRows) return;
            var va = finalAssign[ny2 * imgCols + nx2];
            if (va >= 0 && va !== cor) vizinhos[va] = (vizinhos[va] || 0) + 1;
          });
        });
        var melhorViz = -1, melhorN = 0;
        Object.keys(vizinhos).forEach(function (vch) {
          if (vizinhos[vch] > melhorN) { melhorN = vizinhos[vch]; melhorViz = +vch; }
        });
        comp.forEach(function (cel) { finalAssign[cel] = melhorViz; removidas++; });
      }
    }
    var cores = order.map(function (ci) {
      var cen = centers[ci].map(Math.round);
      return { r: cen[0], g: cen[1], b: cen[2], count: counts[ci],
               hex: '#' + cen.map(function (v) {
                 return v.toString(16).padStart(2, '0'); }).join(''),
               nome: nomeCor(cen[0], cen[1], cen[2]) };
    }).filter(function (cor2, ci) {
      /* cor que só tinha ilhas removidas some da lista */
      var restou = 0;
      for (var q = 0; q < total; q++) if (finalAssign[q] === ci) restou++;
      cor2.count = restou;
      return restou > 0;
    });
    /* reindexa se alguma cor sumiu na limpeza */
    if (cores.length !== order.length) {
      var mapaNovo = {}, prox = 0, assignNovo = new Int16Array(total).fill(-1);
      for (var q2 = 0; q2 < total; q2++) {
        if (finalAssign[q2] < 0) continue;
        if (mapaNovo[finalAssign[q2]] === undefined) mapaNovo[finalAssign[q2]] = prox++;
        assignNovo[q2] = mapaNovo[finalAssign[q2]];
      }
      finalAssign = assignNovo;
    }
    return { assign: finalAssign, cores: cores, imgCols: imgCols,
             imgRows: imgRows, totalValido: pts.length,
             brancoInterior: brancoInterior, removidas: removidas };
  }

  /* ---------- geometria da peça ---------- */
  function gerar(estado) {
    if (!estado.imagem) return { erro: 'Envie uma imagem (PNG, JPG ou SVG) ' +
      'p/ gerar o chaveiro. Nada sai deste aparelho.' };
    var avisos = [];
    var img = estado.imagem;
    var furoDiam = limitar(estado.furoDiametro, 2, 8, 3);
    var furoR = furoDiam / 2;
    var furoLado = estado.furoLado === 'direita' ? 'direita' : 'esquerda';
    var furoDXped = limitar(estado.furoDX, -60, 60, 0);
    var furoDYped = limitar(estado.furoDY, -60, 60, 0);
    var borda = limitar(estado.borda, 0.8, 4, 1.6);
    var espessura = limitar(estado.espessuraBase, 2, 5, 3);
    var camadaZ = limitar(estado.alturaCamada, 0.4, 3, 1);
    if (camadaZ > espessura - 0.8) {
      camadaZ = Math.max(0.4, espessura - 0.8);
      avisos.push('Altura das camadas limitada a ' +
        camadaZ.toFixed(1).replace('.', ',') + ' mm p/ sobrar base atrás.');
    }
    var formatoBase = estado.formatoBase === 'retangular' ? 'retangular' : 'contorno';
    var L = Math.max(30, Math.min(120, +estado.largura || 60));
    var aspecto = img.alturaPx / img.larguraPx; /* altura/largura */
    var rOut = 4, imageW = L - 10, imageH = imageW * aspecto, conteudoX0 = borda;
    for (var it = 0; it < 6; it++) {
      rOut = Math.max(furoR + PAREDE_MIN + 0.3,
        Math.min(5.5, 0.22 * (imageH + 2 * borda)));
      conteudoX0 = furoLado === 'esquerda' ? rOut * 1.45 : borda;
      var margemDir = furoLado === 'direita' ? rOut * 1.45 : borda;
      imageW = L - conteudoX0 - margemDir;
      imageH = imageW * aspecto;
    }
    if (imageW < 12)
      return { erro: 'A imagem ficou estreita demais nessa largura com o ' +
        'olhal. Aumente a largura da peça.' };
    if (imageH > 140)
      return { erro: 'Essa imagem é alta demais p/ essa largura (altura ' +
        'passaria de 140 mm). Diminua a largura ou recorte a imagem.' };
    var imgCols = Math.max(20, Math.round(imageW / RES));
    var imgRows = Math.max(20, Math.round(imageH / RES));
    var chaveQ = [img.id, estado.nCores, estado.ignorarFundo ? 1 : 0,
                  imgCols, imgRows].join('|');
    var quant;
    if (quantCache.chave === chaveQ) quant = quantCache.resultado;
    else {
      quant = quantizar(img.fonte, imgCols, imgRows,
                        limitar(estado.nCores, 2, 6, 3), !!estado.ignorarFundo);
      quantCache = { chave: chaveQ, resultado: quant };
    }
    if (quant.erro) return { erro: quant.erro };
    /* cor unica de verdade: 2a camada so antialias cinza de borda
       (acento fino de cor real, ex. linha vermelha, NAO e cor unica) */
    var segunda = quant.cores[1];
    var saturacaoSegunda = segunda
      ? Math.max(segunda.r, segunda.g, segunda.b) -
        Math.min(segunda.r, segunda.g, segunda.b) : 0;
    if (quant.cores.length < 2 ||
        (segunda.count / quant.totalValido < 0.04 && saturacaoSegunda < 35))
      return { erro: 'Só sobrou 1 cor depois da separação — chaveiro de ' +
        'imagem precisa de pelo menos 2 cores p/ valer a troca. Aumente o ' +
        'número de cores, desligue “Ignorar fundo branco” ou envie uma ' +
        'imagem com mais cores.' };
    if (quant.cores.length < estado.nCores)
      avisos.push('Só achei ' + quant.cores.length + ' cor(es) de verdade ' +
        'na imagem (pedi ' + estado.nCores + '): as camadas são essas.');
    if (estado.ignorarFundo && quant.brancoInterior > quant.totalValido * 0.003)
      avisos.push('Há branco dentro do desenho: ele NÃO foi apagado — virou ' +
        'camada de cor (só o branco ligado à borda vira fundo). Confira na ' +
        'prévia das cores separadas.');
    if (quant.removidas > 0)
      avisos.push('Fundi ' + quant.removidas + ' pontinho(s) menor(es) que ' +
        '0,16 mm² na cor vizinha (não imprimem sozinhos no bico 0,4).');
    if (img.larguraPx > 1600 || img.alturaPx > 1600)
      avisos.push('Imagem grande (' + img.larguraPx + '×' + img.alturaPx +
        ' px) reduzida aqui no aparelho p/ a grade de trabalho de 0,2 mm (' +
        imgCols + '×' + imgRows + ' células). Nada foi enviado.');

    var cols = Math.round(L / RES);
    var olhalCxPadrao = furoLado === 'esquerda' ? rOut : L - rOut;
    var olhalCyPadrao = borda + imageH / 2; /* medido do topo */
    var olhalCx = olhalCxPadrao + furoDXped;
    var olhalCy = olhalCyPadrao + furoDYped;
    var cxLimitado = Math.max(rOut, Math.min(L - rOut, olhalCx));
    if (cxLimitado !== olhalCx) {
      olhalCx = cxLimitado;
      avisos.push('Posição do furo limitada: ele não pode sair da peça.');
    }
    var deslocY = Math.max(0, rOut + 0.2 - olhalCy);
    olhalCy += deslocY; olhalCyPadrao += deslocY;
    var topoConteudo = deslocY + borda;
    var rowsMm = Math.max(deslocY + imageH + 2 * borda, olhalCy + rOut + 0.2);
    if (Math.abs(furoDYped) > 0.01 && rowsMm > deslocY + imageH + 2 * borda + 0.01)
      avisos.push('Furo deslocado na vertical: a peça cresceu p/ acompanhar ' +
        'o olhal — confira o tamanho final.');
    var rows = Math.ceil(rowsMm / RES) + 2;

    /* máscaras das camadas na grade da peça */
    var ox = Math.round(conteudoX0 / RES);
    var mt = Math.round(topoConteudo / RES);
    function montarCamadas() {
      var camadas = quant.cores.map(function () {
        return new Uint8Array(cols * rows);
      });
      for (var r = 0; r < imgRows; r++) for (var cix = 0; cix < imgCols; cix++) {
        var a = quant.assign[r * imgCols + cix];
        if (a < 0) continue;
        var i = ox + cix, j = rows - 1 - mt - r;
        if (i < 0 || i >= cols || j < 0 || j >= rows) continue;
        camadas[a][j * cols + i] = 1;
      }
      return camadas.map(function (m) { return limparMascara(m, cols, rows); });
    }
    var camadas = montarCamadas();
    var uniao = new Uint8Array(cols * rows);
    camadas.forEach(function (m) {
      for (var k = 0; k < cols * rows; k++) if (m[k]) uniao[k] = 1;
    });
    function apagadoEm(cx, cy) {
      var n = 0, raio = furoR + PAREDE_MIN;
      for (var k = 0; k < cols * rows; k++) {
        if (!uniao[k]) continue;
        var i = k % cols, j = (k / cols) | 0;
        if (Math.hypot((i + 0.5) * RES - cx, (rows - j - 0.5) * RES - cy) < raio) n++;
      }
      return n;
    }
    var totalUniao = 0;
    for (var k0 = 0; k0 < cols * rows; k0++) totalUniao += uniao[k0];
    var tetoApagado = apagadoEm(olhalCxPadrao, olhalCyPadrao) +
      Math.max(10, totalUniao * 0.005);
    if ((furoDXped || furoDYped) && apagadoEm(olhalCx, olhalCy) > tetoApagado) {
      var t = 1;
      while (t > 0 && apagadoEm(olhalCx, olhalCy) > tetoApagado) {
        t -= 0.1;
        olhalCx = olhalCxPadrao + (olhalCx - olhalCxPadrao) * 0.9;
        olhalCy = olhalCyPadrao + (olhalCy - olhalCyPadrao) * 0.9;
      }
      avisos.push('Posição do furo limitada p/ não invadir a imagem.');
    }
    var furoDX = olhalCx - olhalCxPadrao, furoDY = olhalCy - olhalCyPadrao;
    /* apaga camadas onde o olhal/furo manda (parede do furo) */
    camadas.forEach(function (m) {
      for (var k = 0; k < cols * rows; k++) {
        if (!m[k]) continue;
        var i = k % cols, j = (k / cols) | 0;
        if (Math.hypot((i + 0.5) * RES - olhalCx,
                       (rows - j - 0.5) * RES - olhalCy) < furoR + PAREDE_MIN)
          m[k] = 0;
      }
      limparMascara(m, cols, rows);
    });
    uniao = new Uint8Array(cols * rows);
    camadas.forEach(function (m) {
      for (var k = 0; k < cols * rows; k++) if (m[k]) uniao[k] = 1;
    });
    var dist = distancias(uniao, cols, rows, false);
    function montarBase(offsetMm) {
      var m = new Uint8Array(cols * rows), raioCel = offsetMm / RES;
      var retY0 = topoConteudo - borda, retY1 = topoConteudo + imageH + borda;
      for (var k = 0; k < cols * rows; k++) {
        var i = k % cols, j = (k / cols) | 0;
        var x = (i + 0.5) * RES, y = (rows - j - 0.5) * RES;
        var dOlhal = Math.hypot(x - olhalCx, y - olhalCy);
        var dentro;
        if (formatoBase === 'retangular') {
          var canto = 3;
          var qx = Math.max(canto - x, x - (L - canto), 0);
          var qy = Math.max((retY0 + canto) - y, y - (retY1 - canto), 0);
          dentro = (x >= 0 && x <= L && y >= retY0 && y <= retY1 &&
            Math.hypot(qx, qy) <= canto) || dOlhal <= rOut;
        } else {
          dentro = dist[k] <= raioCel || dOlhal <= rOut;
        }
        if (dentro && dOlhal >= furoR) m[k] = 1;
      }
      if (formatoBase === 'contorno') {
        /* preenche buraco interno: fundo dentro do desenho vira base */
        var fora = new Uint8Array(cols * rows), pilha = [];
        for (var bx = 0; bx < cols; bx++) pilha.push(bx, (rows - 1) * cols + bx);
        for (var by = 0; by < rows; by++) pilha.push(by * cols, by * cols + cols - 1);
        while (pilha.length) {
          var cur = pilha.pop();
          if (fora[cur] || m[cur]) continue;
          fora[cur] = 1;
          var ix = cur % cols, jy = (cur / cols) | 0;
          if (ix > 0) pilha.push(cur - 1);
          if (ix < cols - 1) pilha.push(cur + 1);
          if (jy > 0) pilha.push(cur - cols);
          if (jy < rows - 1) pilha.push(cur + cols);
        }
        for (var k2 = 0; k2 < cols * rows; k2++) {
          if (fora[k2] || m[k2]) continue;
          var i2 = k2 % cols, j2 = (k2 / cols) | 0;
          var dO2 = Math.hypot((i2 + 0.5) * RES - olhalCx,
                               (rows - j2 - 0.5) * RES - olhalCy);
          if (dO2 >= furoR) m[k2] = 1;
        }
      }
      return limparMascara(m, cols, rows);
    }
    var mascBase = montarBase(borda), offsetUsado = borda;
    while (formatoBase === 'contorno' && componentes(mascBase, cols, rows) > 1 &&
           offsetUsado < 4) {
      offsetUsado += 0.3;
      mascBase = montarBase(offsetUsado);
    }
    if (offsetUsado > borda + 0.01)
      avisos.push('Borda aumentou p/ ' + offsetUsado.toFixed(1).replace('.', ',') +
        ' mm p/ a peça não sair em ilhas soltas.');
    var ligacao = false;
    if (componentes(mascBase, cols, rows) > 1) {
      ligacao = true;
      var yCentro = topoConteudo + imageH / 2;
      var meiaBarra = Math.min(1.5, imageH * 0.15);
      for (var k3 = 0; k3 < cols * rows; k3++) {
        var i3 = k3 % cols, j3 = (k3 / cols) | 0;
        var x3 = (i3 + 0.5) * RES, y3 = (rows - j3 - 0.5) * RES;
        if (x3 >= Math.min(olhalCx, conteudoX0) &&
            x3 <= Math.max(olhalCx, conteudoX0 + imageW) &&
            y3 >= yCentro - meiaBarra && y3 <= yCentro + meiaBarra &&
            Math.hypot(x3 - olhalCx, y3 - olhalCy) >= furoR)
          mascBase[k3] = 1;
      }
      limparMascara(mascBase, cols, rows);
      avisos.push('Incluímos uma barra de ligação atrás da imagem p/ a peça ' +
        'não sair em ilhas soltas (solução nossa). Base retangular evita a barra.');
    }
    var bb = bboxMascara(mascBase, cols, rows);
    var areaBase = 0;
    for (var k4 = 0; k4 < cols * rows; k4++) areaBase += mascBase[k4];
    areaBase *= RES * RES;
    var tracos = camadas.map(function (m) { return estimarTraco(m, cols, rows); });
    var tracoMin = Math.min.apply(null, tracos.filter(function (v) { return v > 0; }));
    if (isFinite(tracoMin) && tracoMin < 0.8)
      avisos.push('Detalhe fino: traço estimado de ' +
        tracoMin.toFixed(1).replace('.', ',') + ' mm em alguma cor — abaixo ' +
        'de 0,8 mm (2× o bico de 0,4) pode sumir ou sair frágil. Aumente a ' +
        'largura da peça ou simplifique a imagem.');
    return {
      cols: cols, rows: rows, mascBase: mascBase, camadas: camadas,
      cores: quant.cores, quant: quant,
      larguraMm: bb.w, alturaMm: bb.h, espessuraMm: espessura,
      camadaZ: camadaZ, totalZ: espessura,
      areaBaseMm2: areaBase, volumeSolidoMm3: areaBase * espessura,
      tracoMinMm: tracoMin, ligacao: ligacao, offsetMm: offsetUsado,
      componentesBase: componentes(mascBase, cols, rows),
      furoDiametro: furoDiam, furoLado: furoLado,
      furoCx: olhalCx, furoCy: olhalCy, furoDX: furoDX, furoDY: furoDY,
      furoCxPadrao: olhalCxPadrao, furoCyPadrao: olhalCyPadrao,
      comprimentoMm: L, paredeOlhal: rOut - furoR, raioOlhal: rOut,
      formatoBase: formatoBase, avisos: avisos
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
    var cols = geo.cols, rows = geo.rows;
    var base = espelharX(geo.mascBase, cols, rows);
    var camadas = geo.camadas.map(function (m) { return espelharX(m, cols, rows); });
    var uniao = new Uint8Array(cols * rows);
    camadas.forEach(function (m) {
      for (var k = 0; k < cols * rows; k++) if (m[k]) uniao[k] = 1;
    });
    function intervalos(fn) {
      var iv = new Array(cols * rows);
      for (var k = 0; k < cols * rows; k++) iv[k] = fn(k);
      return iv;
    }
    return {
      base: malhaIntervalos(intervalos(function (k) {
        if (!base[k]) return null;
        return uniao[k] ? [[geo.camadaZ, geo.totalZ]] : [[0, geo.totalZ]];
      }), cols, rows),
      camadas: camadas.map(function (m) {
        return malhaIntervalos(intervalos(function (k) {
          return m[k] ? [[0, geo.camadaZ]] : null;
        }), cols, rows);
      })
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
    function fmtN(n) {
      var v = n.toFixed(6);
      return v.charAt(0) === '-' && parseFloat(v) === 0 ? v.slice(1) : v;
    }
    function vid(x, y, z) {
      var fx = fmtN(x), fy = fmtN(y), fz = fmtN(z);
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
  /* projeto 3MF 1 mesa, 1 objeto, base + 1 parte por cor
     (extruders 1..N+1) — mesma estrutura provada no kit/chaveiro nome */
  function montar3mf(geo, partes, estado, coresHex) {
    var cod = new TextEncoder();
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    var lista = [{ nome: 'Base', extruder: 1, tris: partes.base }];
    partes.camadas.forEach(function (tris, i) {
      lista.push({ nome: 'Cor ' + (i + 1) + ' ' + geo.cores[i].nome,
                   extruder: i + 2, tris: tris });
    });
    var arquivos = lista.map(function (parte, i) {
      parte.partId = i + 1; parte.faces = parte.tris.length / 9;
      return { nome: '3D/Objects/object_' + parte.partId + '.model',
               dados: cod.encode(modeloObjeto3mf(parte.partId, parte.tris)) };
    });
    var dx = (256 - geo.larguraMm) / 2, dy = (256 - geo.alturaMm) / 2;
    var titulo = 'Chaveiro com imagem — ' + (estado.imagem ? estado.imagem.nome : '');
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
      ' <metadata name="Title">' + escXml(titulo) + '</metadata>\n' +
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
      '    <metadata key="name" value="' + escXml(titulo) + '"/>\n' +
      '    <metadata key="extruder" value="1"/>\n' +
      '    <metadata face_count="' + facesTotal + '"/>\n' + cfgPartes + '\n  </object>\n' +
      '  <plate>\n    <metadata key="plater_id" value="1"/>\n' +
      '    <metadata key="plater_name" value="' + escXml(titulo) + '"/>\n' +
      '    <metadata key="locked" value="false"/>\n' +
      '    <metadata key="filament_map_mode" value="Auto For Flush"/>\n' +
      '    <metadata key="filament_maps" value="' +
        lista.map(function () { return '1'; }).join(' ') + '"/>\n' +
      '    <metadata key="filament_volume_maps" value="' +
        lista.map(function () { return '0'; }).join(' ') + '"/>\n' +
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
    var cores = [estado.corBase].concat(coresHex);
    var tipoFil = estado.material === 'Silk' ? 'PLA' : estado.material;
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
      filament_type: cores.map(function () { return tipoFil; }),
      filament_settings_id: cores.map(function () {
        return 'Generic ' + tipoFil + ' @BBL A1';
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
          id: 100, layer_height: 0.2, name: titulo }],
        bed_type: 'textured_plate', filament_colors: cores, filament_ids: [],
        first_extruder: 0, first_layer_time: 0, is_seq_print: false,
        nozzle_diameter: 0.4, version: 2 })) }
    );
    return montarZipLocal(arquivos);
  }

  /* ---------- estimativas e preço (modelo declarado) ---------- */
  function estimativas(geo, estado) {
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    var fracao = 0.78 + 0.22 * (estado.preenchimento / 100);
    var volImpresso = geo.volumeSolidoMm3 * fracao;
    var pesoG = volImpresso / 1000 * mat.dens;
    /* trocas: cada rodada de camada da imagem troca p/ cada cor */
    var trocas = Math.round(geo.camadaZ / CAMADA) * geo.cores.length;
    var tempoMin = volImpresso / 2.3 / 60 + trocas * 0.6 + 1;
    return { pesoG: pesoG, tempoMin: tempoMin, trocas: trocas,
             volImpressoMm3: volImpresso, fracaoSolida: fracao };
  }
  function preco(est, estado) {
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    var filamento = est.pesoG / 1000 * mat.kg;
    var maquina = est.tempoMin / 60 * 1.50;
    var mao = (estado.maoMin || 5) / 60 * 20;
    var custo = (filamento + maquina + mao) / 0.90;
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
    imagem: null, nCores: 3, ignorarFundo: true, largura: 60,
    espessuraBase: 3, alturaCamada: 1, borda: 1.6, formatoBase: 'contorno',
    corBase: '#f8fafc', coresEditadas: [],
    furoDiametro: 3, furoLado: 'esquerda', furoDX: 0, furoDY: 0,
    material: 'PLA', preenchimento: 20, maoMin: 5
  };
  var geoAtual = null, giro = -24, incl = 0.55, zoom = 1, projAtual = null;
  var paletaAssinatura = '';
  var CHAVE = 'nvprint3d_personalizados_chaveiro_imagem_v1';
  function $(id) { return document.getElementById(id); }
  function fmt(n, casas) {
    return n.toFixed(casas == null ? 1 : casas).replace('.', ',');
  }
  function brl(n) { return 'R$ ' + n.toFixed(2).replace('.', ','); }
  function slug(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/\.[a-z0-9]+$/, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'imagem';
  }
  function coresAtuais() {
    if (!geoAtual || geoAtual.erro) return [];
    return geoAtual.cores.map(function (cor, i) {
      return estado.coresEditadas[i] || cor.hex;
    });
  }
  function salvar() {
    try {
      var copia = Object.assign({}, estado);
      delete copia.imagem; delete copia.coresEditadas;
      localStorage.setItem(CHAVE, JSON.stringify(copia));
    } catch (e) { /* segue na sessão */ }
  }
  function restaurar() {
    try {
      var salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (salvo) Object.assign(estado, salvo);
    } catch (e) { /* padrão declarado */ }
    estado.imagem = null; estado.coresEditadas = [];
  }
  function mascaraCanvas(m, cols, rows, cor) {
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    var img = ctx.createImageData(cols, rows);
    var rgb = hexRgb(cor);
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
    var rgb = hexRgb(cor).map(function (v) { return Math.round(v * f); });
    return 'rgb(' + rgb.join(',') + ')';
  }
  function desenharPrevia() {
    var canvas = $('ciCanvas'); if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#eef2f7'; ctx.fillRect(0, 0, W, H);
    var sec = $('abaChaveiroImagem');
    if (!geoAtual || geoAtual.erro) {
      ctx.fillStyle = '#6b7280'; ctx.font = '600 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Envie uma imagem p/ ver a prévia', W / 2, H / 2);
      return;
    }
    var geo = geoAtual;
    var a = giro * Math.PI / 180;
    var ex = [Math.cos(a), Math.sin(a) * incl];
    var ey = [-Math.sin(a), -Math.cos(a) * incl];
    var Wmm = geo.cols * RES, Hmm = geo.rows * RES;
    var larguraPx = Math.abs(ex[0]) * geo.larguraMm + Math.abs(ey[0]) * geo.alturaMm;
    var alturaPx = Math.abs(ex[1]) * geo.larguraMm + Math.abs(ey[1]) * geo.alturaMm;
    var k = Math.min((W - 90) / Math.max(larguraPx, 1),
                     (H - 130) / Math.max(alturaPx, 1)) * zoom;
    var cx = W / 2, cy = H / 2 - 8;
    function proj(xMm, yMm, zMm) {
      var dx = xMm - Wmm / 2, dy = yMm - Hmm / 2;
      return [cx + (dx * ex[0] + dy * ey[0]) * k,
              cy + (dx * ex[1] + dy * ey[1]) * k - (zMm || 0) * k * 0.9];
    }
    projAtual = { ex: ex, ey: ey, k: k, cx: cx, cy: cy, Wmm: Wmm, Hmm: Hmm };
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
    var bb = bboxMascara(geo.mascBase, geo.cols, geo.rows);
    function recorte(m, cor) {
      var c = mascaraCanvas(m, geo.cols, geo.rows, cor);
      var rec = novoCanvas(bb.i1 - bb.i0 + 1, bb.j1 - bb.j0 + 1);
      rec.getContext('2d').drawImage(c, bb.i0, geo.rows - 1 - bb.j1,
        bb.i1 - bb.i0 + 1, bb.j1 - bb.j0 + 1, 0, 0, bb.i1 - bb.i0 + 1, bb.j1 - bb.j0 + 1);
      return rec;
    }
    var cores = coresAtuais();
    var imgBase = recorte(geo.mascBase, estado.corBase);
    var imgCamadas = geo.camadas.map(function (m, i) { return recorte(m, cores[i]); });
    var imgLateral = recorte(geo.mascBase, '#000000');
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
    imgCamadas.forEach(function (img) { desenharFace(img, geo.espessuraMm); });
    ctx.fillStyle = '#374151'; ctx.font = '600 21px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(fmt(geo.larguraMm) + ' × ' + fmt(geo.alturaMm, 0) + ' × ' +
      fmt(geo.espessuraMm, 0) + ' mm', 16, H - 16);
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
  function desenharPreviaCores() {
    var canvas = $('ciPreviaCores'); if (!canvas) return;
    if (!geoAtual || geoAtual.erro) {
      canvas.style.display = 'none';
      if ($('ciCoresStatus'))
        $('ciCoresStatus').textContent =
          'A prévia das cores separadas aparece aqui depois do envio.';
      return;
    }
    var q = geoAtual.quant, cores = coresAtuais();
    var escala = Math.max(1, Math.floor(520 / q.imgCols));
    canvas.width = q.imgCols * escala;
    canvas.height = q.imgRows * escala;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (var r = 0; r < q.imgRows; r++) for (var cix = 0; cix < q.imgCols; cix++) {
      var a = q.assign[r * q.imgCols + cix];
      if (a < 0) continue;
      ctx.fillStyle = cores[a];
      ctx.fillRect(cix * escala, r * escala, escala, escala);
    }
    canvas.style.display = '';
    if ($('ciCoresStatus'))
      $('ciCoresStatus').textContent = geoAtual.cores.length +
        ' cores separadas · ' + geoAtual.cores.map(function (cor, i) {
          return 'filamento ' + (i + 2) + ' ' + cor.nome + ' ' +
            Math.round(cor.count / q.totalValido * 100) + '%';
        }).join(' · ') + ' (base = filamento 1).';
  }
  function montarPaleta() {
    var caixa = $('ciPaleta'); if (!caixa) return;
    if (!geoAtual || geoAtual.erro) { caixa.innerHTML = ''; paletaAssinatura = ''; return; }
    var assinatura = geoAtual.cores.map(function (c) { return c.hex; }).join(',');
    if (assinatura === paletaAssinatura && caixa.children.length) return;
    paletaAssinatura = assinatura;
    caixa.innerHTML = '';
    geoAtual.cores.forEach(function (cor, i) {
      var linha = document.createElement('div');
      linha.className = 'ci-cor-linha';
      var rotulo = document.createElement('span');
      rotulo.textContent = 'Cor ' + (i + 1) + ' · ' + cor.nome +
        ' (filamento ' + (i + 2) + ')';
      var entrada = document.createElement('input');
      entrada.type = 'color';
      entrada.value = estado.coresEditadas[i] || cor.hex;
      entrada.setAttribute('data-cor-indice', String(i));
      entrada.setAttribute('aria-label', 'Trocar cor da camada ' + (i + 1));
      entrada.addEventListener('input', function () {
        estado.coresEditadas[i] = this.value;
        desenharPrevia(); desenharPreviaCores();
        var sec = $('abaChaveiroImagem');
        if (sec) sec.setAttribute('data-cores-hex', coresAtuais().join(','));
      });
      linha.appendChild(rotulo); linha.appendChild(entrada);
      caixa.appendChild(linha);
    });
  }
  function baixar(blob, nome) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function atualizar() {
    if (!$('abaChaveiroImagem')) return;
    geoAtual = gerar(estado);
    var sec = $('abaChaveiroImagem'), msg = $('ciMsg');
    var botoes = ['ciBaixar3mf', 'ciBaixarStl', 'ciBaixarPartes', 'ciPrecoBtn'];
    if (geoAtual.erro) {
      if (msg) { msg.className = 'erro'; msg.textContent = geoAtual.erro; msg.style.display = ''; }
      botoes.forEach(function (id) { if ($(id)) $(id).disabled = true; });
      ['ciTamanho', 'ciPeso', 'ciTempo', 'ciTrocas'].forEach(function (id) {
        if ($(id)) $(id).textContent = '—';
      });
      if (sec) sec.setAttribute('data-erro', '1');
      montarPaleta(); desenharPreviaCores(); desenharPrevia();
      return;
    }
    botoes.forEach(function (id) { if ($(id)) $(id).disabled = false; });
    var est = estimativas(geoAtual, estado);
    $('ciTamanho').textContent = fmt(geoAtual.larguraMm) + ' × ' +
      fmt(geoAtual.alturaMm, 0) + ' × ' + fmt(geoAtual.espessuraMm, 0) + ' mm';
    $('ciPeso').textContent = fmt(est.pesoG) + ' g';
    $('ciTempo').textContent = Math.round(est.tempoMin) + ' min';
    $('ciTrocas').textContent = String(est.trocas);
    var avisos = (geoAtual.avisos || []).slice();
    if (geoAtual.paredeOlhal < PAREDE_MIN - 0.01)
      avisos.push('Parede do olhal fina: ' + fmt(geoAtual.paredeOlhal) + ' mm.');
    if (msg) {
      if (avisos.length) {
        msg.className = 'aviso'; msg.textContent = avisos.join(' ');
        msg.style.display = '';
      } else msg.style.display = 'none';
    }
    if (sec) {
      sec.removeAttribute('data-erro');
      sec.setAttribute('data-imagem', estado.imagem ? estado.imagem.nome : '');
      sec.setAttribute('data-cores', String(geoAtual.cores.length));
      sec.setAttribute('data-cores-hex', coresAtuais().join(','));
      sec.setAttribute('data-cores-originais',
        geoAtual.cores.map(function (c) { return c.hex; }).join(','));
      sec.setAttribute('data-tamanho', fmt(geoAtual.larguraMm) + 'x' +
        fmt(geoAtual.alturaMm) + 'x' + fmt(geoAtual.espessuraMm));
      sec.setAttribute('data-largura', String(estado.largura));
      sec.setAttribute('data-peso', fmt(est.pesoG, 2));
      sec.setAttribute('data-tempo', fmt(est.tempoMin, 1));
      sec.setAttribute('data-trocas', String(est.trocas));
      sec.setAttribute('data-material', estado.material);
      sec.setAttribute('data-preenchimento', String(estado.preenchimento));
      sec.setAttribute('data-fundo', estado.ignorarFundo ? 'ignorado' : 'incluido');
      sec.setAttribute('data-furo', fmt(geoAtual.furoDiametro, 1));
      sec.setAttribute('data-furo-lado', geoAtual.furoLado);
      sec.setAttribute('data-furo-cx', fmt(geoAtual.furoCx, 2));
      sec.setAttribute('data-furo-cy', fmt(geoAtual.furoCy, 2));
      sec.setAttribute('data-furo-dx', fmt(geoAtual.furoDX, 2));
      sec.setAttribute('data-furo-dy', fmt(geoAtual.furoDY, 2));
      sec.setAttribute('data-parede-olhal', fmt(geoAtual.paredeOlhal, 2));
      sec.setAttribute('data-espessura', fmt(geoAtual.espessuraMm, 2));
      sec.setAttribute('data-altura-camada', fmt(geoAtual.camadaZ, 2));
      sec.setAttribute('data-formato-base', geoAtual.formatoBase);
      sec.setAttribute('data-cor-base', estado.corBase);
    }
    montarPaleta(); desenharPreviaCores(); desenharPrevia();
    if ($('ciPreco') && $('ciPreco').style.display !== 'none') mostrarPreco();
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
    $('ciPreco').innerHTML =
      '<p class="meta">Conta visível (padrão Marco): filamento ' + estado.material +
      ' ' + brl(p.kg) + '/kg × ' + fmt(est.pesoG) + ' g = ' + brl(p.filamento) +
      ' · máquina ' + Math.round(est.tempoMin) + ' min × R$ 1,50/h (custo) = ' +
      brl(p.maquina) + ' · mão de obra ' + estado.maoMin + ' min × R$ 20/h = ' +
      brl(p.mao) + ' · sem embalagem · perda 10% (÷0,90). Peso/tempo são ' +
      'estimativas declaradas no manual.</p>' +
      '<p><strong>Custo total: ' + brl(p.custo) + '</strong></p>' +
      '<div class="tabela-rolavel"><table><tr><th>Preço</th><th>Valor</th>' +
      '<th>Margem</th><th>No cartão (+5%)</th></tr>' +
      linha('Atacado ×1,7', p.atacado) + linha('Feira ×2,0', p.feira) +
      linha('Encomenda ×2,4', p.encomenda) + '</table></div>';
    $('ciPreco').style.display = '';
  }

  /* ---------- envio da imagem (local) ---------- */
  var contadorImagem = 0;
  function statusArquivo(texto, erro) {
    var el = $('ciArquivoStatus');
    if (el) {
      el.textContent = texto;
      el.style.color = erro ? '#b91c1c' : '';
      el.style.fontWeight = erro ? '700' : '';
    }
    var rem = $('ciRemover');
    if (rem) rem.style.display = estado.imagem ? '' : 'none';
  }
  function aceitarFonte(fonte, larguraPx, alturaPx, nome) {
    estado.imagem = { id: ++contadorImagem, fonte: fonte,
      larguraPx: larguraPx, alturaPx: alturaPx, nome: nome };
    estado.coresEditadas = [];
    paletaAssinatura = '';
    quantCache = { chave: '', resultado: null };
    statusArquivo('Imagem "' + nome + '" (' + larguraPx + '×' + alturaPx +
      ' px) carregada neste aparelho — nada foi enviado. Confira as cores ' +
      'separadas e a prévia antes de baixar. P/ trocar, busque outra imagem; ' +
      'p/ tirar, toque em Remover imagem.');
    atualizar();
  }
  function recusarArquivo(mensagem) {
    estado.imagem = null;
    statusArquivo(mensagem, true);
    atualizar();
    var msg = $('ciMsg');
    if (msg) { msg.className = 'erro'; msg.textContent = mensagem; msg.style.display = ''; }
  }
  function processarSvgColorido(arquivo) {
    arquivo.text().then(function (texto) {
      var doc = new DOMParser().parseFromString(texto, 'image/svg+xml');
      var raiz = doc.documentElement;
      if (!raiz || raiz.tagName.toLowerCase() !== 'svg' ||
          doc.querySelector('parsererror'))
        throw new Error('arquivo não é um SVG válido');
      if (raiz.querySelector('image, text, foreignObject'))
        throw new Error('esse SVG tem foto/imagem embutida ou texto — aqui ' +
          'ele precisa ser desenho em vetor com cores chapadas. Exporte como ' +
          'vetor, sem foto e sem texto, e busque de novo');
      if (raiz.querySelector('linearGradient, radialGradient, pattern'))
        throw new Error('esse SVG tem degradê/padrão, que não separa em ' +
          'cores chapadas p/ imprimir. Exporte com cores sólidas e busque de novo');
      var permitidas = ['svg', 'g', 'path', 'rect', 'circle', 'ellipse',
        'polygon', 'polyline', 'line', 'defs'];
      var formas = 0, comandos = 0;
      Array.prototype.slice.call(raiz.querySelectorAll('*')).forEach(function (el) {
        var tag = el.tagName.toLowerCase();
        if (permitidas.indexOf(tag) < 0) { el.remove(); return; }
        if (tag !== 'g' && tag !== 'svg' && tag !== 'defs') formas++;
        if (tag === 'path')
          comandos += ((el.getAttribute('d') || '')
            .match(/[MmLlHhVvCcSsQqTtAaZz]/g) || []).length;
        Array.prototype.slice.call(el.attributes).forEach(function (at) {
          var nomeAt = at.name.toLowerCase();
          if (nomeAt.indexOf('on') === 0 || nomeAt === 'href' ||
              nomeAt.indexOf('xlink') === 0 || /url\s*\(/i.test(at.value))
            el.removeAttribute(at.name);
        });
        var estilo = el.getAttribute('style');
        if (estilo && /url\s*\(/i.test(estilo)) el.removeAttribute('style');
      });
      if (!formas)
        throw new Error('não achei desenho em vetor nesse SVG');
      if (formas > 200 || comandos > 6000)
        throw new Error('esse SVG é complexo demais p/ separar cores limpas ' +
          '(' + formas + ' formas). Simplifique o desenho (menos detalhes, ' +
          'cores chapadas, traço grosso) e busque de novo');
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
      var largPx = 960, altPx = Math.max(48, Math.round(960 / aspecto));
      if (altPx > 960) { altPx = 960; largPx = Math.max(48, Math.round(960 * aspecto)); }
      raiz.removeAttribute('style');
      raiz.setAttribute('viewBox',
        caixa.x + ' ' + caixa.y + ' ' + caixa.width + ' ' + caixa.height);
      raiz.setAttribute('width', String(largPx));
      raiz.setAttribute('height', String(altPx));
      var serial = new XMLSerializer().serializeToString(raiz);
      var url = URL.createObjectURL(new Blob([serial], { type: 'image/svg+xml' }));
      var img = new Image();
      img.onload = function () {
        var c = novoCanvas(largPx, altPx);
        c.getContext('2d').drawImage(img, 0, 0, largPx, altPx);
        URL.revokeObjectURL(url);
        aceitarFonte(c, largPx, altPx, arquivo.name);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        recusarArquivo('Não consegui desenhar esse SVG. Tente um desenho ' +
          'vetorial simples, com cores chapadas.');
      };
      img.src = url;
    }).catch(function (e) {
      recusarArquivo('Não consegui usar esse arquivo: ' + e.message + '.');
    });
  }
  function processarArquivo(arquivo) {
    if (!arquivo) return;
    if (arquivo.size > MAX_ARQUIVO_MB * 1024 * 1024) {
      recusarArquivo('Arquivo grande demais (' +
        Math.round(arquivo.size / 1024 / 1024) + ' MB; limite ' +
        MAX_ARQUIVO_MB + ' MB). Reduza a imagem e busque de novo — nada foi enviado.');
      return;
    }
    var ehSvg = /\.svg$/i.test(arquivo.name) || arquivo.type === 'image/svg+xml';
    var ehRaster = /\.(png|jpe?g)$/i.test(arquivo.name) ||
      arquivo.type === 'image/png' || arquivo.type === 'image/jpeg';
    if (ehSvg) { processarSvgColorido(arquivo); return; }
    if (!ehRaster) {
      recusarArquivo('Arquivo não aceito: envie PNG, JPG ou SVG. ' +
        '“' + arquivo.name + '” não é um desses formatos.');
      return;
    }
    var url = URL.createObjectURL(arquivo);
    var img = new Image();
    img.onload = function () {
      var w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) {
        URL.revokeObjectURL(url);
        recusarArquivo('Não consegui ler essa imagem (dimensões inválidas). ' +
          'Tente outro PNG/JPG.');
        return;
      }
      aceitarFonte(img, w, h, arquivo.name);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      recusarArquivo('Não consegui abrir essa imagem — o arquivo pode estar ' +
        'corrompido ou não ser PNG/JPG de verdade. Tente outra imagem.');
    };
    img.src = url;
  }

  function ligar() {
    if (!$('abaChaveiroImagem')) return;
    restaurar();
    $('ciCores').value = String(estado.nCores);
    $('ciLargura').value = estado.largura;
    $('ciIgnorarFundo').checked = !!estado.ignorarFundo;
    $('ciMaterial').value = estado.material;
    $('ciPreenchimento').value = String(estado.preenchimento);
    $('ciCorBase').value = estado.corBase;
    $('ciMaoMin').value = estado.maoMin;
    function mostrarValor(id, texto) { if ($(id)) $(id).textContent = texto; }
    function textoMm(v, casas) { return fmt(+v, casas == null ? 1 : casas) + ' mm'; }
    var RANGES = [
      ['ciEspessura', 'espessuraBase', textoMm],
      ['ciAlturaCamada', 'alturaCamada', textoMm],
      ['ciBorda', 'borda', textoMm],
      ['ciFuroDiam', 'furoDiametro', function (v) { return 'Ø ' + textoMm(v); }],
      ['ciFuroDX', 'furoDX', textoMm],
      ['ciFuroDY', 'furoDY', textoMm]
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
    [['ciFuroLado', 'furoLado'], ['ciFormatoBase', 'formatoBase']]
      .forEach(function (r) {
        var el = $(r[0]); if (!el) return;
        el.value = estado[r[1]];
        el.addEventListener('change', function () {
          estado[r[1]] = this.value; atualizar();
        });
      });
    var PALETA = ['#f8fafc', '#111827', '#0d9488', '#16a34a', '#2563eb',
      '#db2777', '#dc2626', '#f59e0b', '#7c3aed', '#92400e'];
    var caixaPaleta = $('ciPaletaBase');
    if (caixaPaleta) PALETA.forEach(function (cor) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cn-cor-amostra';
      b.style.background = cor; b.title = cor;
      b.setAttribute('data-cor', cor);
      b.setAttribute('aria-label', 'Cor da base ' + cor);
      b.addEventListener('click', function () {
        estado.corBase = cor; $('ciCorBase').value = cor; atualizar();
      });
      caixaPaleta.appendChild(b);
    });
    $('ciBuscarBtn').addEventListener('click', function () { $('ciArquivo').click(); });
    $('ciSvgBtn').addEventListener('click', function () { $('ciArquivo').click(); });
    $('ciArquivo').addEventListener('change', function () {
      processarArquivo(this.files && this.files[0]);
      this.value = '';
    });
    $('ciRemover').addEventListener('click', function () {
      estado.imagem = null; estado.coresEditadas = [];
      quantCache = { chave: '', resultado: null };
      statusArquivo('Imagem removida. Busque outra imagem (PNG, JPG ou SVG) ' +
        'em qualquer pasta do computador — tudo local, nada é enviado.');
      atualizar();
    });
    $('ciCores').addEventListener('change', function () {
      estado.nCores = +this.value; estado.coresEditadas = [];
      paletaAssinatura = ''; atualizar();
    });
    $('ciIgnorarFundo').addEventListener('change', function () {
      estado.ignorarFundo = this.checked; estado.coresEditadas = [];
      paletaAssinatura = ''; atualizar();
    });
    function mudarLargura(v) {
      estado.largura = Math.max(30, Math.min(120, Math.round(v) || 60));
      $('ciLargura').value = estado.largura;
      atualizar();
    }
    $('ciLargura').addEventListener('input', function () { mudarLargura(+this.value); });
    $('ciMenos').addEventListener('click', function () { mudarLargura(estado.largura - 5); });
    $('ciMais').addEventListener('click', function () { mudarLargura(estado.largura + 5); });
    $('ciMaterial').addEventListener('change', function () {
      estado.material = this.value; atualizar();
    });
    $('ciPreenchimento').addEventListener('change', function () {
      estado.preenchimento = +this.value; atualizar();
    });
    $('ciCorBase').addEventListener('input', function () {
      estado.corBase = this.value; atualizar();
    });
    $('ciMaoMin').addEventListener('input', function () {
      estado.maoMin = Math.max(0, +this.value || 0); atualizar();
    });
    /* prévia: arrastar NO furo move, FORA gira, roda/pinça zoom */
    var canvas = $('ciCanvas'), arrastando = null, ponteiros = new Map();
    var pincaDist = 0;
    function posCanvas(e) {
      var r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) * canvas.width / r.width,
              (e.clientY - r.top) * canvas.height / r.height];
    }
    function pertoDoFuro(px, py) {
      if (!geoAtual || geoAtual.erro || !projAtual) return false;
      var ft = ($('abaChaveiroImagem').getAttribute('data-furo-tela') || '')
        .split(',').map(Number);
      if (ft.length < 3) return false;
      return Math.hypot(px - ft[0], py - ft[1]) <= Math.max(30, ft[2] * 1.2);
    }
    function sincronizarFuroUI() {
      if ($('ciFuroLado')) $('ciFuroLado').value = estado.furoLado;
      [['ciFuroDX', estado.furoDX], ['ciFuroDY', estado.furoDY]].forEach(function (r) {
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
      var yProj = dy + pr.Hmm / 2;
      var cyTopo = geoAtual.rows * RES - yProj;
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
      arrastando = pertoDoFuro(pos[0], pos[1])
        ? { modo: 'furo' }
        : { modo: 'giro', x: e.clientX, y: e.clientY, giro: giro, incl: incl };
      canvas.style.cursor = 'grabbing';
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
    $('ciExpandir').addEventListener('click', function () {
      var alvo = $('ciPreviaCaixa');
      if (alvo.requestFullscreen) alvo.requestFullscreen().catch(function () {});
    });
    $('ciBaixarPng').addEventListener('click', function () {
      canvas.toBlob(function (blob) {
        if (blob) baixar(blob, 'chaveiro-imagem-' +
          slug(estado.imagem ? estado.imagem.nome : 'imagem') + '-previa.png');
      }, 'image/png');
    });
    function nomeArquivo(ext) {
      return 'chaveiro-imagem-' +
        slug(estado.imagem ? estado.imagem.nome : 'imagem') + ext;
    }
    $('ciBaixar3mf').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro) return;
      montar3mf(geoAtual, partesExportacao(geoAtual), estado, coresAtuais())
        .then(function (blob) { baixar(blob, nomeArquivo('.3mf')); });
    });
    $('ciBaixarStl').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro) return;
      var p = partesExportacao(geoAtual);
      var todos = p.base.slice();
      p.camadas.forEach(function (tris) { todos = todos.concat(tris); });
      baixar(new Blob([stlBinario(todos)], { type: 'model/stl' }),
        nomeArquivo('.stl'));
    });
    $('ciBaixarPartes').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro) return;
      var p = partesExportacao(geoAtual);
      var cores = coresAtuais();
      var arquivos = [{ nome: 'base.stl', dados: stlBinario(p.base) }];
      p.camadas.forEach(function (tris, i) {
        arquivos.push({
          nome: 'cor-' + (i + 1) + '-' + geoAtual.cores[i].nome + '.stl',
          dados: stlBinario(tris)
        });
      });
      arquivos.push({ nome: 'LEIA-ME.txt', dados: new TextEncoder().encode(
        'Chaveiro com imagem — NVPrint3d Personalizados\n' +
        'Um STL por cor: base.stl (filamento 1, cor ' + estado.corBase + ')' +
        geoAtual.cores.map(function (cor, i) {
          return ', cor-' + (i + 1) + '-' + cor.nome + '.stl (filamento ' +
            (i + 2) + ', cor ' + cores[i] + ')';
        }).join('') + '.\n' +
        'Arquivo virado: a imagem sai encostada na mesa (Z=0), a face fica ' +
        'lisa e imprime sem suporte. Abra as partes JUNTAS no OrcaSlicer/' +
        'Bambu Studio, na mesma posição, e atribua um filamento p/ cada ' +
        'parte — ou use o 3MF, que já vem montado com as cores separadas.\n' +
        'Cores embutidas exigem impressora com troca automática de cor.\n' +
        'Licença: confira o direito de uso da imagem antes de vender.\n') });
      montarZipLocal(arquivos).then(function (blob) {
        baixar(blob, nomeArquivo('-cores.zip'));
      });
    });
    $('ciPrecoBtn').addEventListener('click', mostrarPreco);
    atualizar();
  }

  window.ChaveiroImagem = {
    gerar: gerar, partesExportacao: partesExportacao,
    estimativas: estimativas, preco: preco, atualizar: atualizar,
    estado: function () { return estado; },
    geo: function () { return geoAtual; }
  };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
