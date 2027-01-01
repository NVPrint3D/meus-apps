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
  /* Figura SVG enviada pelo usuário (só nesta sessão, tudo local):
     {nome, mascara, cols, rows, aspecto}. Vira relevo na cor das
     letras onde aplicada; substitui desenho/topo padrão do item. */
  var figuraAtual = null;

  /* Fontes da letra (Marco, 28/12/2026): livres e EMBUTIDAS no app
     (fontes.css, subset latino) p/ a mesma fonte valer no visor, na
     máscara das letras e no STL, em qualquer aparelho. */
  var FONTES = [
    { id: 'forte', nome: 'Forte', familia: "'NV Forte', Arial, sans-serif" },
    { id: 'moderna', nome: 'Moderna', familia: "'NV Moderna', Arial, sans-serif" },
    { id: 'larga', nome: 'Larga', familia: "'NV Larga', Arial, sans-serif" },
    { id: 'classica', nome: 'Clássica', familia: "'NV Classica', Georgia, serif" },
    { id: 'estreita', nome: 'Estreita', familia: "'NV Estreita', Arial, sans-serif" },
    { id: 'cursiva', nome: 'Cursiva', familia: "'NV Cursiva', 'Comic Sans MS', cursive" }
  ];
  /* Temas próprios (silhuetas simples desenhadas no app, sem personagem
     nem marca de terceiro): valem p/ ponteira temática, régua temática,
     marcadores e clipes do mesmo aluno — kit combinando. */
  var TEMAS = [
    { id: 'unicornio', nome: 'Unicórnio' }, { id: 'sereia', nome: 'Sereia' },
    { id: 'leao', nome: 'Leão' }, { id: 'raposa', nome: 'Raposa' },
    { id: 'capivara', nome: 'Capivara' }, { id: 'dinossauro', nome: 'Dinossauro' },
    { id: 'gato', nome: 'Gato' }, { id: 'coelho', nome: 'Coelho' },
    { id: 'urso', nome: 'Urso' }, { id: 'borboleta', nome: 'Borboleta' },
    { id: 'foguete', nome: 'Foguete' }, { id: 'estrela', nome: 'Estrela' },
    { id: 'coracao', nome: 'Coração' }
  ];
  function temaValido(id) {
    for (var i = 0; i < TEMAS.length; i++) if (TEMAS[i].id === id) return TEMAS[i];
    return TEMAS[0];
  }
  function fonteValida(id) {
    for (var i = 0; i < FONTES.length; i++) if (FONTES[i].id === id) return FONTES[i];
    return FONTES[0];
  }
  function fonteNome(id) { return fonteValida(id).nome; }
  /* Fonte/tamanho do item em geração (máscara é síncrona). */
  var letraAtual = { fonteId: 'forte', tamanhoPct: 100 };

  /* v7: composição padrão = kit completo (jeito do kit 21 peças que
     Marco apontou): 2 réguas, 9 marcadores, 4 clipes, 2 chaveiros,
     tag mochila, protetor, ponteira em T e identificador. */
  var ITENS = [
    { id: 'chaveiro', nome: 'Chaveiro com nome', W: 78, H: 28, base: 2.4, letra: 1.2, olhal: { cx: 5.5, cy: 14, r: 5.5 } },
    { id: 'tag-mochila', nome: 'Tag de mochila', W: 62, H: 72, base: 2.6, letra: 1.2 },
    { id: 'identificador-vazado', nome: 'Identificador vazado p/ lápis', W: 84, H: 30, base: 2.6, letra: 1.2 },
    { id: 'chaveiro-inicial', nome: 'Chaveiro inicial + nome', W: 48, H: 52, base: 2.4, letra: 1.2 },
    { id: 'regua', nome: 'Régua 15 cm — formas p/ desenhar', W: 170, H: 38, base: 2.4, letra: 1.0 },
    { id: 'regua-janela', nome: 'Régua 15 cm — janela de leitura', W: 170, H: 38, base: 2.4, letra: 1.0 },
    { id: 'clipes-tematicos', nome: 'Clipes carro/bola/dinossauro/foguete (4)', W: 48, H: 112, base: 2.0, letra: 1.0 },
    { id: 'ponteira-lapis', nome: 'Ponteira em T com nome', W: 64, H: 38, base: 3.0, letra: 1.2, ponteira: true, medidaMm: 7.2, formato: 'hexagonal', tipo: 'nome-topo', modelo: 'classica' },
    { id: 'protetor-lapis', nome: 'Protetor de lápis', W: 38, H: 13, base: 1.8, letra: 1.4, ponteira: true, medidaMm: 7.2, formato: 'hexagonal', tipo: 'protetora', modelo: 'classica' },
    { id: 'marcadores-materias', nome: 'Marcadores de matérias (9)', W: 248, H: 104, base: 1.8, letra: 0.9 },
    { id: 'estojo-divisorias', nome: 'Estojo com divisórias (caixa + tampa)', W: 184, H: 242, base: 2.6, letra: 1.2 },
    { id: 'marcador-livro', nome: 'Marcador de livro', W: 140, H: 34, base: 1.8, letra: 0.9, olhal: { cx: 6, cy: 17, r: 6 } },
    { id: 'plaquinha-estojo', nome: 'Plaquinha de estojo', W: 84, H: 26, base: 2.4, letra: 1.2 }
  ];

  /* Modelos alternativos por item (Marco, 28/12/2026): estrutura pronta
     p/ outros itens ganharem modelos sem refazer a tela — basta entrar
     aqui e no gerador do item. O seletor aparece nas opções do kit e
     no visor; trocar modelo muda mockup, grade, PNG, STL e preço. */
  var MODELOS = {
    'tag-mochila': [
      { id: 'olhal', nome: 'Olhal p/ argola/cordão' },
      { id: 'fenda-alca', nome: 'Fenda p/ alça da mochila (20 × 4 mm)' }
    ],
    'chaveiro': [
      { id: 'placa', nome: 'Placa com nome' },
      { id: 'cursivo-coracao', nome: 'Cursivo com coração' },
      { id: 'anime-camadas', nome: 'Anime em camadas (3 cores)' }
    ],
    'regua': [
      { id: 'formas', nome: 'Formas p/ desenhar (stencil)' },
      { id: 'classica', nome: 'Clássica reta' },
      { id: 'tematica', nome: 'Temática (tema + stencil)' },
      { id: 'janela-leitura', nome: 'Janela de leitura' },
      { id: 'ondulada', nome: 'Borda superior ondulada' },
      { id: 'desenho-estrela', nome: 'Com estrela em relevo' },
      { id: 'desenho-coracao', nome: 'Com coração em relevo' },
      { id: 'olhal', nome: 'Com olhal p/ pendurar' }
    ],
    'ponteira-lapis': [
      { id: 'classica', nome: 'Clássica tubo com nome' },
      { id: 'topo-estrela', nome: 'Topo estrela' },
      { id: 'topo-coracao', nome: 'Topo coração' },
      { id: 'topo-foguete', nome: 'Topo foguete' }
    ]
  };
  function modeloValido(itemId, modelo) {
    var lista = MODELOS[itemId] || [];
    for (var i = 0; i < lista.length; i++) if (lista[i].id === modelo) return modelo;
    return lista.length ? lista[0].id : null;
  }
  function modeloNome(itemId, modelo) {
    var lista = MODELOS[itemId] || [];
    for (var i = 0; i < lista.length; i++) if (lista[i].id === modelo) return lista[i].nome;
    return '';
  }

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

  /* Preço no padrão Marco: material + hora-máquina CUSTO R$1,50/h +
     mão de obra R$20/h (baixou de 30 em 29/12/2026 p/ competir),
     perda 10% (÷0,90), sem embalagem. */
  function precoKit(o) {
    var material = (o.pesoG / 1000) * o.custoKg;
    var maquina = (o.tempoMin / 60) * 1.5;
    var mao = (o.maoMin / 60) * 20;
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
  function fonteCanvas(px) {
    return px + 'px ' + fonteValida(letraAtual.fonteId).familia;
  }
  /* Desenha texto cabendo na caixa (mm) na fonte escolhida.
     Automático = maior que cabe; manual = % do automático, limitado
     ao que cabe (nunca estoura a peça). Devolve a altura em mm. */
  function textoNaCaixa(ctx, texto, caixa, alinhamento) {
    var med = document.createElement('canvas').getContext('2d');
    med.font = fonteCanvas(100);
    var m = med.measureText(texto);
    var larg100 = Math.max(m.width, 1);
    var subida100 = m.actualBoundingBoxAscent || 72;
    var descida100 = m.actualBoundingBoxDescent || 0;
    var escala = Math.min(caixa.w / larg100, caixa.h / Math.max(subida100 + descida100, 1));
    var pct = Math.min(letraAtual.tamanhoPct || 100, 100);
    escala = escala * pct / 100;
    var fonteMm = 100 * escala;
    ctx.font = fonteCanvas(fonteMm / RES);
    ctx.textAlign = alinhamento || 'center';
    ctx.textBaseline = 'alphabetic';
    var x = alinhamento === 'left' ? caixa.x / RES : (caixa.x + caixa.w / 2) / RES;
    var baselineMm = caixa.y + caixa.h / 2 + (subida100 - descida100) * escala / 2;
    ctx.fillText(texto, x, baselineMm / RES);
    /* altura REAL do glifo em mm (não o tamanho nominal da fonte) */
    return (subida100 + descida100) * escala;
  }

  /* Dilata máscara por raioMm (contorno seguindo a silhueta das letras,
     como nos toppers/chaveiros de referência: outline 2–3,4 mm). */
  function dilatarMascara(m, cols, rows, raioMm) {
    var r = Math.max(1, Math.round(raioMm / RES)), atual = m;
    for (var passo = 0; passo < r; passo++) {
      var nova = new Uint8Array(atual);
      for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
        if (atual[j * cols + i]) continue;
        if ((i > 0 && atual[j * cols + i - 1]) || (i < cols - 1 && atual[j * cols + i + 1]) ||
            (j > 0 && atual[(j - 1) * cols + i]) || (j < rows - 1 && atual[(j + 1) * cols + i]))
          nova[j * cols + i] = 1;
      }
      atual = nova;
    }
    limparMascara(atual, cols, rows);
    return atual;
  }
  function larguraTextoMm(texto, alturaMm, fonteId) {
    var med = document.createElement('canvas').getContext('2d');
    var salva = letraAtual.fonteId;
    letraAtual.fonteId = fonteId || salva;
    med.font = fonteCanvas(100);
    var m = med.measureText(texto);
    letraAtual.fonteId = salva;
    var alt100 = (m.actualBoundingBoxAscent || 72) + (m.actualBoundingBoxDescent || 0);
    return Math.max(m.width, 1) * alturaMm / Math.max(alt100, 1);
  }
  /* Máscara de texto centrado numa caixa W×H mm, na fonte dada. */
  function mascaraDeTexto(texto, W, H, fonteId, caixa) {
    var cols = Math.round(W / RES), rows = Math.round(H / RES);
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    var salva = letraAtual.fonteId;
    letraAtual.fonteId = fonteId;
    var fonteMm = textoNaCaixa(ctx, texto, caixa || { x: 2, y: 2, w: W - 4, h: H - 4 });
    letraAtual.fonteId = salva;
    var m = lerMascara(c, cols, rows);
    limparMascara(m, cols, rows);
    return { mascara: m, cols: cols, rows: rows, fonteMm: fonteMm };
  }
  function elipse(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(cx / RES, cy / RES, rx / RES, ry / RES, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function triangulo(ctx, x1, y1, x2, y2, x3, y3) {
    ctx.beginPath();
    ctx.moveTo(x1 / RES, y1 / RES); ctx.lineTo(x2 / RES, y2 / RES);
    ctx.lineTo(x3 / RES, y3 / RES); ctx.closePath(); ctx.fill();
  }
  /* Tema próprio em silhueta, centrado em (cx,cy) mm, raio rMm.
     Canvas y p/ baixo: "cima" do desenho = cy menor. Olhos/focinho são
     furos (destination-out) p/ a cor de baixo aparecer. */
  function desenharTema(ctx, tema, cx, cy, r) {
    if (tema === 'estrela') { desenharEstrela(ctx, cx, cy, r); return; }
    if (tema === 'coracao') { desenharCoracao(ctx, cx, cy, r * 0.92); return; }
    if (tema === 'gato' || tema === 'urso' || tema === 'coelho') {
      if (tema === 'gato') {
        triangulo(ctx, cx - r * 0.85, cy - r * 0.35, cx - r * 0.7, cy - r * 1.05, cx - r * 0.25, cy - r * 0.7);
        triangulo(ctx, cx + r * 0.85, cy - r * 0.35, cx + r * 0.7, cy - r * 1.05, cx + r * 0.25, cy - r * 0.7);
      } else if (tema === 'urso') {
        elipse(ctx, cx - r * 0.62, cy - r * 0.62, r * 0.34, r * 0.34);
        elipse(ctx, cx + r * 0.62, cy - r * 0.62, r * 0.34, r * 0.34);
      } else {
        elipse(ctx, cx - r * 0.38, cy - r * 0.95, r * 0.24, r * 0.62);
        elipse(ctx, cx + r * 0.38, cy - r * 0.95, r * 0.24, r * 0.62);
      }
      elipse(ctx, cx, cy + r * 0.1, r * 0.88, r * 0.8);
      ctx.globalCompositeOperation = 'destination-out';
      elipse(ctx, cx - r * 0.34, cy, r * 0.11, r * 0.14);
      elipse(ctx, cx + r * 0.34, cy, r * 0.11, r * 0.14);
      elipse(ctx, cx, cy + r * 0.42, r * 0.3, r * 0.2);
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    if (tema === 'capivara') {
      retArredondado(ctx, (cx - r) / RES, (cy - r * 0.55) / RES, 2 * r / RES, r * 1.25 / RES, r * 0.45 / RES);
      ctx.fill();
      elipse(ctx, cx - r * 0.55, cy - r * 0.62, r * 0.2, r * 0.2);
      retArredondado(ctx, (cx + r * 0.45) / RES, (cy - r * 0.15) / RES, r * 0.6 / RES, r * 0.75 / RES, r * 0.25 / RES);
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      elipse(ctx, cx + r * 0.28, cy - r * 0.28, r * 0.1, r * 0.12);
      elipse(ctx, cx + r * 0.82, cy + r * 0.18, r * 0.09, r * 0.09);
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    if (tema === 'dinossauro') {
      /* perfil de lado, grande e legível: cauda apontando p/ trás,
         corpo oval, 2 pernas, placas no dorso, pescoço e cabeça com
         focinho p/ frente. Largura ≈2,3r, altura ≈1,9r. */
      triangulo(ctx, cx - r * 1.18, cy + r * 0.62, cx - r * 0.42, cy - r * 0.18,
        cx - r * 0.30, cy + r * 0.55); /* cauda */
      elipse(ctx, cx - r * 0.08, cy + r * 0.22, r * 0.68, r * 0.52); /* corpo */
      retArredondado(ctx, (cx - r * 0.52) / RES, (cy + r * 0.48) / RES,
        r * 0.30 / RES, r * 0.52 / RES, r * 0.13 / RES); ctx.fill(); /* perna trás */
      retArredondado(ctx, (cx + r * 0.18) / RES, (cy + r * 0.48) / RES,
        r * 0.30 / RES, r * 0.52 / RES, r * 0.13 / RES); ctx.fill(); /* perna frente */
      retArredondado(ctx, (cx + r * 0.34) / RES, (cy - r * 0.62) / RES,
        r * 0.40 / RES, r * 0.95 / RES, r * 0.17 / RES); ctx.fill(); /* pescoço */
      elipse(ctx, cx + r * 0.72, cy - r * 0.66, r * 0.46, r * 0.34); /* cabeça+focinho */
      for (var k = 0; k < 3; k++) /* placas do dorso */
        triangulo(ctx, cx - r * (0.62 - k * 0.40), cy - r * 0.22,
          cx - r * (0.42 - k * 0.40), cy - r * 0.74, cx - r * (0.22 - k * 0.40), cy - r * 0.26);
      ctx.globalCompositeOperation = 'destination-out';
      elipse(ctx, cx + r * 0.80, cy - r * 0.74, r * 0.10, r * 0.12); /* olho */
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    if (tema === 'carro') {
      /* silhueta própria: carroceria + cabine + 2 rodas */
      retArredondado(ctx, (cx - r * 1.05) / RES, (cy - r * 0.05) / RES,
        r * 2.1 / RES, r * 0.62 / RES, r * 0.28 / RES); ctx.fill();
      ctx.beginPath();
      ctx.moveTo((cx - r * 0.62) / RES, (cy - r * 0.02) / RES);
      ctx.lineTo((cx - r * 0.34) / RES, (cy - r * 0.72) / RES);
      ctx.lineTo((cx + r * 0.38) / RES, (cy - r * 0.72) / RES);
      ctx.lineTo((cx + r * 0.72) / RES, (cy - r * 0.02) / RES);
      ctx.closePath(); ctx.fill();
      elipse(ctx, cx - r * 0.58, cy + r * 0.58, r * 0.34, r * 0.34);
      elipse(ctx, cx + r * 0.58, cy + r * 0.58, r * 0.34, r * 0.34);
      return;
    }
    if (tema === 'bola') {
      elipse(ctx, cx, cy, r, r);
      return;
    }
    if (tema === 'borboleta') {
      elipse(ctx, cx - r * 0.52, cy - r * 0.42, r * 0.52, r * 0.4);
      elipse(ctx, cx + r * 0.52, cy - r * 0.42, r * 0.52, r * 0.4);
      elipse(ctx, cx - r * 0.46, cy + r * 0.42, r * 0.44, r * 0.34);
      elipse(ctx, cx + r * 0.46, cy + r * 0.42, r * 0.44, r * 0.34);
      elipse(ctx, cx, cy, r * 0.16, r * 0.72);
      elipse(ctx, cx, cy - r * 0.82, r * 0.2, r * 0.2);
      return;
    }
    if (tema === 'unicornio') {
      /* cabeca de perfil: focinho p/ frente, chifre, orelha, crina */
      triangulo(ctx, cx + r * 0.28, cy - r * 0.62, cx + r * 0.78, cy - r * 1.28,
        cx + r * 0.62, cy - r * 0.42); /* chifre */
      triangulo(ctx, cx - r * 0.12, cy - r * 0.62, cx - r * 0.02, cy - r * 1.02,
        cx + r * 0.24, cy - r * 0.66); /* orelha */
      elipse(ctx, cx + r * 0.05, cy - r * 0.28, r * 0.52, r * 0.46); /* cabeca */
      elipse(ctx, cx + r * 0.62, cy + r * 0.08, r * 0.42, r * 0.30); /* focinho */
      retArredondado(ctx, (cx - r * 0.38) / RES, (cy - r * 0.05) / RES,
        r * 0.62 / RES, r * 1.05 / RES, r * 0.28 / RES); ctx.fill(); /* pescoco */
      elipse(ctx, cx - r * 0.52, cy - r * 0.42, r * 0.30, r * 0.42); /* crina */
      elipse(ctx, cx - r * 0.62, cy + r * 0.18, r * 0.28, r * 0.44);
      elipse(ctx, cx - r * 0.50, cy + r * 0.72, r * 0.26, r * 0.34);
      ctx.globalCompositeOperation = 'destination-out';
      elipse(ctx, cx + r * 0.22, cy - r * 0.34, r * 0.09, r * 0.12); /* olho */
      elipse(ctx, cx + r * 0.88, cy + r * 0.02, r * 0.07, r * 0.07); /* narina */
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    if (tema === 'sereia') {
      /* silhueta generica: cabelo, rosto, tronco e cauda com nadadeira */
      elipse(ctx, cx, cy - r * 0.62, r * 0.34, r * 0.38); /* rosto */
      elipse(ctx, cx - r * 0.42, cy - r * 0.38, r * 0.26, r * 0.62); /* cabelo */
      elipse(ctx, cx + r * 0.42, cy - r * 0.38, r * 0.26, r * 0.62);
      elipse(ctx, cx, cy - r * 0.92, r * 0.44, r * 0.30); /* topo do cabelo */
      retArredondado(ctx, (cx - r * 0.30) / RES, (cy - r * 0.28) / RES,
        r * 0.60 / RES, r * 0.62 / RES, r * 0.26 / RES); ctx.fill(); /* tronco */
      ctx.beginPath(); /* cauda curvando */
      ctx.moveTo((cx - r * 0.34) / RES, (cy + r * 0.28) / RES);
      ctx.bezierCurveTo((cx - r * 0.10) / RES, (cy + r * 0.78) / RES,
        (cx + r * 0.52) / RES, (cy + r * 0.72) / RES,
        (cx + r * 0.58) / RES, (cy + r * 1.02) / RES);
      ctx.lineTo((cx + r * 0.10) / RES, (cy + r * 1.06) / RES);
      ctx.bezierCurveTo((cx - r * 0.28) / RES, (cy + r * 0.86) / RES,
        (cx - r * 0.52) / RES, (cy + r * 0.55) / RES,
        (cx - r * 0.34) / RES, (cy + r * 0.28) / RES);
      ctx.closePath(); ctx.fill();
      triangulo(ctx, cx + r * 0.42, cy + r * 0.92, cx + r * 1.02, cy + r * 0.66,
        cx + r * 0.92, cy + r * 1.14); /* nadadeira */
      triangulo(ctx, cx + r * 0.42, cy + r * 0.98, cx + r * 0.10, cy + r * 1.28,
        cx + r * 0.66, cy + r * 1.22);
      ctx.globalCompositeOperation = 'destination-out';
      elipse(ctx, cx - r * 0.13, cy - r * 0.64, r * 0.06, r * 0.09);
      elipse(ctx, cx + r * 0.13, cy - r * 0.64, r * 0.06, r * 0.09);
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    if (tema === 'leao') {
      /* juba em petalas ao redor do rosto */
      for (var li = 0; li < 12; li++) {
        var ang = li * Math.PI / 6;
        elipse(ctx, cx + Math.cos(ang) * r * 0.78, cy + Math.sin(ang) * r * 0.78,
          r * 0.34, r * 0.34);
      }
      elipse(ctx, cx, cy, r * 0.78, r * 0.78);
      ctx.globalCompositeOperation = 'destination-out';
      elipse(ctx, cx - r * 0.30, cy - r * 0.14, r * 0.10, r * 0.13); /* olhos */
      elipse(ctx, cx + r * 0.30, cy - r * 0.14, r * 0.10, r * 0.13);
      elipse(ctx, cx, cy + r * 0.34, r * 0.34, r * 0.24); /* focinho */
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    if (tema === 'raposa') {
      /* orelhas pontudas, bochechas largas e focinho fino */
      triangulo(ctx, cx - r * 0.82, cy - r * 0.28, cx - r * 0.72, cy - r * 1.08,
        cx - r * 0.22, cy - r * 0.62);
      triangulo(ctx, cx + r * 0.82, cy - r * 0.28, cx + r * 0.72, cy - r * 1.08,
        cx + r * 0.22, cy - r * 0.62);
      ctx.beginPath();
      ctx.moveTo((cx - r * 0.88) / RES, (cy - r * 0.30) / RES);
      ctx.bezierCurveTo((cx - r * 0.92) / RES, (cy + r * 0.42) / RES,
        (cx - r * 0.42) / RES, (cy + r * 0.78) / RES, cx / RES, (cy + r * 1.02) / RES);
      ctx.bezierCurveTo((cx + r * 0.42) / RES, (cy + r * 0.78) / RES,
        (cx + r * 0.92) / RES, (cy + r * 0.42) / RES,
        (cx + r * 0.88) / RES, (cy - r * 0.30) / RES);
      ctx.bezierCurveTo((cx + r * 0.45) / RES, (cy - r * 0.72) / RES,
        (cx - r * 0.45) / RES, (cy - r * 0.72) / RES,
        (cx - r * 0.88) / RES, (cy - r * 0.30) / RES);
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      elipse(ctx, cx - r * 0.36, cy - r * 0.05, r * 0.10, r * 0.13);
      elipse(ctx, cx + r * 0.36, cy - r * 0.05, r * 0.10, r * 0.13);
      elipse(ctx, cx, cy + r * 0.80, r * 0.13, r * 0.10); /* nariz */
      elipse(ctx, cx - r * 0.52, cy + r * 0.48, r * 0.26, r * 0.20); /* bochechas claras */
      elipse(ctx, cx + r * 0.52, cy + r * 0.48, r * 0.26, r * 0.20);
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    /* foguete */
    ctx.beginPath();
    ctx.moveTo(cx / RES, (cy - r * 1.05) / RES);
    ctx.bezierCurveTo((cx + r * 0.55) / RES, (cy - r * 0.4) / RES,
      (cx + r * 0.6) / RES, (cy + r * 0.25) / RES, (cx + r * 0.5) / RES, (cy + r * 0.62) / RES);
    ctx.lineTo((cx + r * 0.95) / RES, (cy + r * 1.0) / RES);
    ctx.lineTo((cx + r * 0.42) / RES, (cy + r * 0.82) / RES);
    ctx.lineTo((cx + r * 0.3) / RES, (cy + r * 1.02) / RES);
    ctx.lineTo((cx - r * 0.3) / RES, (cy + r * 1.02) / RES);
    ctx.lineTo((cx - r * 0.42) / RES, (cy + r * 0.82) / RES);
    ctx.lineTo((cx - r * 0.95) / RES, (cy + r * 1.0) / RES);
    ctx.lineTo((cx - r * 0.5) / RES, (cy + r * 0.62) / RES);
    ctx.bezierCurveTo((cx - r * 0.6) / RES, (cy + r * 0.25) / RES,
      (cx - r * 0.55) / RES, (cy - r * 0.4) / RES, cx / RES, (cy - r * 1.05) / RES);
    ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    elipse(ctx, cx, cy - r * 0.18, r * 0.26, r * 0.26);
    ctx.globalCompositeOperation = 'source-over';
  }
  function transformarTris(tris, fn) {
    var out = new Array(tris.length);
    for (var i = 0; i < tris.length; i += 3) {
      var p = fn(tris[i], tris[i + 1], tris[i + 2]);
      out[i] = p[0]; out[i + 1] = p[1]; out[i + 2] = p[2];
    }
    return out;
  }
  /* Tubo de encaixe vertical atrás da placa do topper: eixo Z, boca
     aberta embaixo (Z=0), teto fechado em cima; cavidade segue o
     formato/medida do lápis com folga +0,3 mm, parede 1,6 mm.
     Centro em (cx, cyProfundidade). */
  function tuboEncaixeTris(item, cx, cy, altura) {
    var par = parametrosPonteira(Object.assign({}, item, { tipo: 'traseira' }));
    var apDentro = par.apotema, apFora = apDentro + 1.6;
    var tris = [], PASSOS = 180, zTeto = altura - 2.2;
    function ponto(theta, r, z) {
      return [cx + r * Math.sin(theta), cy + r * Math.cos(theta), z];
    }
    function tri(a, b, c) { tris.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
    function quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); }
    for (var i = 0; i < PASSOS; i++) {
      var t0 = i * 2 * Math.PI / PASSOS, t1 = (i + 1) * 2 * Math.PI / PASSOS;
      var fo0 = raioPoligono(apFora, par.lados, t0), fo1 = raioPoligono(apFora, par.lados, t1);
      var fi0 = raioPoligono(apDentro, par.lados, t0), fi1 = raioPoligono(apDentro, par.lados, t1);
      quad(ponto(t0, fo0, 0), ponto(t0, fo0, altura), ponto(t1, fo1, altura), ponto(t1, fo1, 0));
      quad(ponto(t0, fi0, 0), ponto(t1, fi1, 0), ponto(t1, fi1, zTeto), ponto(t0, fi0, zTeto));
      quad(ponto(t0, fo0, 0), ponto(t1, fo1, 0), ponto(t1, fi1, 0), ponto(t0, fi0, 0));
    }
    /* teto da cavidade + tampa superior: superfície única fechada */
    var centro = [cx, cy, zTeto], centroTopo = [cx, cy, altura];
    for (var k = 0; k < PASSOS; k++) {
      var a0 = k * 2 * Math.PI / PASSOS, a1 = (k + 1) * 2 * Math.PI / PASSOS;
      tri(centro, ponto(a1, raioPoligono(apDentro, par.lados, a1), zTeto),
          ponto(a0, raioPoligono(apDentro, par.lados, a0), zTeto));
      tri(centroTopo, ponto(a0, raioPoligono(apFora, par.lados, a0), altura),
          ponto(a1, raioPoligono(apFora, par.lados, a1), altura));
    }
    return tris;
  }
  function volumeTris(tris) {
    var v = 0;
    for (var k = 0; k < tris.length; k += 9) {
      v += (tris[k] * (tris[k + 4] * tris[k + 8] - tris[k + 5] * tris[k + 7]) -
            tris[k + 1] * (tris[k + 3] * tris[k + 8] - tris[k + 5] * tris[k + 6]) +
            tris[k + 2] * (tris[k + 3] * tris[k + 7] - tris[k + 4] * tris[k + 6])) / 6;
    }
    return Math.abs(v);
  }

  function posCartaoMateria(idx) {
    /* canvas y p/ baixo: linha de baixo da mesa = y maior */
    if (idx < 3) return { x: 4 + idx * 40, y: 2 };
    return { x: 4 + (idx - 3) * 40, y: 54 };
  }
  /* Identificador: furo circular precisa passar os CANTOS do corpo
     (hexagonal 7,2 entre faces = Ø8,31 nos cantos). Disco cresce com
     o furo (parede >=2,2) e ponte liga disco ao nome (nome curto). */
  function geoIdentificador(item) {
    var lados = item.formato === 'triangular' ? 3
      : item.formato === 'pentagonal' ? 5
      : item.formato === 'hexagonal' ? 6 : 0;
    var med = item.medidaMm || 7.2;
    var diam = (lados ? med / Math.cos(Math.PI / lados) : med) + 0.3;
    var raioFuro = diam / 2;
    var raioDisco = Math.max(7.5, raioFuro + 2.2);
    var cx = raioDisco + 0.5;
    return { diam: diam, raioFuro: raioFuro, raioDisco: raioDisco, cx: cx,
      textoX: cx + raioDisco - 1 };
  }
  function mascaraBase(item, nome) {
    var cols = Math.round(item.W / RES), rows = Math.round(item.H / RES);
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    if (item.id === 'marcadores-materias') {
      /* cartões verticais como na referência: 3 em cima à esquerda,
         6 embaixo — encaixa na mesa completa sem sobrar buraco */
      var materias = item.materias && item.materias.length ? item.materias : ['Português'];
      materias.forEach(function (mat, idx) {
        var pos = posCartaoMateria(idx);
        retArredondado(ctx, pos.x / RES, pos.y / RES, 36 / RES, 48 / RES, 4 / RES);
        ctx.fill();
      });
      /* U VAZADO de verdade (v12): fenda em U LARGA (5 mm) cortada na
         base — o fundo da mesa aparece dentro do vazado, não é linha
         escura desenhada sobre o azul (revisão v11). Lingueta interna
         de ~13 mm presa no topo flexiona como clipe; parede lateral
         >=6 mm, fundo >=5 mm, respiro da matéria em cima. */
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 5 / RES; ctx.lineCap = 'round';
      materias.forEach(function (mat, idx) {
        var pos = posCartaoMateria(idx);
        ctx.beginPath();
        ctx.moveTo((pos.x + 9) / RES, (pos.y + 23.5) / RES);
        ctx.lineTo((pos.x + 9) / RES, (pos.y + 38.5) / RES);
        ctx.quadraticCurveTo((pos.x + 18) / RES, (pos.y + 46.5) / RES,
          (pos.x + 27) / RES, (pos.y + 38.5) / RES);
        ctx.lineTo((pos.x + 27) / RES, (pos.y + 23.5) / RES);
        ctx.stroke();
      });
      ctx.globalCompositeOperation = 'source-over';
      return lerMascara(c, cols, rows);
    }
    if (item.id === 'clipes-tematicos') {
      /* 4 clipes, 4 temas diferentes como na referência (carro, bola,
         dinossauro, foguete): silhueta grande na cor da base sobre o
         corpo em U estreito do clipe — reconhecível de longe. */
      var temasClipe = ['carro', 'bola', 'dinossauro', 'foguete'];
      for (var ci = 0; ci < 4; ci++) {
        var cx0 = 1 + (ci % 2) * 24, cy0 = 1 + Math.floor(ci / 2) * 56;
        /* corpo em U: parede 4,5 mm, vão interno 7 mm */
        retArredondado(ctx, (cx0 + 3) / RES, (cy0 + 20) / RES, 16 / RES, 34 / RES, 7 / RES);
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        retArredondado(ctx, (cx0 + 7.5) / RES, (cy0 + 25) / RES, 7 / RES, 24 / RES, 3.5 / RES);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        desenharTema(ctx, temasClipe[ci], cx0 + 11, cy0 + 12,
          temasClipe[ci] === 'bola' ? 10.5 : 10);
      }
      return lerMascara(c, cols, rows);
    }
    if (item.id === 'identificador-vazado') {
      /* nome em letras grandes com contorno seguindo as letras */
      var primeiroNome = (nome || 'Ana').trim().split(/\s+/)[0].toUpperCase();
      /* nome deslocado à direita: à esquerda fica o furo do lápis
         (referência 7,8 mm; nosso = medida do corpo +0,3 de folga) */
      var geoId = geoIdentificador(item);
      var tmId = mascaraDeTexto(primeiroNome, item.W, item.H, item.fonteId || 'forte',
        { x: geoId.textoX, y: 5, w: item.W - geoId.textoX - 8, h: 20 });
      var baseId = dilatarMascara(tmId.mascara, cols, rows, 2.6);
      /* disco de apoio + ponte até o nome: peça única mesmo nome curto */
      for (var jy0 = 0; jy0 < rows; jy0++) for (var ix0 = 0; ix0 < cols; ix0++) {
        var px0 = ix0 * RES + RES / 2, py0 = jy0 * RES + RES / 2;
        var ddx0 = px0 - geoId.cx, ddy0 = py0 - item.H / 2;
        if (ddx0 * ddx0 + ddy0 * ddy0 < geoId.raioDisco * geoId.raioDisco) baseId[jy0 * cols + ix0] = 1;
        if (px0 >= geoId.cx && px0 <= item.W - 6 &&
            py0 >= item.H / 2 - 3 && py0 <= item.H / 2 + 3) baseId[jy0 * cols + ix0] = 1;
      }
      for (var jy = 0; jy < rows; jy++) for (var ix = 0; ix < cols; ix++) {
        var ddx = ix * RES + RES / 2 - geoId.cx, ddy = jy * RES + RES / 2 - item.H / 2;
        if (ddx * ddx + ddy * ddy < geoId.raioFuro * geoId.raioFuro) baseId[jy * cols + ix] = 0;
      }
      return baseId;
    }
    if (item.id === 'tag-mochila') {
      /* mochilinha reconhecível (v11): 2 alças vazadas em cima, argola
         no topo p/ pendurar, corpo arredondado e bolso embaixo.
         Canvas y p/ baixo = topo da peça em y pequeno. */
      ctx.lineWidth = 4.2 / RES; ctx.strokeStyle = '#000';
      [16, 46].forEach(function (cxAlca) { /* alças: laços vazados */
        retArredondado(ctx, (cxAlca - 6) / RES, 3 / RES, 12 / RES, 19 / RES, 6 / RES);
        ctx.stroke();
      });
      /* aba da argola no topo, entre as alças, fundida ao corpo */
      ctx.beginPath(); ctx.arc(31 / RES, 8 / RES, 6.5 / RES, 0, Math.PI * 2); ctx.fill();
      retArredondado(ctx, 27 / RES, 8 / RES, 8 / RES, 14 / RES, 3 / RES); ctx.fill();
      /* corpo */
      retArredondado(ctx, 4 / RES, 19 / RES, 54 / RES, 51 / RES, 13 / RES);
      ctx.fill();
      /* bolsinhos laterais */
      elipse(ctx, 5, 52, 3.5, 8);
      elipse(ctx, 57, 52, 3.5, 8);
      ctx.globalCompositeOperation = 'destination-out';
      if (item.modelo === 'fenda-alca') {
        retArredondado(ctx, 29 / RES, 22 / RES, 4 / RES, 12 / RES, 2 / RES);
        ctx.fill();
      } else {
        /* furo da argola: Ø4,4 mm, parede ≥2,3 mm ao redor */
        ctx.beginPath(); ctx.arc(31 / RES, 8 / RES, 2.2 / RES, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      return lerMascara(c, cols, rows);
    }
    if (item.id === 'chaveiro-inicial') {
      /* placa sólida arredondada + olhal no topo (v12): inicial em
         cima e nome cursivo embaixo, faixas separadas — na v11 o nome
         sobrepunha as pernas da inicial e o pé da cursiva era cortado
         pela silhueta dilatada. Placa inteira = nome nunca trunca. */
      retArredondado(ctx, 3.5 / RES, 8 / RES, 41 / RES, 36 / RES, 7 / RES);
      ctx.fill();
      ctx.beginPath(); ctx.arc((item.W / 2) / RES, 7 / RES, 6.5 / RES, 0, Math.PI * 2); ctx.fill();
      var baseCh = lerMascara(c, cols, rows);
      limparMascara(baseCh, cols, rows);
      for (var jy2 = 0; jy2 < rows; jy2++) for (var ix2 = 0; ix2 < cols; ix2++) {
        var ex = ix2 * RES + RES / 2 - item.W / 2, ey = jy2 * RES + RES / 2 - (item.H - 7);
        if (ex * ex + ey * ey < 2.25 * 2.25) baseCh[jy2 * cols + ix2] = 0;
      }
      return baseCh;
    }
    if (item.id === 'regua' && item.modelo === 'ondulada') {
      /* Borda superior ondulada decorativa; a borda de medir é a
         INFERIOR, reta, com os traços exatos (ver mascaraLetras). */
      ctx.beginPath();
      ctx.moveTo(0, item.H / RES);
      for (var wx = 0; wx <= item.W; wx += 1) {
        var wy = 3.2 + 2.8 * (0.5 - 0.5 * Math.cos(wx / item.W * Math.PI * 6));
        ctx.lineTo(wx / RES, wy / RES);
      }
      ctx.lineTo(item.W / RES, item.H / RES);
      ctx.closePath();
      ctx.fill();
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
      if ((item.id === 'regua' || item.id === 'regua-janela') && (item.modelo === 'tematica' || item.modelo === 'formas' || item.modelo === 'janela-leitura' || item.id === 'regua-janela')) {
        ctx.globalCompositeOperation = 'destination-out';
        if (item.modelo === 'janela-leitura' || item.id === 'regua-janela') {
          /* janela vazada abaixo da escala (números terminam ~13 mm) */
          retArredondado(ctx, 14 / RES, 14.5 / RES, (item.W - 28) / RES, 8 / RES, 3 / RES);
          ctx.fill();
        } else {
          /* stencils VAZADOS p/ desenhar (v11): 5 formas cortadas na
             base, compactas à direita com respiro do nome e da borda */
          var sx = item.W - 60, sy = 27;
          ctx.beginPath(); ctx.arc(sx / RES, sy / RES, 5.5 / RES, 0, Math.PI * 2); ctx.fill();
          /* hexágono */
          ctx.beginPath();
          for (var hv = 0; hv < 6; hv++) {
            var ha = hv * Math.PI / 3;
            var hx = (sx + 12 + 5.8 * Math.cos(ha)) / RES, hy = (sy + 5.8 * Math.sin(ha)) / RES;
            if (hv === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
          }
          ctx.closePath(); ctx.fill();
          retArredondado(ctx, (sx + 18.5) / RES, (sy - 5.5) / RES, 11 / RES, 11 / RES, 1.6 / RES); ctx.fill();
          triangulo(ctx, sx + 36, sy - 6.5, sx + 30, sy + 5.5, sx + 42, sy + 5.5);
          desenharEstrela(ctx, sx + 48, sy, 6.5);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      if (item.id === 'tag-mochila' && item.modelo === 'fenda-alca') {
        /* Fenda vertical 20 × 4 mm p/ passar a alça da mochila
           (medida genérica conferida em referência de mercado);
           parede ao redor ≥ 5 mm nas laterais da placa. */
        ctx.globalCompositeOperation = 'destination-out';
        retArredondado(ctx, 6 / RES, 7 / RES, 4 / RES, 20 / RES, 2 / RES);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    return lerMascara(c, cols, rows);
  }

  /* Desenha a figura SVG na máscara das letras, centrada em (cx,cy) mm,
     largura = tamanho escolhido, reduzindo p/ caber na área (maxW×maxH).
     Devolve a largura efetiva em mm (0 se sem figura). */
  function desenharFigura(ctx, item, cx, cy, maxW, maxH) {
    var f = item.figura;
    if (!f) return 0;
    var larg = Math.min(f.tamanhoMm, maxW, maxH * f.aspecto);
    var alt = larg / f.aspecto;
    var desloc = f.posicao === 'esquerda' ? -5 : f.posicao === 'direita' ? 5 : 0;
    cx = Math.max(larg / 2 + 1, Math.min(item.W - larg / 2 - 1, cx + desloc));
    var mini = novoCanvas(f.cols, f.rows);
    var mctx = mini.getContext('2d');
    var img = mctx.createImageData(f.cols, f.rows);
    for (var k = 0; k < f.cols * f.rows; k++) {
      if (!f.mascara[k]) continue;
      img.data[k * 4 + 3] = 255;
    }
    mctx.putImageData(img, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(mini, (cx - larg / 2) / RES, (cy - alt / 2) / RES, larg / RES, alt / RES);
    ctx.restore();
    return larg;
  }

  function mascaraLetras(item, nome, turma) {
    letraAtual = {
      fonteId: fonteValida(item.fonteId).id,
      tamanhoPct: item.tamanhoPct || 100
    };
    var cols = Math.round(item.W / RES), rows = Math.round(item.H / RES);
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    var fonteMm = 0, figuraEfetivaMm = 0, escalaM = null;
    if (item.id === 'tag-mochila') {
      /* inicial grande no corpo + nome no bolso, como na referência */
      var inicialTag = (item.inicial || (nome || 'A').trim().charAt(0)).toUpperCase();
      var salvaTag = letraAtual.fonteId; letraAtual.fonteId = 'forte';
      fonteMm = textoNaCaixa(ctx, inicialTag, { x: 15, y: 20, w: 32, h: 22 });
      letraAtual.fonteId = salvaTag;
      /* bolso frontal com RESPIRO (v12): contorno maior, nome e turma
         afastados da aba, um do outro e do fundo — na v11 a turma
         (8a A) ficava espremida e cortada na borda inferior. */
      ctx.lineWidth = 1.7 / RES; ctx.strokeStyle = '#000';
      retArredondado(ctx, 12 / RES, 45.5 / RES, 38 / RES, 21 / RES, 5 / RES); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(12 / RES, 50.5 / RES); ctx.lineTo(50 / RES, 50.5 / RES); ctx.stroke();
      textoNaCaixa(ctx, nomeCurto(nome), { x: 14, y: 51.8, w: 34, h: 7 });
      if (turma) textoNaCaixa(ctx, turma, { x: 14, y: 60, w: 34, h: 4.7 });
      if (item.figura) figuraEfetivaMm = desenharFigura(ctx, item, item.W - 13, 24, 20, 20);
    } else if (item.id === 'chaveiro-inicial') {
      /* inicial em relevo + nome cursivo embaixo, faixas separadas
         com respiro (v12: sem sobreposição nem truncamento) */
      var inicialChL = (item.inicial || (nome || 'A').trim().charAt(0)).toUpperCase();
      var salvaCh = letraAtual.fonteId; letraAtual.fonteId = 'forte';
      textoNaCaixa(ctx, inicialChL, { x: 10, y: 10.8, w: item.W - 20, h: 16.7 });
      letraAtual.fonteId = 'cursiva';
      fonteMm = textoNaCaixa(ctx, nomeCurto(nome), { x: 6.5, y: 30, w: item.W - 13, h: 10.5 });
      letraAtual.fonteId = salvaCh;
    } else if (item.id === 'chaveiro') {
      fonteMm = textoNaCaixa(ctx, nomeCurto(nome),
        { x: 15, y: 4, w: item.W - 18 - (item.figura ? 19 : 0), h: item.H - 8 });
      if (item.figura) figuraEfetivaMm = desenharFigura(ctx, item, item.W - 10.5, item.H / 2, 17, 16);
    } else if (item.id === 'ponteira-lapis' || item.id === 'protetor-lapis') {
      /* Nome na face plana: primeiro nome + inicial, maior que cabe
         nos 38 mm do comprimento (nunca nome inteiro miúdo). */
      fonteMm = textoNaCaixa(ctx, nomeCurto(nome),
        { x: 2, y: 1, w: item.W - 4, h: item.H - 2 });
    } else if (item.id === 'regua' || item.id === 'regua-janela') {
      /* Escala de 0 a 15 cm: traço a cada mm, maior a cada 5 mm e a
         cada cm, número a cada cm — exata em todos os modelos.
         Ondulada mede pela borda inferior reta (traços embaixo);
         os demais medem pela borda superior reta. Olhal desloca a
         escala p/ depois do furo. */
      var embaixo = item.modelo === 'ondulada';
      /* Escala 0–15 cm (v11): traços a cada mm + número a cada cm, em
         RELEVO na cor das letras (mesma parte 2 cores do 3MF, impresso
         junto — não é peça solta p/ colar). Geometria real na máscara
         das letras, conferível no arquivo. cmMax = comprimento nominal
         da régua (15 cm = 0 a 15, nunca 16). */
      var cmMax = Math.max(1, Math.round(
        (item.W - (item.modelo === 'olhal' ? 32 : 20)) / 10));
      var xEscala = item.modelo === 'olhal' ? 17
        : Math.max(5, (item.W - cmMax * 10) / 2);
      var cEsc = novoCanvas(cols, rows), ctxEsc = cEsc.getContext('2d');
      ctxEsc.fillStyle = '#000';
      for (var mm = 0; mm <= cmMax * 10; mm++) {
        var comp = mm % 10 === 0 ? 6.5 : (mm % 5 === 0 ? 4.8 : 3);
        var larg = mm % 10 === 0 ? 1.0 : (mm % 5 === 0 ? 0.8 : 0.65);
        ctxEsc.fillRect((xEscala + mm - larg / 2) / RES,
          (embaixo ? item.H - comp : 0) / RES, larg / RES, comp / RES);
      }
      var salvaEsc = letraAtual.fonteId; letraAtual.fonteId = 'forte';
      for (var cm = 0; cm <= cmMax; cm++) {
        ctxEsc.font = fonteCanvas(5 / RES);
        ctxEsc.textAlign = 'center'; ctxEsc.textBaseline = 'alphabetic';
        ctxEsc.fillText(String(cm), (xEscala + cm * 10) / RES,
          (embaixo ? item.H - 8.2 : 12.6) / RES);
      }
      letraAtual.fonteId = salvaEsc;
      escalaM = lerMascara(cEsc, cols, rows);
      if (item.modelo === 'tematica' || item.modelo === 'formas') {
        desenharTema(ctx, item.tema || 'dinossauro', 17, 27, 10.5);
        /* respiro (v11): nome termina ≥6 mm antes da 1ª forma vazada */
        fonteMm = textoNaCaixa(ctx, nome,
          { x: 33, y: 17, w: Math.max(20, item.W - 60 - 5.5 - 6 - 33), h: 18 });
      } else if (item.modelo === 'janela-leitura' || item.id === 'regua-janela') {
        desenharTema(ctx, item.tema || 'dinossauro', 17, 29.5, 8.5);
        var textoJanela = nome + (turma ? ' · ' + turma : '') +
          (item.escola ? ' · ' + item.escola : '');
        fonteMm = textoNaCaixa(ctx, textoJanela, { x: 30, y: 24, w: item.W - 38, h: 12.5 });
      } else if (embaixo) {
        fonteMm = textoNaCaixa(ctx, nome, { x: 8, y: 6.5, w: item.W - 16, h: 9 });
      } else if (item.figura) {
        var posFig = item.figura.posicao;
        var cxFig = posFig === 'esquerda' ? 28 : posFig === 'centro' ? item.W / 2 : item.W - 14;
        fonteMm = textoNaCaixa(ctx, nome, posFig === 'esquerda'
          ? { x: 48, y: 15, w: item.W - 56, h: 12 }
          : posFig === 'centro' ? { x: 8, y: 15, w: 62, h: 12 }
          : { x: 8, y: 15, w: item.W - 42, h: 12 });
        item.figura = Object.assign({}, item.figura, { posicao: 'centro' });
        figuraEfetivaMm = desenharFigura(ctx, item, cxFig, 21.5, 24, 15);
      } else if (item.modelo === 'desenho-estrela' || item.modelo === 'desenho-coracao') {
        fonteMm = textoNaCaixa(ctx, nome, { x: 8, y: 15, w: item.W - 42, h: 12 });
        if (item.modelo === 'desenho-estrela') desenharEstrela(ctx, item.W - 14, 21.5, 6.2);
        else desenharCoracao(ctx, item.W - 14, 21.5, 6.4);
      } else {
        var textoClassica = nome + (turma ? ' · ' + turma : '') +
          (item.escola ? ' · ' + item.escola : '');
        fonteMm = textoNaCaixa(ctx, textoClassica,
          { x: xEscala + 3, y: 15, w: item.W - xEscala - 11, h: 12 });
      }
    } else if (item.id === 'marcador-livro') {
      fonteMm = textoNaCaixa(ctx, nome,
        { x: 17, y: 6, w: item.W - 22 - (item.figura ? 27 : 0), h: item.H - 12 });
      if (item.figura) figuraEfetivaMm = desenharFigura(ctx, item, item.W - 15, item.H / 2, 24, 27);
    } else if (item.id === 'marcadores-materias') {
      /* matéria em MAIÚSCULAS; nome longo em 2 linhas com fonte maior
         (v11: Educação Física / Ensino Religioso legíveis no celular).
         O U é vazado na base (ver mascaraBase), não relevo. */
      var mats = item.materias && item.materias.length ? item.materias : ['Português'];
      mats.forEach(function (mat, idx) {
        var pos = posCartaoMateria(idx);
        var textoMat = mat.toUpperCase();
        var palavras = textoMat.split(/\s+/).filter(Boolean);
        if (palavras.length >= 2 && textoMat.length > 9) {
          var corteM = Math.ceil(palavras.length / 2);
          fonteMm = textoNaCaixa(ctx, palavras.slice(0, corteM).join(' '),
            { x: pos.x + 1.5, y: pos.y + 2, w: 33, h: 8.5 });
          textoNaCaixa(ctx, palavras.slice(corteM).join(' '),
            { x: pos.x + 1.5, y: pos.y + 11, w: 33, h: 8.5 });
        } else {
          fonteMm = textoNaCaixa(ctx, textoMat,
            { x: pos.x + 1.5, y: pos.y + 4, w: 33, h: 11 });
        }
      });
    } else if (item.id === 'clipes-tematicos') {
      /* detalhes na cor das letras sobre cada silhueta */
      for (var ci2 = 0; ci2 < 4; ci2++) {
        var cx1 = 1 + (ci2 % 2) * 24 + 11, cy1 = 1 + Math.floor(ci2 / 2) * 56 + 12;
        if (ci2 === 0) { /* carro: janelas + miolo das rodas */
          retArredondado(ctx, (cx1 - 5.2) / RES, (cy1 - 5.6) / RES, 4.4 / RES, 4.6 / RES, 1.2 / RES); ctx.fill();
          retArredondado(ctx, (cx1 + 0.8) / RES, (cy1 - 5.6) / RES, 4.4 / RES, 4.6 / RES, 1.2 / RES); ctx.fill();
          elipse(ctx, cx1 - 5.8, cy1 + 5.8, 1.5, 1.5);
          elipse(ctx, cx1 + 5.8, cy1 + 5.8, 1.5, 1.5);
        } else if (ci2 === 1) { /* bola: branca com gomos azuis (furos na camada) */
          elipse(ctx, cx1, cy1, 9.6, 9.6);
          ctx.globalCompositeOperation = 'destination-out';
          ctx.beginPath();
          for (var pv = 0; pv < 5; pv++) {
            var pa = -Math.PI / 2 + pv * 2 * Math.PI / 5;
            var pxv = (cx1 + 3.6 * Math.cos(pa)) / RES, pyv = (cy1 + 3.6 * Math.sin(pa)) / RES;
            if (pv === 0) ctx.moveTo(pxv, pyv); else ctx.lineTo(pxv, pyv);
          }
          ctx.closePath(); ctx.fill();
          for (var gv = 0; gv < 5; gv++) {
            var ga = -Math.PI / 2 + (gv + 0.5) * 2 * Math.PI / 5;
            elipse(ctx, cx1 + 8.2 * Math.cos(ga), cy1 + 8.2 * Math.sin(ga), 2.4, 2.4);
          }
          ctx.globalCompositeOperation = 'source-over';
        } else if (ci2 === 2) { /* dinossauro: barriga clara */
          elipse(ctx, cx1 - 0.8, cy1 + 3.4, 4.6, 2.6);
        } else { /* foguete: janela + faixa */
          elipse(ctx, cx1, cy1 - 1.8, 2.6, 2.6);
          retArredondado(ctx, (cx1 - 3.4) / RES, (cy1 + 4.6) / RES, 6.8 / RES, 1.8 / RES, 0.9 / RES); ctx.fill();
        }
      }
      fonteMm = 0; /* clipe não tem letra: tamanho não se aplica */
    } else if (item.id === 'identificador-vazado') {
      var primeiroId = (nome || 'Ana').trim().split(/\s+/)[0].toUpperCase();
      /* mesma caixa da base: letra não tampa o furo do lápis */
      var geoIdL = geoIdentificador(item);
      fonteMm = textoNaCaixa(ctx, primeiroId, { x: geoIdL.textoX, y: 5, w: item.W - geoIdL.textoX - 8, h: 20 });
    } else { /* plaquinha-estojo: nome em duas linhas p/ letra grossa */
      var partes = nome.trim().split(/\s+/);
      var largNomeE = item.W - 10 - (item.figura ? 25 : 0);
      if (partes.length >= 2 && nome.length > 14) {
        var corte = Math.ceil(partes.length / 2);
        fonteMm = textoNaCaixa(ctx, partes.slice(0, corte).join(' '), { x: 5, y: 2.5, w: largNomeE, h: 9.5 });
        textoNaCaixa(ctx, partes.slice(corte).join(' '), { x: 5, y: 14, w: largNomeE, h: 9.5 });
      } else {
        fonteMm = textoNaCaixa(ctx, nome, { x: 5, y: 4, w: largNomeE, h: item.H - 8 });
      }
      if (item.figura) figuraEfetivaMm = desenharFigura(ctx, item, item.W - 14, item.H / 2, 22, 21);
    }
    return { mascara: lerMascara(c, cols, rows), fonteMm: fonteMm, figuraEfetivaMm: figuraEfetivaMm, escalaM: escalaM };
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

  function desenharCoracao(ctx, cxMm, cyMm, rMm) {
    var r = rMm / RES, cx = cxMm / RES, cy = cyMm / RES;
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.95);
    ctx.bezierCurveTo(cx - r * 1.5, cy + r * 0.05, cx - r * 0.95, cy - r * 1.05, cx, cy - r * 0.38);
    ctx.bezierCurveTo(cx + r * 0.95, cy - r * 1.05, cx + r * 1.5, cy + r * 0.05, cx, cy + r * 0.95);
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

  /* ---------- ponteira de lápis/caneta (tubo com nome) ----------
     Capa/tubo que encaixa na extremidade: tipo traseira (identificação
     no fundo do lápis) ou protetora da ponta. Corpo na cor base, nome
     em letras separadas na cor das letras p/ colar na face plana
     achatada do corpo (letra em superfície curva não cola bem).
     Impressão: tubo em pé, extremo fechado apoiado na mesa (Z=0) e
     abertura p/ cima — paredes verticais, sem suporte; ao usar, vira
     de cabeça p/ baixo. Cavidade acompanha o polígono do formato com
     folga de +0,3 mm no total; universal tem lâminas internas e
     fendas longitudinais flexíveis. Parede ≥1,8 mm, comprimento
     38 mm. PETG recomendado p/ encaixe flexível; retenção só com
     teste físico no material do aluno. */
  function parametrosPonteira(item) {
    var universal = item.formato === 'universal-p' ? 'p'
      : item.formato === 'universal-g' ? 'g' : null;
    var lados = item.formato === 'triangular' ? 3
      : item.formato === 'pentagonal' ? 5
      : item.formato === 'hexagonal' ? 6 : 0;
    var medida = item.medidaMm || 7.2;
    /* apótema da cavidade (centro à face); triangular: medida = altura */
    var apotema = universal ? (universal === 'p' ? 5.4 : 7.2)
      : lados === 3 ? (medida + 0.3) / 3 : (medida + 0.3) / 2;
    var parede = 1.8;
    var apotemaFora = apotema + parede;
    var rForaMax = lados ? apotemaFora / Math.cos(Math.PI / lados) : apotemaFora;
    var yFace = apotemaFora + 1.4; /* face plana saliente p/ o nome */
    var meiaFace = Math.max(6.5, Math.min(10, rForaMax * 1.15));
    var larguraExt = Math.max(2 * rForaMax, 2 * meiaFace);
    var profundidadeExt = rForaMax + yFace;
    var tipo = item.tipo === 'protetora' ? 'protetora' : 'traseira';
    return {
      universal: universal, lados: lados, medida: medida,
      apotema: apotema, parede: parede, apotemaFora: apotemaFora,
      rForaMax: rForaMax, yFace: yFace, meiaFace: meiaFace,
      larguraExt: larguraExt, profundidadeExt: profundidadeExt,
      comprimento: 38, tipo: tipo,
      profCavidade: tipo === 'protetora' ? 35.5 : 30,
      finR: universal === 'p' ? 3.35 : universal === 'g' ? 4.9 : 0
    };
  }

  function raioPoligono(apotema, lados, theta) {
    if (!lados) return apotema;
    var setor = 2 * Math.PI / lados;
    var a = ((theta + setor / 2) % setor + setor) % setor - setor / 2;
    return apotema / Math.cos(a);
  }
  function suave(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  function raioForaPonteira(par, theta, z) {
    var base = raioPoligono(par.apotemaFora, par.lados, theta);
    /* extremo fechado arredondado (apoio na mesa ao imprimir) */
    var perfil = z <= 0 ? 0.82 : z < 0.8 ? 0.82 + 0.10 * (z / 0.8)
      : z < 1.6 ? 0.92 + 0.06 * ((z - 0.8) / 0.8)
      : z < 2.6 ? 0.98 + 0.02 * ((z - 1.6) / 1.0) : 1;
    var r = base * perfil;
    /* face plana: plaquinha integrada, entra/sai suave nas pontas */
    var cos = Math.cos(theta), sin = Math.sin(theta);
    if (cos > 0.12) {
      var saida = par.yFace / cos;
      if (Math.abs(sin) > 0.01) saida = Math.min(saida, par.meiaFace / Math.abs(sin));
      var taper = suave((z - 3) / 2) * (1 - suave((z - 34) / 2));
      if (saida > r) r = r + taper * (saida - r);
    }
    return r;
  }

  function raioDentroPonteira(par, theta, z) {
    var r = raioPoligono(par.apotema, par.lados, theta);
    if (par.universal) {
      /* 3 lâminas longitudinais flexíveis abraçam o corpo */
      var zTeto = par.comprimento - par.profCavidade;
      var forca = suave((z - zTeto) / 3) * (1 - suave((z - 35) / 2.5));
      [120, 180, 240].forEach(function (grau) {
        var d = Math.abs(((theta * 180 / Math.PI - grau + 540) % 360) - 180);
        if (d < 17) {
          var alvo = par.finR + (r - par.finR) * (1 - Math.cos(d / 17 * Math.PI / 2));
          r = Math.min(r, r + forca * (alvo - r));
        }
      });
    }
    return r;
  }

  var cachePonteira = {};
  function malhaPonteira(item) {
    var par = parametrosPonteira(item);
    var chave = JSON.stringify([item.formato, item.medidaMm, par.tipo]);
    if (cachePonteira[chave]) return cachePonteira[chave];
    var tris = [];
    var PASSOS = 360;
    var zTeto = par.comprimento - par.profCavidade;
    var fendas = par.universal ? [90, 270] : [];
    var meiaFenda = 6; /* graus: fenda de ~1,4 mm de largura */
    function emFenda(grau) {
      return fendas.some(function (c) {
        var d = 180 - Math.abs(((grau - c + 540) % 360) - 180);
        return d < meiaFenda;
      });
    }
    function ponto(theta, r, z) {
      return [r * Math.sin(theta), r * Math.cos(theta), z];
    }
    function tri(a, b, c) { tris.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
    function quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); }

    /* faixa lateral entre dois z; fora=true normal p/ fora */
    function faixa(z0, z1, fora, pularFenda) {
      for (var i = 0; i < PASSOS; i++) {
        var g0 = i * 360 / PASSOS, g1 = (i + 1) * 360 / PASSOS;
        if (pularFenda && emFenda((g0 + g1) / 2)) continue;
        var t0 = g0 * Math.PI / 180, t1 = g1 * Math.PI / 180;
        var rFn = fora ? raioForaPonteira : raioDentroPonteira;
        var a = ponto(t0, rFn(par, t0, z0), z0);
        var b = ponto(t1, rFn(par, t1, z0), z0);
        var c = ponto(t1, rFn(par, t1, z1), z1);
        var d = ponto(t0, rFn(par, t0, z1), z1);
        if (fora) quad(a, d, c, b); else quad(a, b, c, d);
      }
    }
    /* anel plano em z (boca/ombro da fenda), normal +Z */
    function anel(z, soFenda) {
      for (var i = 0; i < PASSOS; i++) {
        var g0 = i * 360 / PASSOS, g1 = (i + 1) * 360 / PASSOS;
        if (emFenda((g0 + g1) / 2) !== !!soFenda) continue;
        var t0 = g0 * Math.PI / 180, t1 = g1 * Math.PI / 180;
        quad(ponto(t0, raioForaPonteira(par, t0, z), z),
             ponto(t0, raioDentroPonteira(par, t0, z), z),
             ponto(t1, raioDentroPonteira(par, t1, z), z),
             ponto(t1, raioForaPonteira(par, t1, z), z));
      }
    }
    /* leque até o centro; paraBaixo: normal -Z (fundo), senão +Z (teto) */
    function leque(z, raioFn, paraBaixo, zCentro) {
      var centro = [0, 0, zCentro == null ? z : zCentro];
      for (var i = 0; i < PASSOS; i++) {
        var t0 = i * 2 * Math.PI / PASSOS, t1 = (i + 1) * 2 * Math.PI / PASSOS;
        var a = ponto(t0, raioFn(par, t0, z), z);
        var b = ponto(t1, raioFn(par, t1, z), z);
        if (paraBaixo) tri(centro, a, b); else tri(centro, b, a);
      }
    }

    var zFora = [0, 0.8, 1.6, 2.6, 3, 5, 16, 34, 35, 36, 38];
    for (var zi = 0; zi < zFora.length - 1; zi++)
      faixa(zFora[zi], zFora[zi + 1], true, zFora[zi] >= 16);
    leque(0, raioForaPonteira, true);
    var zDentro = [zTeto, zTeto + 3, 16, 34, 35, 36, 38].filter(function (z, i, arr) {
      return z > zTeto - 0.01 && z <= 38 && arr.indexOf(z) === i;
    }).sort(function (a, b) { return a - b; });
    if (zDentro[0] !== zTeto) zDentro.unshift(zTeto);
    for (var zj = 0; zj < zDentro.length - 1; zj++)
      faixa(zDentro[zj], zDentro[zj + 1], false, zDentro[zj] >= 16);
    /* teto da cavidade: protetora tem rebaixo cônico p/ a ponta */
    leque(zTeto, raioDentroPonteira, false,
      par.tipo === 'protetora' ? zTeto - 1.6 : zTeto);
    anel(38, false); /* boca */
    if (fendas.length) {
      anel(16, true); /* ombro no fundo das fendas */
      fendas.forEach(function (centroGrau) {
        [-meiaFenda, meiaFenda].forEach(function (lado) {
          var t = (centroGrau + lado) * Math.PI / 180;
          /* segmentada nos mesmos z das faixas interna/externa:
             parede inteira criaria junção em T e malha aberta */
          var zs = [16, 34, 35, 36, 38];
          for (var zi2 = 0; zi2 < zs.length - 1; zi2++) {
            var a = ponto(t, raioDentroPonteira(par, t, zs[zi2]), zs[zi2]);
            var b = ponto(t, raioForaPonteira(par, t, zs[zi2]), zs[zi2]);
            var c = ponto(t, raioForaPonteira(par, t, zs[zi2 + 1]), zs[zi2 + 1]);
            var d = ponto(t, raioDentroPonteira(par, t, zs[zi2 + 1]), zs[zi2 + 1]);
            if (lado < 0) quad(a, b, c, d); else quad(a, d, c, b);
          }
        });
      });
    }
    var volume = 0;
    for (var k = 0; k < tris.length; k += 9) {
      var ax = tris[k], ay = tris[k + 1], az = tris[k + 2];
      var bx = tris[k + 3], by = tris[k + 4], bz = tris[k + 5];
      var cx2 = tris[k + 6], cy2 = tris[k + 7], cz2 = tris[k + 8];
      volume += (ax * (by * cz2 - bz * cy2) - ay * (bx * cz2 - bz * cx2) +
                 az * (bx * cy2 - by * cx2)) / 6;
    }
    var resultado = { tris: tris, volumeMm3: Math.abs(volume), par: par };
    cachePonteira[chave] = resultado;
    return resultado;
  }

  /* Topo decorativo plano (estrela/coração/foguete ou figura SVG) na
     cor das letras: peça chata separada p/ colar no extremo fechado,
     no mesmo plano da face do nome. Máscara 20×20 mm. */
  function mascaraTopo(item) {
    var cols = Math.round(20 / RES), rows = Math.round(20 / RES);
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    if (item.figura) {
      var itemTopo = Object.assign({}, item, { W: 20 });
      desenharFigura(ctx, itemTopo, 10, 10, 18, 18);
    } else if (item.modelo === 'topo-estrela') {
      desenharEstrela(ctx, 10, 10, 8.6);
    } else if (item.modelo === 'topo-coracao') {
      desenharCoracao(ctx, 10, 10.4, 7.6);
    } else if (item.modelo === 'topo-foguete') {
      /* foguete apontando p/ cima (canvas: y p/ baixo) */
      ctx.beginPath();
      ctx.moveTo(10 / RES, 1.2 / RES);
      ctx.bezierCurveTo(14.6 / RES, 5 / RES, 15.2 / RES, 10 / RES, 14.4 / RES, 14.6 / RES);
      ctx.lineTo(17.6 / RES, 18.6 / RES);
      ctx.lineTo(13.4 / RES, 17.4 / RES);
      ctx.lineTo(13.2 / RES, 19 / RES);
      ctx.lineTo(6.8 / RES, 19 / RES);
      ctx.lineTo(6.6 / RES, 17.4 / RES);
      ctx.lineTo(2.4 / RES, 18.6 / RES);
      ctx.lineTo(5.6 / RES, 14.6 / RES);
      ctx.bezierCurveTo(4.8 / RES, 10 / RES, 5.4 / RES, 5 / RES, 10 / RES, 1.2 / RES);
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); /* janelinha vazada */
      ctx.arc(10 / RES, 9.4 / RES, 2.3 / RES, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else {
      return null;
    }
    var m = lerMascara(c, cols, rows);
    limparMascara(m, cols, rows);
    return { mascara: m, cols: cols, rows: rows };
  }

  function gerarPonteira(item, nome) {
    var par = parametrosPonteira(item);
    var cols = Math.round(item.W / RES), rows = Math.round(item.H / RES);
    /* vista de frente (face do nome) p/ prévia/grade */
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    retArredondado(ctx, 0, 0, cols, rows, 5 / RES);
    ctx.fill();
    var baseM = lerMascara(c, cols, rows);
    var let_ = mascaraLetras(item, nome, '');
    var letrasM = let_.mascara;
    for (var k = 0; k < cols * rows; k++) if (!baseM[k]) letrasM[k] = 0;
    limparMascara(letrasM, cols, rows);
    var celLetras = 0;
    for (var k2 = 0; k2 < cols * rows; k2++) if (letrasM[k2]) celLetras++;

    var corpo = malhaPonteira(item);
    var topo = mascaraTopo(item);
    var volumeTopo = 0;
    if (topo) {
      var celTopo = 0;
      for (var k3 = 0; k3 < topo.cols * topo.rows; k3++) if (topo.mascara[k3]) celTopo++;
      volumeTopo = celTopo * RES * RES * 2.4;
    }
    var volumeMm3 = corpo.volumeMm3 + celLetras * RES * RES * item.letra + volumeTopo;
    /* v11: tubo DEITADO na mesa, face plana do nome p/ cima — peça
       única conectada e reconhecível de frente (antes: tubo em pé =
       hexágono solto + plaquinha separada). Apoio na face oposta
       (tira plana do polígono), nome em relevo sobre a face plana,
       boca do tubo visível numa ponta. Imprime assim, sem suporte:
       teto interno da cavidade é ponte curta (~7,5 mm no hexagonal).
       Original: x=largura, y=profundidade (face em +yFace), z=comprimento.
       Mesa: X=comprimento, Y=largura, Z=profundidade. */
    var zFace = par.yFace + par.apotemaFora; /* topo da face plana */
    var trisTubo = transformarTris(corpo.tris, function (x, y, z) {
      return [z, x + par.larguraExt / 2, y + par.apotemaFora];
    });
    var resultadoP = {
      item: item, cols: cols, rows: rows, baseM: baseM, letrasM: letrasM,
      fonteMm: let_.fonteMm, volumeMm3: volumeMm3,
      traco: estimarTraco(letrasM, cols, rows),
      figuraEfetivaMm: topo && item.figura ? 18 : 0,
      par: par,
      partes: null, /* preenchido abaixo, após trisLetras */
      trisBase: function () { return trisTubo; },
      trisLetras: function () {
        /* nome em relevo fundido na face plana do tubo (não é peça
           separada p/ colar); topo decorativo, se houver, fundido
           sobre o extremo fechado, sobrepondo o tubo. */
        var h = new Float64Array(cols * rows);
        for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++)
          if (letrasM[j * cols + i]) h[j * cols + i] = item.letra;
        var tris = transformarTris(malha(h, cols, rows), function (x, y, z) {
          return [2.5 + x * 29 / item.W,
            par.larguraExt / 2 + (y - item.H / 2) * Math.min(1, 12 / item.H),
            zFace - 0.2 + z];
        });
        /* v12: sem faixa branca na boca — lia como barra solta na
           borda e o nome encostava nela (revisão v11). Nome termina
           ~8 mm antes da boca. */
        if (topo) {
          var ht = new Float64Array(topo.cols * topo.rows);
          for (var j2 = 0; j2 < topo.rows; j2++) for (var i2 = 0; i2 < topo.cols; i2++)
            if (topo.mascara[j2 * topo.cols + i2]) ht[j2 * topo.cols + i2] = 2.4;
          var trisTopo = transformarTris(malha(ht, topo.cols, topo.rows),
            function (x, y, z) {
              return [-4 + x * 0.8, par.larguraExt / 2 + (y - 10) * 0.8,
                zFace - 0.6 + z];
            });
          tris = tris.concat(trisTopo);
        }
        return tris;
      },
      stlBase: function () { return stlBinario(this.trisBase()); },
      stlLetras: function () { return stlBinario(this.trisLetras()); }
    };
    resultadoP.partes = [
      { nome: 'tubo deitado', cor: 'base', extruder: 1, aoLado: false, dz: 0,
        tris: function () { return resultadoP.trisBase(); } },
      { nome: 'nome em relevo na face', cor: 'letras', extruder: 2, aoLado: false, dz: 0,
        tris: function () { return resultadoP.trisLetras(); } }
    ];
    return resultadoP;
  }

  /* Ponteira nome no topo / temática (referências 2965122, 3344456,
     3907835 medidas: placa 26–47 mm, outline 2,5–3,4, base ~1–2,
     letra 1–2,5, túnel atrás). Nossa versão: placa vertical em XZ
     (imprime em pé apoiada na base da placa + boca do tubo), letras
     em relevo na frente, tubo de encaixe atrás seguindo formato/
     medida do lápis. Temática: tema em relevo + placa oval com nome. */
  function gerarTopper(item, nome) {
    /* Ponteira em T plana (jeito do kit completo): nome com contorno
       seguindo as letras em cima, haste embaixo com furo vertical
       grosso (8 mm de profundidade de encaixe). Imprime deitada,
       2 cores, nome legível de cima. Temática: placa oval + haste. */
    var tematica = item.tipo === 'tematica';
    var texto = nomeCurto(nome);
    var fonteId = item.fonteId || 'forte';
    var W, H = 38, baseM, letrasM, cols, rows, fonteMm;
    if (tematica) {
      W = 62;
      cols = Math.round(W / RES); rows = Math.round(H / RES);
      var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
      ctx.fillStyle = '#000';
      elipse(ctx, W / 2, 13, W / 2 - 1, 12);
      baseM = lerMascara(c, cols, rows);
      var c2 = novoCanvas(cols, rows), ctx2 = c2.getContext('2d');
      ctx2.fillStyle = '#000';
      desenharTema(ctx2, item.tema || 'dinossauro', 15, 13, 9);
      var salva = letraAtual.fonteId; letraAtual.fonteId = fonteId;
      fonteMm = textoNaCaixa(ctx2, texto, { x: 26, y: 6, w: 32, h: 14 });
      letraAtual.fonteId = salva;
      letrasM = lerMascara(c2, cols, rows);
    } else {
      var alturaLetra = 14;
      var largTexto = larguraTextoMm(texto, alturaLetra, fonteId);
      W = Math.ceil(Math.min(76, Math.max(46, largTexto + 16)));
      var tm = mascaraDeTexto(texto, W, H, fonteId,
        { x: 8, y: 4, w: W - 16, h: alturaLetra });
      cols = tm.cols; rows = tm.rows; letrasM = tm.mascara; fonteMm = tm.fonteMm;
      /* placa sólida arredondada atrás do nome (v11, jeito da
         referência): T reconhecível, sem contorno fino se soltando
         da haste. Canvas y 2..21 = topo da peça. */
      var cPlaca = novoCanvas(cols, rows), ctxPlaca = cPlaca.getContext('2d');
      ctxPlaca.fillStyle = '#000';
      retArredondado(ctxPlaca, 1 / RES, 2 / RES, (W - 2) / RES, 19 / RES, 7 / RES);
      ctxPlaca.fill();
      baseM = lerMascara(cPlaca, cols, rows);
    }
    /* haste do T: bloco central largo abaixo da placa, sobrepondo a
       placa em 6 mm (peça única conectada, sem fragmento solto).
       Furo vertical no centro da haste. Máscara j=0 é a base. */
    var hasteM = new Uint8Array(cols * rows);
    var hx0 = Math.round((W / 2 - 11) / RES), hx1 = Math.round((W / 2 + 11) / RES);
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var yMm = j * RES;
      if (i >= hx0 && i < hx1 && yMm < 23) hasteM[j * cols + i] = 1;
    }
    var raioFuro = ((item.medidaMm || 7.2) + 0.3) / 2;
    for (var j2 = 0; j2 < rows; j2++) for (var i2 = 0; i2 < cols; i2++) {
      var dx = i2 * RES + RES / 2 - W / 2, dy = j2 * RES + RES / 2 - 9;
      if (dx * dx + dy * dy < raioFuro * raioFuro) {
        hasteM[j2 * cols + i2] = 0; baseM[j2 * cols + i2] = 0;
      }
      if (hasteM[j2 * cols + i2]) baseM[j2 * cols + i2] = 1;
    }
    limparMascara(baseM, cols, rows);
    for (var k = 0; k < cols * rows; k++) if (!baseM[k]) letrasM[k] = 0;
    limparMascara(letrasM, cols, rows);
    var hBase = new Float64Array(cols * rows), hLetras = new Float64Array(cols * rows);
    for (var k2 = 0; k2 < cols * rows; k2++) {
      if (baseM[k2]) hBase[k2] = hasteM[k2] ? 8 : 3;
      if (letrasM[k2]) hLetras[k2] = 1.2;
    }
    var trisBase = malha(hBase, cols, rows);
    var trisLetras = malha(hLetras, cols, rows);
    var volumeMm3 = volumeTris(trisBase) + volumeTris(trisLetras);
    return {
      item: item, cols: cols, rows: rows, baseM: baseM, letrasM: letrasM,
      fonteMm: fonteMm, volumeMm3: volumeMm3,
      traco: estimarTraco(letrasM, cols, rows), topper: true,
      partes: [
        { nome: 'nome com contorno + haste', cor: 'base', extruder: 1, dz: 0,
          tris: function () { return trisBase; } },
        { nome: tematica ? 'tema + nome' : 'nome', cor: 'letras', extruder: 2, dz: 3,
          tris: function () { return trisLetras; } }
      ],
      trisBase: function () { return trisBase; },
      trisLetras: function () { return trisLetras; },
      stlBase: function () { return stlBinario(trisBase); },
      stlLetras: function () { return stlBinario(trisLetras); }
    };
  }

  /* Chaveiro cursivo com coração (ref. 2700113: 43×22×4, texto 16,
     argola integrada) e anime em camadas (ref. 3519698: 26×19×6,
     outline 2, camadas 1,4–2, furo argola 5). Nossos: contorno
     seguindo a silhueta, olhal reforçado fundido ao contorno. */
  function gerarChaveiroEspecial(item, nome) {
    var anime = item.modelo === 'anime-camadas';
    var texto = nomeCurto(nome);
    var fonteId = anime ? 'forte' : 'cursiva';
    var alturaLetra = anime ? 16 : 17;
    var largTexto = larguraTextoMm(texto, alturaLetra, fonteId);
    var W = Math.ceil(Math.min(84, Math.max(46, largTexto + (anime ? 22 : 30))));
    var H = anime ? 32 : 30;
    var cols = Math.round(W / RES), rows = Math.round(H / RES);
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    var salva = letraAtual.fonteId; letraAtual.fonteId = fonteId;
    var fonteMm = textoNaCaixa(ctx, texto,
      { x: 14, y: (H - alturaLetra) / 2, w: W - (anime ? 18 : 26), h: alturaLetra });
    letraAtual.fonteId = salva;
    if (!anime) desenharCoracao(ctx, W - 8, H / 2, 5.2);
    var letrasM = lerMascara(c, cols, rows);
    limparMascara(letrasM, cols, rows);
    var sombraM = anime ? dilatarMascara(letrasM, cols, rows, 1.6) : null;
    var baseM = dilatarMascara(anime ? sombraM : letrasM, cols, rows, anime ? 2.0 : 2.6);
    /* olhal à esquerda fundido ao contorno, furo 5 mm (anime) / 4,5 */
    var cOlhal = novoCanvas(cols, rows), ctxO = cOlhal.getContext('2d');
    ctxO.fillStyle = '#000';
    ctxO.beginPath(); ctxO.arc(7 / RES, (H / 2) / RES, 6.5 / RES, 0, Math.PI * 2); ctxO.fill();
    var olhalM = lerMascara(cOlhal, cols, rows);
    for (var k = 0; k < cols * rows; k++) if (olhalM[k]) baseM[k] = 1;
    limparMascara(baseM, cols, rows);
    var raioFuro = (anime ? 2.5 : 2.25);
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var dx = i * RES + RES / 2 - 7, dy = j * RES + RES / 2 - H / 2;
      if (dx * dx + dy * dy < raioFuro * raioFuro) {
        baseM[j * cols + i] = 0;
        if (sombraM) sombraM[j * cols + i] = 0;
        letrasM[j * cols + i] = 0;
      }
    }
    function camada(mascara, altura) {
      var h = new Float64Array(cols * rows);
      for (var k2 = 0; k2 < cols * rows; k2++) if (mascara[k2]) h[k2] = altura;
      return malha(h, cols, rows);
    }
    var trisBase = camada(baseM, 2.2);
    var trisSombra = anime ? transformarTris(camada(sombraM, 1.4),
      function (x, y, z) { return [x, y, z + 2.2]; }) : null;
    var trisLetras = transformarTris(camada(letrasM, 1.4),
      function (x, y, z) { return [x, y, z + (anime ? 3.6 : 2.2)]; });
    var partes = [
      { nome: 'contorno', cor: 'base', extruder: 1, tris: function () { return trisBase; } }
    ];
    if (anime) partes.push({ nome: 'sombra', cor: 'sombra', extruder: 3,
      tris: function () { return trisSombra; } });
    partes.push({ nome: 'nome', cor: 'letras', extruder: 2,
      tris: function () { return trisLetras; } });
    var volumeMm3 = partes.reduce(function (s, p) { return s + volumeTris(p.tris()); }, 0);
    return {
      item: item, cols: cols, rows: rows, baseM: baseM, letrasM: letrasM,
      fonteMm: fonteMm, volumeMm3: volumeMm3,
      traco: estimarTraco(letrasM, cols, rows), partes: partes,
      trisBase: function () { return trisBase; },
      trisLetras: function () { return trisLetras; },
      trisSombra: trisSombra ? function () { return trisSombra; } : null,
      stlBase: function () { return stlBinario(trisBase); },
      stlLetras: function () { return stlBinario(trisLetras); }
    };
  }

  /* Gera base + letras de um item p/ um aluno. */

  /* ---------- estojo com divisórias (v13) ----------
     Mesa própria 184×242 (não cabe na mesa completa 256 com o resto):
     aro de encaixe + tampa com nome/tema em relevo 2 cores + caixa
     178×74×28 com 3 compartimentos, empilhados na mesma mesa.
     Tudo parede vertical/tampa plana: imprime SEM suporte. O aro
     cola embaixo da tampa e encaixa por fora da caixa (folga de
     0,3 mm/lado no projeto; encaixe real só com teste físico).
     Grade de 0,5 mm (peça grande, letra grande) p/ gerar rápido. */
  function dentroRetArred(x, y, rx, ry, rw, rh, r) {
    var cx = Math.max(rx + r, Math.min(x, rx + rw - r));
    var cy = Math.max(ry + r, Math.min(y, ry + rh - r));
    var dx = x - cx, dy = y - cy;
    return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh &&
      dx * dx + dy * dy <= r * r;
  }
  function gerarEstojo(item, nome, turma) {
    var resAntigo = RES;
    RES = 0.5;
    letraAtual = { fonteId: fonteValida(item.fonteId).id,
      tamanhoPct: item.tamanhoPct || 100 };
    var cols = Math.round(item.W / RES), rows = Math.round(item.H / RES);
    /* layout mm, origem no canto inferior esquerdo da mesa do estojo */
    var aro = { x: 0.7, y: 1, w: 182.6, h: 78.6 };
    var tampa = { x: 0.7, y: 83.6, w: 182.6, h: 78.6 };
    var caixa = { x: 3, y: 166.2, w: 178, h: 74 };
    var hBase = new Float64Array(cols * rows);
    var volumeSolido = 0;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var x = (i + 0.5) * RES, y = (j + 0.5) * RES, h = 0;
      if (dentroRetArred(x, y, aro.x, aro.y, aro.w, aro.h, 9) &&
          !dentroRetArred(x, y, 2.7, 3, 178.6, 74.6, 7)) h = 8;
      if (dentroRetArred(x, y, tampa.x, tampa.y, tampa.w, tampa.h, 9)) h = 2.6;
      if (dentroRetArred(x, y, caixa.x, caixa.y, caixa.w, caixa.h, 8)) {
        var dentro = dentroRetArred(x, y, caixa.x + 2.2, caixa.y + 2.2,
          caixa.w - 4.4, caixa.h - 4.4, 6);
        h = dentro ? 2 : 28;
        if (dentro && y >= caixa.y + 47 && y <= caixa.y + 49.2) h = 24;
        if (dentro && x >= caixa.x + 124 && x <= caixa.x + 126.2 &&
            y >= caixa.y + 49.2) h = 24;
      }
      hBase[j * cols + i] = h;
      volumeSolido += h * RES * RES;
    }
    /* nome inteiro + tema em relevo na tampa (canvas y p/ baixo) */
    var c = novoCanvas(cols, rows), ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    var tampaTopoCanvas = item.H - (tampa.y + tampa.h);
    desenharTema(ctx, item.tema || 'dinossauro', 30, tampaTopoCanvas + 39.3, 16);
    var fonteMm = textoNaCaixa(ctx, nome, turma
      ? { x: 52, y: tampaTopoCanvas + 14, w: 124, h: 30 }
      : { x: 52, y: tampaTopoCanvas + 22, w: 124, h: 34 });
    if (turma) textoNaCaixa(ctx, turma,
      { x: 52, y: tampaTopoCanvas + 47, w: 124, h: 14 });
    var letrasM = lerMascara(c, cols, rows);
    limparMascara(letrasM, cols, rows);
    var hLetras = new Float64Array(cols * rows);
    var baseM = new Uint8Array(cols * rows);
    for (var k = 0; k < cols * rows; k++) {
      if (hBase[k] > 0) baseM[k] = 1;
      if (letrasM[k] && hBase[k] === 2.6) hLetras[k] = item.letra;
      else letrasM[k] = 0;
    }
    var traco = estimarTraco(letrasM, cols, rows);
    var resultado = {
      item: item, cols: cols, rows: rows, baseM: baseM, letrasM: letrasM,
      escalaM: null, gravado: false, fonteMm: fonteMm,
      /* volume com preenchimento: solido x 0,55 (estimativa; o
         fatiador manda no peso/tempo reais) */
      volumeMm3: volumeSolido * 0.55, traco: traco,
      trisBase: function () { var r = RES; RES = 0.5; var t2 = malha(hBase, cols, rows); RES = r; return t2; },
      trisLetras: function () { var r = RES; RES = 0.5; var t2 = malha(hLetras, cols, rows); RES = r; return t2; },
      stlBase: function () { return stlBinario(this.trisBase()); },
      stlLetras: function () { return stlBinario(this.trisLetras()); }
    };
    resultado.partes = [
      { nome: 'caixa + tampa + aro', cor: 'base', extruder: 1,
        tris: function () { return resultado.trisBase(); }, dz: 0 },
      { nome: 'nome e tema da tampa', cor: 'letras', extruder: 2,
        tris: function () { return resultado.trisLetras(); }, dz: 2.4 }
    ];
    RES = resAntigo;
    return resultado;
  }

  /* ---------- lista de material (v13) ---------- */
  var LISTA_PADRAO = [
    ['Caderno brochura 96 folhas', 4], ['Caderno de desenho', 1],
    ['Lápis preto HB', 4], ['Borracha branca', 2], ['Apontador com depósito', 1],
    ['Caneta azul', 2], ['Caneta preta', 1], ['Caneta vermelha', 1],
    ['Lápis de cor 24 cores', 1], ['Canetinha hidrocor 12 cores', 1],
    ['Régua 30 cm', 1], ['Tesoura sem ponta', 1], ['Cola bastão', 2],
    ['Cola líquida 90 g', 1], ['Estojo', 1], ['Mochila', 1],
    ['Garrafa de água', 1], ['Lancheira', 1], ['Agenda escolar', 1],
    ['Pasta com elástico', 1]
  ].map(function (par) { return { nome: par[0], qtd: par[1], marcado: true }; });
  function listaPadrao() {
    return LISTA_PADRAO.map(function (i) {
      return { nome: i.nome, qtd: i.qtd, marcado: i.marcado };
    });
  }
  function lerListaMaterial() {
    var caixa = $('listaItens');
    if (!caixa || !caixa.children.length) return listaPadrao();
    var itens = [];
    Array.prototype.forEach.call(caixa.querySelectorAll('.lista-item'),
      function (linha) {
        var nomeEl = linha.querySelector('.lista-nome');
        var qtdEl = linha.querySelector('.lista-qtd');
        var marcEl = linha.querySelector('.lista-marcado');
        var nome = nomeEl ? nomeEl.value.trim() : '';
        if (!nome) return;
        itens.push({ nome: nome,
          qtd: Math.max(1, parseInt(qtdEl ? qtdEl.value : '1', 10) || 1),
          marcado: marcEl ? marcEl.checked : true });
      });
    return itens.length ? itens : listaPadrao();
  }
  function montarListaMaterial(lista) {
    var caixa = $('listaItens');
    if (!caixa) return;
    caixa.innerHTML = '';
    (lista && lista.length ? lista : listaPadrao()).forEach(function (item) {
      var linha = document.createElement('div');
      linha.className = 'lista-item';
      linha.innerHTML =
        '<input type="checkbox" class="lista-marcado" aria-label="Incluir na lista">' +
        '<input type="number" class="lista-qtd" min="1" max="99" aria-label="Quantidade">' +
        '<input type="text" class="lista-nome" aria-label="Item da lista">' +
        '<button type="button" class="lista-remover" aria-label="Remover item">×</button>';
      linha.querySelector('.lista-marcado').checked = item.marcado !== false;
      linha.querySelector('.lista-qtd').value = item.qtd || 1;
      linha.querySelector('.lista-nome').value = item.nome || '';
      linha.querySelector('.lista-remover').addEventListener('click', function () {
        linha.remove(); atualizar();
      });
      caixa.appendChild(linha);
    });
  }
  function textoListaMaterial(t) {
    var marcados = (t.listaMaterial || []).filter(function (i) { return i.marcado; });
    var blocos = t.nomes.map(function (nome) {
      var linhas = ['LISTA DE MATERIAL — Volta às Aulas (NVPrint3d)',
        'Aluno(a): ' + nome + (t.turma ? ' · Turma: ' + t.turma : '') +
        ' · Tema do kit: ' + temaValido(t.tema).nome +
        ' · Cores: base ' + t.corBaseNome + ', letras ' + t.corLetrasNome, ''];
      marcados.forEach(function (i) {
        linhas.push('[ ] ' + i.qtd + 'x ' + i.nome);
      });
      linhas.push('', 'Total: ' + marcados.length + ' itens. Marque com X o que já comprou.');
      return linhas.join('\n');
    });
    return blocos.join('\n\n----------------------------------------\n\n');
  }

  /* O que vem no kit, peça a peça com quantidade (apresentação v13). */
  function pecasDoKit(t) {
    return t.itens.map(function (it) {
      var qtd = 1, detalhe = '';
      if (it.id === 'marcadores-materias') {
        qtd = (it.materias || []).length;
        detalhe = (it.materias || []).join(', ');
      } else if (it.id === 'clipes-tematicos') {
        qtd = 4; detalhe = 'carro, bola, dinossauro e foguete';
      } else if (it.id === 'estojo-divisorias') {
        detalhe = 'caixa 178 × 74 × 28 mm, 3 compartimentos, tampa com nome e tema, mesa própria';
      } else if (it.id === 'tag-mochila' && it.nfc) {
        detalhe = 'com cavidade p/ etiqueta NFC de contato de emergência';
      }
      return { id: it.id, nome: it.nome.split(' — ')[0], qtd: qtd, detalhe: detalhe };
    });
  }
  function totalPecasKit(t) {
    return pecasDoKit(t).reduce(function (s, p) {
      return s + (p.id === 'estojo-divisorias' ? 2 : p.qtd);
    }, 0);
  }

  function gerarItem(item, nome, turma) {
    if (item.id === 'estojo-divisorias') return gerarEstojo(item, nome, turma);
    if (item.ponteira && (item.tipo === 'nome-topo' || item.tipo === 'tematica'))
      return gerarTopper(item, nome);
    if (item.ponteira) return gerarPonteira(item, nome);
    if (item.id === 'chaveiro' && item.modelo && item.modelo !== 'placa')
      return gerarChaveiroEspecial(item, nome);
    var cols = Math.round(item.W / RES), rows = Math.round(item.H / RES);
    var baseM = mascaraBase(item, nome);
    var let_ = mascaraLetras(item, nome, turma);
    var letrasM = let_.mascara;
    var hBase = new Float64Array(cols * rows);
    var hLetras = new Float64Array(cols * rows);
    var celBase = 0, celLetras = 0;
    for (var k = 0; k < cols * rows; k++) if (!baseM[k]) letrasM[k] = 0;
    limparMascara(letrasM, cols, rows);
    for (var k2 = 0; k2 < cols * rows; k2++) if (!baseM[k2]) letrasM[k2] = 0;
    var escalaM = let_.escalaM || null, celEscala = 0;
    /* texto gravado (régua): nome/tema viram sulco na base, sem peça
       na cor das letras; NFC na tag: cavidade Ø26,4×1,2 p/ etiqueta,
       coberta na pausa (instrução no manual/LEIA-ME) */
    var gravado = (item.id === 'regua' || item.id === 'regua-janela') && item.textoRegua === 'gravado';
    var letrasVistaM = letrasM;
    /* escala da régua em RELEVO na cor das letras (v11), junto do nome
       na mesma parte do 3MF — mesmo com texto gravado, a escala fica
       em relevo p/ ler de longe. */
    if (escalaM) {
      var comEscala = new Uint8Array(letrasM);
      for (var ke = 0; ke < cols * rows; ke++)
        if (escalaM[ke] && baseM[ke]) comEscala[ke] = 1;
      limparMascara(comEscala, cols, rows);
      for (var ke2 = 0; ke2 < cols * rows; ke2++)
        if (!baseM[ke2]) comEscala[ke2] = 0;
      letrasVistaM = comEscala;
    }
    for (var k3 = 0; k3 < cols * rows; k3++) {
      if (baseM[k3]) { hBase[k3] = item.base; celBase++; }
      if (gravado && letrasM[k3] && baseM[k3]) {
        hBase[k3] = Math.max(0.8, item.base - 0.8); celEscala++;
      }
      if (escalaM && escalaM[k3] && baseM[k3]) {
        hLetras[k3] = item.letra; celLetras++;
      }
      if (item.nfc && item.id === 'tag-mochila' && baseM[k3]) {
        var nx = (k3 % cols) * RES + RES / 2 - item.W / 2;
        var ny = Math.floor(k3 / cols) * RES + RES / 2 - item.H / 2;
        if (nx * nx + ny * ny < 13.2 * 13.2)
          hBase[k3] = Math.max(0.8, item.base - 1.2);
      }
      if (letrasM[k3] && !gravado && !hLetras[k3]) { hLetras[k3] = item.letra; celLetras++; }
    }
    if (gravado) letrasM = new Uint8Array(cols * rows);
    var volumeMm3 = (celBase * item.base - celEscala * 0.6 +
      celLetras * item.letra) * RES * RES;
    var resultado = {
      item: item, cols: cols, rows: rows, baseM: baseM,
      letrasM: letrasVistaM,
      escalaM: escalaM, gravado: gravado,
      fonteMm: let_.fonteMm, volumeMm3: volumeMm3,
      traco: estimarTraco(letrasVistaM, cols, rows),
      trisBase: function () { return malha(hBase, cols, rows); },
      trisLetras: function () { return malha(hLetras, cols, rows); },
      stlBase: function () { return stlBinario(this.trisBase()); },
      stlLetras: function () { return stlBinario(this.trisLetras()); }
    };
    resultado.partes = [
      { nome: 'base', cor: 'base', extruder: 1,
        tris: function () { return resultado.trisBase(); }, dz: 0 }
    ];
    if (!gravado || escalaM) resultado.partes.push(
      { nome: 'letras', cor: 'letras', extruder: 2,
        tris: function () { return resultado.trisLetras(); }, dz: item.base - 0.2 });
    return resultado;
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

  /* ---------- projeto 3MF: 1 item por mesa, 2 cores (AMS/BMCU) ----------
     Marco, 28/12/2026 23:00: "criar um projeto só com cada item em uma
     mesa" + "pode ser para ams ou bmcu, devo imprimir em 2 cores".
     Formato conferido em projeto real multi-mesa Bambu/Orca: objetos em
     3D/Objects/object_N.model, componentes e build em 3D/3dmodel.model,
     Metadata/model_settings.config com object/extruder e <plate> por
     mesa (plater_name + model_instance), mesas numa grade de 3 colunas
     com passo = mesa × 1,2 (256 → 307,2 mm), linhas p/ Y negativo.
     Itens planos: letras MONTADAS sobre a base (Z = topo da base) —
     no ZIP por cor elas saem em Z=0 p/ mesa separada e, abertas junto
     da base, o nome fica enterrado dentro dela (foi o que o Marco viu).
     Ponteira: tubo em pé + letras/topo deitados ao lado, mesma mesa. */
  function escXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function uuid3mf(n, tag) {
    var h = ('00000000' + n.toString(16)).slice(-8);
    return h + '-' + tag + '-4c4c-8c4c-4e565052494e';
  }
  function limitesTris(tris) {
    var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (var i = 0; i < tris.length; i++) {
      var a = i % 3;
      if (tris[i] < min[a]) min[a] = tris[i];
      if (tris[i] > max[a]) max[a] = tris[i];
    }
    return { min: min, max: max };
  }
  function modeloObjeto3mf(id, tris, pintarAPartirDe) {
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
    for (var t = 0; t < tris.length; t += 9) {
      /* paint_color="8" = filamento 2 (codificacao Bambu/Orca) */
      var pintura = pintarAPartirDe != null && t / 9 >= pintarAPartirDe
        ? ' paint_color="8"' : '';
      faces.push('<triangle v1="' + vid(tris[t], tris[t + 1], tris[t + 2]) +
        '" v2="' + vid(tris[t + 3], tris[t + 4], tris[t + 5]) +
        '" v3="' + vid(tris[t + 6], tris[t + 7], tris[t + 8]) + '"' + pintura + '/>');
    }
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
  /* mesas: [{nome, objetos:[{nome, extruder, tris, dx, dy, dz}]}]
     dx/dy/dz já incluem a origem da mesa na grade. */
  function montarProjeto3mf(mesas, t) {
    var cod = new TextEncoder();
    /* 1 objeto montado por item, 2 partes: base filamento 1, letras
       filamento 2 — mesma estrutura dos projetos multipartes do
       MakerWorld (cacto/Jessie). Letras planas embutidas 0,2 mm na
       base, nome visível acima dela. */
    var arquivos = [], partes = [];
    mesas.forEach(function (mesa, i) {
      mesa.id = 500 + i; mesa.identify = 100 + i;
      mesa.partes.forEach(function (parte) {
        parte.partId = partes.length + 1;
        parte.faces = parte.tris.length / 9;
        partes.push(parte);
        arquivos.push({
          nome: '3D/Objects/object_' + parte.partId + '.model',
          dados: cod.encode(modeloObjeto3mf(parte.partId, parte.tris))
        });
      });
    });
    var relsObjetos = partes.map(function (ob, i) {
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
          parte.dy.toFixed(4) + ' ' + parte.dz.toFixed(4) + '"/>';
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
      ' <metadata name="Title">Kit Escolar NVPrint3d' +
      (t.turma ? ' — turma ' + escXml(t.turma) : '') + '</metadata>\n' +
      ' <resources>\n' + componentes + '\n </resources>\n' +
      ' <build p:UUID="' + uuid3mf(9999, '22b5') + '">\n' + build +
      '\n </build>\n</model>\n';
    var cfgObjetos = mesas.map(function (mesa) {
      var facesTotal = mesa.partes.reduce(function (a, parte) {
        return a + parte.faces;
      }, 0);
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
        '    <metadata face_count="' + facesTotal + '"/>\n' +
        cfgPartes + '\n  </object>';
    }).join('\n');
    var cfgMesas = mesas.map(function (mesa, i) {
      var inst = '    <model_instance>\n' +
        '      <metadata key="object_id" value="' + mesa.id + '"/>\n' +
        '      <metadata key="instance_id" value="0"/>\n' +
        '      <metadata key="identify_id" value="' + mesa.identify + '"/>\n' +
        '    </model_instance>';
      return '  <plate>\n' +
        '    <metadata key="plater_id" value="' + (i + 1) + '"/>\n' +
        '    <metadata key="plater_name" value="' + escXml(mesa.nome) + '"/>\n' +
        '    <metadata key="locked" value="false"/>\n' +
        '    <metadata key="filament_map_mode" value="Auto For Flush"/>\n' +
        '    <metadata key="filament_maps" value="' + t.coresFilamento.map(function () { return '1'; }).join(' ') + '"/>\n' +
        '    <metadata key="filament_volume_maps" value="' + t.coresFilamento.map(function () { return '0'; }).join(' ') + '"/>\n' +
        inst + '\n  </plate>';
    }).join('\n');
    var assemble = mesas.map(function (mesa) {
      var vols = mesa.partes.map(function (parte, pi) {
        return '   <assemble_item object_id="' + mesa.id +
          '" volume_id="' + pi + '" transform="1 0 0 0 1 0 0 0 1 ' +
          (mesa.dx + parte.dx).toFixed(4) + ' ' +
          (mesa.dy + parte.dy).toFixed(4) + ' ' + parte.dz.toFixed(4) + '"/>';
      }).join('\n');
      return '   <assemble_item object_id="' + mesa.id +
        '" instance_id="0" transform="1 0 0 0 1 0 0 0 1 0 0 0" offset="0 0 0"/>\n' + vols;
    }).join('\n');
    var modelSettings = '<?xml version="1.0" encoding="UTF-8"?>\n<config>\n' +
      cfgObjetos + '\n' + cfgMesas + '\n  <assemble>\n' + assemble +
      '\n  </assemble>\n</config>\n';
    /* Perfil de referência do Marco (camada 0,20, 3 paredes, 5% giroide,
       PEI texturizada; PLA 65 °C). Só chaves genéricas de processo —
       conferir impressora/perfil ao abrir no Orca antes de fatiar. */
    var petg = t.material === 'PETG';
    var projeto = {
      name: 'project_settings',
      printer_model: 'Bambu Lab A1',
      printer_settings_id: 'Bambu Lab A1 0.4 nozzle',
      printer_variant: '0.4',
      nozzle_diameter: ['0.4'],
      printable_area: ['0x0', '256x0', '256x256', '0x256'],
      printable_height: '256',
      curr_bed_type: 'Textured PEI Plate',
      print_settings_id: '0.20mm Standard @BBL A1',
      layer_height: '0.2',
      initial_layer_print_height: '0.2',
      wall_loops: '3',
      sparse_infill_density: '5%',
      sparse_infill_pattern: 'gyroid',
      enable_support: '0',
      enable_prime_tower: '1',
      prime_tower_width: '35',
      wipe_tower_x: ['15'],
      wipe_tower_y: ['200'],
      single_extruder_multi_material: '1',
      filament_map_mode: 'Auto For Flush',
      filament_colour: t.coresFilamento,
      filament_type: t.coresFilamento.map(function () { return t.material; }),
      filament_settings_id: t.coresFilamento.map(function () {
        return 'Generic ' + t.material + ' @BBL A1';
      }),
      filament_diameter: t.coresFilamento.map(function () { return '1.75'; }),
      nozzle_temperature: t.coresFilamento.map(function () { return petg ? '255' : '220'; }),
      nozzle_temperature_initial_layer: t.coresFilamento.map(function () { return petg ? '255' : '220'; }),
      textured_plate_temp: t.coresFilamento.map(function () { return petg ? '80' : '65'; }),
      textured_plate_temp_initial_layer: t.coresFilamento.map(function () { return petg ? '80' : '65'; }),
      hot_plate_temp: t.coresFilamento.map(function () { return petg ? '80' : '65'; }),
      hot_plate_temp_initial_layer: t.coresFilamento.map(function () { return petg ? '80' : '65'; })
    };
    var seq = {};
    mesas.forEach(function (mesa, i) {
      seq['plate_' + (i + 1)] = { nozzle_sequence: [], optimal_assignment: [], sequence: [] };
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      mesa.partes.forEach(function (parte) {
        var lim = limitesTris(parte.tris);
        minX = Math.min(minX, lim.min[0] + mesa.dx + parte.dx);
        minY = Math.min(minY, lim.min[1] + mesa.dy + parte.dy);
        maxX = Math.max(maxX, lim.max[0] + mesa.dx + parte.dx);
        maxY = Math.max(maxY, lim.max[1] + mesa.dy + parte.dy);
      });
      var objsJson = [{
        area: (maxX - minX) * (maxY - minY), bbox: [minX, minY, maxX, maxY],
        id: mesa.identify, layer_height: 0.2, name: mesa.nome
      }];
      arquivos.push({
        nome: 'Metadata/plate_' + (i + 1) + '.json',
        dados: cod.encode(JSON.stringify({
          bbox_all: [minX, minY, maxX, maxY], bbox_objects: objsJson,
          bed_type: 'textured_plate',
          filament_colors: t.coresFilamento, filament_ids: [],
          first_extruder: 0, first_layer_time: 0, is_seq_print: false,
          nozzle_diameter: 0.4, version: 2
        }))
      });
    });
    var cut = '<?xml version="1.0" encoding="utf-8"?>\n<objects>\n' +
      partes.map(function (ob) {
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
        relsObjetos + '\n</Relationships>\n') },
      { nome: 'Metadata/model_settings.config', dados: cod.encode(modelSettings) },
      { nome: 'Metadata/project_settings.config', dados: cod.encode(JSON.stringify(projeto, null, 4)) },
      { nome: 'Metadata/cut_information.xml', dados: cod.encode(cut) },
      { nome: 'Metadata/slice_info.config', dados: cod.encode(
        '<?xml version="1.0" encoding="UTF-8"?>\n<config>\n  <header>\n' +
        '    <header_item key="X-BBL-Client-Type" value="slicer"/>\n' +
        '  </header>\n</config>\n') },
      { nome: 'Metadata/filament_sequence.json', dados: cod.encode(JSON.stringify(seq)) }
    );
    return montarZip(arquivos);
  }
  /* Arranjo da mesa completa (256×256), jeito do kit de referência:
     chaveiros/tag/identificador em cima, réguas no meio, clipes à
     direita, ponteira em T e marcadores embaixo. dx/dy = canto
     inferior esquerdo da peça na mesa. */
  /* Posições conferidas peça a peça (bbox real, nome longo incluído):
     marcadores embaixo, ponteira no vão dos marcadores, réguas no
     meio à esquerda, clipes à direita, chaveiro/identificador à
     esquerda em cima, tag no centro, chaveiro inicial e protetor à
     direita em cima. Nada sobrepõe nem sai dos 256×256 no kit padrão
     (régua 15 cm); régua 20 cm gera conflito detectado abaixo. */
  var LAYOUT_MESA = {
    'chaveiro': [2, 224], 'identificador-vazado': [2, 190],
    'tag-mochila': [90, 184], 'chaveiro-inicial': [156, 198],
    'protetor-lapis': [216, 228],
    'regua': [2, 146], 'regua-janela': [2, 106],
    'clipes-tematicos': [206, 104], 'ponteira-lapis': [166, 60],
    'marcadores-materias': [2, 2]
  };
  /* bbox efetivo da peça na mesa (protetor: tubo deitado 38 × ~15) */
  function bboxMesa(e) {
    if (e.item.id === 'protetor-lapis')
      return { x0: e.dx, y0: e.dy, x1: e.dx + 38, y1: e.dy + 15 };
    if (e._bbox) return e._bbox;
    var cols = e.g.cols, rows = e.g.rows;
    var i0 = cols, i1 = -1, j0 = rows, j1 = -1;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      if (!e.g.baseM[j * cols + i] && !e.g.letrasM[j * cols + i]) continue;
      if (i < i0) i0 = i; if (i > i1) i1 = i;
      if (j < j0) j0 = j; if (j > j1) j1 = j;
    }
    e._bbox = { x0: e.dx + i0 * RES, y0: e.dy + j0 * RES,
      x1: e.dx + (i1 + 1) * RES, y1: e.dy + (j1 + 1) * RES };
    return e._bbox;
  }
  function montarMesa(nome, t) {
    var entradas = [], extras = [];
    t.itens.forEach(function (it) {
      var g = gerarItem(it, nome, t.turma);
      var pos = LAYOUT_MESA[it.id];
      if (pos) entradas.push({ item: it, g: g, dx: pos[0], dy: pos[1] });
      else extras.push({ item: it, g: g, dx: 0, dy: 0 });
    });
    /* conflito real de bbox (ex.: régua 20 cm × clipes): detectado e
       avisado, nunca escondido. Marcadores: bbox inclui o vão onde a
       ponteira entra — esse par é interlock proposital, fora da conta. */
    var conflitos = [];
    entradas.forEach(function (e) {
      var b = bboxMesa(e);
      if (b.x0 < 0 || b.y0 < 0 || b.x1 > 256 || b.y1 > 256)
        conflitos.push(e.item.nome + ' sai da mesa 256×256');
    });
    for (var i = 0; i < entradas.length; i++)
      for (var j = i + 1; j < entradas.length; j++) {
        var a = entradas[i], b2 = entradas[j];
        var par = [a.item.id, b2.item.id].sort().join('+');
        if (par === 'marcadores-materias+ponteira-lapis') continue;
        var ba = bboxMesa(a), bb = bboxMesa(b2);
        if (ba.x0 < bb.x1 - 0.5 && bb.x0 < ba.x1 - 0.5 &&
            ba.y0 < bb.y1 - 0.5 && bb.y0 < ba.y1 - 0.5)
          conflitos.push(a.item.nome + ' sobrepõe ' + b2.item.nome);
      }
    return { entradas: entradas, extras: extras, conflitos: conflitos };
  }
  function partesMesaCompleta(nome, t) {
    var mesa = montarMesa(nome, t);
    var partes = [];
    mesa.entradas.forEach(function (e) {
      e.g.partes.forEach(function (parte) {
        partes.push({ nome: e.item.nome + ' — ' + parte.nome, cor: parte.cor,
          extruder: parte.extruder, tris: parte.tris(),
          dx: e.dx, dy: e.dy, dz: parte.dz || 0 });
      });
    });
    return { partes: partes, extras: mesa.extras, conflitos: mesa.conflitos };
  }
  function baixarMesaCompleta() {
    var estado = atualizar();
    if (!estado || !estado.t.nomes.length || !estado.t.itens.length) return;
    var t = estado.t;
    var btn = $('kitBaixarMesa');
    if (btn) { btn.disabled = true; btn.textContent = 'Gerando mesa completa…'; }
    var mesas = [];
    var fila = Promise.resolve();
    t.nomes.forEach(function (nome, idx) {
      fila = fila.then(function () {
        return new Promise(function (resolve) { setTimeout(resolve, 0); });
      }).then(function () {
        var ox = (idx % 3) * 307.2, oy = -Math.floor(idx / 3) * 307.2;
        var completa = partesMesaCompleta(nome, t);
        mesas.push({ nome: nome + ' — kit completo', dx: ox, dy: oy,
          partes: completa.partes });
        completa.extras.forEach(function (e) {
          mesas.push({ nome: nome + ' — ' + e.item.nome,
            dx: ox + 128 - e.item.W / 2, dy: oy + 128 - e.item.H / 2,
            partes: e.g.partes.map(function (parte) {
              return { nome: parte.nome, extruder: parte.extruder,
                tris: parte.tris(), dx: 0, dy: 0, dz: parte.dz || 0 };
            }) });
        });
        if (btn) btn.textContent = 'Gerando mesa completa… ' + (idx + 1) + '/' + t.nomes.length;
      });
    });
    fila.then(function () { return montarProjeto3mf(mesas, t); })
      .then(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'kit-escolar' + (t.turma ? '-' + slug(t.turma) : '') +
          '-mesa-completa.3mf';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        if (btn) { btn.disabled = false; btn.textContent = 'Projeto 3MF — mesa completa (kit inteiro)'; }
        var msg = $('kitMsg');
        if (msg) msg.innerHTML = '<div class="ok">Mesa completa gerada: ' +
          t.nomes.length + ' mesa(s) com o kit arranjado igual à prévia' +
          (t.itens.some(function (i) { return i.id === 'estojo-divisorias'; })
            ? ' + 1 mesa própria do estojo por aluno (não cabe na mesa completa)'
            : '') + ', ' +
          'base no filamento 1 (' + t.corBaseNome + ') e letras no filamento 2 (' +
          t.corLetrasNome + '). Abra no OrcaSlicer/Bambu Studio, confira ' +
          'impressora, cores e torre de purga e fatie.</div>';
      }).catch(function (e) {
        if (btn) { btn.disabled = false; btn.textContent = 'Projeto 3MF — mesa completa (kit inteiro)'; }
        var msg = $('kitMsg');
        if (msg) msg.innerHTML = '<div class="erro">Não consegui gerar a mesa completa: ' +
          String(e && e.message || e).replace(/</g, '&lt;') + '</div>';
      });
  }
  function baixarProjeto3mf() {
    var estado = atualizar();
    if (!estado || !estado.t.nomes.length || !estado.t.itens.length) return;
    var t = estado.t;
    var btn = $('kitBaixar3mf');
    var rotulo = 'Projeto 3MF — 1 item por mesa (2–3 cores)';
    if (btn) { btn.disabled = true; btn.textContent = 'Gerando projeto 3MF…'; }
    var mesas = [], total = t.nomes.length * t.itens.length, feitas = 0;
    var fila = Promise.resolve();
    t.nomes.forEach(function (nome) {
      t.itens.forEach(function (it) {
        fila = fila.then(function () {
          return new Promise(function (resolve) { setTimeout(resolve, 0); });
        }).then(function () {
          var idx = mesas.length;
          var ox = (idx % 3) * 307.2, oy = -Math.floor(idx / 3) * 307.2;
          var g = gerarItem(it, nome, t.turma);
          var partesGeradas = g.partes.map(function (parte) {
            var tris = parte.tris();
            return { nome: parte.nome + ' (filamento ' + parte.extruder + ')',
              extruder: parte.extruder, tris: tris, lim: limitesTris(tris),
              dz: parte.dz || 0, aoLado: !!parte.aoLado };
          });
          var mesaDx, mesaDy, partesMesa;
          if (partesGeradas.some(function (p2) { return p2.aoLado; })) {
            /* tubo em pé + letras ao lado, mesma mesa */
            mesaDx = ox + 70; mesaDy = oy + 128;
            partesMesa = partesGeradas.map(function (p2) {
              if (!p2.aoLado) return { nome: p2.nome, extruder: p2.extruder,
                tris: p2.tris, dx: 0, dy: 0, dz: 0 };
              var largL = p2.lim.max[0] - p2.lim.min[0];
              var altL = p2.lim.max[1] - p2.lim.min[1];
              return { nome: p2.nome, extruder: p2.extruder, tris: p2.tris,
                dx: 110 - largL / 2 - p2.lim.min[0],
                dy: -altL / 2 - p2.lim.min[1], dz: 0 };
            });
          } else {
            var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            partesGeradas.forEach(function (p2) {
              minX = Math.min(minX, p2.lim.min[0]); minY = Math.min(minY, p2.lim.min[1]);
              maxX = Math.max(maxX, p2.lim.max[0]); maxY = Math.max(maxY, p2.lim.max[1]);
            });
            mesaDx = ox + 128 - (minX + maxX) / 2;
            mesaDy = oy + 128 - (minY + maxY) / 2;
            partesMesa = partesGeradas.map(function (p2) {
              return { nome: p2.nome, extruder: p2.extruder, tris: p2.tris,
                dx: 0, dy: 0, dz: p2.dz };
            });
          }
          mesas.push({ nome: nome + ' — ' + it.nome, dx: mesaDx, dy: mesaDy, partes: partesMesa });
          feitas++;
          if (btn) btn.textContent = 'Gerando projeto 3MF… ' + feitas + '/' + total;
        });
      });
    });
    fila.then(function () { return montarProjeto3mf(mesas, t); })
      .then(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'kit-escolar' + (t.turma ? '-' + slug(t.turma) : '') +
          '-projeto.3mf';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        if (btn) { btn.disabled = false; btn.textContent = rotulo; }
        var msg = $('kitMsg');
        if (msg) msg.innerHTML = '<div class="ok">Projeto 3MF gerado: ' +
          mesas.length + ' mesa(s), 1 item por mesa, base no filamento 1 (' +
          t.corBaseNome + ') e letras no filamento 2 (' + t.corLetrasNome +
          '), nome montado sobre a base. Abra no OrcaSlicer/Bambu Studio, ' +
          'confira impressora e perfil e fatie mesa por mesa.</div>';
      }).catch(function (e) {
        if (btn) { btn.disabled = false; btn.textContent = rotulo; }
        var msg = $('kitMsg');
        if (msg) msg.innerHTML = '<div class="erro">Não consegui gerar o ' +
          'projeto 3MF: ' + String(e && e.message || e).replace(/</g, '&lt;') +
          '. Tente com menos nomes por vez.</div>';
      });
  }

  /* ---------- tela ---------- */
  function $(id) { return document.getElementById(id); }

  function lerModelos() {
    var modelos = {};
    Object.keys(MODELOS).forEach(function (itemId) {
      var el = $('kitModelo-' + itemId);
      modelos[itemId] = modeloValido(itemId, el ? el.value : null);
    });
    return modelos;
  }

  function lerFiguraConfig() {
    var aplicar = ITENS.filter(function (it) {
      var cx = $('figItem-' + it.id);
      return cx && cx.checked;
    }).map(function (it) { return it.id; });
    return {
      aplicar: aplicar,
      tamanhoMm: Math.min(24, Math.max(6,
        parseFloat($('figTamanho') ? $('figTamanho').value : '12') || 12)),
      posicao: $('figPosicao') ? $('figPosicao').value : 'direita'
    };
  }

  function lerTela() {
    var medidaMm = Math.min(16, Math.max(4,
      parseFloat(String($('kitPonteiraMedidaMm') ? $('kitPonteiraMedidaMm').value : '7.2').replace(',', '.')) || 7.2));
    var formato = $('kitPonteiraFormato') ? $('kitPonteiraFormato').value : 'hexagonal';
    var tipo = $('kitPonteiraTipo') ? $('kitPonteiraTipo').value : 'tubo';
    if (tipo === 'traseira') tipo = 'tubo';
    var tema = temaValido($('kitTema') ? $('kitTema').value : 'dinossauro').id;
    var inicial = ($('kitInicial') ? $('kitInicial').value : '').trim().charAt(0).toUpperCase();
    var escola = ($('kitEscola') ? $('kitEscola').value : '').trim();
    var materias = nomesDaLista($('kitMaterias') ? $('kitMaterias').value : '')
      .slice(0, 9);
    if (!materias.length) materias = ['Português', 'Matemática', 'Ciências',
      'História', 'Geografia', 'Inglês', 'Arte', 'Educação Física', 'Ensino Religioso'];
    var nfc = $('kitNfc') ? $('kitNfc').checked : false;
    var reguaComp = parseInt($('kitReguaComp') ? $('kitReguaComp').value : '15', 10) || 15;
    var textoRegua = $('kitReguaTexto') ? $('kitReguaTexto').value : 'relevo';
    var modelos = lerModelos();
    var figCfg = lerFiguraConfig();
    var fonteSel = document.querySelector('.fonte-opcao.selecionada');
    var fonteLetra = fonteValida(fonteSel ? fonteSel.getAttribute('data-fonte') : 'forte').id;
    var letraAuto = $('letraAuto') ? $('letraAuto').checked : true;
    var letraTamanhoPct = letraAuto ? 100
      : Math.min(120, Math.max(50, parseFloat($('letraTamanho') ? $('letraTamanho').value : '100') || 100));
    var rotuloFormato = formato === 'universal-p' ? 'universal P ajustável ≈7–10,5 mm'
      : formato === 'universal-g' ? 'universal G ajustável ≈10–14 mm'
      : formato === 'triangular' ? 'triangular 3 lados'
      : formato === 'pentagonal' ? 'pentagonal 5 lados'
      : formato === 'hexagonal' ? 'hexagonal 6 lados' : 'redondo/liso';
    var itens = ITENS.filter(function (it) {
      var cx = $('kitItem-' + it.id);
      return cx && cx.checked;
    }).map(function (it) {
      var clone = Object.assign({}, it);
      clone.fonteId = fonteLetra;
      clone.tema = tema; clone.escola = escola; clone.materias = materias; clone.inicial = inicial;
      clone.nfc = nfc; clone.textoRegua = textoRegua;
      if (it.id === 'marcadores-materias') { clone.W = 248; clone.H = 104; }
      if (it.id === 'identificador-vazado') { clone.medidaMm = medidaMm; clone.formato = formato; }
      if (it.id === 'regua' || it.id === 'regua-janela') {
        clone.W = reguaComp * 10 + 20;
        clone.H = 38;
        clone.nome = it.nome.replace('15 cm', reguaComp + ' cm');
        if (it.id === 'regua-janela') clone.modelo = 'janela-leitura';
      }
      clone.tamanhoPct = letraTamanhoPct;
      if (MODELOS[it.id]) {
        clone.modelo = modelos[it.id];
        if (clone.modelo !== MODELOS[it.id][0].id)
          clone.nome = it.nome + ' — ' + modeloNome(it.id, clone.modelo).toLowerCase();
      }
      if (it.id === 'tag-mochila' && clone.modelo === 'fenda-alca')
        delete clone.olhal;
      if (it.id === 'regua' && clone.modelo === 'olhal') {
        clone.W = reguaComp * 10 + 32;
        clone.olhal = { cx: 6.5, cy: 19, r: 6.5 };
      }
      if (it.id === 'tag-mochila' && nfc) clone.nome += ' + NFC';
      if (it.ponteira) {
        clone.medidaMm = medidaMm; clone.formato = formato;
        clone.tipo = it.id === 'protetor-lapis' ? 'protetora' : tipo;
        var par = parametrosPonteira(clone);
        if (it.id === 'protetor-lapis') clone.H = Math.ceil(par.larguraExt * 2) / 2;
        clone.nome = (it.id === 'protetor-lapis' ? 'Protetor de lápis '
          : 'Ponteira ' +
          (clone.tipo === 'protetora' ? 'protetora da ponta'
            : clone.tipo === 'nome-topo' ? 'em T com nome'
            : clone.tipo === 'tematica' ? 'temática ' + temaValido(tema).nome.toLowerCase()
            : 'tubo traseira com nome') + ' ') +
          rotuloFormato +
          (formato.indexOf('universal') === 0 ? '' :
            ' ' + String(medidaMm).replace('.', ',') + ' mm') +
          (clone.modelo && clone.modelo !== 'classica'
            ? ' — ' + modeloNome(it.id, clone.modelo).toLowerCase() : '');
        clone.dimensoesTexto = (clone.tipo === 'nome-topo' || clone.tipo === 'tematica')
          ? 'em T, furo ' + String(medidaMm).replace('.', ',') + ' mm'
          : '38 × Ø' + par.larguraExt.toFixed(1).replace('.', ',') + ' mm';
      }
      if (it.id === 'estojo-divisorias')
        clone.dimensoesTexto = 'caixa 178 × 74 × 28 mm + tampa (mesa própria)';
      if (figuraAtual && figCfg.aplicar.indexOf(it.id) >= 0) {
        clone.figura = {
          mascara: figuraAtual.mascara, cols: figuraAtual.cols,
          rows: figuraAtual.rows, aspecto: figuraAtual.aspecto,
          tamanhoMm: figCfg.tamanhoMm, posicao: figCfg.posicao
        };
        clone.nome += ' + figura SVG';
      }
      return clone;
    });
    var usaSombra = itens.some(function (i) {
      return i.id === 'chaveiro' && i.modelo === 'anime-camadas';
    });
    return {
      nomes: nomesDaLista($('kitNomes') ? $('kitNomes').value : ''),
      turma: ($('kitTurma') ? $('kitTurma').value : '').trim(),
      corBaseNome: ($('kitCorBaseNome') ? $('kitCorBaseNome').value : '').trim() || 'azul',
      corLetrasNome: ($('kitCorLetrasNome') ? $('kitCorLetrasNome').value : '').trim() || 'branco',
      corBaseHex: $('kitCorBaseHex') ? $('kitCorBaseHex').value : '#2563eb',
      corLetrasHex: $('kitCorLetrasHex') ? $('kitCorLetrasHex').value : '#ffffff',
      corSombraNome: ($('kitCorSombraNome') ? $('kitCorSombraNome').value : '').trim() || 'preto',
      corSombraHex: $('kitCorSombraHex') ? $('kitCorSombraHex').value : '#111827',
      tema: tema, paleta: $('kitPaleta') ? $('kitPaleta').value : 'masculino',
      escola: escola, materias: materias, nfc: nfc, inicial: inicial,
      reguaComp: reguaComp, textoRegua: textoRegua,
      material: $('kitMaterial') ? $('kitMaterial').value : 'PLA',
      custoKg: parseFloat(String($('kitCustoKg') ? $('kitCustoKg').value : '').replace(',', '.')) || 0,
      tempoMin: parseFloat(String($('kitTempo') ? $('kitTempo').value : '').replace(',', '.')) || 0,
      maoMin: parseFloat(String($('kitMao') ? $('kitMao').value : '').replace(',', '.')) || 0,
      itens: itens, medidaMm: medidaMm, formato: formato, tipo: tipo,
      modelos: modelos, fonteLetra: fonteLetra,
      letraAuto: letraAuto, letraTamanhoPct: letraTamanhoPct,
      coresFilamento: usaSombra
        ? [($('kitCorBaseHex') ? $('kitCorBaseHex').value : '#2563eb'),
           ($('kitCorLetrasHex') ? $('kitCorLetrasHex').value : '#ffffff'),
           ($('kitCorSombraHex') ? $('kitCorSombraHex').value : '#111827')]
        : [($('kitCorBaseHex') ? $('kitCorBaseHex').value : '#2563eb'),
           ($('kitCorLetrasHex') ? $('kitCorLetrasHex').value : '#ffffff')],
      listaMaterial: lerListaMaterial(),
      figura: figuraAtual ? {
        nome: figuraAtual.nome, aplicar: figCfg.aplicar,
        tamanhoMm: figCfg.tamanhoMm, posicao: figCfg.posicao
      } : null
    };
  }

  function salvarLocal() {
    try {
      var t = lerTela();
      var figCfg = lerFiguraConfig();
      localStorage.setItem(CHAVE_LOCAL, JSON.stringify({
        versao: 9, inicial: t.inicial, paleta: t.paleta,
        listaMaterial: t.listaMaterial,
        nomes: $('kitNomes').value, turma: t.turma,
        corBaseNome: t.corBaseNome, corLetrasNome: t.corLetrasNome,
        corBaseHex: t.corBaseHex, corLetrasHex: t.corLetrasHex,
        material: t.material, custoKg: t.custoKg, tempoMin: t.tempoMin, maoMin: t.maoMin,
        itens: t.itens.map(function (i) { return i.id; }),
        medidaMm: t.medidaMm, formato: t.formato, tipo: t.tipo,
        modelos: t.modelos, fonteLetra: t.fonteLetra,
        tema: t.tema, escola: t.escola, materias: t.materias.join('\n'),
        nfc: t.nfc, reguaComp: t.reguaComp, textoRegua: t.textoRegua,
        corSombraNome: t.corSombraNome, corSombraHex: t.corSombraHex,
        letraAuto: t.letraAuto, letraTamanhoPct: t.letraTamanhoPct,
        figuraAplicar: figCfg.aplicar, figuraTamanho: figCfg.tamanhoMm,
        figuraPosicao: figCfg.posicao
      }));
    } catch (e) { /* sem armazenamento: segue sem salvar */ }
  }
  function carregarLocal() {
    try {
      var d = JSON.parse(localStorage.getItem(CHAVE_LOCAL) || 'null');
      if (!d) return;
      /* migração v7: kit completo é o padrão novo — estado antigo
         (itens desligados/modelos v6) não pode esconder o kit */
      var antigo = !(d.versao >= 7);
      if (antigo) {
        d.itens = null; d.modelos = null; d.tipo = 'nome-topo';
        d.tema = 'dinossauro'; d.tempoMin = 170; d.maoMin = 12;
      }
      if ($('kitInicial') && d.inicial) $('kitInicial').value = d.inicial;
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
      if ($('kitPonteiraMedidaMm') && d.medidaMm) $('kitPonteiraMedidaMm').value = d.medidaMm;
      if ($('kitPonteiraFormato') && d.formato) $('kitPonteiraFormato').value = d.formato;
      if ($('kitPonteiraTipo') && d.tipo)
        $('kitPonteiraTipo').value = d.tipo === 'traseira' ? 'tubo' : d.tipo;
      if ($('kitTema') && d.tema) $('kitTema').value = temaValido(d.tema).id;
      if ($('kitPaleta')) $('kitPaleta').value = d.paleta ||
        (d.corBaseHex === '#ec4899' ? 'feminino'
          : d.corBaseHex === '#2563eb' || !d.corBaseHex ? 'masculino'
          : 'personalizada');
      if ($('kitEscola') && d.escola) $('kitEscola').value = d.escola;
      if ($('kitMaterias') && d.materias)
        $('kitMaterias').value = d.materias.replace(/^Artes$/m, 'Arte');
      if ($('kitNfc')) $('kitNfc').checked = !!d.nfc;
      if ($('kitReguaComp') && d.reguaComp) $('kitReguaComp').value = d.reguaComp;
      if ($('kitReguaTexto') && d.textoRegua) $('kitReguaTexto').value = d.textoRegua;
      if ($('kitCorSombraNome') && d.corSombraNome) $('kitCorSombraNome').value = d.corSombraNome;
      if ($('kitCorSombraHex') && d.corSombraHex) $('kitCorSombraHex').value = d.corSombraHex;
      selecionarFonte(fonteValida(d.fonteLetra).id);
      if ($('letraAuto')) $('letraAuto').checked = d.letraAuto !== false;
      if ($('letraTamanho') && d.letraTamanhoPct) $('letraTamanho').value = d.letraTamanhoPct;
      if (d.modelos) Object.keys(MODELOS).forEach(function (itemId) {
        var el = $('kitModelo-' + itemId);
        if (el && d.modelos[itemId]) el.value = modeloValido(itemId, d.modelos[itemId]);
      });
      if (Array.isArray(d.figuraAplicar)) ITENS.forEach(function (it) {
        var cx = $('figItem-' + it.id);
        if (cx) cx.checked = d.figuraAplicar.indexOf(it.id) >= 0;
      });
      if ($('figTamanho') && d.figuraTamanho) $('figTamanho').value = d.figuraTamanho;
      if ($('figPosicao') && d.figuraPosicao) $('figPosicao').value = d.figuraPosicao;
      /* preset acompanha formato+medida salvos (senão a tela mente) */
      var presetEl = $('kitPonteiraMedidaPreset');
      if (presetEl && d.formato) {
        var alvo = d.formato + '|' + d.medidaMm;
        var achou = false;
        for (var pi = 0; pi < presetEl.options.length; pi++)
          if (presetEl.options[pi].value === alvo) achou = true;
        presetEl.value = achou ? alvo : 'livre';
      }
      if (Array.isArray(d.listaMaterial) && d.listaMaterial.length)
        montarListaMaterial(d.listaMaterial);
      if (Array.isArray(d.itens)) {
        /* migração v1: a antiga tag de lápis virou ponteira */
        var salvos = d.itens.map(function (id) {
          return id === 'tag-lapis' ? 'ponteira-lapis' : id;
        });
        ITENS.forEach(function (it) {
          var cx = $('kitItem-' + it.id);
          if (cx) cx.checked = salvos.indexOf(it.id) >= 0;
        });
        /* migracao v13: estojo entra no kit de quem ja usava;
           tempo/mao de obra acompanham uma unica vez */
        if (!(d.versao >= 9) && salvos.indexOf('estojo-divisorias') < 0) {
          var cxEst = $('kitItem-estojo-divisorias');
          if (cxEst) cxEst.checked = true;
          if ($('kitTempo')) $('kitTempo').value =
            (parseFloat($('kitTempo').value) || 170) + 150;
          if ($('kitMao')) $('kitMao').value =
            (parseFloat($('kitMao').value) || 12) + 6;
        }
      }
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
      ctx.fillText(g.item.nome + ' — ' + (g.item.dimensoesTexto ||
        g.item.W + ' × ' + g.item.H + ' × ' +
        (g.item.base + g.item.letra).toFixed(1).replace('.', ',') + ' mm'),
        margem, y + g.item.H * esc + 22);
      y += g.item.H * esc + 34;
    });
  }

  function atualizar() {
    if (!$('kitNomes')) return;
    var t = lerTela();
    atualizarControlesLetra(t);
    salvarLocal();
    var msg = $('kitMsg'), resumo = $('kitResumo'), precoEl = $('kitPreco');
    var avisos = [];
    if (!t.nomes.length) {
      if (msg) msg.innerHTML = '<div class="aviso">Digite pelo menos um nome (um por linha) para ver a prévia, o preço e gerar o ZIP.</div>';
      if (resumo) resumo.innerHTML = '';
      if (precoEl) precoEl.innerHTML = '';
      if ($('kitConteudo')) $('kitConteudo').innerHTML = '';
      if ($('listaPrevia')) $('listaPrevia').textContent =
        'Digite o nome do aluno no passo 1: a lista sai com nome, turma e tema do kit.';
      desenharPrevia(t, []);
      avisarVisor(null);
      return;
    }
    if (!t.itens.length) avisos.push('Nenhum item ligado: marque pelo menos um item do kit.');
    if (t.reguaComp >= 20 && t.itens.some(function (i) { return i.id === 'clipes-tematicos'; }))
      avisos.push('Régua de 20 cm não cabe ao lado dos clipes na mesa 256: na mesa completa ela sobrepõe os clipes. Use régua 15 cm na mesa completa, desligue os clipes ou baixe 1 item por mesa.');
    if (t.nomes.some(function (n) { return n.length > 14; }))
      avisos.push('Nome com mais de 14 caracteres: as peças encolhem a letra p/ caber inteira na mesa (nada é cortado), mas a letra fica menor. Confira a prévia; p/ letra maior, use só o primeiro nome.');
    if (!t.letraAuto && t.letraTamanhoPct > 100)
      avisos.push('Tamanho da letra em ' + t.letraTamanhoPct + '%: o automático já é o maior que cabe na peça, então a letra fica no tamanho automático (não estoura). P/ letra maior, só peça maior ou nome mais curto.');
    var primeiro = t.nomes[0];
    var gerados = t.itens.map(function (it) { return gerarItem(it, primeiro, t.turma); });
    desenharPrevia(t, gerados);
    gerados.forEach(function (g) {
      if (g.item.id !== 'regua' && g.traco > 0 && g.traco < TRACO_MIN)
        avisos.push(g.item.nome + ': traço da letra ≈ ' + g.traco.toFixed(2).replace('.', ',') +
          ' mm para "' + primeiro + '", abaixo dos 1,5 mm — nome longo demais para esse item, pode sair frágil. Encurte (só o primeiro nome) ou tire o item.');
      if (g.fonteMm > 0 && g.fonteMm < 4.5)
        avisos.push(g.item.nome + ': letra com ' + g.fonteMm.toFixed(1).replace('.', ',') + ' mm de altura, pequena para criança ler.');
    });
    if (t.itens.some(function (i) { return i.id === 'ponteira-lapis'; }) &&
        (t.formato === 'universal-p' || t.formato === 'universal-g'))
      avisos.push('Ponteira universal ajustável: as lâminas internas e as fendas longitudinais compensam formato e diâmetro dentro da faixa, mas retenção real só com teste físico no material do aluno (lápis redondo, hexagonal, triangular e caneta). Um tamanho único de 7 a 14 mm ficaria frouxo no fino ou duro demais no grosso — por isso P e G separados. PETG recomendado pela flexão.');
    if (t.itens.some(function (i) { return i.id === 'ponteira-lapis'; }) &&
        (t.tipo === 'nome-topo' || t.tipo === 'tematica'))
      avisos.push('Ponteira em T: nome com contorno em cima, haste com furo de ' +
        String(t.medidaMm).replace('.', ',') + ' mm (folga +0,3 mm, 8 mm de profundidade). ' +
        'Imprime deitada em 2 cores; prove UMA no lápis real antes do lote — retenção não provada.');
    if (t.itens.some(function (i) { return i.id === 'ponteira-lapis'; }) &&
        t.tipo !== 'nome-topo' && t.tipo !== 'tematica')
      avisos.push('Ponteira ' + (t.tipo === 'protetora' ? 'protetora da ponta' : 'traseira') +
        ' de ' + String(t.medidaMm).replace('.', ',') + ' mm: cavidade com folga de +0,3 mm no total seguindo o formato, parede de 1,8 mm, comprimento 38 mm. Confira a medida do corpo com paquímetro/régua, imprima UMA de teste em PETG (tubo deitado na face oposta ao nome, nome p/ cima, sem suporte; teto da cavidade em ponte curta) e prove na mão — encaixar e tirar várias vezes — antes de vender o lote. Retenção ainda não foi provada fisicamente.');
    if (t.itens.some(function (i) { return i.id === 'estojo-divisorias'; }))
      avisos.push('Estojo com divisórias: caixa 178 × 74 × 28 mm (3 compartimentos), tampa com nome e tema em relevo 2 cores e aro de encaixe p/ colar embaixo da tampa — sai em MESA PRÓPRIA no 3MF (não cabe na mesa completa), imprime sem suporte. Encaixe do aro na caixa tem folga de projeto de 0,3 mm/lado, ainda SEM teste físico: imprima um, prove a tampa e só depois o lote.');
    if (t.nfc && t.itens.some(function (i) { return i.id === 'tag-mochila'; }))
      avisos.push('NFC na tag: cavidade Ø26,4 × 1,2 mm na face. Grave e teste a etiqueta antes; no fatiador, programe pausa na camada que cobre a cavidade, encaixe a etiqueta plana e retome. Sem pausa, a cavidade fica aberta.');
    if (t.figura) {
      var reduzida = gerados.some(function (g) {
        return g.item.figura && g.figuraEfetivaMm > 0 &&
          g.figuraEfetivaMm < t.figura.tamanhoMm - 0.1;
      });
      if (reduzida) avisos.push('Figura SVG "' + t.figura.nome + '" reduzida automaticamente para caber na área do item com margem (tamanho escolhido ' +
        String(t.figura.tamanhoMm).replace('.', ',') + ' mm). Confira o visor.');
      avisos.push('Figura SVG "' + t.figura.nome + '" em relevo na cor das letras, na mesma espessura do nome. Figura simples de silhueta imprime bem; detalhe/traço abaixo de 1,5 mm no tamanho escolhido pode sair frágil ou sumir — confira o visor e prove uma peça antes do lote.');
    }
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
    var conteudoEl = $('kitConteudo');
    if (conteudoEl) conteudoEl.innerHTML =
      '<p><strong>O que vem no kit — ' + totalPecasKit(t) + ' peças</strong> ' +
      '<span class="meta">(tema ' + temaValido(t.tema).nome + ', base ' +
      t.corBaseNome + ' / letras ' + t.corLetrasNome + ')</span></p>' +
      '<ul class="kit-conteudo">' + pecasDoKit(t).map(function (p2) {
        return '<li><strong>' + p2.qtd + '×</strong> ' +
          p2.nome.replace(/</g, '&lt;') +
          (p2.detalhe ? ' <span class="meta">— ' +
            p2.detalhe.replace(/</g, '&lt;') + '</span>' : '') + '</li>';
      }).join('') + '</ul>';
    var listaPrev = $('listaPrevia');
    if (listaPrev) listaPrev.textContent = textoListaMaterial(t);
    if (resumo) resumo.innerHTML =
      '<p><strong>' + n + (n === 1 ? ' aluno' : ' alunos') + '</strong> · ' +
      totalPecasKit(t) + ' peças por kit · base ' + t.corBaseNome + ' / letras ' + t.corLetrasNome +
      (t.turma ? ' · turma ' + t.turma.replace(/</g, '&lt;') : '') + '</p>' +
      '<p class="meta">Peso estimado por kit: ' + pesoKitG.toFixed(1).replace('.', ',') + ' g de ' + t.material +
      ' (volume da geometria × densidade ' + String(densidade).replace('.', ',') + ' g/cm³ — estimativa, confira no fatiador). ' +
      'Tempo de impressão e minutos de mão de obra são editáveis acima.</p>';
    if (precoEl) precoEl.innerHTML =
      '<div class="tabela-rolavel"><table>' +
      '<tr><th>Conta por kit</th><th>Valor</th></tr>' +
      '<tr><td>Material (' + pesoKitG.toFixed(1).replace('.', ',') + ' g × ' + brl(t.custoKg) + '/kg)</td><td>' + brl(p.material) + '</td></tr>' +
      '<tr><td>Máquina (' + t.tempoMin + ' min × R$ 1,50/h de custo)</td><td>' + brl(p.maquina) + '</td></tr>' +
      '<tr><td>Mão de obra (' + t.maoMin + ' min × R$ 20,00/h)</td><td>' + brl(p.mao) + '</td></tr>' +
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
      'Base: ' + t.corBaseNome + ' · Letras: ' + t.corLetrasNome,
      'Fonte da letra: ' + fonteNome(t.fonteLetra) + ' · Tamanho: ' +
      (t.letraAuto ? 'automático (maior que cabe)' : t.letraTamanhoPct + '% do automático'), ''];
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
          /* uma pasta por cor; chaveiro anime tem 3ª cor (sombra);
             régua gravada não tem peça de letras */
          g.partes.forEach(function (parte) {
            var corNome = parte.cor === 'base' ? t.corBaseNome
              : parte.cor === 'sombra' ? t.corSombraNome : t.corLetrasNome;
            arquivos.push({
              nome: 'cor-' + parte.cor + '-' + slug(corNome) + '/' +
                baseSlug + '_' + it.id + '_' + parte.cor + '.stl',
              dados: stlBinario(parte.tris())
            });
          });
          linhasCsv.push([nome, it.nome, t.corBaseNome, t.corLetrasNome, 1, 1,
            it.dimensoesTexto ? it.dimensoesTexto.replace(' × ', 'x').replace(' mm', '')
              : it.W + 'x' + it.H + 'x' + (it.base + it.letra).toFixed(1)].join(';'));
          linhasTxt.push('   - ' + it.nome + ' (' +
            (it.dimensoesTexto || it.W + 'x' + it.H + ' mm') + ') base ' +
            t.corBaseNome + ' + letras ' + t.corLetrasNome);
        });
        if (btn) btn.textContent = 'Gerando ZIP… ' + (idx + 1) + '/' + t.nomes.length;
      });
    });
    fila.then(function () {
      var cod = new TextEncoder();
      arquivos.push({ nome: 'conferencia.csv', dados: cod.encode('﻿' + linhasCsv.join('\r\n')) });
      arquivos.push({ nome: 'conferencia.txt', dados: cod.encode(
        linhasTxt.join('\n') + '\n\n' + textoListaMaterial(t)) });
      arquivos.push({ nome: 'lista-de-material.txt',
        dados: cod.encode(textoListaMaterial(t)) });
      arquivos.push({ nome: 'LEIA-ME.txt', dados: cod.encode(
        'KIT ESCOLAR NVPrint3d — como imprimir (ZIP por cor, sem AMS)\n\n' +
        'ATENÇÃO: neste ZIP as letras saem apoiadas em Z=0, p/ imprimir em\n' +
        'MESA SEPARADA da base. Se abrir base + letras juntas na mesma mesa\n' +
        'do fatiador, o nome fica DENTRO da base e não aparece — não é erro\n' +
        'do arquivo, é a rota de colagem. Para imprimir já montado em 2 cores\n' +
        '(AMS/BMCU ou troca manual), use o botão "Projeto 3MF — 1 item por\n' +
        'mesa (2 cores)" do app: lá o nome já vem sobre a base.\n\n' +
        '1. Pasta cor-base-*: imprima todas as bases juntas, placa por placa.\n' +
        '2. Pasta cor-letras-*: imprima as letras na outra cor, em mesa separada.\n' +
        '3. Cole as letras sobre a base (cola instantânea), alinhando pelo contorno.\n' +
        '4. Confira aluno por aluno na lista conferencia.txt antes de entregar.\n\n' +
        'PONTEIRA/PROTETOR (tubo): deitado na mesa, face do nome p/ cima, nome\n' +
        'em relevo já fundido na face (no ZIP, o STL das letras sai na altura da\n' +
        'face: imprima base+letras juntas em 2 cores ou cole alinhando na face).\n' +
        'Sem suporte; teto da cavidade em ponte curta. Topo decorativo/figura,\n' +
        'quando houver, já sai fundido sobre o extremo fechado. ATENÇÃO: imprima\n' +
        'UMA ponteira de teste em PETG e\n' +
        'prove na mão (encaixar e tirar várias vezes) antes de produzir o lote.\n' +
        'Figura SVG, quando aplicada, sai em relevo na cor das letras junto do nome.\n\n' +
        'TIPOS DE PONTEIRA: tubo (nome em relevo na face), nome no topo e\n' +
        'temática (placa em pé + tubo atrás, já montados em 2 cores no 3MF;\n' +
        'no ZIP, base e letras em mesas separadas e colar), protetora da ponta.\n' +
        'CHAVEIRO ANIME: 3 cores — contorno, sombra e nome, colar nessa ordem.\n' +
        'NFC NA TAG (se ligado): cavidade Ø26,4×1,2 mm; grave/teste a etiqueta,\n' +
        'programe pausa na camada que cobre a cavidade, encaixe e retome.\n\n' +
        'ESTOJO COM DIVISORIAS (se ligado): mesa propria (aro + tampa + caixa).\n' +
        'Sem suporte. Cole o aro embaixo da tampa alinhando as bordas; o aro\n' +
        'encaixa por fora da caixa (folga de projeto 0,3 mm/lado, sem teste\n' +
        'fisico ainda: prove um antes do lote). Nome/tema da tampa em 2 cores\n' +
        'no 3MF; no ZIP, cole o relevo sobre a tampa alinhando pelo contorno.\n\n' +
        textoListaMaterial(t) + '\n') });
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
      'Itens por kit (' + totalPecasKit(t) + ' peças): ' +
        pecasDoKit(t).map(function (p2) {
          return p2.qtd + 'x ' + p2.nome.toLowerCase();
        }).join(', '),
      'Lista de material: ' + (t.listaMaterial || [])
        .filter(function (i) { return i.marcado; })
        .map(function (i) { return i.qtd + 'x ' + i.nome.toLowerCase(); })
        .join(', ') + ' (lista completa p/ imprimir vai junto na entrega)',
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

  /* ---------- figura SVG do usuário (local, sanitizada) ----------
     Só formas/vetores: script, imagem embutida, link externo e
     qualquer referência de fora são removidos antes de desenhar.
     A figura vira silhueta (furos respeitados pelo even-odd do
     desenho) e depois relevo na cor das letras. */
  function statusFigura(texto, erro) {
    var el = $('figStatus');
    if (el) el.innerHTML = '<div class="' + (erro ? 'erro' : 'ok') + '">' +
      String(texto).replace(/</g, '&lt;') + '</div>';
  }

  function processarSvg(arquivo) {
    if (!arquivo) return;
    arquivo.text().then(function (texto) {
      var doc = new DOMParser().parseFromString(texto, 'image/svg+xml');
      var raiz = doc.documentElement;
      if (!raiz || raiz.tagName.toLowerCase() !== 'svg' ||
          doc.querySelector('parsererror'))
        throw new Error('arquivo não é um SVG válido');
      var permitidas = ['svg', 'g', 'path', 'rect', 'circle', 'ellipse',
        'polygon', 'polyline', 'line'];
      /* Marco, 28/12/2026: SVG só contorno simples — UMA silhueta
         fechada, sem detalhes internos, sem várias cores, sem foto.
         Complexo é recusado com aviso, sem gerar peça ruim. */
      var erroContorno = 'esse SVG não é um contorno simples. Envie um SVG com uma única silhueta fechada, sem detalhes internos e sem várias cores (serve: estrela, coração, bicho ou objeto em silhueta; não serve: desenho com muitos caminhos, detalhe dentro da figura, várias cores ou foto)';
      var elementos = Array.prototype.slice.call(raiz.querySelectorAll('*'))
        .filter(function (el) {
          return ['path', 'rect', 'circle', 'ellipse', 'polygon',
                  'polyline', 'line'].indexOf(el.tagName.toLowerCase()) >= 0;
        });
      if (elementos.length !== 1) throw new Error(erroContorno);
      var unico = elementos[0];
      var tagUnico = unico.tagName.toLowerCase();
      if (tagUnico === 'polyline' || tagUnico === 'line')
        throw new Error(erroContorno + ' — o contorno precisa ser fechado');
      if (tagUnico === 'path') {
        var dAttr = unico.getAttribute('d') || '';
        var subcaminhos = (dAttr.match(/[Mm]/g) || []).length;
        var comandos = (dAttr.match(/[MmLlHhVvCcSsQqTtAaZz]/g) || []).length;
        if (subcaminhos !== 1 || !/[Zz]\s*$/.test(dAttr.trim()) || comandos > 140)
          throw new Error(erroContorno);
      }
      var cores = {};
      ['fill', 'stroke'].forEach(function (atributo) {
        var valor = (unico.getAttribute(atributo) || '').trim().toLowerCase();
        if (valor && valor !== 'none') cores[valor] = true;
      });
      if (Object.keys(cores).length > 1) throw new Error(erroContorno);
      var formas = 0;
      Array.prototype.slice.call(raiz.querySelectorAll('*')).forEach(function (el) {
        var tag = el.tagName.toLowerCase();
        if (permitidas.indexOf(tag) < 0) { el.remove(); return; }
        if (tag !== 'g' && tag !== 'svg') formas++;
        Array.prototype.slice.call(el.attributes).forEach(function (at) {
          var nomeAt = at.name.toLowerCase();
          if (nomeAt.indexOf('on') === 0 || nomeAt === 'href' ||
              nomeAt.indexOf('xlink') === 0 || nomeAt === 'style' ||
              /url\s*\(/i.test(at.value))
            el.removeAttribute(at.name);
        });
        if (tag !== 'g') {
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
        throw new Error(erroContorno);
      /* mede a caixa real das formas p/ recortar sem sobra */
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
          var mascara = new Uint8Array(largPx * altPx);
          var acesos = 0;
          for (var k = 0; k < largPx * altPx; k++) {
            mascara[k] = dados[k * 4 + 3] > 128 ? 1 : 0;
            if (mascara[k]) acesos++;
          }
          if (!acesos) throw new Error('a figura ficou vazia ao converter');
          figuraAtual = {
            nome: arquivo.name, mascara: mascara,
            cols: largPx, rows: altPx, aspecto: aspecto
          };
          statusFigura('Figura "' + arquivo.name + '" (contorno simples) aplicada em relevo na cor das letras, silhueta preenchida a partir do contorno. ' +
            'Ajuste tamanho, posição e onde aplicar; confira no visor. ' +
            'A figura fica só nesta sessão (não é salva nem enviada).');
          atualizar();
        } catch (e) {
          statusFigura('Não consegui usar essa figura: ' + e.message, true);
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        statusFigura('Não consegui desenhar esse SVG. Tente uma figura simples de silhueta, exportada como vetor.', true);
      };
      img.src = url;
    }).catch(function (e) {
      statusFigura('Não consegui usar esse arquivo: ' + e.message, true);
    });
  }

  function removerFigura() {
    figuraAtual = null;
    var entrada = $('figArquivo');
    if (entrada) entrada.value = '';
    statusFigura('Figura removida. Voltaram os desenhos/topos padrão dos modelos.');
    atualizar();
  }

  function definirTipoPonteira(tipo) {
    var el = $('kitPonteiraTipo');
    if (el) el.value = tipo;
    atualizar();
  }
  function definirModelo(itemId, modelo) {
    var el = $('kitModelo-' + itemId);
    if (el) el.value = modeloValido(itemId, modelo);
    atualizar();
  }

  function selecionarFonte(id) {
    var botoes = document.querySelectorAll('.fonte-opcao');
    Array.prototype.forEach.call(botoes, function (b) {
      var ativa = b.getAttribute('data-fonte') === id;
      b.classList.toggle('selecionada', ativa);
      b.setAttribute('aria-pressed', ativa ? 'true' : 'false');
    });
  }

  /* Prévia de cada fonte com o nome digitado + rótulo do tamanho. */
  function atualizarControlesLetra(t) {
    var nome = (t && t.nomes && t.nomes[0]) || 'Ana Flávia Souza';
    /* forma curta inteira (ex.: Ana S.), nunca truncada com reticências */
    var curto = nomeCurto(nome);
    Array.prototype.forEach.call(document.querySelectorAll('.fonte-previa'),
      function (el) {
        el.textContent = curto;
        el.style.fontSize = curto.length > 12 ? '12px'
          : curto.length > 9 ? '14px' : '';
      });
    var rot = $('letraTamanhoValor');
    if (rot) rot.textContent = t.letraAuto ? 'automático (maior que cabe)'
      : t.letraTamanhoPct + '% do automático' +
        (t.letraTamanhoPct > 100 ? ' — limitado ao que cabe' : '');
    var slider = $('letraTamanho');
    if (slider) slider.disabled = !!t.letraAuto;
  }

  /* Copiar o aluno selecionado no visor p/ colar no Customize do
     MakerWorld (modelos de terceiros, só link — nada deles no ZIP). */
  function copiarNomeMakerWorld() {
    var sel = $('mockAluno');
    var nome = '';
    if (sel && sel.options.length && sel.selectedIndex >= 0)
      nome = sel.options[sel.selectedIndex].textContent.trim();
    if (!nome) {
      var nomes = nomesDaLista($('kitNomes') ? $('kitNomes').value : '');
      nome = nomes[0] || '';
    }
    var msg = $('mwMsg');
    function feito() {
      if (msg) msg.innerHTML = '<div class="ok">Nome "' +
        nome.replace(/</g, '&lt;') + '" copiado. Abra o modelo, toque em ' +
        'Customize/Personalize e cole o nome lá.</div>';
    }
    if (!nome) {
      if (msg) msg.innerHTML = '<div class="aviso">Digite o nome do aluno no passo 1 primeiro.</div>';
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(nome).then(feito).catch(function () {
        if (msg) msg.innerHTML = '<div class="aviso">Não consegui copiar sozinho. Copie: <strong>' +
          nome.replace(/</g, '&lt;') + '</strong></div>';
      });
    else if (msg) msg.innerHTML = '<div class="aviso">Copie o nome: <strong>' +
      nome.replace(/</g, '&lt;') + '</strong></div>';
  }

  function ligar() {
    if (!$('kitNomes')) return;
    montarListaMaterial(null);
    carregarLocal();
    var listaCaixa = $('listaItens');
    if (listaCaixa) {
      listaCaixa.addEventListener('input', atualizar);
      listaCaixa.addEventListener('change', atualizar);
    }
    if ($('listaAdicionar')) $('listaAdicionar').addEventListener('click', function () {
      var atual = lerListaMaterial();
      atual.push({ nome: 'Novo item', qtd: 1, marcado: true });
      montarListaMaterial(atual); atualizar();
    });
    if ($('listaRestaurar')) $('listaRestaurar').addEventListener('click', function () {
      montarListaMaterial(null); atualizar();
    });
    if ($('listaCopiar')) $('listaCopiar').addEventListener('click', function () {
      var estado = atualizar(); if (!estado) return;
      var texto = textoListaMaterial(estado.t);
      var msg = $('kitMsg');
      function feito() {
        if (msg) msg.innerHTML = '<div class="ok">Lista de material copiada. Cole onde quiser (WhatsApp, e-mail, bloco de notas).</div>';
      }
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(texto).then(feito).catch(function () {
          if (msg) msg.innerHTML = '<div class="aviso">Não consegui copiar sozinho. Copie da prévia da lista na seção 5.</div>';
        });
      else if (msg) msg.innerHTML = '<div class="aviso">Copie da prévia da lista na seção 5.</div>';
    });
    if ($('listaBaixar')) $('listaBaixar').addEventListener('click', function () {
      var estado = atualizar(); if (!estado) return;
      var blob = new Blob([textoListaMaterial(estado.t)],
        { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'lista-de-material' +
        (estado.t.turma ? '-' + slug(estado.t.turma) : '') + '.txt';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
    if ($('listaImprimir')) $('listaImprimir').addEventListener('click', function () {
      var estado = atualizar(); if (!estado) return;
      var area = $('listaImpressao');
      if (area) area.textContent = textoListaMaterial(estado.t);
      window.print();
    });
    if (!document.querySelector('.fonte-opcao.selecionada'))
      selecionarFonte('forte');
    ['kitNomes', 'kitTurma', 'kitCorBaseNome', 'kitCorLetrasNome', 'kitCorBaseHex',
     'kitCorLetrasHex', 'kitMaterial', 'kitCustoKg', 'kitTempo', 'kitMao', 'kitTipoPreco',
     'kitPonteiraMedidaMm', 'kitPonteiraFormato', 'kitPonteiraTipo',
     'kitTema', 'kitEscola', 'kitMaterias', 'kitNfc', 'kitReguaComp', 'kitInicial',
     'kitReguaTexto', 'kitCorSombraNome', 'kitCorSombraHex',
     'figTamanho', 'figPosicao']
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
      var fig = $('figItem-' + it.id);
      if (fig) fig.addEventListener('change', atualizar);
    });
    Object.keys(MODELOS).forEach(function (itemId) {
      var el = $('kitModelo-' + itemId);
      if (el) el.addEventListener('change', atualizar);
    });
    var preset = $('kitPonteiraMedidaPreset');
    if (preset) preset.addEventListener('change', function () {
      if (preset.value !== 'livre') {
        var partes = preset.value.split('|');
        if ($('kitPonteiraFormato')) $('kitPonteiraFormato').value = partes[0];
        if ($('kitPonteiraMedidaMm')) $('kitPonteiraMedidaMm').value = partes[1];
      }
      atualizar();
    });
    var figArquivo = $('figArquivo');
    if (figArquivo) figArquivo.addEventListener('change', function () {
      processarSvg(figArquivo.files && figArquivo.files[0]);
    });
    if ($('figRemover')) $('figRemover').addEventListener('click', removerFigura);
    var figTam = $('figTamanho');
    if (figTam) figTam.addEventListener('input', function () {
      var rot = $('figTamanhoValor');
      if (rot) rot.textContent = String(figTam.value).replace('.', ',') + ' mm';
    });
    Array.prototype.forEach.call(document.querySelectorAll('.fonte-opcao'),
      function (b) {
        b.addEventListener('click', function () {
          selecionarFonte(b.getAttribute('data-fonte'));
          atualizar();
        });
      });
    ['letraAuto', 'letraTamanho'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', atualizar);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-copiar-nome]'),
      function (b) { b.addEventListener('click', copiarNomeMakerWorld); });
    if ($('kitBaixar3mf')) $('kitBaixar3mf').addEventListener('click', baixarProjeto3mf);
    if ($('kitBaixarMesa')) $('kitBaixarMesa').addEventListener('click', baixarMesaCompleta);
    ['kitCorBaseHex', 'kitCorLetrasHex'].forEach(function (idCor) {
      var elCor = $(idCor);
      if (elCor) elCor.addEventListener('input', function () {
        var pAtual = $('kitPaleta');
        if (!pAtual) return;
        var base = $('kitCorBaseHex').value, letras = $('kitCorLetrasHex').value;
        pAtual.value = base === '#2563eb' && letras === '#ffffff' ? 'masculino'
          : base === '#ec4899' && letras === '#ffffff' ? 'feminino'
          : 'personalizada';
      });
    });
    var paleta = $('kitPaleta');
    if (paleta) paleta.addEventListener('change', function () {
      /* paleta muda só as cores: o tema escolhido fica como está */
      if (paleta.value === 'masculino') {
        $('kitCorBaseNome').value = 'azul'; $('kitCorBaseHex').value = '#2563eb';
        $('kitCorLetrasNome').value = 'branco'; $('kitCorLetrasHex').value = '#ffffff';
      } else if (paleta.value === 'feminino') {
        $('kitCorBaseNome').value = 'rosa'; $('kitCorBaseHex').value = '#ec4899';
        $('kitCorLetrasNome').value = 'branco'; $('kitCorLetrasHex').value = '#ffffff';
      }
      atualizar();
    });
    if ($('kitBaixarZip')) $('kitBaixarZip').addEventListener('click', baixarZip);
    if ($('kitCopiarOrcamento')) $('kitCopiarOrcamento').addEventListener('click', copiarOrcamentoKit);
    var rotTam = $('figTamanhoValor');
    if (rotTam && $('figTamanho'))
      rotTam.textContent = String($('figTamanho').value).replace('.', ',') + ' mm';
    atualizar();
    /* fontes embutidas: quando terminarem de carregar, redesenha
       máscara/visor com a fonte de verdade (sem divergência) */
    if (document.fonts && document.fonts.load) {
      Promise.all(FONTES.map(function (f) {
        return document.fonts.load('40px ' + f.familia.split(',')[0]);
      })).then(function () { atualizar(); }).catch(function () {});
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
    else ligar();
  }

  var api = {
    ITENS: ITENS, precoKit: precoKit, nomesDaLista: nomesDaLista, slug: slug,
    gerarItem: gerarItem, montarZip: montarZip, atualizar: atualizar,
    lerTela: lerTela, nomeCurto: nomeCurto, brl: brl, textoOrcamento: textoOrcamento,
    MODELOS: MODELOS, modeloNome: modeloNome, definirModelo: definirModelo,
    TEMAS: TEMAS, temaValido: temaValido, definirTipoPonteira: definirTipoPonteira,
    FONTES: FONTES, fonteNome: fonteNome, fonteValida: fonteValida,
    parametrosPonteira: parametrosPonteira, montarMesa: montarMesa,
    partesMesaCompleta: partesMesaCompleta, bboxMesa: bboxMesa,
    LAYOUT_MESA: LAYOUT_MESA, transformarTris: transformarTris,
    figuraAtual: function () { return figuraAtual; },
    pecasDoKit: pecasDoKit, totalPecasKit: totalPecasKit,
    textoListaMaterial: textoListaMaterial, listaPadrao: listaPadrao
  };
  if (typeof window !== 'undefined') window.KitEscolar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
