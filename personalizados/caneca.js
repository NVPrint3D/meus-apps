/* Caneca personalizada (v17) — gerador proprio da NVPrint3d dentro do
   Personalizados. Arte plana p/ sublimacao + mockup girável desenhado
   em canvas (sem imagem de terceiro). Upload local: a foto/logo fica
   so neste aparelho, nada e enviado. Sem modelo 3D imprimivel nesta
   versao (declarado na tela/manual): PLA nao serve p/ bebida quente
   nem contato alimentar; prioridade e arte de sublimacao + mockup. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var AREA_W = 200, AREA_H = 85;          /* mm, area editavel declarada */
  var MARGEM = 5;                          /* mm, margem de seguranca */
  var DPI = 300;
  var PX_W = Math.round(AREA_W / 25.4 * DPI);   /* 2362 */
  var PX_H = Math.round(AREA_H / 25.4 * DPI);   /* 1004 */
  var CIRC = Math.PI * 82;                 /* circunferencia O82mm */
  var FONTES = {
    forte: "'NV Forte',sans-serif", moderna: "'NV Moderna',sans-serif",
    larga: "'NV Larga',sans-serif", classica: "'NV Classica',serif",
    estreita: "'NV Estreita',sans-serif", cursiva: "'NV Cursiva',cursive"
  };
  var PALETA = ['#ffffff', '#111827', '#0d9488', '#16a34a', '#2563eb',
    '#db2777', '#dc2626', '#f97316', '#facc15', '#7c3aed', '#92400e',
    '#f8fafc'];
  var estado = {
    texto: 'Sofia', fonte: 'cursiva', corTexto: '#0d9488',
    textoX: 100, textoY: 64, textoTam: 18,
    arteX: 100, arteY: 32, arteLargura: 70,
    corCorpo: '#ffffff', corAlca: '#0d9488', corInterior: '#0d9488',
    fundo: 'transparente', fundoCor: '#ffffff',
    espelhar: false, giro: -35, custoBranco: '', maoMin: 10
  };
  var imagem = null;        /* {el, larg, alt, nome} so nesta sessao */
  var avisos = [];
  var textoEfetivoMm = 0, textoReduzido = false;

  try {
    var salvo = JSON.parse(localStorage.getItem(
      'nvprint3d_personalizados_caneca') || 'null');
    if (salvo) Object.keys(estado).forEach(function (k) {
      if (salvo[k] !== undefined) estado[k] = salvo[k];
    });
  } catch (e) { /* sem armazenamento: segue com padrao */ }
  function salvar() {
    try {
      localStorage.setItem('nvprint3d_personalizados_caneca',
        JSON.stringify(estado));
    } catch (e) { /* ignora */ }
  }
  function brl(v) {
    return 'R$ ' + v.toFixed(2).replace('.', ',');
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function slug(s) {
    return (s || 'caneca').toLowerCase().normalize('NFD')
      .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'caneca';
  }
  function baixar(blob, nome) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href); a.remove();
    }, 4000);
  }
  function sombrear(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.max(0, Math.round((n >> 16 & 255) * f)));
    var g = Math.min(255, Math.max(0, Math.round((n >> 8 & 255) * f)));
    var b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ---------- arte plana (mesma funcao: previa, mockup e PNG) ---------- */
  function medirTexto(ctx, escala) {
    var linhas = estado.texto.split('\n').filter(function (l) {
      return l.trim() !== '';
    });
    if (!linhas.length) return null;
    var tam = estado.textoTam;
    function largura(t) {
      ctx.font = (t * escala) + 'px ' + FONTES[estado.fonte];
      var m = 0;
      linhas.forEach(function (l) {
        m = Math.max(m, ctx.measureText(l).width / escala);
      });
      return m;
    }
    var larg = largura(tam);
    textoReduzido = false;
    if (larg > AREA_W - 2 * MARGEM) {
      tam = tam * (AREA_W - 2 * MARGEM) / larg;
      textoReduzido = true;
      larg = largura(tam);
    }
    textoEfetivoMm = tam;
    return { linhas: linhas, tamMm: tam, largMm: larg,
             altMm: tam * 1.15 * linhas.length };
  }
  function caixaImagem() {
    if (!imagem) return null;
    var alt = estado.arteLargura * imagem.alt / imagem.larg;
    return { x: estado.arteX - estado.arteLargura / 2,
             y: estado.arteY - alt / 2,
             w: estado.arteLargura, h: alt };
  }
  function desenharArte(canvas, escala, opcoes) {
    opcoes = opcoes || {};
    canvas.width = Math.round(AREA_W * escala);
    canvas.height = Math.round(AREA_H * escala);
    var ctx = canvas.getContext('2d');
    if (opcoes.fundo && estado.fundo !== 'transparente') {
      ctx.fillStyle = estado.fundo === 'branco' ? '#ffffff'
        : estado.fundoCor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.save();
    if (opcoes.espelhar) {
      ctx.translate(canvas.width, 0); ctx.scale(-1, 1);
    }
    var cx = caixaImagem();
    if (imagem && cx) {
      ctx.drawImage(imagem.el, cx.x * escala, cx.y * escala,
        cx.w * escala, cx.h * escala);
    }
    var mt = medirTexto(ctx, escala);
    if (mt) {
      ctx.font = (mt.tamMm * escala) + 'px ' + FONTES[estado.fonte];
      ctx.fillStyle = estado.corTexto;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var y0 = estado.textoY -
        (mt.linhas.length - 1) * mt.tamMm * 1.15 / 2;
      mt.linhas.forEach(function (l, i) {
        ctx.fillText(l, estado.textoX * escala,
          (y0 + i * mt.tamMm * 1.15) * escala);
      });
    }
    ctx.restore();
    return ctx;
  }

  /* ---------- previa plana editavel (guias + arrastar) ---------- */
  function desenharPlana() {
    var canvas = $('mcPlana'); if (!canvas) return;
    var escala = 4.5; /* 900x383 */
    var ctx = desenharArte(canvas, escala, { fundo: true });
    if (estado.fundo === 'transparente') {
      /* xadrez atras p/ ler transparencia (so na previa, nunca no PNG) */
      var tmp = document.createElement('canvas');
      desenharArte(tmp, escala, {});
      ctx.save(); ctx.globalCompositeOperation = 'destination-over';
      var q = 18;
      for (var y = 0; y < canvas.height; y += q)
        for (var x = 0; x < canvas.width; x += q) {
          ctx.fillStyle = ((x + y) / q) % 2 ? '#e5e7eb' : '#ffffff';
          ctx.fillRect(x, y, q, q);
        }
      ctx.restore();
    }
    /* guias: borda da area + margem de seguranca */
    ctx.strokeStyle = '#0d9488'; ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, canvas.width - 3, canvas.height - 3);
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
    ctx.setLineDash([10, 7]);
    ctx.strokeRect(MARGEM * escala, MARGEM * escala,
      (AREA_W - 2 * MARGEM) * escala, (AREA_H - 2 * MARGEM) * escala);
    ctx.setLineDash([]);
    ctx.fillStyle = '#0d9488';
    ctx.font = '700 22px system-ui,sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(AREA_W + ' × ' + AREA_H + ' mm', 12, 30);
    ctx.fillStyle = '#dc2626'; ctx.textAlign = 'right';
    ctx.fillText('margem ' + MARGEM + ' mm', canvas.width - 12, 30);
    /* caixas dos elementos (arrastaveis) */
    function caixa(x, y, w, h, cor) {
      ctx.strokeStyle = cor; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.strokeRect(x * escala, y * escala, w * escala, h * escala);
      ctx.setLineDash([]);
    }
    var ci = caixaImagem();
    if (ci) caixa(ci.x, ci.y, ci.w, ci.h, '#2563eb');
    var mt = medirTexto(ctx, escala);
    if (mt) caixa(estado.textoX - mt.largMm / 2,
      estado.textoY - mt.altMm / 2, mt.largMm, mt.altMm, '#7c3aed');
  }

  /* ---------- mockup girável (desenho proprio em canvas) ---------- */
  function caminhoCorpo(ctx, cx, topo, base, R, ry) {
    ctx.beginPath();
    ctx.moveTo(cx - R, topo);
    ctx.lineTo(cx - R, base);
    ctx.ellipse(cx, base, R, ry, 0, Math.PI, 0, true);
    ctx.lineTo(cx + R, topo);
    ctx.ellipse(cx, topo, R, ry, 0, 0, Math.PI, false);
    ctx.closePath();
  }
  function desenharAlca(ctx, cx, meioY, R, atras) {
    var ang = (180 + estado.giro) * Math.PI / 180;
    var seno = Math.sin(ang), cosseno = Math.cos(ang);
    if (Math.abs(seno) < 0.18) return;      /* atras da caneca */
    if (atras !== (cosseno < 0)) return;
    var lado = seno > 0 ? 1 : -1;
    var vis = Math.min(1, Math.abs(seno) / 0.85);
    var hx = cx + lado * (R - 6 + 36 * vis);
    var rx = 72 * vis + 12;
    ctx.save();
    ctx.strokeStyle = estado.corAlca;
    ctx.lineWidth = 36;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(hx, meioY, rx, 112, 0,
      lado > 0 ? -1.9 : Math.PI - 1.9,
      lado > 0 ? 1.9 : Math.PI + 1.9, lado < 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 36;
    ctx.beginPath();
    if (lado > 0) ctx.ellipse(hx, meioY + 5, rx, 112, 0, 0.9, 1.9);
    else ctx.ellipse(hx, meioY + 5, rx, 112, 0,
      Math.PI + 0.9, Math.PI + 1.9);
    ctx.stroke();
    ctx.restore();
  }
  function desenharMockup(canvas) {
    canvas = canvas || $('mcCanvas'); if (!canvas) return;
    canvas.width = 900; canvas.height = 700;
    var ctx = canvas.getContext('2d');
    var fundo = ctx.createLinearGradient(0, 0, 0, 700);
    fundo.addColorStop(0, '#f3f6fa'); fundo.addColorStop(1, '#dbe4ee');
    ctx.fillStyle = fundo; ctx.fillRect(0, 0, 900, 700);
    var cx = 430, topo = 165, base = 565, R = 190, ry = 42;
    /* sombra no chao */
    ctx.fillStyle = 'rgba(15,23,42,0.20)';
    ctx.beginPath();
    ctx.ellipse(cx + 16, base + ry + 26, R + 70, 30, 0, 0, 2 * Math.PI);
    ctx.fill();
    desenharAlca(ctx, cx, (topo + base) / 2 + 8, R, true);
    /* corpo */
    caminhoCorpo(ctx, cx, topo, base, R, ry);
    ctx.fillStyle = estado.corCorpo; ctx.fill();
    /* arte enrolada na curvatura, fatia a fatia */
    var arte = document.createElement('canvas');
    desenharArte(arte, 4, { fundo: true });
    var pxMmY = (base - topo) / 95;         /* caneca 95mm de altura */
    var arteTopo = topo + (95 - AREA_H) / 2 * pxMmY;
    var arteAlt = AREA_H * pxMmY;
    var giroMm = estado.giro / 360 * CIRC;
    ctx.save();
    caminhoCorpo(ctx, cx, topo, base, R, ry);
    ctx.clip();
    for (var dx = -R; dx < R; dx += 3) {
      var seno = dx / R;
      var phi = Math.asin(Math.max(-1, Math.min(1, seno)));
      var sMm = phi * 41;                   /* mm a partir da frente */
      var uMm = AREA_W / 2 + sMm - giroMm;
      if (uMm < 0 || uMm >= AREA_W) continue;
      var cosseno = Math.max(0.12, Math.cos(phi));
      var largFonte = 3 * (41 / (R * cosseno)) * 4;
      ctx.drawImage(arte, uMm * 4, 0, largFonte, arte.height,
        cx + dx, arteTopo, 3.6, arteAlt);
    }
    /* sombreamento do cilindro + brilho */
    var somb = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
    somb.addColorStop(0, 'rgba(0,0,0,0.30)');
    somb.addColorStop(0.18, 'rgba(0,0,0,0.05)');
    somb.addColorStop(0.38, 'rgba(255,255,255,0.20)');
    somb.addColorStop(0.62, 'rgba(0,0,0,0)');
    somb.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = somb;
    ctx.fillRect(cx - R, topo - ry, 2 * R, base - topo + 2 * ry);
    ctx.restore();
    /* contorno do corpo */
    caminhoCorpo(ctx, cx, topo, base, R, ry);
    ctx.strokeStyle = 'rgba(15,23,42,0.35)'; ctx.lineWidth = 2.5;
    ctx.stroke();
    /* interior (boca) */
    ctx.beginPath();
    ctx.ellipse(cx, topo, R, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = sombrear(estado.corInterior, 0.82); ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, topo + 4, R - 16, ry - 9, 0, 0, 2 * Math.PI);
    ctx.fillStyle = sombrear(estado.corInterior, 0.55); ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, topo, R, ry, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = sombrear(estado.corCorpo, 0.75);
    ctx.lineWidth = 5; ctx.stroke();
    desenharAlca(ctx, cx, (topo + base) / 2 + 8, R, false);
  }

  /* ---------- PNG com DPI gravado (chunk pHYs) ---------- */
  var CRC_TABELA = null;
  function crc32(bytes) {
    if (!CRC_TABELA) {
      CRC_TABELA = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++)
          c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        CRC_TABELA[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++)
      crc = CRC_TABELA[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function pngComDpi(blob, dpi, pronto) {
    blob.arrayBuffer().then(function (buf) {
      var orig = new Uint8Array(buf);
      var ppm = Math.round(dpi / 0.0254);   /* px por metro */
      var dados = new Uint8Array(9);
      var dv = new DataView(dados.buffer);
      dv.setUint32(0, ppm); dv.setUint32(4, ppm); dados[8] = 1;
      var tipo = [0x70, 0x48, 0x59, 0x73]; /* pHYs */
      var corpo = new Uint8Array(4 + 9);
      corpo.set(tipo, 0); corpo.set(dados, 4);
      var chunk = new Uint8Array(4 + 13 + 4);
      var dv2 = new DataView(chunk.buffer);
      dv2.setUint32(0, 9);
      chunk.set(corpo, 4);
      dv2.setUint32(17, crc32(corpo));
      /* insere logo depois do IHDR (8 assinatura + 25 do IHDR) */
      var corte = 8 + 25;
      var novo = new Uint8Array(orig.length + chunk.length);
      novo.set(orig.subarray(0, corte), 0);
      novo.set(chunk, corte);
      novo.set(orig.subarray(corte), corte + chunk.length);
      pronto(new Blob([novo], { type: 'image/png' }));
    }).catch(function () { pronto(blob); });
  }

  /* ---------- preco (padrao Marco, conta aberta) ---------- */
  function preco() {
    var custoBranco = parseFloat(String(estado.custoBranco)
      .replace(',', '.'));
    var mao = (parseFloat(estado.maoMin) || 0) / 60 * 20;
    if (!custoBranco || custoBranco <= 0)
      return { faltaCusto: true, mao: mao };
    var custo = (custoBranco + mao) / 0.90;
    function faixa(mult) {
      var p = custo * mult;
      return { preco: p, cartao: p * 1.05, margem: p - custo,
               margemPct: (p - custo) / p * 100 };
    }
    return { faltaCusto: false, custoBranco: custoBranco, mao: mao,
             custo: custo, atacado: faixa(1.7), feira: faixa(2.0),
             encomenda: faixa(2.4) };
  }
  function mostrarPreco() {
    var caixa = $('mcPreco'); if (!caixa) return;
    var p = preco();
    if (p.faltaCusto) {
      caixa.innerHTML = '<div class="aviso"><strong>Falta o custo da ' +
        'caneca em branco:</strong> preencha o campo acima com o que ' +
        'você pagou na caneca virgem (o app não inventa esse custo). ' +
        'Mão de obra já conta ' + brl(p.mao) + ' (' + estado.maoMin +
        ' min × R$ 20/h). Sem custo, sem preço.</div>';
      caixa.style.display = '';
      return;
    }
    function linha(nome, f) {
      return '<tr><td>' + nome + '</td><td><strong>' + brl(f.preco) +
        '</strong></td><td>' + brl(f.cartao) + '</td><td>' +
        brl(f.margem) + ' (' + f.margemPct.toFixed(0) + '%)</td></tr>';
    }
    caixa.innerHTML =
      '<p class="meta">Conta aberta: caneca em branco ' +
      brl(p.custoBranco) + ' + mão de obra ' + brl(p.mao) + ' (' +
      estado.maoMin + ' min × R$ 20/h) = ' +
      brl(p.custoBranco + p.mao) + '; perda 10% (÷0,90) → custo ' +
      '<strong>' + brl(p.custo) + '</strong>. Sem filamento/máquina ' +
      '3D (não há impressão), sem embalagem.</p>' +
      '<div class="tabela-rolavel"><table><tr><th>Faixa</th>' +
      '<th>Preço</th><th>Cartão +5%</th><th>Margem líq.</th></tr>' +
      linha('Atacado ×1,7', p.atacado) + linha('Feira ×2,0', p.feira) +
      linha('Encomenda ×2,4', p.encomenda) + '</table></div>';
    caixa.style.display = '';
  }

  /* ---------- validacao e avisos ---------- */
  function validar() {
    avisos = [];
    var temTexto = estado.texto.trim() !== '';
    var valido = temTexto || !!imagem;
    if (!valido)
      avisos.push({ erro: true, texto: 'Sem arte e sem texto: digite ' +
        'um nome/texto ou busque uma foto/logo — download travado.' });
    var ci = caixaImagem();
    if (ci && (ci.x < 0 || ci.y < 0 || ci.x + ci.w > AREA_W ||
        ci.y + ci.h > AREA_H))
      avisos.push({ erro: false, texto: 'A foto/logo está estourando ' +
        'a área editável (' + AREA_W + ' × ' + AREA_H + ' mm): a parte ' +
        'de fora é cortada no PNG. Diminua o tamanho ou arraste p/ ' +
        'dentro da guia.' });
    else if (ci && (ci.x < MARGEM || ci.y < MARGEM ||
        ci.x + ci.w > AREA_W - MARGEM || ci.y + ci.h > AREA_H - MARGEM))
      avisos.push({ erro: false, texto: 'A foto/logo passou da margem ' +
        'de segurança de ' + MARGEM + ' mm (guia vermelha): perto da ' +
        'borda a sublimação pode falhar.' });
    var ctxTmp = document.createElement('canvas').getContext('2d');
    var mt = medirTexto(ctxTmp, 4);
    if (mt && textoReduzido)
      avisos.push({ erro: false, texto: 'Texto longo: a letra foi ' +
        'reduzida p/ ' + textoEfetivoMm.toFixed(1).replace('.', ',') +
        ' mm p/ caber na área. Encurte o texto ou aceite a letra menor.' });
    if (mt && (estado.textoY - mt.altMm / 2 < 0 ||
        estado.textoY + mt.altMm / 2 > AREA_H))
      avisos.push({ erro: false, texto: 'O texto está estourando a ' +
        'altura da área editável: a parte de fora é cortada no PNG.' });
    return valido;
  }
  function atualizar() {
    if (!$('abaCaneca')) return;
    var valido = validar();
    desenharPlana();
    desenharMockup();
    var msg = $('mcMsg');
    if (avisos.length) {
      msg.innerHTML = avisos.map(function (a) {
        return '<div class="' + (a.erro ? 'erro' : 'aviso') + '">' +
          esc(a.texto) + '</div>';
      }).join('');
      msg.style.display = '';
    } else msg.style.display = 'none';
    $('mcBaixarArte').disabled = !valido;
    $('mcBaixarMockup').disabled = !valido;
    $('mcArteInfo').textContent =
      'Arte plana: ' + AREA_W + ' × ' + AREA_H + ' mm a ' + DPI +
      ' DPI = ' + PX_W + ' × ' + PX_H + ' px (px = mm ÷ 25,4 × DPI, ' +
      'conferido; DPI gravado no PNG). Caneca 325 ml (Ø 82 × 95 mm): ' +
      'confira a medida na sua caneca real antes de vender.';
    var sec = $('abaCaneca');
    sec.setAttribute('data-valido', valido ? '1' : '0');
    sec.setAttribute('data-arte-px', PX_W + 'x' + PX_H);
    sec.setAttribute('data-dpi', String(DPI));
    sec.setAttribute('data-giro', String(estado.giro));
    sec.setAttribute('data-tem-imagem', imagem ? '1' : '0');
    sec.setAttribute('data-avisos', String(avisos.length));
    sec.setAttribute('data-texto-efetivo-mm',
      textoEfetivoMm ? textoEfetivoMm.toFixed(2) : '');
    if ($('mcPreco').style.display !== 'none') mostrarPreco();
    salvar();
  }

  /* ---------- upload local (PNG/JPG/SVG sanitizado) ---------- */
  function statusArquivo(texto, erro) {
    var el = $('mcArquivoStatus');
    el.textContent = texto;
    el.style.color = erro ? '#b91c1c' : '';
    el.style.fontWeight = erro ? '700' : '';
    $('mcRemover').style.display = imagem ? '' : 'none';
  }
  function aceitarImagem(el, nome, larg, alt) {
    imagem = { el: el, nome: nome, larg: larg, alt: alt };
    estado.arteLargura = Math.min(120, Math.max(30,
      Math.round(70 * Math.min(2, larg / alt) / 1) > 120 ? 120 : 70));
    sincronizarControles();
    statusArquivo('Imagem "' + nome + '" carregada (' + larg + ' × ' +
      alt + ' px) — só neste aparelho, nada foi enviado. Arraste na ' +
      'arte plana ou use os controles de posição/tamanho.', false);
    atualizar();
  }
  function processarArquivo(arquivo) {
    if (!arquivo) return;
    var nome = arquivo.name || 'imagem';
    if (arquivo.size > 15 * 1024 * 1024) {
      statusArquivo('Imagem recusada: "' + nome + '" tem ' +
        (arquivo.size / 1048576).toFixed(1).replace('.', ',') +
        ' MB (limite 15 MB). Reduza a foto e busque de novo.', true);
      return;
    }
    var ehSvg = /\.svg$/i.test(nome) ||
      arquivo.type === 'image/svg+xml';
    var ehRaster = /\.(png|jpe?g)$/i.test(nome) ||
      arquivo.type === 'image/png' || arquivo.type === 'image/jpeg';
    if (!ehSvg && !ehRaster) {
      statusArquivo('Arquivo recusado: "' + nome + '" não é PNG, JPG ' +
        'nem SVG. Busque uma imagem nesses formatos.', true);
      return;
    }
    if (ehSvg) {
      arquivo.text().then(function (texto) {
        var doc = new DOMParser().parseFromString(texto,
          'image/svg+xml');
        var raiz = doc.documentElement;
        if (!raiz || raiz.tagName.toLowerCase() !== 'svg' ||
            doc.querySelector('parsererror'))
          throw new Error('o arquivo não é um SVG válido');
        /* sanitizacao: fora script, embutidos, eventos e links externos */
        raiz.querySelectorAll('script, foreignObject, iframe, image, ' +
          'use, a').forEach(function (el) { el.remove(); });
        Array.prototype.slice.call(raiz.querySelectorAll('*'))
          .concat([raiz]).forEach(function (el) {
            Array.prototype.slice.call(el.attributes).forEach(
              function (at) {
                var n = at.name.toLowerCase();
                if (n.indexOf('on') === 0 || n === 'href' ||
                    n.indexOf('xlink') === 0 ||
                    /url\s*\(/i.test(at.value))
                  el.removeAttribute(at.name);
              });
          });
        if (!raiz.getAttribute('viewBox') &&
            !raiz.getAttribute('width'))
          raiz.setAttribute('viewBox', '0 0 800 800');
        var limpo = new XMLSerializer().serializeToString(raiz);
        var url = URL.createObjectURL(new Blob([limpo],
          { type: 'image/svg+xml' }));
        var img = new Image();
        img.onload = function () {
          aceitarImagem(img, nome, img.naturalWidth || 800,
            img.naturalHeight || 800);
        };
        img.onerror = function () {
          statusArquivo('SVG recusado: não consegui desenhar "' + nome +
            '" depois da limpeza de segurança. Exporte como vetor ' +
            'simples (sem foto embutida) ou use PNG.', true);
        };
        img.src = url;
      }).catch(function (e) {
        statusArquivo('SVG recusado: ' + e.message + '.', true);
      });
      return;
    }
    var url2 = URL.createObjectURL(arquivo);
    var img2 = new Image();
    img2.onload = function () {
      if (!img2.naturalWidth || !img2.naturalHeight) {
        statusArquivo('Imagem recusada: "' + nome + '" abriu vazia ' +
          '(0 px). Busque outra foto/logo.', true);
        return;
      }
      aceitarImagem(img2, nome, img2.naturalWidth, img2.naturalHeight);
    };
    img2.onerror = function () {
      statusArquivo('Imagem recusada: "' + nome + '" não abriu como ' +
        'PNG/JPG (arquivo corrompido ou formato trocado). Busque ' +
        'outra imagem.', true);
    };
    img2.src = url2;
  }

  /* ---------- controles ---------- */
  function sincronizarControles() {
    $('mcTexto').value = estado.texto;
    $('mcFonte').value = estado.fonte;
    $('mcCorTexto').value = estado.corTexto;
    [['mcTextoX', 'textoX', ' mm'], ['mcTextoY', 'textoY', ' mm'],
     ['mcTextoTam', 'textoTam', ' mm'], ['mcArteX', 'arteX', ' mm'],
     ['mcArteY', 'arteY', ' mm'],
     ['mcArteLargura', 'arteLargura', ' mm'],
     ['mcGiro', 'giro', '°']].forEach(function (r) {
      $(r[0]).value = estado[r[1]];
      $(r[0] + 'Val').textContent =
        String(estado[r[1]]).replace('.', ',') + r[2];
    });
    $('mcCorCorpo').value = estado.corCorpo;
    $('mcCorAlca').value = estado.corAlca;
    $('mcCorInterior').value = estado.corInterior;
    $('mcFundo').value = estado.fundo;
    $('mcFundoCor').value = estado.fundoCor;
    $('mcEspelhar').checked = !!estado.espelhar;
    $('mcCustoBranco').value = estado.custoBranco;
    $('mcMaoMin').value = estado.maoMin;
  }
  function paleta(idCaixa, chave) {
    var caixa = $(idCaixa);
    PALETA.forEach(function (cor) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cn-cor-amostra';
      b.style.background = cor; b.title = cor;
      b.setAttribute('aria-label', 'Cor ' + cor);
      b.addEventListener('click', function () {
        estado[chave] = cor; sincronizarControles(); atualizar();
      });
      caixa.appendChild(b);
    });
  }
  function ligar() {
    if (!$('abaCaneca')) return;
    paleta('mcPaletaCorpo', 'corCorpo');
    paleta('mcPaletaAlca', 'corAlca');
    paleta('mcPaletaInterior', 'corInterior');
    paleta('mcPaletaTexto', 'corTexto');
    $('mcTexto').addEventListener('input', function () {
      estado.texto = this.value; atualizar();
    });
    $('mcFonte').addEventListener('change', function () {
      estado.fonte = this.value; atualizar();
    });
    [['mcCorTexto', 'corTexto'], ['mcCorCorpo', 'corCorpo'],
     ['mcCorAlca', 'corAlca'], ['mcCorInterior', 'corInterior'],
     ['mcFundoCor', 'fundoCor']].forEach(function (r) {
      $(r[0]).addEventListener('input', function () {
        estado[r[1]] = this.value; atualizar();
      });
    });
    [['mcTextoX', 'textoX'], ['mcTextoY', 'textoY'],
     ['mcTextoTam', 'textoTam'], ['mcArteX', 'arteX'],
     ['mcArteY', 'arteY'], ['mcArteLargura', 'arteLargura'],
     ['mcGiro', 'giro']].forEach(function (r) {
      $(r[0]).addEventListener('input', function () {
        estado[r[1]] = parseFloat(this.value);
        sincronizarControles(); atualizar();
      });
    });
    $('mcFundo').addEventListener('change', function () {
      estado.fundo = this.value; atualizar();
    });
    $('mcEspelhar').addEventListener('change', function () {
      estado.espelhar = this.checked; atualizar();
    });
    $('mcCustoBranco').addEventListener('input', function () {
      estado.custoBranco = this.value; mostrarPreco(); salvar();
    });
    $('mcMaoMin').addEventListener('input', function () {
      estado.maoMin = parseFloat(this.value) || 0;
      mostrarPreco(); salvar();
    });
    $('mcBuscarBtn').addEventListener('click', function () {
      $('mcArquivo').click();
    });
    $('mcArquivo').addEventListener('change', function () {
      processarArquivo(this.files[0]); this.value = '';
    });
    $('mcRemover').addEventListener('click', function () {
      imagem = null;
      statusArquivo('Imagem removida. Busque outra foto/logo ou fique ' +
        'só com o texto.', false);
      atualizar();
    });
    $('mcPrecoBtn').addEventListener('click', mostrarPreco);
    $('mcBaixarArte').addEventListener('click', function () {
      if (!validar()) { atualizar(); return; }
      var canvas = document.createElement('canvas');
      desenharArte(canvas, DPI / 25.4,
        { fundo: true, espelhar: estado.espelhar });
      canvas.toBlob(function (blob) {
        pngComDpi(blob, DPI, function (final) {
          baixar(final, 'caneca-' + slug(estado.texto) + '-' +
            AREA_W + 'x' + AREA_H + 'mm-' + DPI + 'dpi' +
            (estado.espelhar ? '-espelhado' : '') + '.png');
        });
      }, 'image/png');
    });
    $('mcBaixarMockup').addEventListener('click', function () {
      if (!validar()) { atualizar(); return; }
      var canvas = document.createElement('canvas');
      desenharMockup(canvas);
      var grande = document.createElement('canvas');
      grande.width = 1200; grande.height = 933;
      grande.getContext('2d').drawImage(canvas, 0, 0, 1200, 933);
      grande.toBlob(function (blob) {
        baixar(blob, 'caneca-' + slug(estado.texto) + '-mockup.png');
      }, 'image/png');
    });
    /* arrastar na arte plana move foto/texto */
    var plana = $('mcPlana'), arrasto = null;
    function posMm(ev) {
      var r = plana.getBoundingClientRect();
      return { x: (ev.clientX - r.left) / r.width * AREA_W,
               y: (ev.clientY - r.top) / r.height * AREA_H };
    }
    plana.addEventListener('pointerdown', function (ev) {
      var p = posMm(ev), ci = caixaImagem();
      var ctxTmp = document.createElement('canvas').getContext('2d');
      var mt = medirTexto(ctxTmp, 4);
      if (ci && p.x >= ci.x && p.x <= ci.x + ci.w &&
          p.y >= ci.y && p.y <= ci.y + ci.h)
        arrasto = { qual: 'arte', dx: estado.arteX - p.x,
                    dy: estado.arteY - p.y };
      else if (mt && Math.abs(p.x - estado.textoX) <= mt.largMm / 2 &&
          Math.abs(p.y - estado.textoY) <= Math.max(6, mt.altMm / 2))
        arrasto = { qual: 'texto', dx: estado.textoX - p.x,
                    dy: estado.textoY - p.y };
      if (arrasto) {
        try { plana.setPointerCapture(ev.pointerId); } catch (e) {}
        ev.preventDefault();
      }
    });
    plana.addEventListener('pointermove', function (ev) {
      if (!arrasto) return;
      var p = posMm(ev);
      if (arrasto.qual === 'arte') {
        estado.arteX = Math.round((p.x + arrasto.dx) * 2) / 2;
        estado.arteY = Math.round((p.y + arrasto.dy) * 2) / 2;
      } else {
        estado.textoX = Math.round((p.x + arrasto.dx) * 2) / 2;
        estado.textoY = Math.round((p.y + arrasto.dy) * 2) / 2;
      }
      sincronizarControles(); atualizar();
    });
    ['pointerup', 'pointercancel'].forEach(function (t) {
      plana.addEventListener(t, function () { arrasto = null; });
    });
    /* arrastar no mockup gira a caneca */
    var mock = $('mcCanvas'), giroArrasto = null;
    mock.addEventListener('pointerdown', function (ev) {
      giroArrasto = { x: ev.clientX, giro: estado.giro };
      try { mock.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    });
    mock.addEventListener('pointermove', function (ev) {
      if (!giroArrasto) return;
      var g = giroArrasto.giro + (ev.clientX - giroArrasto.x) * 0.6;
      g = ((g + 540) % 360) - 180;
      estado.giro = Math.round(g);
      sincronizarControles(); atualizar();
    });
    ['pointerup', 'pointercancel'].forEach(function (t) {
      mock.addEventListener(t, function () { giroArrasto = null; });
    });
    sincronizarControles();
    atualizar();
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', ligar);
  else ligar();

  window.Caneca = { estado: estado, preco: preco, atualizar: atualizar,
    dimensoes: { areaMm: [AREA_W, AREA_H], dpi: DPI,
                 px: [PX_W, PX_H], margemMm: MARGEM },
    temImagem: function () { return !!imagem; } };
})();
