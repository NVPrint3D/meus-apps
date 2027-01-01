/* NVPrint3d Personalizados — visor 3D do Kit Escolar.
   Marco, 28/12/2026 23:04: "já ver o que vai sair, e não algo parecido".
   Renderiza em WebGL a GEOMETRIA EXATA gerada (trisBase/trisLetras, as
   mesmas malhas do projeto 3MF/STL), letras montadas sobre a base, nas
   cores escolhidas, atualizando ao digitar. Só fundo/sombra são cenário.
   Sem WebGL no aparelho, cai p/ vista de cima reserva, declarada na tela.
   Não é foto da peça impressa. */
(function () {
  'use strict';
  var LARG = 1200, ALT = 1330;
  /* padrão DE FRENTE (inclina 90 = vista de cima/frente, sem corte):
     Marco, 29/12: mesa inclinada pequena cortava/sobrepunha na tela. */
  var estado = { alunoIdx: 0, itemId: '__mesa__', fundo: 'claro', zoom: 1, giro: 0, inclina: 90 };
  try {
    var salvo = JSON.parse(localStorage.getItem('nvprint3d_personalizados_visor') || 'null');
    if (salvo && salvo.fundo) estado.fundo = salvo.fundo;
  } catch (e) { /* segue no claro */ }

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function mm(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }

  function hexRgb(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return [37, 99, 235];
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function cor(rgb, alfa) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (alfa == null ? 1 : alfa) + ')';
  }
  function escurecer(rgb, f) {
    return [Math.round(rgb[0] * f), Math.round(rgb[1] * f), Math.round(rgb[2] * f)];
  }
  function clarear(rgb, f) {
    return rgb.map(function (v) { return Math.round(v + (255 - v) * f); });
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* Máscara (grade de 0,25 mm) -> canvas tingido, topo para cima. */
  function tingir(mascara, cols, rows, rgb) {
    var c = document.createElement('canvas');
    c.width = cols; c.height = rows;
    var ctx = c.getContext('2d');
    var img = ctx.createImageData(cols, rows);
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      if (!mascara[j * cols + i]) continue;
      var d = ((rows - 1 - j) * cols + i) * 4;
      img.data[d] = rgb[0]; img.data[d + 1] = rgb[1];
      img.data[d + 2] = rgb[2]; img.data[d + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  /* Peça pronta p/ desenhar: topo (base com luz + letras em relevo com
     sombra) e silhueta escura p/ extrudar a espessura. */
  function montarPeca(g, t) {
    var pxMm = 8;
    var w = Math.round(g.item.W * pxMm), h = Math.round(g.item.H * pxMm);
    var rgbBase = hexRgb(t.corBaseHex), rgbLetras = hexRgb(t.corLetrasHex);
    var baseMini = tingir(g.baseM, g.cols, g.rows, rgbBase);
    var letrasMini = tingir(g.letrasM, g.cols, g.rows, rgbLetras);
    var sombraLetras = tingir(g.letrasM, g.cols, g.rows, escurecer(rgbBase, 0.45));
    var silhueta = document.createElement('canvas');
    silhueta.width = w; silhueta.height = h;
    var sctx = silhueta.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(tingir(g.baseM, g.cols, g.rows, escurecer(rgbBase, 0.55)), 0, 0, w, h);

    var topo = document.createElement('canvas');
    topo.width = w; topo.height = h;
    var ctx = topo.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(baseMini, 0, 0, w, h);
    /* luz suave de cima p/ dar volume de plástico impresso */
    ctx.globalCompositeOperation = 'source-atop';
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.20)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    /* linhas de camada discretas */
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    for (var y = 0; y < h; y += Math.max(3, pxMm * 0.8)) ctx.fillRect(0, y, w, 1);
    ctx.globalCompositeOperation = 'source-over';
    /* escala da régua já vem em relevo dentro de letrasM (v11) */
    /* letras em relevo: sombra deslocada + topo claro */
    ctx.globalAlpha = 0.45;
    ctx.drawImage(sombraLetras, pxMm * 0.28, pxMm * 0.34, w, h);
    ctx.globalAlpha = 1;
    ctx.drawImage(letrasMini, 0, -pxMm * 0.08, w, h);
    return { topo: topo, silhueta: silhueta };
  }

  function pontoTransformado(px, py, cx, cy, giroRad, escalaY) {
    var dx = px - cx, dy = (py - cy) * escalaY;
    return {
      x: cx + dx * Math.cos(giroRad) - dy * Math.sin(giroRad),
      y: cy + dx * Math.sin(giroRad) + dy * Math.cos(giroRad)
    };
  }

  /* Desenha a peça centrada em (cx,cy) com largura pw, espessura e sombra. */
  function desenharPeca(ctx, peca, g, cx, cy, pw, giroDeg, inclina) {
    var escala = pw / g.item.W;
    var ph = g.item.H * escala;
    var escalaY = 1 - (inclina / 60) * 0.22;
    var giro = giroDeg * Math.PI / 180;
    var espessuraPx = Math.max(4, (g.item.base + g.item.letra) * escala * 0.9);
    /* sombra no chão */
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + ph * escalaY / 2 + espessuraPx + 16, pw * 0.46, Math.max(12, ph * 0.10), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(giro);
    ctx.scale(1, escalaY);
    for (var s = Math.round(espessuraPx); s >= 1; s -= 2) {
      ctx.drawImage(peca.silhueta, -pw / 2, -ph / 2 + s, pw, ph);
    }
    ctx.drawImage(peca.topo, -pw / 2, -ph / 2, pw, ph);
    ctx.restore();
    return { x: cx - pw / 2, y: cy - ph / 2, w: pw, h: ph, escala: escala, escalaY: escalaY, giro: giro, cx: cx, cy: cy };
  }

  function cotas(ctx, ret, g, escuro) {
    var corLinha = escuro ? 'rgba(226,232,240,0.85)' : 'rgba(51,65,85,0.85)';
    var yCota = ret.cy + ret.h * ret.escalaY / 2 + 44;
    var xCota = ret.cx + ret.w / 2 + 34;
    ctx.save();
    ctx.strokeStyle = corLinha; ctx.fillStyle = corLinha;
    ctx.lineWidth = 2; ctx.font = '600 24px Arial, sans-serif';
    /* largura */
    ctx.beginPath();
    ctx.moveTo(ret.cx - ret.w / 2, yCota); ctx.lineTo(ret.cx + ret.w / 2, yCota);
    ctx.moveTo(ret.cx - ret.w / 2, yCota - 8); ctx.lineTo(ret.cx - ret.w / 2, yCota + 8);
    ctx.moveTo(ret.cx + ret.w / 2, yCota - 8); ctx.lineTo(ret.cx + ret.w / 2, yCota + 8);
    ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(mm(g.item.W) + ' mm', ret.cx, yCota + 8);
    /* altura */
    var yTopo = ret.cy - ret.h * ret.escalaY / 2, yBase = ret.cy + ret.h * ret.escalaY / 2;
    ctx.beginPath();
    ctx.moveTo(xCota, yTopo); ctx.lineTo(xCota, yBase);
    ctx.moveTo(xCota - 8, yTopo); ctx.lineTo(xCota + 8, yTopo);
    ctx.moveTo(xCota - 8, yBase); ctx.lineTo(xCota + 8, yBase);
    ctx.stroke();
    ctx.save();
    ctx.translate(xCota + 30, ret.cy);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(mm(g.item.H) + ' mm', 0, 0);
    ctx.restore();
    ctx.restore();
  }

  /* ---------- contextos desenhados (próprios, simples) ---------- */
  function contextoMochila(ctx, escuro) {
    ctx.save();
    /* alças laterais */
    ctx.strokeStyle = escuro ? '#334155' : '#475569';
    ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(360, 260); ctx.quadraticCurveTo(268, 430, 352, 600); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(840, 260); ctx.quadraticCurveTo(932, 430, 848, 600); ctx.stroke();
    /* corpo */
    var grad = ctx.createLinearGradient(0, 140, 0, 700);
    grad.addColorStop(0, escuro ? '#155e75' : '#0e7490');
    grad.addColorStop(1, escuro ? '#164e63' : '#155e75');
    ctx.fillStyle = grad;
    rr(ctx, 340, 150, 520, 545, 110); ctx.fill();
    /* alça de mão */
    ctx.strokeStyle = escuro ? '#164e63' : '#155e75'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(600, 158, 62, Math.PI, 0); ctx.stroke();
    /* zíper principal */
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5; ctx.setLineDash([10, 7]);
    ctx.beginPath(); ctx.arc(600, 330, 218, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.setLineDash([]);
    /* bolso frontal */
    ctx.fillStyle = escuro ? 'rgba(8,47,73,0.75)' : 'rgba(8,47,73,0.55)';
    rr(ctx, 440, 430, 320, 215, 46); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 4; ctx.setLineDash([9, 6]);
    ctx.beginPath(); ctx.moveTo(462, 478); ctx.lineTo(738, 478); ctx.stroke();
    ctx.setLineDash([]);
    /* argola lateral onde a tag pendura */
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(858, 330, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    return { pendura: { x: 858, y: 356 } };
  }

  function contextoChaveiro(ctx, escuro) {
    ctx.save();
    /* argola */
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.arc(320, 300, 105, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(320, 300, 105, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
    /* duas chaves penduradas */
    function chave(x, y, ang, tam, corChave) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.strokeStyle = corChave; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = corChave;
      ctx.fillRect(-7, 30, 14, tam);
      ctx.fillRect(7, 30 + tam - 46, 30, 13);
      ctx.fillRect(7, 30 + tam - 20, 24, 13);
      ctx.restore();
    }
    chave(232, 430, -0.42, 215, escuro ? '#d6b25e' : '#c9a227');
    chave(356, 446, 0.30, 178, '#9aa7b8');
    ctx.restore();
    return { pendura: { x: 408, y: 356 } };
  }

  /* ---------- ponteira: cena com lápis/caneta encaixado ---------- */
  function formaTopo(ctx, modelo, cx, cy, tam, rgb) {
    ctx.save();
    ctx.fillStyle = cor(rgb);
    ctx.strokeStyle = cor(escurecer(rgb, 0.55));
    ctx.lineWidth = Math.max(2, tam * 0.03);
    var r = tam / 2;
    ctx.beginPath();
    if (modelo === 'topo-coracao') {
      ctx.moveTo(cx, cy + r * 0.95);
      ctx.bezierCurveTo(cx - r * 1.5, cy + r * 0.05, cx - r * 0.95, cy - r * 1.05, cx, cy - r * 0.38);
      ctx.bezierCurveTo(cx + r * 0.95, cy - r * 1.05, cx + r * 1.5, cy + r * 0.05, cx, cy + r * 0.95);
    } else if (modelo === 'topo-foguete') {
      ctx.moveTo(cx, cy - r * 1.05);
      ctx.bezierCurveTo(cx + r * 0.62, cy - r * 0.4, cx + r * 0.7, cy + r * 0.25, cx + r * 0.55, cy + r * 0.62);
      ctx.lineTo(cx + r * 1.02, cy + r * 1.02);
      ctx.lineTo(cx + r * 0.45, cy + r * 0.88);
      ctx.lineTo(cx + r * 0.42, cy + r * 1.05);
      ctx.lineTo(cx - r * 0.42, cy + r * 1.05);
      ctx.lineTo(cx - r * 0.45, cy + r * 0.88);
      ctx.lineTo(cx - r * 1.02, cy + r * 1.02);
      ctx.lineTo(cx - r * 0.55, cy + r * 0.62);
      ctx.bezierCurveTo(cx - r * 0.7, cy + r * 0.25, cx - r * 0.62, cy - r * 0.4, cx, cy - r * 1.05);
    } else { /* estrela */
      for (var k = 0; k < 10; k++) {
        var rr2 = k % 2 === 0 ? r : r * 0.48;
        var a = -Math.PI / 2 + k * Math.PI / 5;
        var x = cx + rr2 * Math.cos(a), y = cy + rr2 * Math.sin(a);
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (modelo === 'topo-foguete') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(cx, cy - r * 0.18, r * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function figuraTingida(item, rgb) {
    if (!item.figura) return null;
    return tingir(item.figura.mascara, item.figura.cols, item.figura.rows, rgb);
  }

  function lapisHorizontal(ctx, x0, x1, cy, esp, formato, pontaDireita, borrachaEsquerda) {
    ctx.save();
    var grad = ctx.createLinearGradient(0, cy - esp / 2, 0, cy + esp / 2);
    grad.addColorStop(0, '#fde68a'); grad.addColorStop(0.5, '#f59e0b'); grad.addColorStop(1, '#b45309');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, cy - esp / 2, x1 - x0, esp);
    ctx.strokeStyle = 'rgba(120,53,15,0.45)'; ctx.lineWidth = 3;
    var facetas = formato === 'hexagonal' || formato === 'pentagonal' ? [-0.22, 0.22]
      : formato === 'triangular' ? [0.05] : [];
    facetas.forEach(function (f) {
      ctx.beginPath(); ctx.moveTo(x0, cy + esp * f); ctx.lineTo(x1, cy + esp * f); ctx.stroke();
    });
    if (!facetas.length) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x0, cy - esp * 0.30, x1 - x0, esp * 0.16);
    }
    if (borrachaEsquerda) {
      ctx.fillStyle = '#f9a8d4'; rr(ctx, x0 - 52, cy - esp / 2, 54, esp, 10); ctx.fill();
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(x0 - 4, cy - esp / 2, 28, esp);
    }
    if (pontaDireita) {
      ctx.fillStyle = '#fde9c8';
      ctx.beginPath();
      ctx.moveTo(x1, cy - esp / 2); ctx.lineTo(x1 + 118, cy); ctx.lineTo(x1, cy + esp / 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(x1 + 82, cy - esp * 0.14); ctx.lineTo(x1 + 118, cy); ctx.lineTo(x1 + 82, cy + esp * 0.14);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function insetSecao(ctx, t, escuro) {
    var lados = t.formato === 'triangular' ? 3 : t.formato === 'pentagonal' ? 5
      : t.formato === 'hexagonal' ? 6 : 0;
    var universal = t.formato.indexOf('universal') === 0;
    ctx.save();
    var sx = 1052, sy = 226, sr = 62;
    ctx.fillStyle = escuro ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.85)';
    rr(ctx, sx - 92, sy - 92, 184, 228, 18); ctx.fill();
    ctx.strokeStyle = escuro ? 'rgba(226,232,240,0.4)' : 'rgba(100,116,139,0.4)';
    ctx.lineWidth = 2; rr(ctx, sx - 92, sy - 92, 184, 228, 18); ctx.stroke();
    ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 4;
    ctx.beginPath();
    if (lados) {
      for (var v = 0; v < lados; v++) {
        var a = (lados === 3 || lados === 5 ? -Math.PI / 2 : 0) + v * 2 * Math.PI / lados;
        var vx = sx + sr * Math.cos(a), vy = sy + sr * Math.sin(a);
        if (v === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
    } else {
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    }
    ctx.fill(); ctx.stroke();
    if (universal) {
      ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(sx, sy, sr + 16, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = escuro ? '#e2e8f0' : '#334155';
    ctx.font = '600 18px Arial, sans-serif'; ctx.textAlign = 'center';
    var rotulo = universal
      ? (t.formato === 'universal-p' ? 'Universal P' : 'Universal G')
      : lados === 3 ? 'Triangular 3 lados'
      : lados === 5 ? 'Pentagonal 5 lados'
      : lados === 6 ? 'Hexagonal 6 lados' : 'Redondo / liso';
    ctx.fillText(rotulo, sx, sy + 96);
    ctx.font = '500 19px Arial, sans-serif';
    ctx.fillText(universal
      ? (t.formato === 'universal-p' ? '≈7–10,5 mm' : '≈10–14 mm')
      : mm(t.medidaMm) + ' mm', sx, sy + 122);
    ctx.restore();
  }

  function cenaPonteira(ctx, d, escuro) {
    var t = d.t, item = d.item;
    var par = window.KitEscolar.parametrosPonteira(item);
    var rgbBase = hexRgb(t.corBaseHex), rgbLetras = hexRgb(t.corLetrasHex);
    var escala = 11 * estado.zoom;
    var compPx = 38 * escala;
    var altPx = par.larguraExt * escala;
    var cy = 452;
    var protetora = par.tipo === 'protetora';
    var xFechado = protetora ? 600 + compPx / 2 : 600 - compPx / 2;
    var xBoca = protetora ? 600 - compPx / 2 : 600 + compPx / 2;
    var x0 = Math.min(xFechado, xBoca);
    var espLapis = Math.max(36, (par.universal
      ? (par.universal === 'p' ? 8.5 : 12) : t.medidaMm) * escala * 0.92);

    ctx.save();
    ctx.translate(600, cy);
    ctx.rotate(estado.giro * Math.PI / 180);
    ctx.scale(1, 1 - (estado.inclina / 60) * 0.18);
    ctx.translate(-600, -cy);

    /* lápis atrás da ponteira */
    if (protetora) lapisHorizontal(ctx, 150, xBoca + 130, cy, espLapis, t.formato, false, true);
    else lapisHorizontal(ctx, xBoca - 130, 1010, cy, espLapis, t.formato, true, false);

    /* sombra */
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.beginPath();
    ctx.ellipse(600, cy + altPx / 2 + 26, compPx * 0.52, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    /* corpo do tubo */
    var grad = ctx.createLinearGradient(0, cy - altPx / 2, 0, cy + altPx / 2);
    grad.addColorStop(0, cor(clarear(rgbBase, 0.35)));
    grad.addColorStop(0.45, cor(rgbBase));
    grad.addColorStop(1, cor(escurecer(rgbBase, 0.55)));
    ctx.fillStyle = grad;
    rr(ctx, x0, cy - altPx / 2, compPx, altPx, altPx * 0.30);
    ctx.fill();
    ctx.strokeStyle = cor(escurecer(rgbBase, 0.45)); ctx.lineWidth = 3;
    rr(ctx, x0, cy - altPx / 2, compPx, altPx, altPx * 0.30);
    ctx.stroke();
    /* boca do tubo (anel escuro na abertura) */
    ctx.fillStyle = cor(escurecer(rgbBase, 0.35));
    ctx.beginPath();
    ctx.ellipse(xBoca, cy, 13, altPx / 2 - 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15,23,42,0.55)';
    ctx.beginPath();
    ctx.ellipse(xBoca, cy, 8, Math.max(10, espLapis / 2), 0, 0, Math.PI * 2);
    ctx.fill();
    /* fendas longitudinais da universal */
    if (par.universal) {
      ctx.strokeStyle = 'rgba(15,23,42,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      [-0.30, 0.30].forEach(function (f) {
        var y = cy + altPx * f;
        var xa = protetora ? x0 + 8 : x0 + compPx * 0.45;
        var xb = protetora ? x0 + compPx * 0.55 : x0 + compPx - 8;
        ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke();
      });
    }
    /* face plana com o nome */
    var faceLarg = compPx * 0.76, faceAlt = Math.min(altPx * 0.72, 9.6 * escala + 26);
    var faceX = 600 - faceLarg / 2, faceY = cy - faceAlt / 2;
    ctx.fillStyle = cor(clarear(rgbBase, 0.16));
    rr(ctx, faceX, faceY, faceLarg, faceAlt, 16); ctx.fill();
    ctx.strokeStyle = cor(escurecer(rgbBase, 0.4)); ctx.lineWidth = 2.5;
    rr(ctx, faceX, faceY, faceLarg, faceAlt, 16); ctx.stroke();
    var nomeCurto = window.KitEscolar.nomeCurto(d.nome);
    /* mesma fonte embutida e mesmo tamanho % da máscara/STL */
    var familia = window.KitEscolar.fonteValida(item.fonteId).familia;
    var fonte = faceAlt * 0.62;
    ctx.font = fonte + 'px ' + familia;
    while (ctx.measureText(nomeCurto).width > faceLarg - 26 && fonte > 18) {
      fonte -= 3;
      ctx.font = fonte + 'px ' + familia;
    }
    fonte = fonte * Math.min(item.tamanhoPct || 100, 100) / 100;
    ctx.font = fonte + 'px ' + familia;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = cor(escurecer(rgbBase, 0.5), 0.55);
    ctx.fillText(nomeCurto, 600 + 3, cy + 4);
    ctx.fillStyle = cor(rgbLetras);
    ctx.fillText(nomeCurto, 600, cy);

    /* topo decorativo ou figura SVG no extremo fechado */
    var temTopo = item.figura || (item.modelo && item.modelo !== 'classica');
    if (temTopo) {
      var dirTopo = protetora ? 1 : -1;
      var topoCx = xFechado + dirTopo * 74;
      var topoTam = 128;
      ctx.strokeStyle = cor(escurecer(rgbBase, 0.4)); ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(xFechado, cy); ctx.lineTo(topoCx, cy); ctx.stroke();
      if (item.figura) {
        var figCanvas = figuraTingida(item, rgbLetras);
        var fw = topoTam, fh = topoTam / item.figura.aspecto;
        if (fh > topoTam) { fh = topoTam; fw = topoTam * item.figura.aspecto; }
        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.35)'; ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 3;
        ctx.drawImage(figCanvas, topoCx - fw / 2, cy - fh / 2, fw, fh);
        ctx.restore();
      } else {
        formaTopo(ctx, item.modelo, topoCx, cy, topoTam, rgbLetras);
      }
    }
    ctx.restore();

    /* cotas: comprimento e diâmetro externo */
    ctx.save();
    var corLinha = escuro ? 'rgba(226,232,240,0.85)' : 'rgba(51,65,85,0.85)';
    ctx.strokeStyle = corLinha; ctx.fillStyle = corLinha;
    ctx.lineWidth = 2; ctx.font = '600 24px Arial, sans-serif';
    var yCota = cy + altPx / 2 + 58;
    ctx.beginPath();
    ctx.moveTo(x0, yCota); ctx.lineTo(x0 + compPx, yCota);
    ctx.moveTo(x0, yCota - 8); ctx.lineTo(x0, yCota + 8);
    ctx.moveTo(x0 + compPx, yCota - 8); ctx.lineTo(x0 + compPx, yCota + 8);
    ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('38 mm', 600, yCota + 8);
    var xCota = x0 + compPx + 42;
    if (protetora) xCota = x0 - 42;
    ctx.beginPath();
    ctx.moveTo(xCota, cy - altPx / 2); ctx.lineTo(xCota, cy + altPx / 2);
    ctx.moveTo(xCota - 8, cy - altPx / 2); ctx.lineTo(xCota + 8, cy - altPx / 2);
    ctx.moveTo(xCota - 8, cy + altPx / 2); ctx.lineTo(xCota + 8, cy + altPx / 2);
    ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('Ø ' + mm(par.larguraExt), xCota, cy - altPx / 2 - 10);
    ctx.restore();

    insetSecao(ctx, t, escuro);
  }

  function contextoCaderno(ctx, escuro) {
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.25)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.fillStyle = escuro ? '#e7e5e4' : '#ffffff';
    rr(ctx, 130, 150, 940, 540, 16); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(59,130,246,0.45)'; ctx.lineWidth = 2;
    for (var y = 218; y < 660; y += 44) {
      ctx.beginPath(); ctx.moveTo(205, y); ctx.lineTo(1035, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220,38,38,0.55)';
    ctx.beginPath(); ctx.moveTo(205, 158); ctx.lineTo(205, 682); ctx.stroke();
    /* espiral */
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6;
    for (var sy = 196; sy < 670; sy += 52) {
      ctx.beginPath(); ctx.arc(132, sy, 17, Math.PI * 0.4, Math.PI * 1.6); ctx.stroke();
      ctx.fillStyle = escuro ? '#a8a29e' : '#e5e7eb';
      ctx.beginPath(); ctx.arc(152, sy, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function contextoLivro(ctx, escuro) {
    ctx.save();
    /* capa */
    ctx.fillStyle = escuro ? '#7c2d12' : '#9a3412';
    rr(ctx, 150, 168, 900, 520, 22); ctx.fill();
    /* páginas */
    function pagina(esquerda) {
      var x0 = esquerda ? 178 : 602, x1 = esquerda ? 598 : 1022;
      ctx.fillStyle = escuro ? '#f5f0e6' : '#fffdf5';
      ctx.beginPath();
      ctx.moveTo(x0, 196);
      ctx.quadraticCurveTo((x0 + x1) / 2, 172, x1, 196);
      ctx.lineTo(x1, 648);
      ctx.quadraticCurveTo((x0 + x1) / 2, 672, x0, 648);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(100,116,139,0.5)'; ctx.lineWidth = 3;
      for (var i = 0; i < 9; i++) {
        var y = 252 + i * 44;
        var recuo = (i % 3 === 2) ? 70 : 0;
        ctx.beginPath();
        ctx.moveTo(x0 + 34, y);
        ctx.lineTo(x1 - 34 - recuo, y - 6);
        ctx.stroke();
      }
    }
    pagina(true); pagina(false);
    ctx.strokeStyle = 'rgba(120,90,40,0.5)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(600, 192); ctx.lineTo(600, 652); ctx.stroke();
    ctx.restore();
  }

  function contextoEstojo(ctx, escuro) {
    ctx.save();
    /* lápis espiando atrás */
    [[330, -0.18, '#dc2626'], [430, -0.06, '#2563eb'], [760, 0.10, '#16a34a'], [855, 0.20, '#f59e0b']]
      .forEach(function (p) {
        ctx.save(); ctx.translate(p[0], 330); ctx.rotate(p[1]);
        ctx.fillStyle = p[2]; ctx.fillRect(-15, -190, 30, 210);
        ctx.fillStyle = '#fde9c8';
        ctx.beginPath(); ctx.moveTo(-15, -190); ctx.lineTo(0, -238); ctx.lineTo(15, -190); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.beginPath(); ctx.moveTo(-6, -214); ctx.lineTo(0, -238); ctx.lineTo(6, -214); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
    /* corpo do estojo */
    var grad = ctx.createLinearGradient(0, 310, 0, 640);
    grad.addColorStop(0, escuro ? '#5b21b6' : '#7c3aed');
    grad.addColorStop(1, escuro ? '#4c1d95' : '#6d28d9');
    ctx.shadowColor = 'rgba(15,23,42,0.3)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
    ctx.fillStyle = grad;
    rr(ctx, 165, 315, 870, 320, 74); ctx.fill();
    ctx.shadowColor = 'transparent';
    /* zíper */
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 6; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.moveTo(215, 372); ctx.lineTo(985, 372); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e2e8f0';
    rr(ctx, 948, 356, 44, 30, 9); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(970, 402, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function cordao(ctx, de, para, escuro) {
    ctx.save();
    ctx.strokeStyle = escuro ? '#e2e8f0' : '#475569';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(de.x, de.y);
    ctx.quadraticCurveTo((de.x + para.x) / 2, Math.max(de.y, para.y) + 46, para.x, para.y);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(para.x, para.y, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /* ---------- cena principal ---------- */
  var ultimo = null; /* {t, nome, item, exemplo} p/ PNG e legenda */

  function dadosAtuais() {
    var t = window.KitEscolar.lerTela();
    var exemplo = !t.nomes.length;
    var nomes = exemplo ? ['Ana Flávia Souza', 'José Miguel', 'Maria Clara'] : t.nomes;
    if (estado.alunoIdx >= nomes.length) estado.alunoIdx = nomes.length - 1;
    if (estado.alunoIdx < 0) estado.alunoIdx = 0;
    var itens = t.itens.length ? t.itens : window.KitEscolar.ITENS;
    var item = null;
    itens.forEach(function (it) { if (it.id === estado.itemId) item = it; });
    if (!item && estado.itemId !== '__mesa__') { item = itens[0]; estado.itemId = item.id; }
    if (!item) item = { id: '__mesa__', nome: 'Mesa completa', W: 256, H: 256, base: 0, letra: 0 };
    return { t: t, nomes: nomes, nome: nomes[estado.alunoIdx], itens: itens, item: item, exemplo: exemplo };
  }

  function sincronizarSeletores(d) {
    var selAluno = $('mockAluno'), selItem = $('mockItem');
    if (!selAluno || !selItem) return;
    var sigA = d.nomes.join('|') + (d.exemplo ? '#ex' : '');
    if (selAluno.dataset.sig !== sigA) {
      selAluno.dataset.sig = sigA;
      selAluno.innerHTML = d.nomes.map(function (n, i) {
        return '<option value="' + i + '">' + esc(n) + '</option>';
      }).join('');
    }
    selAluno.value = String(estado.alunoIdx);
    var sigI = d.itens.map(function (i) { return i.id + ':' + i.nome; }).join('|');
    if (selItem.dataset.sig !== sigI) {
      selItem.dataset.sig = sigI;
      selItem.innerHTML = '<option value="__mesa__">Mesa completa (kit inteiro)</option>' +
        d.itens.map(function (it) {
        var curto = it.nome.split(' — ')[0];
        return '<option value="' + it.id + '">' + curto + '</option>';
      }).join('');
    }
    selItem.value = estado.itemId;
    var caixaModelo = $('mockModeloCaixa'), selModelo = $('mockModelo');
    var modelosItem = window.KitEscolar.MODELOS[d.item.id];
    if (caixaModelo && selModelo) {
      caixaModelo.style.display = modelosItem ? '' : 'none';
      if (modelosItem) {
        var sigM = d.item.id;
        if (selModelo.dataset.sig !== sigM) {
          selModelo.dataset.sig = sigM;
          selModelo.innerHTML = modelosItem.map(function (m) {
            return '<option value="' + m.id + '">' + esc(m.nome) + '</option>';
          }).join('');
        }
        selModelo.value = d.item.modelo || modelosItem[0].id;
      }
    }
    var caixaTipo = $('mockTipoCaixa'), selTipo = $('mockTipo');
    if (caixaTipo && selTipo) {
      caixaTipo.style.display = d.item.id === 'ponteira-lapis' ? '' : 'none';
      selTipo.value = d.item.tipo || 'tubo';
    }
    var selo = $('visorExemplo');
    if (selo) selo.style.display = d.exemplo ? '' : 'none';
  }

  /* ---------- visor 3D da geometria exata (Marco, 28/12/2026 23:04) ----------
     "já ver o que vai sair, e não algo parecido": renderiza as MESMAS
     malhas (trisBase/trisLetras) que vão p/ o projeto 3MF/STL, letras
     montadas sobre a base, nas cores escolhidas. Só fundo/sombra são
     cenário. Ponteira: tubo real com letras na face plana e topo no
     extremo fechado, como monta depois de colar. */
  var glCanvas = null, gl = null, glProg = null, glFalhou = false;
  function iniciarGL() {
    if (gl || glFalhou) return gl;
    try {
      glCanvas = document.createElement('canvas');
      gl = glCanvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: true }) ||
           glCanvas.getContext('experimental-webgl', { preserveDrawingBuffer: true });
      if (!gl) { glFalhou = true; return null; }
      function shader(tipo, fonte) {
        var s = gl.createShader(tipo);
        gl.shaderSource(s, fonte); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
          throw new Error(gl.getShaderInfoLog(s));
        return s;
      }
      glProg = gl.createProgram();
      gl.attachShader(glProg, shader(gl.VERTEX_SHADER,
        'attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCor;' +
        'uniform mat4 uMvp; uniform mat3 uNor; varying vec3 vNor; varying vec3 vCor;' +
        'void main(){ vNor = uNor * aNor; vCor = aCor;' +
        ' gl_Position = uMvp * vec4(aPos, 1.0); }'));
      gl.attachShader(glProg, shader(gl.FRAGMENT_SHADER,
        'precision mediump float; varying vec3 vNor; varying vec3 vCor;' +
        'uniform float uAlfa; uniform vec3 uCorFixa;' +
        'void main(){ vec3 n = normalize(vNor);' +
        ' vec3 luz = normalize(vec3(-0.45, 0.75, 0.85));' +
        ' float dif = max(dot(n, luz), 0.0);' +
        ' vec3 cor = uCorFixa.r >= 0.0 ? uCorFixa : vCor * (0.42 + 0.68 * dif);' +
        ' gl_FragColor = vec4(cor, uAlfa); }'));
      gl.linkProgram(glProg);
      if (!gl.getProgramParameter(glProg, gl.LINK_STATUS))
        throw new Error('link WebGL');
      gl.useProgram(glProg);
    } catch (e) { gl = null; glFalhou = true; }
    return gl;
  }
  /* partes: [{tris, rgb, mapa(x,y,z)->[x,y,z]}] -> buffers pos/nor/cor */
  function geometriaPeca(g, t) {
    var item = g.item;
    var rgbBase = hexRgb(t.corBaseHex), rgbLetras = hexRgb(t.corLetrasHex);
    var rgbSombra = hexRgb(t.corSombraHex || '#111827');
    if (g.partes) { /* v11: tubo ja sai deitado nas partes, igual a mesa */
      /* geometria exata das partes (2–3 cores), centrada */
      var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
      var partesTris = g.partes.map(function (parte) {
        var tris = parte.tris();
        for (var i = 0; i < tris.length; i += 3) {
          var px = tris[i], py = tris[i + 1];
          if (px < minX) minX = px; if (px > maxX) maxX = px;
          if (py < minY) minY = py; if (py > maxY) maxY = py;
        }
        return { parte: parte, tris: tris };
      });
      var cxm = (minX + maxX) / 2, cym = (minY + maxY) / 2;
      return partesTris.map(function (pt) {
        var dz = pt.parte.dz || 0;
        return {
          tris: pt.tris,
          rgb: pt.parte.cor === 'base' ? rgbBase
            : pt.parte.cor === 'sombra' ? rgbSombra : rgbLetras,
          /* v12: ponteira em T é peça plana deitada (x,y) igual à
             mesa — o mapa antigo (x,z) mostrava só a silhueta lateral
             fina, sem nome nem furo, na vista isolada. */
          mapa: function (x, y, z) { return [x - cxm, y - cym, z + dz]; }
        };
      });
    }
    return [
      { tris: g.trisBase(), rgb: rgbBase,
        mapa: function (x, y, z) { return [x - item.W / 2, y - item.H / 2, z]; } },
      { tris: g.trisLetras(), rgb: rgbLetras,
        mapa: function (x, y, z) {
          return [x - item.W / 2, y - item.H / 2, item.base + z];
        } }
    ];
  }
  function buffersPeca(partes) {
    var total = 0;
    partes.forEach(function (p) { total += p.tris.length / 9; });
    var pos = new Float32Array(total * 9), nor = new Float32Array(total * 9),
        cor = new Float32Array(total * 9);
    var o = 0, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    partes.forEach(function (p) {
      var rgb = [p.rgb[0] / 255, p.rgb[1] / 255, p.rgb[2] / 255];
      for (var t = 0; t < p.tris.length; t += 9) {
        var v = [];
        for (var k = 0; k < 3; k++) {
          v.push(p.mapa(p.tris[t + k * 3], p.tris[t + k * 3 + 1], p.tris[t + k * 3 + 2]));
          for (var a = 0; a < 3; a++) {
            if (v[k][a] < min[a]) min[a] = v[k][a];
            if (v[k][a] > max[a]) max[a] = v[k][a];
          }
        }
        var ux = v[1][0] - v[0][0], uy = v[1][1] - v[0][1], uz = v[1][2] - v[0][2];
        var vx = v[2][0] - v[0][0], vy = v[2][1] - v[0][1], vz = v[2][2] - v[0][2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        var m = Math.hypot(nx, ny, nz) || 1;
        for (var k2 = 0; k2 < 3; k2++) {
          pos[o] = v[k2][0]; pos[o + 1] = v[k2][1]; pos[o + 2] = v[k2][2];
          nor[o] = nx / m; nor[o + 1] = ny / m; nor[o + 2] = nz / m;
          cor[o] = rgb[0]; cor[o + 1] = rgb[1]; cor[o + 2] = rgb[2];
          o += 3;
        }
      }
    });
    return { pos: pos, nor: nor, cor: cor, min: min, max: max, tris: total };
  }
  function rotacionar(p, az, el) {
    var ca = Math.cos(az), sa = Math.sin(az);
    var x = p[0] * ca - p[1] * sa, y = p[0] * sa + p[1] * ca, z = p[2];
    var th = -(90 - el) * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th);
    return [x, y * ct - z * st, y * st + z * ct];
  }
  /* Mesa completa: geometria exata de todas as peças arranjadas na
     mesa 256×256, igual à saída 3MF mesa completa. */
  var ultimosConflitos = [];
  function geometriaMesa(d) {
    var t = d.t;
    var rgbBase = hexRgb(t.corBaseHex), rgbLetras = hexRgb(t.corLetrasHex);
    var rgbSombra = hexRgb(t.corSombraHex || '#111827');
    var partes = [];
    /* placa da mesa (cenário) */
    partes.push({ tris: [0,0,0, 256,0,0, 256,256,0, 0,0,0, 256,256,0, 0,256,0],
      rgb: [71, 85, 105], mapa: function (x, y, z) { return [x - 128, y - 128, z - 0.6]; } });
    /* MESMAS partes/posições da saída 3MF mesa completa */
    var completa = window.KitEscolar.partesMesaCompleta(d.nome, t);
    ultimosConflitos = completa.conflitos || [];
    completa.partes.forEach(function (parte) {
      partes.push({ tris: parte.tris,
        rgb: parte.cor === 'base' ? rgbBase
          : parte.cor === 'sombra' ? rgbSombra : rgbLetras,
        mapa: function (x, y, z) {
          return [parte.dx + x - 128, parte.dy + y - 128, z + (parte.dz || 0)];
        } });
    });
    return partes;
  }
  function contarPecas(t) {
    return window.KitEscolar.totalPecasKit(t);
  }
  /* Desenha a peça exata no retângulo (x,y,w,h) do ctx 2D. */
  function desenhar3D(ctx, x, y, w, h, g, t, azGraus, elGraus, zoom, escuro) {
    return desenhar3DBuf(ctx, x, y, w, h, buffersPeca(geometriaPeca(g, t)),
      azGraus, elGraus, zoom, escuro);
  }
  function desenhar3DBuf(ctx, x, y, w, h, buf, azGraus, elGraus, zoom, escuro) {
    if (!iniciarGL()) return false;
    var az = azGraus * Math.PI / 180;
    /* enquadra pelos cantos projetados da caixa da peça */
    var cantos = [];
    [buf.min[0], buf.max[0]].forEach(function (cx) {
      [buf.min[1], buf.max[1]].forEach(function (cy) {
        [buf.min[2], buf.max[2]].forEach(function (cz) {
          cantos.push(rotacionar([cx, cy, cz], az, elGraus));
        });
      });
    });
    var pMin = [1e9, 1e9], pMax = [-1e9, -1e9];
    cantos.forEach(function (c) {
      pMin[0] = Math.min(pMin[0], c[0]); pMax[0] = Math.max(pMax[0], c[0]);
      pMin[1] = Math.min(pMin[1], c[1]); pMax[1] = Math.max(pMax[1], c[1]);
    });
    var escala = Math.min(w * 0.97 / (pMax[0] - pMin[0]),
                          h * 0.94 / (pMax[1] - pMin[1])) * zoom;
    var centro = [(pMin[0] + pMax[0]) / 2, (pMin[1] + pMax[1]) / 2];
    glCanvas.width = Math.round(w); glCanvas.height = Math.round(h);
    gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    function bufferGL(dados, nome) {
      var b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(glProg, nome);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
      return b;
    }
    var bPos = bufferGL(buf.pos, 'aPos'), bNor = bufferGL(buf.nor, 'aNor'),
        bCor = bufferGL(buf.cor, 'aCor');
    /* matriz: Rz(az) depois Rx(-(90-el)), escala e centro em clip */
    var ca = Math.cos(az), sa = Math.sin(az);
    var th = -(90 - elGraus) * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th);
    /* R = Rx * Rz (colunas) */
    var R = [
      ca, ct * sa, st * sa,
      -sa, ct * ca, st * ca,
      0, -st, ct
    ];
    var sx = 2 * escala / w, sy = 2 * escala / h;
    var mvp = new Float32Array([
      R[0] * sx, R[1] * sy, -0.001 * R[2], 0,
      R[3] * sx, R[4] * sy, -0.001 * R[5], 0,
      R[6] * sx, R[7] * sy, -0.001 * R[8], 0,
      -centro[0] * sx, -centro[1] * sy, 0, 1
    ]);
    var norMat = new Float32Array([R[0], R[1], R[2], R[3], R[4], R[5], R[6], R[7], R[8]]);
    gl.uniformMatrix4fv(gl.getUniformLocation(glProg, 'uMvp'), false, mvp);
    gl.uniformMatrix3fv(gl.getUniformLocation(glProg, 'uNor'), false, norMat);
    /* sombra leve no chão (cenário): mesma malha achatada em z=mínimo */
    var sombra = new Float32Array(buf.pos);
    for (var i = 2; i < sombra.length; i += 3) sombra[i] = buf.min[2];
    var bSombra = bufferGL(sombra, 'aPos');
    gl.uniform1f(gl.getUniformLocation(glProg, 'uAlfa'), escuro ? 0.45 : 0.20);
    gl.uniform3f(gl.getUniformLocation(glProg, 'uCorFixa'), 0.05, 0.08, 0.14);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, buf.tris * 3);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    bufferGL(buf.pos, 'aPos');
    gl.uniform1f(gl.getUniformLocation(glProg, 'uAlfa'), 1);
    gl.uniform3f(gl.getUniformLocation(glProg, 'uCorFixa'), -1, -1, -1);
    gl.drawArrays(gl.TRIANGLES, 0, buf.tris * 3);
    [bPos, bNor, bCor, bSombra].forEach(function (b) { gl.deleteBuffer(b); });
    ctx.drawImage(glCanvas, x, y, w, h);
    return true;
  }

  function renderizar() {
    var cv = $('mockCanvas');
    if (!cv || !window.KitEscolar) return;
    var d = dadosAtuais();
    sincronizarSeletores(d);
    ultimo = d;
    var t = d.t, item = d.item;
    var ehMesaItem = item.id === '__mesa__';
    /* altura de letra REAL: na mesa, a da régua de formas (item
       principal); nunca 0 mm inventado. */
    var g;
    if (ehMesaItem) {
      var itemRef = null;
      t.itens.forEach(function (it) { if (it.id === 'regua') itemRef = it; });
      if (!itemRef) t.itens.forEach(function (it) {
        if (!itemRef && it.id !== 'clipes-tematicos') itemRef = it;
      });
      var gRef = itemRef ? window.KitEscolar.gerarItem(itemRef, d.nome, t.turma) : null;
      g = { item: item, cols: 4, rows: 4, baseM: new Uint8Array(16),
        letrasM: new Uint8Array(16), fonteMm: gRef ? gRef.fonteMm : 0,
        fonteRefNome: itemRef ? itemRef.nome.split(' — ')[0].toLowerCase() : '' };
    } else {
      g = window.KitEscolar.gerarItem(item, d.nome, t.turma);
    }
    /* mesa quadrada ocupa a largura toda: canvas mais alto p/ ela */
    var alturaCanvas = ehMesaItem ? 1330 : 1050;
    if (cv.height !== alturaCanvas) cv.height = alturaCanvas;
    ALT = alturaCanvas;
    var peca = item.id === '__mesa__' ? null : montarPeca(g, t);
    var ctx = cv.getContext('2d');
    var escuro = estado.fundo === 'escuro';
    /* fundo */
    var grad = ctx.createLinearGradient(0, 0, 0, ALT);
    if (escuro) { grad.addColorStop(0, '#1f2937'); grad.addColorStop(1, '#0b1220'); }
    else { grad.addColorStop(0, '#f8fafc'); grad.addColorStop(1, '#dbe4ef'); }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LARG, ALT);
    /* título */
    ctx.fillStyle = escuro ? '#f8fafc' : '#111827';
    ctx.font = '800 46px Arial, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    var titulo = item.id === '__mesa__' ? 'Kit completo na mesa'
      : item.id === 'ponteira-lapis' ? 'Ponteira em T com nome'
      : item.nome.split(' — ')[0];
    ctx.fillText(titulo, 36, 56);
    ctx.font = '500 30px Arial, sans-serif';
    ctx.fillStyle = escuro ? '#cbd5e1' : '#475569';
    var subtitulo = null;
    var espessura = mm(item.base + item.letra);
    var modeloTxt = item.modelo && window.KitEscolar.MODELOS[item.id] &&
      !(item.id === 'ponteira-lapis' && (item.tipo === 'nome-topo' || item.tipo === 'tematica'))
      ? ' · ' + window.KitEscolar.modeloNome(item.id, item.modelo) : '';
    subtitulo = item.id === '__mesa__'
      ? d.nome + (t.turma ? ' · ' + t.turma : '') + ' · ' + contarPecas(t) +
        ' peças · base ' + t.corBaseNome + ' / letras ' + t.corLetrasNome +
        ' · tema ' + window.KitEscolar.temaValido(t.tema).nome + ' · ' + t.material
      : d.nome + (t.turma ? ' · ' + t.turma : '') + modeloTxt +
        ' · ' + (item.dimensoesTexto || mm(item.W) + ' × ' + mm(item.H) + ' × ' + espessura + ' mm') +
        ' · base ' + t.corBaseNome + ' / letras ' + t.corLetrasNome + ' · ' + t.material;
    /* subtítulo em até 2 linhas, fonte legível no celular (v11:
       antes encolhia até 17px numa linha só e sumia) */
    var fonteSub = 31;
    ctx.font = '600 ' + fonteSub + 'px Arial, sans-serif';
    var linhasSub = [subtitulo];
    if (ctx.measureText(subtitulo).width > LARG - 72) {
      var partesSub = subtitulo.split(' · ');
      var l1 = partesSub[0], li = 1;
      while (li < partesSub.length &&
             ctx.measureText(l1 + ' · ' + partesSub[li]).width <= LARG - 72) {
        l1 += ' · ' + partesSub[li]; li++;
      }
      linhasSub = [l1, partesSub.slice(li).join(' · ')];
      while (fonteSub > 25 &&
             Math.max(ctx.measureText(linhasSub[0]).width,
                      ctx.measureText(linhasSub[1]).width) > LARG - 72) {
        fonteSub -= 1;
        ctx.font = '600 ' + fonteSub + 'px Arial, sans-serif';
      }
    }
    ctx.fillText(linhasSub[0], 36, 96);
    if (linhasSub[1]) ctx.fillText(linhasSub[1], 36, 96 + fonteSub + 8);
    var topoDesenho = linhasSub[1] ? 96 + fonteSub + 22 : 104;

    /* geometria exata (mesma malha do 3MF/STL), fundo neutro */
    var ehMesa = item.id === '__mesa__';
    var tubo = item.ponteira && item.tipo !== 'nome-topo' && item.tipo !== 'tematica';
    var desenhado3D = ehMesa
      /* DE FRENTE e GRANDE: mesa quadrada na largura toda do canvas */
      ? desenhar3DBuf(ctx, 8, topoDesenho, LARG - 16, ALT - topoDesenho - 48,
          buffersPeca(geometriaMesa(d)), estado.giro, estado.inclina,
          estado.zoom, escuro)
      : desenhar3D(ctx, 44, topoDesenho + 12, LARG - 88, ALT - topoDesenho - 76,
          g, t, (tubo ? -42 : 0) + estado.giro,
          tubo ? Math.min(estado.inclina, 58) : estado.inclina,
          estado.zoom, escuro);
    if (!desenhado3D) {
      /* reserva sem WebGL: vista de cima das máscaras (declarado) */
      desenharPeca(ctx, peca, g, 600, 450,
        Math.min(920, 330 * item.W / item.H) * estado.zoom, 0, 18);
      ctx.fillStyle = escuro ? '#fca5a5' : '#b91c1c';
      ctx.font = '600 22px Arial, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Este aparelho não abriu o visor 3D: vista de cima reserva.',
        600, 150);
    }
    /* rodapé */
    ctx.fillStyle = escuro ? '#94a3b8' : '#64748b';
    ctx.font = '600 25px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NVPrint3d Personalizados — geometria exata do arquivo', 36, ALT - 24);
    if (d.exemplo) {
      ctx.textAlign = 'right';
      ctx.fillText('nomes de exemplo', LARG - 44, ALT - 28);
    }

    var legenda = $('mockLegenda');
    var conflitosMesa = item.id === '__mesa__' ? ultimosConflitos : [];
    if (legenda && item.id === '__mesa__') {
      legenda.textContent = 'Kit completo de ' + d.nome + ': ' + contarPecas(t) +
        ' peças no kit (' + (contarPecas(t) -
          (t.itens.some(function (i) { return i.id === 'estojo-divisorias'; }) ? 2 : 0)) +
        ' arranjadas nesta mesa 256 × 256), base ' + t.corBaseNome +
        ', letras ' + t.corLetrasNome + ', tema ' +
        window.KitEscolar.temaValido(t.tema).nome + '. É esta mesa que sai no ' +
        'projeto 3MF mesa completa (2 cores AMS/BMCU), de frente igual ' +
        'à saída.' +
        (t.itens.some(function (i) { return i.id === 'estojo-divisorias'; })
          ? ' O estojo com divisórias sai em mesa própria (não cabe aqui):' +
            ' veja em Item → Estojo com divisórias.'
          : '') +
        ' Arraste p/ girar/inclinar se quiser ver em 3D.' +
        (conflitosMesa.length
          ? ' ATENÇÃO: ' + conflitosMesa.join('; ') + '.'
          : ' Sem sobreposição: cada peça no seu lugar.');
    } else if (legenda) {
      legenda.textContent = titulo + ' de ' + d.nome + ': ' +
        (item.dimensoesTexto || mm(item.W) + ' × ' + mm(item.H) + ' × ' + espessura + ' mm') +
        ', base ' + t.corBaseNome + ', letras ' + t.corLetrasNome + ' em relevo' +
        modeloTxt +
        (item.id === 'ponteira-lapis'
          ? ', ' + (t.tipo === 'protetora' ? 'protetora da ponta'
              : t.tipo === 'nome-topo' ? 'nome no topo com contorno'
              : t.tipo === 'tematica' ? 'temática ' + window.KitEscolar.temaValido(t.tema).nome.toLowerCase()
              : 'tubo traseira com nome') +
            ', cavidade ' + (t.formato.indexOf('universal') === 0
              ? t.formato.replace('universal-p', 'universal P ≈7–10,5 mm').replace('universal-g', 'universal G ≈10–14 mm')
              : t.formato + ' ' + mm(t.medidaMm) + ' mm') +
            ' — encaixe só com teste físico no material do aluno.'
          : '.') +
        (item.figura ? ' Figura SVG aplicada em relevo.' : '') +
        ' Fonte ' + window.KitEscolar.fonteNome(item.fonteId) +
        ', letra com ' + mm(g.fonteMm) + ' mm de altura neste item' +
        (t.letraAuto ? ' (tamanho automático).'
          : ' (' + t.letraTamanhoPct + '% do automático).') +
        (d.exemplo ? ' Digite o nome no passo 1 para ver a turma de verdade.' : '');
    }
    var infoMm = $('letraTamanhoMm');
    if (infoMm) infoMm.textContent = g.fonteMm > 0
      ? '— ' + (item.id === '__mesa__'
          ? 'na ' + (g.fonteRefNome || 'régua') + ' da mesa'
          : 'neste item do visor') +
        ': letra de ' + mm(g.fonteMm) + ' mm de altura'
      : '— este item não tem letra (só desenho)';
    /* grade removida na v7: a mesa completa é a prévia */
  }

  function renderizarGrade(d) {
    var grade = $('mockGrade');
    if (!grade) return;
    var t = d.t;
    grade.innerHTML = '';
    d.itens.forEach(function (item) {
      var g = window.KitEscolar.gerarItem(item, d.nome, t.turma);
      var peca = montarPeca(g, t);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mock-mini' + (item.id === estado.itemId ? ' selecionado' : '');
      btn.setAttribute('aria-label', 'Ver ' + item.nome + ' no visor');
      var cv = document.createElement('canvas');
      cv.width = 360; cv.height = 190;
      var ctx = cv.getContext('2d');
      var escuro = estado.fundo === 'escuro';
      var grad = ctx.createLinearGradient(0, 0, 0, 190);
      if (escuro) { grad.addColorStop(0, '#1f2937'); grad.addColorStop(1, '#111827'); }
      else { grad.addColorStop(0, '#f8fafc'); grad.addColorStop(1, '#e2e8f0'); }
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 360, 190);
      desenhar3D(ctx, 6, 4, 348, 182, g, t, item.ponteira && item.tipo !== 'nome-topo' && item.tipo !== 'tematica' ? -42 : -18, 34, 1, escuro);
      btn.appendChild(cv);
      var nomeEl = document.createElement('span');
      nomeEl.className = 'mock-mini-nome';
      nomeEl.textContent = item.id === 'ponteira-lapis' ? 'Ponteira de lápis/caneta'
        : item.id === 'regua' ? 'Régua 15 cm com nome' : item.nome;
      var dimEl = document.createElement('span');
      dimEl.className = 'mock-mini-dim';
      dimEl.textContent = (item.dimensoesTexto ||
        mm(item.W) + ' × ' + mm(item.H) + ' × ' + mm(item.base + item.letra) + ' mm') +
        (item.modelo && window.KitEscolar.MODELOS[item.id]
          ? ' · ' + window.KitEscolar.modeloNome(item.id, item.modelo) : '');
      btn.appendChild(nomeEl);
      btn.appendChild(dimEl);
      btn.addEventListener('click', function () {
        estado.itemId = item.id;
        renderizar();
        var card = $('visorCard');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      grade.appendChild(btn);
    });
  }

  /* ---------- controles ---------- */
  var agendado = null;
  function agendar() {
    if (agendado) return;
    agendado = requestAnimationFrame(function () { agendado = null; renderizar(); });
  }

  function baixarPng() {
    renderizar();
    var cv = $('mockCanvas');
    if (!cv || !ultimo) return;
    var nomeArq = 'mockup-' + ultimo.item.id + '-' + window.KitEscolar.slug(ultimo.nome) + '.png';
    function entregar(blob) {
      if (!blob) return;
      window.__mockUltimoPng = { nome: nomeArq, tamanho: blob.size, tipo: blob.type };
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nomeArq;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }
    if (cv.toBlob) cv.toBlob(entregar, 'image/png');
    else {
      var bin = atob(cv.toDataURL('image/png').split(',')[1]);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      entregar(new Blob([bytes], { type: 'image/png' }));
    }
  }

  function ligar() {
    if (!$('mockCanvas')) return;
    var selAluno = $('mockAluno'), selItem = $('mockItem');
    if (selAluno) selAluno.addEventListener('change', function () {
      estado.alunoIdx = parseInt(selAluno.value, 10) || 0; agendar();
    });
    if (selItem) selItem.addEventListener('change', function () {
      estado.itemId = selItem.value; agendar();
    });
    var selModelo = $('mockModelo');
    if (selModelo) selModelo.addEventListener('change', function () {
      window.KitEscolar.definirModelo(estado.itemId, selModelo.value);
      agendar();
    });
    var selTipo = $('mockTipo');
    if (selTipo) selTipo.addEventListener('change', function () {
      window.KitEscolar.definirTipoPonteira(selTipo.value);
      agendar();
    });
    var zoom = $('mockZoom'), giro = $('mockGiro'), inclina = $('mockInclina');
    if (zoom) zoom.addEventListener('input', function () { estado.zoom = zoom.value / 100; agendar(); });
    if (giro) giro.addEventListener('input', function () { estado.giro = +giro.value; agendar(); });
    if (inclina) inclina.addEventListener('input', function () { estado.inclina = +inclina.value; agendar(); });
    var btnFundo = $('mockFundo');
    function rotuloFundo() {
      if (btnFundo) btnFundo.textContent = estado.fundo === 'escuro' ? 'Fundo claro' : 'Fundo escuro';
    }
    rotuloFundo();
    if (btnFundo) btnFundo.addEventListener('click', function () {
      estado.fundo = estado.fundo === 'escuro' ? 'claro' : 'escuro';
      try { localStorage.setItem('nvprint3d_personalizados_visor', JSON.stringify({ fundo: estado.fundo })); } catch (e) {}
      rotuloFundo(); agendar();
    });
    var btnCentro = $('mockRecentrar');
    if (btnCentro) btnCentro.addEventListener('click', function () {
      estado.zoom = 1; estado.giro = 0; estado.inclina = 90;
      if (zoom) zoom.value = 100;
      if (giro) giro.value = 0;
      if (inclina) inclina.value = 90;
      agendar();
    });
    var btnPng = $('mockBaixarPng');
    if (btnPng) btnPng.addEventListener('click', baixarPng);
    /* arrastar p/ girar e inclinar */
    var cv = $('mockCanvas'), arrastando = null;
    cv.addEventListener('pointerdown', function (e) {
      arrastando = { x: e.clientX, y: e.clientY };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!arrastando) return;
      var dx = e.clientX - arrastando.x, dy = e.clientY - arrastando.y;
      arrastando = { x: e.clientX, y: e.clientY };
      estado.giro = Math.max(-180, Math.min(180, estado.giro + dx * 0.45));
      estado.inclina = Math.max(20, Math.min(90, estado.inclina + dy * 0.30));
      if (giro) giro.value = Math.round(estado.giro);
      if (inclina) inclina.value = Math.round(estado.inclina);
      agendar();
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      cv.addEventListener(ev, function () { arrastando = null; });
    });
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      estado.zoom = Math.max(0.6, Math.min(1.6,
        estado.zoom * (e.deltaY < 0 ? 1.08 : 0.92)));
      if (zoom) zoom.value = Math.round(estado.zoom * 100);
      agendar();
    }, { passive: false });
    var pinca = null;
    cv.addEventListener('touchmove', function (e) {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                         e.touches[0].clientY - e.touches[1].clientY);
      if (pinca) {
        estado.zoom = Math.max(0.6, Math.min(1.6, estado.zoom * d / pinca));
        if (zoom) zoom.value = Math.round(estado.zoom * 100);
        agendar();
      }
      pinca = d;
    }, { passive: false });
    cv.addEventListener('touchend', function () { pinca = null; });
    window.addEventListener('kit-atualizado', agendar);
    renderizar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
  else ligar();

  window.MockupPersonalizados = {
    renderizar: renderizar,
    estado: function () { return Object.assign({}, estado); },
    definir: function (patch) { Object.assign(estado, patch || {}); renderizar(); }
  };
})();
