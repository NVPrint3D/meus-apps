/* NV Ponteira Nome v1 — gerador próprio NVPrint3d (uso particular).
   Comportamento/fluxo inspirados no editor paramétrico que o Marco mandou;
   implementação 100% nossa: nenhum código, desenho ou asset de terceiro.
   Geometria: máscara do nome (grade 0,20 mm) + contorno = base; letras em
   relevo ou gravadas embutidas; túnel longitudinal/transversal subtraído
   por intervalos de Z (malha fechada/watertight, Z=0 na base).
   Motor todo no navegador, sem servidor e sem login. Interface em pt-BR. */
(function () {
  'use strict';
  var VERSAO = 'v1';
  var RES = 0.2;               /* grade da máscara (mm) */
  var CAMADA = 0.2;

  var FONTES = [
    { id: 'forte', nome: 'Forte (bem grossa)', familia: "'NV Forte', Arial, sans-serif", licenca: 'Noto Sans Black — SIL OFL 1.1' },
    { id: 'cursiva', nome: 'Cursiva (escrita à mão)', familia: "'NV Cursiva', cursive", licenca: 'Pacifico — SIL OFL 1.1' },
    { id: 'moderna', nome: 'Moderna', familia: "'NV Moderna', Arial, sans-serif", licenca: 'Liberation Sans Bold — SIL OFL 1.1' },
    { id: 'larga', nome: 'Larga', familia: "'NV Larga', Arial, sans-serif", licenca: 'DejaVu Sans Bold — licença permissiva DejaVu' },
    { id: 'classica', nome: 'Clássica (com serifa)', familia: "'NV Classica', Georgia, serif", licenca: 'Liberation Serif Bold — SIL OFL 1.1' },
    { id: 'estreita', nome: 'Estreita (nome comprido)', familia: "'NV Estreita', Arial, sans-serif", licenca: 'Noto Sans Condensed Black — SIL OFL 1.1' },
    { id: 'maquina', nome: 'Máquina de escrever', familia: "'NV Maquina', monospace", licenca: 'DejaVu Sans Mono Bold — licença permissiva DejaVu' },
    { id: 'serifona', nome: 'Serifona', familia: "'NV Serifona', Georgia, serif", licenca: 'DejaVu Serif Bold — licença permissiva DejaVu' },
    { id: 'inclinada', nome: 'Inclinada (itálica grossa)', familia: "'NV Inclinada', Arial, sans-serif", licenca: 'Noto Sans Black Italic — SIL OFL 1.1' },
    { id: 'elegante', nome: 'Elegante', familia: "'NV Elegante', Georgia, serif", licenca: 'Noto Serif Bold — SIL OFL 1.1' }
  ];
  var MATERIAIS = {
    'PLA': { dens: 1.24, kg: 100, temp: 220, mesa: 65 },
    'PETG': { dens: 1.27, kg: 80, temp: 255, mesa: 80 },
    'Silk': { dens: 1.24, kg: 120, temp: 220, mesa: 65 }
  };
  var PADRAO = {
    nomes: ['Alice', 'Marco', 'Sofia', '', ''], fonte: 'forte',
    modoTamanho: 'altura', alturaLetra: 11, larguraTexto: 45, espacamento: -0.5,
    modoLetras: 'relevo', relevo: 2, base: 9, margem: 2.5,
    corBase: '#2f4f4f', corLetras: '#ffd700',
    orientacao: 'longitudinal', formatoTunel: 'redondo',
    diametro: 7.6, folga: 0, ajusteCentro: 0,
    fenda: true, abertura: 2, reforco: false,
    organizacao: 'colunas', espacamentoColuna: 65, espacamentoFileira: 2.5,
    material: 'PLA', preenchimento: 5, maoObraMin: 3, quantidade: 1,
    vista: 'girar'
  };
  var estado = JSON.parse(JSON.stringify(PADRAO));
  try {
    var salvo = JSON.parse(localStorage.getItem('nv-ponteira-nome') || 'null');
    if (salvo) for (var k in PADRAO) if (salvo[k] !== undefined) estado[k] = salvo[k];
  } catch (e) { /* sem estado salvo */ }

  function limitar(v, min, max, padrao) {
    v = +v; if (!isFinite(v)) v = padrao;
    return Math.max(min, Math.min(max, v));
  }
  function fmt(n, casas) {
    return (+n).toFixed(casas == null ? 1 : casas).replace('.', ',');
  }
  function fontePorId(id) {
    for (var i = 0; i < FONTES.length; i++) if (FONTES[i].id === id) return FONTES[i];
    return FONTES[0];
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
  function distancias(m, cols, rows) {
    var INF = 1e6, d = new Float64Array(cols * rows), k, i, j, SQ2 = Math.SQRT2;
    for (k = 0; k < cols * rows; k++) d[k] = m[k] ? 0 : INF;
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
    for (var s0 = 0; s0 < cols * rows; s0++) {
      if (!m[s0] || rot[s0] >= 0) continue;
      n++; var pilha = [s0]; rot[s0] = n;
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
    return { i0: i0, i1: i1, j0: j0, j1: j1 };
  }

  /* ---------- texto ---------- */
  function medirCaracteres(texto, familia) {
    var ctx = novoCanvas(8, 8).getContext('2d');
    ctx.font = '100px ' + familia;
    var chars = Array.from(texto), avancos = [], asc = 0, desc = 0;
    chars.forEach(function (ch) {
      var m = ctx.measureText(ch);
      avancos.push(m.width);
      asc = Math.max(asc, m.actualBoundingBoxAscent || 72);
      desc = Math.max(desc, m.actualBoundingBoxDescent || 0);
    });
    var total = avancos.reduce(function (a, b) { return a + b; }, 0);
    return { chars: chars, avancos: avancos, largura100: total, asc: asc, desc: desc };
  }

  /* meia-altura (em Z) do túnel a uma distância d do centro, no plano do corte */
  function meiaAlturaTunel(d, diametro, formato) {
    var r = diametro / 2;
    if (formato === 'hexagonal') {
      var R = diametro / Math.sqrt(3); /* vértice a vértice na horizontal */
      if (d >= R) return 0;
      if (d <= R / 2) return r;
      return r * (R - d) / (R / 2);
    }
    if (d >= r) return 0;
    return Math.sqrt(r * r - d * d);
  }
  function larguraTunel(diametro, formato) {
    return formato === 'hexagonal' ? 2 * diametro / Math.sqrt(3) : diametro;
  }

  /* ---------- geometria de uma peça ---------- */
  function gerarPeca(nome, est) {
    var familia = fontePorId(est.fonte).familia;
    var med = medirCaracteres(nome, familia);
    var esp = limitar(est.espacamento, -1, 4, 0.9);
    var nEsp = Math.max(0, med.chars.length - 1);
    var escala; /* mm por unidade da fonte a 100px */
    if (est.modoTamanho === 'largura') {
      var alvo = limitar(est.larguraTexto, 20, 110, 45);
      escala = (alvo - esp * nEsp) / med.largura100;
    } else {
      escala = limitar(est.alturaLetra, 6, 26, 12) / (med.asc + med.desc);
    }
    if (!(escala > 0.01)) return { erro: 'Nome "' + nome + '" não coube no tamanho pedido.' };
    var textoW = med.largura100 * escala + esp * nEsp;
    var textoH = (med.asc + med.desc) * escala;
    var margem = limitar(est.margem, 1, 6, 2.5);
    var folgaGrade = margem + 1.5;
    var cols = Math.ceil((textoW + 2 * folgaGrade) / RES);
    var rows = Math.ceil((textoH + 2 * folgaGrade) / RES);
    if (cols > 1400 || rows > 500)
      return { erro: 'Peça grande demais para gerar aqui. Diminua o tamanho do texto.' };
    var canvas = novoCanvas(cols, rows);
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.font = (100 * escala / RES) + 'px ' + familia;
    ctx.textBaseline = 'alphabetic';
    var x = folgaGrade / RES;
    var yBase = (folgaGrade + med.asc * escala) / RES;
    med.chars.forEach(function (ch, idx) {
      ctx.fillText(ch, x, yBase);
      x += (med.avancos[idx] * escala + esp) / RES;
    });
    var mascTexto = limparMascara(lerMascara(canvas, cols, rows), cols, rows);
    var bb = bboxMascara(mascTexto, cols, rows);
    if (bb.i1 < 0) return { erro: 'Não consegui desenhar o nome "' + nome + '" nesta fonte.' };
    var dist = distancias(mascTexto, cols, rows);
    var mascBase = new Uint8Array(cols * rows);
    var raioCel = margem / RES;
    for (var k = 0; k < cols * rows; k++) mascBase[k] = dist[k] <= raioCel ? 1 : 0;

    var base = limitar(est.base, 7, 16, 9);
    var relevo = limitar(est.relevo, 0.6, 5, 2);
    var diametroFinal = limitar(est.diametro, 5, 12, 7.6) + limitar(est.folga, 0, 0.6, 0);
    var ajuste = limitar(est.ajusteCentro, -4, 4, 0);
    var centroTextoX = (bb.i0 + bb.i1 + 1) / 2 * RES;
    var centroTextoY = (bb.j0 + bb.j1 + 1) / 2 * RES;
    var tunelCx = centroTextoX + (est.orientacao === 'transversal' ? ajuste : 0);
    var tunelCy = centroTextoY + (est.orientacao === 'longitudinal' ? ajuste : 0);
    var tunelCz = base / 2;
    /* teto do túnel exatamente no fundo do gravado = parede degenerada:
       recua o gravado 0,2 mm nesse caso raro */
    if (est.modoLetras === 'gravado' &&
        Math.abs((tunelCz + diametroFinal / 2) - (base - relevo)) < 0.06)
      relevo = Math.max(0.4, relevo - 0.2);

    if (est.reforco) {
      var meia = larguraTunel(diametroFinal, est.formatoTunel) / 2 + 1;
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
        var cx = (i + 0.5) * RES, cy = (j + 0.5) * RES;
        var dentro = est.orientacao === 'longitudinal'
          ? (Math.abs(cy - tunelCy) <= meia && cx >= bb.i0 * RES - margem && cx <= (bb.i1 + 1) * RES + margem)
          : (Math.abs(cx - tunelCx) <= meia && cy >= bb.j0 * RES - margem && cy <= (bb.j1 + 1) * RES + margem);
        if (dentro) mascBase[j * cols + i] = 1;
      }
    }
    mascBase = limparMascara(mascBase, cols, rows);
    var mascLetras = mascTexto;
    if (est.modoLetras === 'gravado') {
      var invertida = new Uint8Array(cols * rows);
      for (var q = 0; q < cols * rows; q++) invertida[q] = mascTexto[q] ? 0 : 1;
      var distDentro = distancias(invertida, cols, rows);
      var erodida = new Uint8Array(cols * rows), sobrou = 0;
      for (var q2 = 0; q2 < cols * rows; q2++) {
        erodida[q2] = (mascTexto[q2] && distDentro[q2] > 1.5) ? 1 : 0;
        sobrou += erodida[q2];
      }
      if (sobrou > 20) mascLetras = limparMascara(erodida, cols, rows);
    }
    var bbBase = bboxMascara(mascBase, cols, rows);

    /* intervalos de Z por célula: base e letras, com túnel/fenda subtraídos */
    function subtrair(intervalos, z0, z1) {
      var out = [];
      intervalos.forEach(function (par) {
        if (z1 <= par[0] || z0 >= par[1]) { out.push(par); return; }
        if (z0 > par[0]) out.push([par[0], z0]);
        if (z1 < par[1]) out.push([z1, par[1]]);
      });
      return out.filter(function (par) { return par[1] - par[0] > 1e-6; });
    }
    var ivBase = new Array(cols * rows), ivLetras = new Array(cols * rows);
    var volBase = 0, volLetras = 0, areaCel = RES * RES;
    var abertura = limitar(est.abertura, 1, 8, 2);
    for (var jj = 0; jj < rows; jj++) for (var ii = 0; ii < cols; ii++) {
      var kk = jj * cols + ii;
      var px = (ii + 0.5) * RES, py = (jj + 0.5) * RES;
      var dCentro = est.orientacao === 'longitudinal'
        ? Math.abs(py - tunelCy) : Math.abs(px - tunelCx);
      /* quantiza em 0,05 mm: mesmo passo do ajuste, malha leve */
      var meiaZ = Math.round(meiaAlturaTunel(dCentro, diametroFinal, est.formatoTunel) / 0.05) * 0.05;
      /* teto/piso do túnel nunca tangente a uma interface (base, fundo do
         gravado, topo do gravado): parede degenerada quebra a malha */
      var interfaces = [base, base - relevo, base - 0.2];
      var guarda = 0;
      while (meiaZ > 0.05 && guarda++ < 4 && interfaces.some(function (iface) {
        return Math.abs((tunelCz + meiaZ) - iface) < 0.06 ||
               Math.abs((tunelCz - meiaZ) - iface) < 0.06;
      })) meiaZ -= 0.05;
      var cortes = [];
      if (meiaZ > 0) cortes.push([tunelCz - meiaZ, tunelCz + meiaZ]);
      if (est.fenda) {
        var naFenda = est.orientacao === 'longitudinal' ? py < tunelCy : px < tunelCx;
        if (naFenda) cortes.push([tunelCz - abertura / 2, tunelCz + abertura / 2]);
      }
      if (mascBase[kk]) {
        /* rebaixo 1 célula maior que a letra: sulco ao redor, sem parede
           coincidente entre base e preenchimento (malha fechada) */
        var topo = (est.modoLetras === 'gravado' && mascTexto[kk]) ? base - relevo : base;
        var iv = [[0, topo]];
        cortes.forEach(function (c) { iv = subtrair(iv, c[0], c[1]); });
        ivBase[kk] = iv.length ? iv : null;
        iv.forEach(function (par) { volBase += (par[1] - par[0]) * areaCel; });
      }
      if (mascLetras[kk]) {
        /* gravado termina 0,2 mm abaixo da face: sem face coincidente */
        /* gravado: preenchimento 0,23 acima do fundo do rebaixo e topo
           0,2 abaixo da face (sem face coincidente com base/túnel) */
        var ivL = est.modoLetras === 'gravado'
          ? [[base - relevo + 0.23, base - 0.2]] : [[base, base + relevo]];
        /* túnel/fenda cortam as letras também (relevo quando o túnel
           passa da espessura da base; gravado sempre) */
        cortes.forEach(function (c) { ivL = subtrair(ivL, c[0], c[1]); });
        ivLetras[kk] = ivL.length ? ivL : null;
        ivL.forEach(function (par) { volLetras += (par[1] - par[0]) * areaCel; });
      }
    }
    return {
      nome: nome, cols: cols, rows: rows,
      mascBase: mascBase, mascTexto: mascTexto, mascLetras: mascLetras, ivBase: ivBase, ivLetras: ivLetras,
      larguraMm: (bbBase.i1 - bbBase.i0 + 1) * RES,
      alturaMm: (bbBase.j1 - bbBase.j0 + 1) * RES,
      x0: bbBase.i0 * RES, y0: bbBase.j0 * RES,
      textoW: textoW, textoH: textoH,
      base: base, relevo: relevo,
      espessuraTotal: est.modoLetras === 'gravado' ? base : base + relevo,
      diametroFinal: diametroFinal, tunelCx: tunelCx, tunelCy: tunelCy, tunelCz: tunelCz,
      volBaseMm3: volBase, volLetrasMm3: volLetras
    };
  }

  function gerar(est) {
    var nomes = (est.nomes || []).map(function (n) { return String(n || '').trim(); })
      .filter(function (n) { return n.length > 0; });
    if (!nomes.length) return { erro: 'Digite pelo menos um nome.' };
    var pecas = [], avisos = [];
    for (var i = 0; i < nomes.length; i++) {
      var p = gerarPeca(nomes[i], est);
      if (p.erro) return p;
      pecas.push(p);
    }
    var diametroFinal = pecas[0].diametroFinal;
    var paredeZ = (pecas[0].base - diametroFinal) / 2;
    if (paredeZ < 0.3)
      return { erro: 'Túnel de ' + fmt(diametroFinal, 2) + ' mm não cabe na base de ' +
        fmt(pecas[0].base, 1) + ' mm: a peça partiria em duas. Aumente a espessura ' +
        'da base para pelo menos ' + fmt(diametroFinal + 0.6, 1) + ' mm ou diminua a medida do lápis.' };
    var extTunel = larguraTunel(diametroFinal, est.formatoTunel);
    for (var pi = 0; pi < pecas.length; pi++) {
      var pp = pecas[pi];
      var fora = est.orientacao === 'longitudinal'
        ? (pp.tunelCy - extTunel / 2 < pp.y0 + 0.4 || pp.tunelCy + extTunel / 2 > pp.y0 + pp.alturaMm - 0.4)
        : (pp.tunelCx - extTunel / 2 < pp.x0 + 0.4 || pp.tunelCx + extTunel / 2 > pp.x0 + pp.larguraMm - 0.4);
      if (fora)
        return { erro: 'O ajuste do centro tirou o túnel de dentro da peça "' + pp.nome +
          '". Diminua o ajuste do centro ou aumente o tamanho do texto/margem.' };
    }
    if (paredeZ < 0.6)
      avisos.push('Parede acima/abaixo do túnel com só ' + fmt(Math.max(0, paredeZ), 2) +
        ' mm. Aumente a espessura da base ou diminua a medida do lápis para não quebrar.');
    if (est.modoLetras === 'gravado' && pecas[0].relevo > pecas[0].base / 2)
      avisos.push('Relevo gravado fundo demais: pode alcançar o túnel. Diminua o relevo.');
    pecas.forEach(function (p) {
      if (componentes(p.mascBase, p.cols, p.rows) > 1 && !est.reforco)
        avisos.push('Em "' + p.nome + '" a base ficou em pedaços separados (margem pequena ' +
          'e/ou espaçamento grande). Aumente a margem, diminua o espaçamento ou ligue o reforço do túnel.');
      var ext = larguraTunel(diametroFinal, est.formatoTunel);
      var limite = est.orientacao === 'longitudinal' ? p.alturaMm : p.larguraMm;
      if (ext + 2 > limite)
        avisos.push('Em "' + p.nome + '" o túnel (' + fmt(ext, 1) + ' mm de largura) quase não cabe na peça (' +
          fmt(limite, 1) + ' mm). Aumente o tamanho do texto ou a margem.');
      if (p.larguraMm > 200)
        avisos.push('"' + p.nome + '" ficou com ' + fmt(p.larguraMm, 0) + ' mm de largura — confira se cabe na mesa.');
    });
    /* organização na mesa: colunas (passo regulável) ou fileiras, centradas */
    var larguraMax = Math.max.apply(null, pecas.map(function (p) { return p.larguraMm; }));
    var alturaMax = Math.max.apply(null, pecas.map(function (p) { return p.alturaMm; }));
    var larguraTotal, alturaTotal;
    if (est.organizacao === 'fileiras') {
      var gapF = limitar(est.espacamentoFileira, 0, 20, 2.5), y = 0;
      pecas.forEach(function (p) {
        p.deslocX = (larguraMax - p.larguraMm) / 2 - p.x0;
        p.deslocY = y - p.y0;
        y += p.alturaMm + gapF;
      });
      larguraTotal = larguraMax; alturaTotal = y - gapF;
    } else {
      var passo = limitar(est.espacamentoColuna, 20, 140, 65), x = 0;
      pecas.forEach(function (p) {
        p.deslocX = x - p.x0;
        p.deslocY = (alturaMax - p.alturaMm) / 2 - p.y0;
        x += Math.max(passo, p.larguraMm + 2.5);
      });
      larguraTotal = x - Math.max(passo, pecas[pecas.length - 1].larguraMm + 2.5)
        + pecas[pecas.length - 1].larguraMm;
      alturaTotal = alturaMax;
    }
    if (est.organizacao !== 'fileiras' && larguraTotal > 250 && pecas.length > 1) {
      var gapF2 = limitar(est.espacamentoFileira, 0, 20, 2.5), yy = 0;
      pecas.forEach(function (p) {
        p.deslocX = (larguraMax - p.larguraMm) / 2 - p.x0;
        p.deslocY = yy - p.y0;
        yy += p.alturaMm + gapF2;
      });
      avisos.push('Em colunas passaria de 250 mm e não caberia na mesa (256 mm): ' +
        'organizei em fileiras automaticamente.');
      larguraTotal = larguraMax; alturaTotal = yy - gapF2;
    }
    if (larguraTotal > 256 || alturaTotal > 256)
      avisos.push('O conjunto ficou com ' + fmt(larguraTotal, 0) + ' × ' + fmt(alturaTotal, 0) +
        ' mm e NÃO cabe na mesa de 256 × 256 mm. Diminua o tamanho do texto ou gere menos nomes por vez.');
    return {
      pecas: pecas, avisos: avisos, diametroFinal: diametroFinal,
      larguraMesaMm: larguraTotal, alturaMesaMm: alturaTotal,
      volSolidoMm3: pecas.reduce(function (a, p) { return a + p.volBaseMm3 + p.volLetrasMm3; }, 0)
    };
  }

  /* ---------- malha por intervalos de Z (fechada/watertight) ---------- */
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
        trechos.forEach(function (t) { if (t[1] - t[0] > 1e-6) segs.push(t); });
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
    quads = quads.filter(function (q) {
      var ux = q[1][0] - q[0][0], uy = q[1][1] - q[0][1], uz = q[1][2] - q[0][2];
      var vx = q[3][0] - q[0][0], vy = q[3][1] - q[0][1], vz = q[3][2] - q[0][2];
      var cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      return Math.hypot(cx, cy, cz) > 1e-9;
    });
    quads.forEach(function (q) {
      var perimetro = [];
      for (var e = 0; e < 4; e++) {
        var p = q[e], s2 = q[(e + 1) % 4];
        perimetro.push(p);
        var eixo = [0, 1, 2].find(function (a) { return Math.abs(p[a] - s2[a]) > 1e-9; });
        if (eixo === undefined) return;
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
  function deslocar(tris, dx, dy) {
    var out = new Array(tris.length);
    for (var t = 0; t < tris.length; t += 3) {
      out[t] = tris[t] + dx; out[t + 1] = tris[t + 1] + dy; out[t + 2] = tris[t + 2];
    }
    return out;
  }
  /* partes p/ exportar: base (cor 1) e letras (cor 2), todas as peças */
  function partesExportacao(geo) {
    var base = [], letras = [];
    geo.pecas.forEach(function (p) {
      base = base.concat(deslocar(malhaIntervalos(p.ivBase, p.cols, p.rows), p.deslocX, p.deslocY));
      letras = letras.concat(deslocar(malhaIntervalos(p.ivLetras, p.cols, p.rows), p.deslocX, p.deslocY));
    });
    return { base: base, letras: letras };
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
  var TABELA_CRC = null;
  function crc32(bytes) {
    if (!TABELA_CRC) {
      TABELA_CRC = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        TABELA_CRC[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++)
      crc = TABELA_CRC[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function deflatar(dados) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve(null);
    try {
      var cs = new CompressionStream('deflate-raw');
      var fluxo = new Blob([dados]).stream().pipeThrough(cs);
      return new Response(fluxo).arrayBuffer()
        .then(function (buf) { return new Uint8Array(buf); })
        .catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function montarZip(arquivos) {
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
        cab.setUint16(6, 0x0800, true);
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
  function montar3mf(geo, partes, est) {
    var cod = new TextEncoder();
    var mat = MATERIAIS[est.material] || MATERIAIS.PLA;
    var titulo = geo.pecas.map(function (p) { return p.nome; }).join(' + ');
    var lista = [
      { nome: 'Base', extruder: 1, tris: partes.base },
      { nome: 'Letras', extruder: 2, tris: partes.letras }
    ];
    var arquivos = lista.map(function (parte, i) {
      parte.partId = i + 1; parte.faces = parte.tris.length / 9;
      return { nome: '3D/Objects/object_' + parte.partId + '.model',
               dados: cod.encode(modeloObjeto3mf(parte.partId, parte.tris)) };
    });
    var dx = (256 - geo.larguraMesaMm) / 2, dy = (256 - geo.alturaMesaMm) / 2;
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
      ' <metadata name="Application">NV Ponteira Nome</metadata>\n' +
      ' <metadata name="BambuStudio:3mfVersion">1</metadata>\n' +
      ' <metadata name="Title">Ponteira ' + escXml(titulo) + '</metadata>\n' +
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
      '    <metadata key="name" value="Ponteira ' + escXml(titulo) + '"/>\n' +
      '    <metadata key="extruder" value="1"/>\n' +
      '    <metadata face_count="' + facesTotal + '"/>\n' + cfgPartes + '\n  </object>\n' +
      '  <plate>\n    <metadata key="plater_id" value="1"/>\n' +
      '    <metadata key="plater_name" value="Ponteira ' + escXml(titulo) + '"/>\n' +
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
    var cores = [est.corBase, est.corLetras];
    var projeto = {
      name: 'project_settings', printer_model: 'Bambu Lab A1',
      printer_settings_id: 'Bambu Lab A1 0.4 nozzle', printer_variant: '0.4',
      nozzle_diameter: ['0.4'],
      printable_area: ['0x0', '256x0', '256x256', '0x256'], printable_height: '256',
      curr_bed_type: 'Textured PEI Plate',
      print_settings_id: '0.20mm Standard @BBL A1',
      layer_height: '0.2', initial_layer_print_height: '0.2',
      wall_loops: '3',
      sparse_infill_density: String(est.preenchimento) + '%',
      sparse_infill_pattern: 'gyroid', enable_support: '0',
      enable_prime_tower: '1', prime_tower_width: '35',
      wipe_tower_x: ['15'], wipe_tower_y: ['200'],
      single_extruder_multi_material: '1', filament_map_mode: 'Auto For Flush',
      filament_colour: cores,
      filament_type: cores.map(function () { return est.material === 'Silk' ? 'PLA' : est.material; }),
      filament_settings_id: cores.map(function () {
        return 'Generic ' + (est.material === 'Silk' ? 'PLA' : est.material) + ' @BBL A1';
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
        '<?xml version="1.0" encoding="utf-8"?>\n<config>\n  <header>\n' +
        '    <header_item key="X-BBL-Client-Type" value="slicer"/>\n' +
        '  </header>\n</config>\n') },
      { nome: 'Metadata/filament_sequence.json', dados: cod.encode(
        JSON.stringify({ plate_1: { nozzle_sequence: [], optimal_assignment: [], sequence: [] } })) },
      { nome: 'Metadata/plate_1.json', dados: cod.encode(JSON.stringify({
        bbox_all: [dx, dy, dx + geo.larguraMesaMm, dy + geo.alturaMesaMm],
        bbox_objects: [{ area: geo.larguraMesaMm * geo.alturaMesaMm,
          bbox: [dx, dy, dx + geo.larguraMesaMm, dy + geo.alturaMesaMm],
          id: 100, layer_height: 0.2, name: 'Ponteira ' + titulo }],
        bed_type: 'textured_plate', filament_colors: cores, filament_ids: [],
        first_extruder: 0, first_layer_time: 0, is_seq_print: false,
        nozzle_diameter: 0.4, version: 2 })) }
    );
    return montarZip(arquivos);
  }

  /* ---------- estimativas e preço (fórmula do Marco) ---------- */
  function estimativas(geo, est) {
    var mat = MATERIAIS[est.material] || MATERIAIS.PLA;
    /* fração sólida declarada: paredes 3 + topo/fundo sólidos ocupam
       ≈45% desta peça grossa; o miolo segue o preenchimento */
    var fracao = 0.45 + 0.55 * (est.preenchimento / 100);
    var volImpresso = geo.volSolidoMm3 * fracao;
    var pesoG = volImpresso / 1000 * mat.dens;
    /* relevo: 1 troca de cor (base inteira, depois só letras);
       gravado embutido: troca a cada camada do relevo */
    var trocas = est.modoLetras === 'gravado'
      ? Math.max(1, Math.round(est.relevo / CAMADA)) : 1;
    var tempoMin = volImpresso / 2.3 / 60 + trocas * 0.6 + 1;
    return { pesoG: pesoG, tempoMin: tempoMin, trocas: trocas, fracaoSolida: fracao };
  }
  function preco(est, est2) {
    var mat = MATERIAIS[est.material] || MATERIAIS.PLA;
    var qtd = limitar(est.quantidade, 1, 50, 1);
    var filamento = est2.pesoG / 1000 * mat.kg;
    var maquina = est2.tempoMin / 60 * 1.50;              /* hora-máquina CUSTO */
    var maoObra = limitar(est.maoObraMin, 0, 30, 3) / 60 * 20;
    var custo = (filamento + maquina + maoObra) / 0.90;   /* perda 10% */
    return {
      filamento: filamento, maquina: maquina, maoObra: maoObra, custo: custo,
      atacado: custo * 1.7, feira: custo * 2.0, encomenda: custo * 2.4,
      feiraCartao: custo * 2.0 * 1.05, quantidade: qtd
    };
  }

  /* ---------- interface ---------- */
  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  var geoAtual = null, erroAtual = null;
  var giro = { az: -18, el: 52 };

  var CORES_BASE = [
    ['Cinza-ardósia', '#2f4f4f'], ['Preto', '#111111'], ['Branco', '#ffffff'],
    ['Azul', '#2563eb'], ['Verde', '#16a34a'], ['Roxo', '#7c3aed'],
    ['Vermelho', '#dc2626'], ['Rosa', '#ec4899']
  ];
  var CORES_LETRAS = [
    ['Dourado', '#ffd700'], ['Amarelo', '#facc15'], ['Branco', '#ffffff'],
    ['Laranja', '#f97316'], ['Verde-limão', '#84cc16'], ['Ciano', '#06b6d4'],
    ['Vermelho', '#dc2626'], ['Rosa', '#ec4899']
  ];

  function salvar() {
    try { localStorage.setItem('nv-ponteira-nome', JSON.stringify(estado)); } catch (e) {}
  }
  function escurecer(hex, fator) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.round(((n >> 16) & 255) * fator);
    var g = Math.round(((n >> 8) & 255) * fator);
    var b = Math.round((n & 255) * fator);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* imagem de cima da mesa inteira (mesmas máscaras do arquivo) */
  function imagemTopo(geo, est, soSilhueta) {
    var escalaPx = 4; /* px por mm */
    var w = Math.max(2, Math.ceil(geo.larguraMesaMm * escalaPx));
    var h = Math.max(2, Math.ceil(geo.alturaMesaMm * escalaPx));
    var canvas = novoCanvas(w, h);
    var ctx = canvas.getContext('2d');
    geo.pecas.forEach(function (p) {
      var img = ctx.createImageData(p.cols, p.rows);
      var corBase = soSilhueta ? [30, 41, 59] : hexRgb(est.corBase);
      var corLetras = soSilhueta ? [30, 41, 59] : hexRgb(est.corLetras);
      for (var j = 0; j < p.rows; j++) for (var i = 0; i < p.cols; i++) {
        var k = j * p.cols + i;
        var destino = ((p.rows - 1 - j) * p.cols + i) * 4;
        var cor = p.mascLetras[k] ? corLetras : (p.mascBase[k] ? corBase : null);
        if (cor) {
          img.data[destino] = cor[0]; img.data[destino + 1] = cor[1];
          img.data[destino + 2] = cor[2]; img.data[destino + 3] = 255;
        }
      }
      var tmp = novoCanvas(p.cols, p.rows);
      tmp.getContext('2d').putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(tmp,
        (p.deslocX + p.x0) * escalaPx,
        h - (p.deslocY + p.y0 + p.alturaMm) * escalaPx,
        p.larguraMm * escalaPx, p.alturaMm * escalaPx);
    });
    return { canvas: canvas, escalaPx: escalaPx };
  }
  function hexRgb(hex) {
    var n = parseInt(String(hex).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function desenharPrevia() {
    var tela = $('#tela'), ctx = tela.getContext('2d');
    var W = tela.width, H = tela.height;
    ctx.clearRect(0, 0, W, H);
    if (!geoAtual) {
      ctx.fillStyle = '#94a3b8'; ctx.font = '22px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(erroAtual || 'Digite um nome para ver a peça.', W / 2, H / 2);
      return;
    }
    if (estado.vista === 'lateral') return desenharCorte(ctx, W, H);
    var topo = imagemTopo(geoAtual, estado, false);
    var silhueta = imagemTopo(geoAtual, estado, true);
    var az = estado.vista === 'topo' ? 0 : giro.az * Math.PI / 180;
    var el = estado.vista === 'topo' ? Math.PI / 2 : giro.el * Math.PI / 180;
    var espessura = geoAtual.pecas[0].espessuraTotal;
    var largPx = topo.canvas.width, altPx = topo.canvas.height;
    var escala = Math.min((W - 110) / largPx,
      (H - 170) / (altPx * Math.sin(el) + espessura * 4 * 0.6));
    var dw = largPx * escala, dh = altPx * escala * Math.sin(el);
    var cx = W / 2, cy = H / 2 - 16;
    var profundidade = espessura * 4 * escala * 0.6 * Math.cos(el) + 2;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + dh / 2 + profundidade + 14, dw * 0.52, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    function desenharCamada(img, dy, alpha) {
      ctx.save();
      ctx.translate(cx, cy + dy);
      ctx.transform(1, 0, -Math.sin(az) * 0.22, Math.sin(el), 0, 0);
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, -dw / 2, -altPx * escala / 2, dw, altPx * escala);
      ctx.restore();
    }
    var passos = Math.max(1, Math.round(profundidade));
    for (var s2 = passos; s2 >= 1; s2--) desenharCamada(silhueta.canvas, s2, 0.5);
    desenharCamada(topo.canvas, 0, 1);
    desenharLapis(ctx, cx, cy, dw, dh, escala, el);
    if (estado.vista === 'topo') desenharCotas(ctx, cx, cy, dw, dh);
  }
  function desenharLapis(ctx, cx, cy, dw, dh, escala, el) {
    if (!geoAtual || !geoAtual.pecas.length) return;
    var geo = geoAtual;
    ctx.save();
    ctx.strokeStyle = 'rgba(251,191,36,0.9)';
    ctx.fillStyle = 'rgba(251,191,36,0.15)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    var pxMm = 4 * escala;
    if (estado.orientacao === 'longitudinal') {
      geo.pecas.forEach(function (p) {
        var mesaY = p.deslocY + p.tunelCy;
        var y = cy + (geo.alturaMesaMm / 2 - mesaY) * pxMm * Math.sin(el);
        var xIni = cx + ((p.deslocX + p.x0) - geo.larguraMesaMm / 2) * pxMm - 42;
        var largura = p.larguraMm * pxMm + 84;
        var meia = geo.diametroFinal / 2 * pxMm * Math.sin(el);
        ctx.beginPath(); ctx.rect(xIni, y - meia, largura, meia * 2); ctx.fill(); ctx.stroke();
      });
    } else {
      var p = geo.pecas[0];
      var mesaX = p.deslocX + p.tunelCx;
      var x = cx + (mesaX - geo.larguraMesaMm / 2) * pxMm;
      var meiaX = geo.diametroFinal / 2 * pxMm;
      ctx.beginPath();
      ctx.rect(x - meiaX, cy - dh / 2 - 42, meiaX * 2, dh + 84);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  function desenharCotas(ctx, cx, cy, dw, dh) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8'; ctx.fillStyle = '#38bdf8';
    ctx.lineWidth = 1.6; ctx.font = '600 19px system-ui'; ctx.textAlign = 'center';
    var y = cy + dh / 2 + 34;
    ctx.beginPath();
    ctx.moveTo(cx - dw / 2, y); ctx.lineTo(cx + dw / 2, y);
    ctx.moveTo(cx - dw / 2, y - 7); ctx.lineTo(cx - dw / 2, y + 7);
    ctx.moveTo(cx + dw / 2, y - 7); ctx.lineTo(cx + dw / 2, y + 7);
    ctx.stroke();
    ctx.fillText(fmt(geoAtual.larguraMesaMm, 1) + ' mm', cx, y + 26);
    var x = cx + dw / 2 + 30;
    ctx.beginPath();
    ctx.moveTo(x, cy - dh / 2); ctx.lineTo(x, cy + dh / 2);
    ctx.moveTo(x - 7, cy - dh / 2); ctx.lineTo(x + 7, cy - dh / 2);
    ctx.moveTo(x - 7, cy + dh / 2); ctx.lineTo(x + 7, cy + dh / 2);
    ctx.stroke();
    ctx.save(); ctx.translate(x + 24, cy); ctx.rotate(-Math.PI / 2);
    ctx.fillText(fmt(geoAtual.alturaMesaMm, 1) + ' mm', 0, 0); ctx.restore();
    ctx.restore();
  }
  function desenharCorte(ctx, W, H) {
    var p = geoAtual.pecas[0];
    var larguraCorte = estado.orientacao === 'longitudinal' ? p.alturaMm : p.larguraMm;
    var alturaCorte = p.espessuraTotal;
    var escala = Math.min((W - 160) / larguraCorte, (H - 170) / alturaCorte);
    var dw = larguraCorte * escala, dh = alturaCorte * escala;
    var x0 = (W - dw) / 2, y0 = (H - dh) / 2 - 16;
    ctx.fillStyle = estado.corBase;
    ctx.fillRect(x0, y0 + (alturaCorte - p.base) * escala, dw, p.base * escala);
    if (estado.modoLetras === 'relevo') {
      ctx.fillStyle = estado.corLetras;
      ctx.fillRect(x0 + dw * 0.18, y0, dw * 0.64, p.relevo * escala);
    }
    /* túnel */
    var centroRel = estado.orientacao === 'longitudinal'
      ? (p.tunelCy - p.y0) / p.alturaMm : (p.tunelCx - p.x0) / p.larguraMm;
    var cxT = x0 + centroRel * dw;
    var cyT = y0 + (alturaCorte - p.tunelCz) * escala;
    var d = geoAtual.diametroFinal;
    ctx.fillStyle = '#0b1220'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (estado.formatoTunel === 'hexagonal') {
      var R = d / Math.sqrt(3) * escala, ap = d / 2 * escala;
      var pts = [[-R, 0], [-R / 2, -ap], [R / 2, -ap], [R, 0], [R / 2, ap], [-R / 2, ap]];
      pts.forEach(function (pt, idx) {
        if (idx === 0) ctx.moveTo(cxT + pt[0], cyT + pt[1]);
        else ctx.lineTo(cxT + pt[0], cyT + pt[1]);
      });
      ctx.closePath();
    } else {
      ctx.arc(cxT, cyT, d / 2 * escala, 0, Math.PI * 2);
    }
    ctx.fill(); ctx.stroke();
    if (estado.fenda) {
      ctx.fillStyle = '#0b1220';
      var ab = limitar(estado.abertura, 1, 8, 2) * escala;
      ctx.fillRect(x0, cyT - ab / 2, cxT - x0, ab);
      ctx.strokeRect(x0, cyT - ab / 2, cxT - x0, ab);
    }
    ctx.fillStyle = '#f1f5f9'; ctx.font = '600 20px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Corte do túnel — ' + (estado.formatoTunel === 'hexagonal'
      ? 'hexagonal, ' + fmt(d, 2) + ' mm entre faces'
      : 'redondo, Ø ' + fmt(d, 2) + ' mm'), W / 2, y0 - 22);
    ctx.font = '18px system-ui'; ctx.fillStyle = '#94a3b8';
    var parede = (p.base - d) / 2;
    ctx.fillText('parede acima/abaixo: ' + fmt(Math.max(0, parede), 2) + ' mm · base ' +
      fmt(p.base, 1) + ' mm · total ' + fmt(p.espessuraTotal, 1) + ' mm', W / 2, y0 + dh + 36);
  }

  function atualizar() {
    var t0 = performance.now();
    var resultado;
    try { resultado = gerar(estado); }
    catch (e) { resultado = { erro: 'Erro ao gerar: ' + e.message }; }
    if (resultado.erro) { geoAtual = null; erroAtual = resultado.erro; }
    else { geoAtual = resultado; erroAtual = null; }
    desenharPrevia();
    var cotas = $('#cotas'), avisos = $('#avisos');
    avisos.innerHTML = '';
    if (!geoAtual) {
      cotas.innerHTML = '';
      var li = document.createElement('li');
      li.className = 'erro'; li.textContent = erroAtual;
      avisos.appendChild(li);
      $('#preco').innerHTML = '';
    } else {
      var p0 = geoAtual.pecas[0];
      cotas.innerHTML = geoAtual.pecas.map(function (p) {
        return '<b>' + escHtml(p.nome) + '</b>: ' + fmt(p.larguraMm, 1) + ' × ' +
          fmt(p.alturaMm, 1) + ' × ' + fmt(p.espessuraTotal, 1) + ' mm';
      }).join('<br>') + '<br>Túnel final: <b>' + fmt(geoAtual.diametroFinal, 2) + ' mm</b> (' +
        (estado.formatoTunel === 'hexagonal' ? 'hexagonal entre faces' : 'redondo') + ', ' +
        (estado.orientacao === 'longitudinal' ? 'ao longo do nome' : 'atravessando') + ')' +
        (geoAtual.pecas.length > 1
          ? '<br>Mesa: ' + fmt(geoAtual.larguraMesaMm, 1) + ' × ' + fmt(geoAtual.alturaMesaMm, 1) + ' mm'
          : '');
      geoAtual.avisos.forEach(function (aviso) {
        var li = document.createElement('li'); li.textContent = '⚠️ ' + aviso;
        avisos.appendChild(li);
      });
      var est = estimativas(geoAtual, estado);
      var pr = preco(estado, est);
      var qtd = pr.quantidade;
      $('#preco').innerHTML =
        'Peso estimado: <b>' + fmt(est.pesoG * qtd, 1) + ' g</b> · tempo: <b>' +
        fmt(est.tempoMin * qtd, 0) + ' min</b> · trocas de cor: ' + (est.trocas * qtd) + '<br>' +
        'Custo (filamento ' + reais(pr.filamento * qtd) + ' + máquina ' + reais(pr.maquina * qtd) +
        ' + mão de obra ' + reais(pr.maoObra * qtd) + ', perda 10%): <b>' + reais(pr.custo * qtd) + '</b><br>' +
        'Atacado: <b>' + reais(pr.atacado * qtd) + '</b> · ' +
        'Feira: <span class="grande">' + reais(pr.feira * qtd) + '</span> · ' +
        'Encomenda: <b>' + reais(pr.encomenda * qtd) + '</b><br>' +
        'Feira no cartão (+5%): ' + reais(pr.feiraCartao * qtd) +
        (qtd > 1 ? ' · por conjunto na feira: ' + reais(pr.feira) : '');
      geoAtual._est = est; geoAtual._preco = pr;
    }
    ['#btn3mf', '#btnStl', '#btnPng'].forEach(function (sel) {
      $(sel).disabled = !geoAtual;
    });
    var app = $('#app');
    app.dataset.versao = VERSAO;
    app.dataset.fonte = estado.fonte;
    app.dataset.orientacao = estado.orientacao;
    app.dataset.formatoTunel = estado.formatoTunel;
    if (geoAtual) {
      app.dataset.pecas = String(geoAtual.pecas.length);
      app.dataset.nomes = geoAtual.pecas.map(function (p) { return p.nome; }).join('|');
      app.dataset.largura = fmt(geoAtual.pecas[0].larguraMm, 2);
      app.dataset.altura = fmt(geoAtual.pecas[0].alturaMm, 2);
      app.dataset.espessuraTotal = fmt(geoAtual.pecas[0].espessuraTotal, 2);
      app.dataset.tunelFinal = fmt(geoAtual.diametroFinal, 2);
      app.dataset.mesa = fmt(geoAtual.larguraMesaMm, 1) + 'x' + fmt(geoAtual.alturaMesaMm, 1);
      app.dataset.precoFeira = fmt(geoAtual._preco.feira, 2);
      app.dataset.peso = fmt(geoAtual._est.pesoG, 2);
    } else {
      app.dataset.pecas = '0';
    }
    app.dataset.tempoGeracaoMs = String(Math.round(performance.now() - t0));
    salvar();
  }
  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function reais(v) { return 'R$ ' + fmt(v, 2); }

  var temporizador = null;
  function agendar() {
    clearTimeout(temporizador);
    temporizador = setTimeout(atualizar, 120);
  }

  function ligarOpcoes(id, campo, depois) {
    var caixa = document.getElementById(id);
    if (!caixa) return;
    caixa.querySelectorAll('button').forEach(function (btn) {
      btn.classList.toggle('ativo', btn.dataset.valor === estado[campo]);
      btn.addEventListener('click', function () {
        estado[campo] = btn.dataset.valor;
        caixa.querySelectorAll('button').forEach(function (b) {
          b.classList.toggle('ativo', b === btn);
        });
        if (depois) depois();
        agendar();
      });
    });
  }
  function montarInterface() {
    $('#versao').textContent = VERSAO;
    var selFonte = $('#fonte');
    FONTES.forEach(function (f) {
      var op = document.createElement('option');
      op.value = f.id; op.textContent = f.nome;
      op.style.fontFamily = f.familia;
      selFonte.appendChild(op);
    });
    selFonte.value = estado.fonte;
    selFonte.addEventListener('change', function () {
      estado.fonte = selFonte.value; montarGradeFontes(); agendar();
    });
    for (var i = 1; i <= 5; i++) {
      (function (idx) {
        var campo = document.getElementById('nome' + idx);
        campo.value = estado.nomes[idx - 1] || '';
        campo.addEventListener('input', function () {
          estado.nomes[idx - 1] = campo.value; montarGradeFontes(); agendar();
        });
      })(i);
    }
    $$('.controle').forEach(function (caixa) {
      var campo = caixa.dataset.campo;
      var faixa = caixa.querySelector('input[type=range]');
      var numero = caixa.querySelector('input[type=number]');
      faixa.min = caixa.dataset.min; faixa.max = caixa.dataset.max; faixa.step = caixa.dataset.passo;
      numero.min = caixa.dataset.min; numero.max = caixa.dataset.max; numero.step = caixa.dataset.passo;
      faixa.value = estado[campo]; numero.value = estado[campo];
      faixa.addEventListener('input', function () {
        estado[campo] = +faixa.value; numero.value = faixa.value; agendar();
      });
      numero.addEventListener('input', function () {
        estado[campo] = +numero.value; faixa.value = numero.value; agendar();
      });
    });
    ligarOpcoes('modoTamanho', 'modoTamanho', function () {
      $$('.controle[data-campo=alturaLetra]')[0].style.display =
        estado.modoTamanho === 'altura' ? '' : 'none';
      $$('.controle[data-campo=larguraTexto]')[0].style.display =
        estado.modoTamanho === 'largura' ? '' : 'none';
    });
    $$('.controle[data-campo=alturaLetra]')[0].style.display =
      estado.modoTamanho === 'altura' ? '' : 'none';
    $$('.controle[data-campo=larguraTexto]')[0].style.display =
      estado.modoTamanho === 'largura' ? '' : 'none';
    ligarOpcoes('modoLetras', 'modoLetras');
    ligarOpcoes('orientacao', 'orientacao');
    ligarOpcoes('formatoTunel', 'formatoTunel');
    ligarOpcoes('organizacao', 'organizacao');
    ligarOpcoes('vistas', 'vista');
    $$('.preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        estado.diametro = +btn.dataset.diametro;
        estado.formatoTunel = btn.dataset.formato;
        sincronizarControles(); agendar();
      });
    });
    ['corBase', 'corLetras'].forEach(function (campo) {
      var el = document.getElementById(campo);
      el.value = estado[campo];
      el.addEventListener('input', function () { estado[campo] = el.value; agendar(); });
    });
    $$('.coresRapidas').forEach(function (caixa) {
      var alvo = caixa.dataset.alvo;
      var lista = alvo === 'corBase' ? CORES_BASE : CORES_LETRAS;
      lista.forEach(function (par) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.title = par[0]; btn.setAttribute('aria-label', par[0]);
        btn.style.background = par[1]; btn.style.minWidth = '38px'; btn.style.height = '34px';
        btn.addEventListener('click', function () {
          estado[alvo] = par[1];
          document.getElementById(alvo).value = par[1];
          agendar();
        });
        caixa.appendChild(btn);
      });
    });
    var fenda = $('#fenda'), reforco = $('#reforco');
    fenda.checked = !!estado.fenda; reforco.checked = !!estado.reforco;
    $('#fendaCaixa').style.display = estado.fenda ? '' : 'none';
    fenda.addEventListener('change', function () {
      estado.fenda = fenda.checked;
      $('#fendaCaixa').style.display = estado.fenda ? '' : 'none';
      agendar();
    });
    reforco.addEventListener('change', function () { estado.reforco = reforco.checked; agendar(); });
    var material = $('#material');
    material.value = estado.material;
    material.addEventListener('change', function () { estado.material = material.value; agendar(); });
    $('#btnFontes').addEventListener('click', function () {
      var grade = $('#fontesGrade');
      grade.classList.toggle('aberta');
      $('#btnFontes').textContent = grade.classList.contains('aberta')
        ? 'Fechar comparação de fontes' : 'Comparar todas as fontes';
      montarGradeFontes();
    });
    $('#fontesGrade').classList.add('aberta');
    $('#btnFontes').textContent = 'Fechar comparação de fontes';
    montarGradeFontes();
    /* arrastar p/ girar */
    var tela = $('#tela'), arrastando = null;
    tela.addEventListener('pointerdown', function (ev) {
      arrastando = { x: ev.clientX, y: ev.clientY, az: giro.az, el: giro.el };
      tela.setPointerCapture(ev.pointerId);
    });
    tela.addEventListener('pointermove', function (ev) {
      if (!arrastando) return;
      giro.az = Math.max(-70, Math.min(70, arrastando.az + (ev.clientX - arrastando.x) * 0.35));
      giro.el = Math.max(18, Math.min(82, arrastando.el - (ev.clientY - arrastando.y) * 0.3));
      if (estado.vista !== 'girar') {
        estado.vista = 'girar';
        $$('#vistas button').forEach(function (b) {
          b.classList.toggle('ativo', b.dataset.valor === 'girar');
        });
      }
      desenharPrevia();
    });
    tela.addEventListener('pointerup', function () { arrastando = null; });
    $('#btn3mf').addEventListener('click', baixar3mf);
    $('#btnStl').addEventListener('click', baixarStl);
    $('#btnPng').addEventListener('click', baixarPng);
    $('#btnManual').addEventListener('click', function () { window.open('manual.html', '_blank'); });
  }
  function sincronizarControles() {
    $$('.controle').forEach(function (caixa) {
      var campo = caixa.dataset.campo;
      caixa.querySelector('input[type=range]').value = estado[campo];
      caixa.querySelector('input[type=number]').value = estado[campo];
    });
    $$('#formatoTunel button').forEach(function (b) {
      b.classList.toggle('ativo', b.dataset.valor === estado.formatoTunel);
    });
  }
  function montarGradeFontes() {
    var grade = $('#fontesGrade');
    if (!grade.classList.contains('aberta')) return;
    grade.innerHTML = '';
    var nome = (estado.nomes[0] || '').trim() || 'Nome';
    FONTES.forEach(function (f) {
      var cartao = document.createElement('div');
      cartao.className = 'fonteCartao' + (f.id === estado.fonte ? ' ativo' : '');
      cartao.dataset.fonte = f.id;
      var canvas = document.createElement('canvas');
      canvas.width = 320; canvas.height = 112;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = estado.corBase;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(6, 14, 308, 84, 20); else ctx.rect(6, 14, 308, 84);
      ctx.fill();
      ctx.fillStyle = estado.corLetras;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var tamanho = 54;
      ctx.font = tamanho + 'px ' + f.familia;
      while (ctx.measureText(nome).width > 286 && tamanho > 16) {
        tamanho -= 4; ctx.font = tamanho + 'px ' + f.familia;
      }
      ctx.fillText(nome, 160, 58);
      var rotulo = document.createElement('span');
      rotulo.textContent = f.nome;
      cartao.appendChild(canvas); cartao.appendChild(rotulo);
      cartao.addEventListener('click', function () {
        estado.fonte = f.id;
        $('#fonte').value = f.id;
        montarGradeFontes(); agendar();
      });
      grade.appendChild(cartao);
    });
  }

  function nomeArquivo(ext) {
    var nomes = geoAtual.pecas.map(function (p) { return p.nome; }).join('-');
    var limpo = nomes.normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'ponteira';
    return 'ponteira-' + limpo + '.' + ext;
  }
  function baixarBlob(blob, nome) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function baixar3mf() {
    if (!geoAtual) return;
    var btn = $('#btn3mf'); btn.disabled = true; btn.textContent = 'Gerando 3MF…';
    setTimeout(function () {
      montar3mf(geoAtual, partesExportacao(geoAtual), estado).then(function (blob) {
        baixarBlob(blob, nomeArquivo('3mf'));
        btn.disabled = false; btn.textContent = 'Baixar 3MF (2 cores)';
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = 'Baixar 3MF (2 cores)';
        alert('Não consegui gerar o 3MF: ' + e.message);
      });
    }, 30);
  }
  function baixarStl() {
    if (!geoAtual) return;
    var partes = partesExportacao(geoAtual);
    var tris = partes.base.concat(partes.letras);
    baixarBlob(new Blob([stlBinario(tris)], { type: 'model/stl' }), nomeArquivo('stl'));
  }
  function baixarPng() {
    if (!geoAtual) return;
    $('#tela').toBlob(function (blob) { baixarBlob(blob, nomeArquivo('png')); }, 'image/png');
  }

  window.PonteiraNome = {
    versao: VERSAO, fontes: FONTES,
    estado: function () { return estado; },
    geo: function () { return geoAtual; },
    gerar: gerar, partes: partesExportacao,
    atualizar: atualizar
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { montarInterface(); atualizar(); });
  } else {
    montarInterface(); atualizar();
  }
})();
