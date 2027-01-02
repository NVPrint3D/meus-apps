/* NVPrint3d Personalizados — seção "Placa QR" (v19, Lote D).
   Implementação 100% própria: codificador QR escrito do zero neste
   arquivo (modo byte UTF-8, versões 1–40, correção de erro L/M/Q/H,
   máscara escolhida por penalidade; constantes das tabelas são da
   especificação QR ISO/IEC 18004), BR Code Pix (EMV + CRC16-CCITT),
   Wi-Fi, Instagram e link/texto livre. Nenhuma API externa, sem login,
   nada sai do aparelho. Placa em 2 cores (base filamento 1, QR+texto
   em relevo filamento 2) + furo p/ pendurar ou suporte de mesa com
   rasgo encaixável. Grade da base/texto 0,2 mm (mesma dos chaveiros);
   módulos do QR são caixas exatas com respiro de 0,04 mm/lado. */
(function () {
  'use strict';
  var RES = 0.2;
  var MESA = 256;              /* mesa da A1 (mm) */
  var RESPIRO_MODULO = 0.04;   /* mm de cada lado do módulo (não cola) */
  var MATERIAIS = {
    'PLA': { dens: 1.24, kg: 100, temp: 220, mesa: 65 },
    'PETG': { dens: 1.27, kg: 80, temp: 255, mesa: 80 },
    'Silk': { dens: 1.24, kg: 120, temp: 220, mesa: 65 }
  };

  /* ---------- codificador QR próprio ---------- */
  var ECC_POR_BLOCO = {
    L: [7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    M: [10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
    Q: [13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30,28,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    H: [17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30]
  };
  var NUM_BLOCOS = {
    L: [1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
    M: [1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49],
    Q: [1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20,23,23,25,27,29,34,34,35,38,40,43,45,48,51,53,56,59,62,65,68],
    H: [1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81]
  };
  var EC_FORMATO = { L: 1, M: 0, Q: 3, H: 2 };
  function modulosBrutos(ver) {
    var r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var numAlinh = Math.floor(ver / 7) + 2;
      r -= (25 * numAlinh - 10) * numAlinh - 55;
      if (ver >= 7) r -= 36;
    }
    return r;
  }
  function codewordsDados(ver, ec) {
    return Math.floor(modulosBrutos(ver) / 8) -
      ECC_POR_BLOCO[ec][ver - 1] * NUM_BLOCOS[ec][ver - 1];
  }
  function capacidadeBytes(ver, ec) {
    return Math.floor((codewordsDados(ver, ec) * 8 - 4 - (ver <= 9 ? 8 : 16)) / 8);
  }
  var GF_EXP = new Uint8Array(512), GF_LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x; GF_LOG[x] = i;
      x <<= 1; if (x & 0x100) x ^= 0x11D;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();
  function gfMul(a, b) { return a && b ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0; }
  function rsDivisor(grau) {
    var res = new Array(grau).fill(0); res[grau - 1] = 1;
    var raiz = 1;
    for (var i = 0; i < grau; i++) {
      for (var j = 0; j < res.length; j++) {
        res[j] = gfMul(res[j], raiz);
        if (j + 1 < res.length) res[j] ^= res[j + 1];
      }
      raiz = gfMul(raiz, 0x02);
    }
    return res;
  }
  function rsResto(dados, divisor) {
    var res = new Array(divisor.length).fill(0);
    dados.forEach(function (b) {
      var fator = b ^ res.shift(); res.push(0);
      divisor.forEach(function (coef, i) { res[i] ^= gfMul(coef, fator); });
    });
    return res;
  }
  function posicoesAlinhamento(ver) {
    if (ver === 1) return [];
    var num = Math.floor(ver / 7) + 2;
    var passo = ver === 32 ? 26 :
      Math.floor((ver * 4 + num * 2 + 1) / (num * 2 - 2)) * 2;
    var pos = [6], tam = ver * 4 + 17, p = tam - 7, resto = [];
    for (var i = 0; i < num - 1; i++) { resto.unshift(p); p -= passo; }
    return pos.concat(resto);
  }
  /* bytes: array de 0..255 (UTF-8 do conteúdo). Devolve null se não couber. */
  function codificarQr(bytes, ec) {
    var ver = 0, v;
    for (v = 1; v <= 40; v++)
      if (bytes.length <= capacidadeBytes(v, ec)) { ver = v; break; }
    if (!ver) return null;
    var tam = ver * 4 + 17;
    var dadosCw = codewordsDados(ver, ec);
    var bits = [];
    function porBits(val, n) {
      for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }
    porBits(0x4, 4);
    porBits(bytes.length, ver <= 9 ? 8 : 16);
    bytes.forEach(function (b) { porBits(b, 8); });
    var capBits = dadosCw * 8;
    porBits(0, Math.min(4, capBits - bits.length));
    while (bits.length % 8) bits.push(0);
    for (var pad = 0xEC; bits.length < capBits; pad ^= 0xEC ^ 0x11) porBits(pad, 8);
    var dados = [], i, j;
    for (i = 0; i < bits.length; i += 8) {
      var b = 0; for (j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dados.push(b);
    }
    var numBlocos = NUM_BLOCOS[ec][ver - 1];
    var ecPorBloco = ECC_POR_BLOCO[ec][ver - 1];
    var totalCw = Math.floor(modulosBrutos(ver) / 8);
    var curto = Math.floor(totalCw / numBlocos);
    var longos = totalCw % numBlocos;
    var divisor = rsDivisor(ecPorBloco);
    var blocos = [], k = 0;
    for (var bi = 0; bi < numBlocos; bi++) {
      var tamDados = curto - ecPorBloco + (bi >= numBlocos - longos ? 1 : 0);
      var bloco = dados.slice(k, k + tamDados); k += tamDados;
      blocos.push({ dados: bloco, ec: rsResto(bloco, divisor) });
    }
    var fluxo = [];
    var maxDados = Math.max.apply(null, blocos.map(function (bb) { return bb.dados.length; }));
    for (i = 0; i < maxDados; i++)
      blocos.forEach(function (bb) { if (i < bb.dados.length) fluxo.push(bb.dados[i]); });
    for (i = 0; i < ecPorBloco; i++)
      blocos.forEach(function (bb) { fluxo.push(bb.ec[i]); });

    var mod = new Int8Array(tam * tam).fill(-1);
    var funcao = new Uint8Array(tam * tam);
    function por(x, y, val) {
      if (x >= 0 && x < tam && y >= 0 && y < tam) {
        mod[y * tam + x] = val; funcao[y * tam + x] = 1;
      }
    }
    function padraoBusca(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy));
        por(cx + dx, cy + dy, d !== 2 && d !== 4 ? 1 : 0);
      }
    }
    padraoBusca(3, 3); padraoBusca(tam - 4, 3); padraoBusca(3, tam - 4);
    for (i = 0; i < tam; i++) {
      if (!funcao[6 * tam + i]) por(i, 6, i % 2 === 0 ? 1 : 0);
      if (!funcao[i * tam + 6]) por(6, i, i % 2 === 0 ? 1 : 0);
    }
    var alinh = posicoesAlinhamento(ver);
    alinh.forEach(function (cy) {
      alinh.forEach(function (cx) {
        var canto = (cx === alinh[0] && cy === alinh[0]) ||
          (cx === alinh[0] && cy === alinh[alinh.length - 1]) ||
          (cx === alinh[alinh.length - 1] && cy === alinh[0]);
        if (canto) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++)
          por(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1 ? 1 : 0);
      });
    });
    for (i = 0; i <= 5; i++) { por(8, i, 0); por(i, 8, 0); }
    por(8, 7, 0); por(8, 8, 0); por(7, 8, 0);
    for (i = 0; i < 8; i++) { por(tam - 1 - i, 8, 0); por(8, tam - 1 - i, 0); }
    por(8, tam - 8, 1);
    if (ver >= 7) {
      var remV = ver;
      for (i = 0; i < 12; i++) remV = (remV << 1) ^ ((remV >>> 11) * 0x1F25);
      var bitsV = ver << 12 | remV;
      for (i = 0; i < 18; i++) {
        var bit = (bitsV >>> i) & 1;
        por(tam - 11 + i % 3, Math.floor(i / 3), bit);
        por(Math.floor(i / 3), tam - 11 + i % 3, bit);
      }
    }
    var bitIdx = 0, totalBits = fluxo.length * 8;
    for (var direita = tam - 1; direita >= 1; direita -= 2) {
      if (direita === 6) direita = 5;
      for (var vert = 0; vert < tam; vert++) {
        for (var jj = 0; jj < 2; jj++) {
          var x = direita - jj;
          var sobe = ((direita + 1) & 2) === 0;
          var y = sobe ? tam - 1 - vert : vert;
          if (!funcao[y * tam + x]) {
            var bit2 = 0;
            if (bitIdx < totalBits)
              bit2 = (fluxo[Math.floor(bitIdx / 8)] >>> (7 - bitIdx % 8)) & 1;
            mod[y * tam + x] = bit2; bitIdx++;
          }
        }
      }
    }
    function mascaraBit(m, x, y) {
      switch (m) {
        case 0: return (x + y) % 2 === 0;
        case 1: return y % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (x + y) % 3 === 0;
        case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
        case 5: return (x * y) % 2 + (x * y) % 3 === 0;
        case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
        case 7: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
      }
      return false;
    }
    function aplicarMascara(m) {
      var copia = Int8Array.from(mod);
      for (var y = 0; y < tam; y++) for (var x = 0; x < tam; x++)
        if (!funcao[y * tam + x] && mascaraBit(m, x, y))
          copia[y * tam + x] ^= 1;
      var dadoFmt = EC_FORMATO[ec] << 3 | m, rem = dadoFmt, i2;
      for (i2 = 0; i2 < 10; i2++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var bitsFmt = (dadoFmt << 10 | rem) ^ 0x5412;
      function bitF(i3) { return (bitsFmt >>> i3) & 1; }
      for (i2 = 0; i2 <= 5; i2++) copia[i2 * tam + 8] = bitF(i2);
      copia[7 * tam + 8] = bitF(6); copia[8 * tam + 8] = bitF(7);
      copia[8 * tam + 7] = bitF(8);
      for (i2 = 9; i2 < 15; i2++) copia[8 * tam + 14 - i2] = bitF(i2);
      for (i2 = 0; i2 < 8; i2++) copia[8 * tam + tam - 1 - i2] = bitF(i2);
      for (i2 = 8; i2 < 15; i2++) copia[(tam - 15 + i2) * tam + 8] = bitF(i2);
      copia[(tam - 8) * tam + 8] = 1;
      return copia;
    }
    function penalidade(m) {
      var pen = 0, x, y, i3;
      function linha(get) {
        var cor = get(0), comp = 1, p = 0, ii;
        for (ii = 1; ii < tam; ii++) {
          if (get(ii) === cor) comp++;
          else { if (comp >= 5) p += comp - 2; cor = get(ii); comp = 1; }
        }
        if (comp >= 5) p += comp - 2;
        return p;
      }
      for (y = 0; y < tam; y++) {
        pen += linha(function (i4) { return m[y * tam + i4]; });
        pen += linha(function (i4) { return m[i4 * tam + y]; });
      }
      for (y = 0; y < tam - 1; y++) for (x = 0; x < tam - 1; x++) {
        var c = m[y * tam + x];
        if (c === m[y * tam + x + 1] && c === m[(y + 1) * tam + x] &&
            c === m[(y + 1) * tam + x + 1]) pen += 3;
      }
      var padrao1 = [1,0,1,1,1,0,1,0,0,0,0];
      var padrao2 = [0,0,0,0,1,0,1,1,1,0,1];
      function casa(get, ini, pad) {
        for (var i5 = 0; i5 < 11; i5++) if (get(ini + i5) !== pad[i5]) return false;
        return true;
      }
      for (y = 0; y < tam; y++) for (x = 0; x + 11 <= tam; x++) {
        if (casa(function (i6) { return m[y * tam + i6]; }, x, padrao1) ||
            casa(function (i6) { return m[y * tam + i6]; }, x, padrao2)) pen += 40;
        if (casa(function (i6) { return m[i6 * tam + y]; }, x, padrao1) ||
            casa(function (i6) { return m[i6 * tam + y]; }, x, padrao2)) pen += 40;
      }
      var escuros = 0;
      for (i3 = 0; i3 < tam * tam; i3++) if (m[i3] === 1) escuros++;
      var pct = escuros * 100 / (tam * tam);
      pen += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return pen;
    }
    var melhor = null, melhorMascara = 0, melhorPen = Infinity;
    for (var m = 0; m < 8; m++) {
      var cand = aplicarMascara(m), pen = penalidade(cand);
      if (pen < melhorPen) { melhorPen = pen; melhor = cand; melhorMascara = m; }
    }
    return { versao: ver, tamanho: tam, mascara: melhorMascara,
             modulos: Uint8Array.from(melhor),
             capacidade: capacidadeBytes(ver, ec) };
  }

  /* ---------- conteúdos por tipo ---------- */
  function semAcentoMaiusculo(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function crc16Ccitt(texto) {
    var crc = 0xFFFF;
    for (var i = 0; i < texto.length; i++) {
      crc ^= texto.charCodeAt(i) << 8;
      for (var j = 0; j < 8; j++)
        crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
    return ('0000' + crc.toString(16).toUpperCase()).slice(-4);
  }
  function campoEmv(id, valor) {
    return id + ('00' + valor.length).slice(-2) + valor;
  }
  function digitosCpfOk(d) {
    if (/^(\d)\1{10}$/.test(d)) return false;
    function dv(n) {
      var soma = 0;
      for (var i = 0; i < n; i++) soma += (+d[i]) * (n + 1 - i);
      var r = (soma * 10) % 11; return r === 10 ? 0 : r;
    }
    return dv(9) === +d[9] && dv(10) === +d[10];
  }
  function digitosCnpjOk(d) {
    if (/^(\d)\1{13}$/.test(d)) return false;
    function dv(pesos) {
      var soma = 0;
      pesos.forEach(function (p, i) { soma += (+d[i]) * p; });
      var r = soma % 11; return r < 2 ? 0 : 11 - r;
    }
    return dv([5,4,3,2,9,8,7,6,5,4,3,2]) === +d[12] &&
           dv([6,5,4,3,2,9,8,7,6,5,4,3,2]) === +d[13];
  }
  /* Classifica a chave Pix p/ avisar formato; nunca bloqueia chave
     aleatória (EVP) válida nem formato não reconhecido (só avisa). */
  function classificarChavePix(chave) {
    var c = String(chave || '').trim();
    if (/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(c))
      return { tipo: 'aleatória (EVP)', ok: true };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) && c.length <= 77)
      return { tipo: 'e-mail', ok: true };
    var soDigitos = c.replace(/\D/g, '');
    if (/^\d{11}$/.test(soDigitos) && c.replace(/[\d.\-]/g, '') === '')
      return { tipo: 'CPF', ok: digitosCpfOk(soDigitos),
               aviso: digitosCpfOk(soDigitos) ? '' :
                 'Os dígitos verificadores desse CPF não conferem — confira a chave.' };
    if (/^\d{14}$/.test(soDigitos) && c.replace(/[\d.\-/]/g, '') === '')
      return { tipo: 'CNPJ', ok: digitosCnpjOk(soDigitos),
               aviso: digitosCnpjOk(soDigitos) ? '' :
                 'Os dígitos verificadores desse CNPJ não conferem — confira a chave.' };
    if (/^\+55\d{10,11}$/.test(c.replace(/[\s()-]/g, '')))
      return { tipo: 'celular (+55)', ok: true };
    if (/^\d{10,11}$/.test(soDigitos))
      return { tipo: 'telefone sem +55', ok: false,
               aviso: 'Chave de celular no Pix costuma ir com +55 na frente (ex.: +5562999999999). Confira no app do banco.' };
    return { tipo: 'não reconhecido', ok: false,
             aviso: 'Formato da chave não reconhecido (e-mail, CPF, CNPJ, celular +55 ou aleatória). Confira no app do banco antes de imprimir.' };
  }
  /* BR Code estático (manual BCB): campos EMV, maiúsculas sem acento
     em nome (≤25) e cidade (≤15), valor opcional, txid opcional
     ("***" quando não informado), CRC16-CCITT no fim. */
  function brCodePix(estado) {
    var avisos = [];
    var chave = String(estado.pixChave || '').trim();
    if (!chave) return { erro: 'Digite a chave Pix.' };
    if (chave.length > 77)
      return { erro: 'Chave Pix longa demais (' + chave.length +
        ' caracteres; o campo do BR Code aceita até 77).' };
    var classe = classificarChavePix(chave);
    if (classe.aviso) avisos.push(classe.aviso);
    var nomeBruto = String(estado.pixNome || '').trim();
    var cidadeBruta = String(estado.pixCidade || '').trim();
    if (!nomeBruto) return { erro: 'Digite o nome do recebedor (como aparece no banco).' };
    if (!cidadeBruta) return { erro: 'Digite a cidade do recebedor.' };
    var nome = semAcentoMaiusculo(nomeBruto);
    var cidade = semAcentoMaiusculo(cidadeBruta);
    if (!nome) return { erro: 'Nome do recebedor ficou vazio depois de tirar acento/símbolo — digite com letras.' };
    if (!cidade) return { erro: 'Cidade ficou vazia depois de tirar acento/símbolo — digite com letras.' };
    if (nome.length > 25) {
      avisos.push('Nome do recebedor cortado p/ 25 caracteres no código (limite da norma): "' +
        nome.slice(0, 25) + '".');
      nome = nome.slice(0, 25).trim();
    }
    if (cidade.length > 15) {
      avisos.push('Cidade cortada p/ 15 caracteres no código (limite da norma): "' +
        cidade.slice(0, 15) + '".');
      cidade = cidade.slice(0, 15).trim();
    }
    var valorTxt = String(estado.pixValor == null ? '' : estado.pixValor).trim();
    var valorCampo = '';
    if (valorTxt) {
      var valor = parseFloat(valorTxt.replace(/\./g, '').replace(',', '.'));
      if (!isFinite(valor) || valor <= 0)
        return { erro: 'Valor do Pix inválido — digite como 25,90 ou deixe vazio p/ valor livre.' };
      valorCampo = valor.toFixed(2);
      if (valorCampo.length > 13)
        return { erro: 'Valor do Pix grande demais p/ o campo do BR Code (máx. 13 caracteres).' };
    }
    var txid = String(estado.pixTxid || '').trim();
    if (txid && !/^[A-Za-z0-9]{1,25}$/.test(txid))
      return { erro: 'Identificador (txid) só aceita letras e números, até 25 caracteres, sem espaço nem acento.' };
    var conta = campoEmv('00', 'BR.GOV.BCB.PIX') + campoEmv('01', chave);
    var payload = campoEmv('00', '01') + campoEmv('26', conta) +
      campoEmv('52', '0000') + campoEmv('53', '986') +
      (valorCampo ? campoEmv('54', valorCampo) : '') +
      campoEmv('58', 'BR') + campoEmv('59', nome) + campoEmv('60', cidade) +
      campoEmv('62', campoEmv('05', txid || '***')) + '6304';
    payload += crc16Ccitt(payload);
    return { conteudo: payload, avisos: avisos, chaveTipo: classe.tipo,
             nome: nome, cidade: cidade, valor: valorCampo, txid: txid };
  }
  function escaparWifi(s) {
    return String(s).replace(/([\\;,":])/g, '\\$1');
  }
  function conteudoDe(estado) {
    var avisos = [];
    if (estado.tipo === 'instagram') {
      var user = String(estado.instagram || '').trim()
        .replace(/^@+/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
        .replace(/\/+$/, '').trim();
      if (!user) return { erro: 'Digite o @usuário do Instagram.' };
      if (!/^[A-Za-z0-9._]{1,30}$/.test(user))
        return { erro: 'Usuário do Instagram inválido: só letras, números, ponto e sublinhado, até 30 caracteres (sem espaço nem acento).' };
      return { conteudo: 'https://www.instagram.com/' + user + '/',
               avisos: avisos, rotulo: '@' + user };
    }
    if (estado.tipo === 'link') {
      var livre = String(estado.link || '').trim();
      if (!livre) return { erro: 'Digite o link ou texto livre.' };
      return { conteudo: livre, avisos: avisos, rotulo: livre.slice(0, 40) };
    }
    if (estado.tipo === 'wifi') {
      var ssid = String(estado.wifiSsid || '');
      if (!ssid.trim()) return { erro: 'Digite o nome da rede Wi-Fi (SSID).' };
      var tipoRede = ['WPA', 'WEP', 'aberta'].indexOf(estado.wifiTipo) >= 0
        ? estado.wifiTipo : 'WPA';
      var senha = String(estado.wifiSenha || '');
      if (tipoRede !== 'aberta' && !senha)
        return { erro: 'Digite a senha do Wi-Fi ou mude o tipo p/ rede aberta.' };
      if (tipoRede === 'WPA' && senha.length < 8)
        avisos.push('Senha WPA com menos de 8 caracteres costuma ser recusada pelo roteador/celular — confira.');
      if (tipoRede === 'WEP' && [5, 13, 10, 26].indexOf(senha.length) < 0)
        avisos.push('Senha WEP costuma ter 5/13 caracteres (texto) ou 10/26 (hexadecimal) — confira.');
      var conteudo = 'WIFI:T:' + (tipoRede === 'aberta' ? 'nopass' : tipoRede) +
        ';S:' + escaparWifi(ssid) + ';' +
        (tipoRede === 'aberta' ? '' : 'P:' + escaparWifi(senha) + ';') +
        (estado.wifiOculta ? 'H:true;' : '') + ';';
      return { conteudo: conteudo, avisos: avisos, rotulo: 'Wi-Fi ' + ssid };
    }
    if (estado.tipo === 'pix') {
      var pix = brCodePix(estado);
      if (pix.erro) return pix;
      pix.rotulo = 'Pix ' + pix.nome;
      return pix;
    }
    return { erro: 'Escolha o tipo do QR.' };
  }

  /* ---------- máscaras e malha (base do app, grade 0,2) ---------- */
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
  function limitar(v, min, max, padrao) {
    v = +v; if (!isFinite(v)) v = padrao;
    return Math.max(min, Math.min(max, v));
  }
  /* Malha watertight a partir de intervalos [z0,z1] por célula da grade. */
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
  function caixaTris(x0, y0, x1, y1, z0, z1) {
    var v = [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
             [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    var faces = [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],
                 [1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
    var tris = [];
    faces.forEach(function (f) {
      f.forEach(function (idx) { tris.push(v[idx][0], v[idx][1], v[idx][2]); });
    });
    return tris;
  }

  function luminancia(cor) {
    var rgb = [1, 3, 5].map(function (o) {
      var c = parseInt(cor.slice(o, o + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  /* ---------- geometria da placa ---------- */
  function gerar(estado) {
    var cont = conteudoDe(estado);
    if (cont.erro) return { erro: cont.erro };
    var avisos = (cont.avisos || []).slice();
    var ec = ['L', 'M', 'Q', 'H'].indexOf(estado.ec) >= 0 ? estado.ec : 'M';
    var bytes = Array.from(new TextEncoder().encode(cont.conteudo));
    var qr = codificarQr(bytes, ec);
    if (!qr) return { erro: 'Texto longo demais p/ QR: ' + bytes.length +
      ' bytes; o máximo na correção ' + ec + ' é ' + capacidadeBytes(40, ec) +
      ' bytes. Encurte o conteúdo ou baixe a correção de erro.' };
    var W = limitar(estado.tamanho, 50, 240, 120);
    var borda = limitar(estado.borda, 4, 16, 8);
    var espessura = limitar(estado.espessura, 2, 6, 3);
    var alturaQr = limitar(estado.alturaQr, 0.4, 1.6, 0.8);
    var fixacao = ['suporte', 'furo', 'nenhuma'].indexOf(estado.fixacao) >= 0
      ? estado.fixacao : 'suporte';
    var texto = estado.mostrarTexto ? String(estado.texto || '').trim() : '';
    var faixaTexto = texto ? Math.max(16, Math.round(W * 0.15)) : 0;
    var faixaTopo = fixacao === 'furo' ? 16 : 0;
    var H = faixaTopo + W + faixaTexto;
    var qrArea = W - 2 * borda;
    var n = qr.tamanho;
    var modulo = qrArea / (n + 8); /* +8 = zona de silêncio 4 de cada lado */
    var minimoRecomendado = Math.ceil((n + 8) * 1.5 + 2 * borda);
    if (modulo < 1.5)
      avisos.push('Módulo do QR com ' + modulo.toFixed(2).replace('.', ',') +
        ' mm: leitura pode falhar de longe/com pouca luz. P/ módulo de 1,5 mm ' +
        'use placa de pelo menos ' + minimoRecomendado + ' mm (versão ' +
        qr.versao + ', ' + n + '×' + n + ' módulos + zona de silêncio).');
    if (modulo < 0.8)
      avisos.push('Módulo abaixo de 0,8 mm é menor que 2 linhas do bico 0,4: ' +
        'a impressão pode fechar os vãos e o QR não ler. Aumente a placa.');
    var lumBase = luminancia(estado.corBase), lumQr = luminancia(estado.corQr);
    var contraste = (Math.max(lumBase, lumQr) + 0.05) / (Math.min(lumBase, lumQr) + 0.05);
    if (lumQr > lumBase)
      avisos.push('QR mais claro que a base (invertido): muitos celulares não ' +
        'leem QR invertido. P/ vender, prefira QR escuro em base clara.');
    else if (contraste < 3)
      avisos.push('Contraste baixo entre QR e base (' +
        contraste.toFixed(1).replace('.', ',') + ':1): a leitura pode falhar. ' +
        'Escureça o QR ou clareie a base.');
    if (estado.tipo === 'pix')
      avisos.push('Confira recebedor e valor no app do banco antes de pagar ' +
        'ou colar a placa na feira, e teste a leitura com o celular antes de vender.');
    /* base: retângulo arredondado menos furo (grade 0,2) */
    var cols = Math.round(W / RES), rows = Math.round(H / RES);
    var raio = Math.min(5, W / 4, H / 4);
    var furo = null;
    if (fixacao === 'furo') {
      var diam = limitar(estado.furoDiam, 2, 8, 5);
      var posX = estado.furoPos === 'esquerda' ? W * 0.18 :
                 estado.furoPos === 'direita' ? W * 0.82 : W / 2;
      var cx = posX + limitar(estado.furoDx, -30, 30, 0);
      var cy = H - faixaTopo / 2 + limitar(estado.furoDy, -6, 6, 0);
      var r = diam / 2, paredeMin = 1.8;
      var cxLim = Math.max(r + paredeMin, Math.min(W - r - paredeMin, cx));
      var cyLim = Math.max(faixaTexto + W - borda + r + paredeMin,
                    Math.min(H - r - paredeMin, cy));
      if (Math.abs(cxLim - cx) > 0.01 || Math.abs(cyLim - cy) > 0.01)
        avisos.push('Furo limitado p/ manter parede de pelo menos 1,8 mm e ' +
          'não invadir a zona de silêncio do QR.');
      furo = { cx: cxLim, cy: cyLim, diam: diam, r: r,
               parede: Math.min(cxLim - r, W - cxLim - r, H - cyLim - r,
                                cyLim - r - (faixaTexto + W - borda)) };
    }
    var ivBase = new Array(cols * rows), celulasBase = 0;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var x = (i + 0.5) * RES, y = (j + 0.5) * RES;
      var qx = Math.max(raio - x, x - (W - raio), 0);
      var qy = Math.max(raio - y, y - (H - raio), 0);
      var dentro = (qx === 0 && qy === 0) || (qx * qx + qy * qy <= raio * raio);
      if (dentro && furo) {
        var dx = x - furo.cx, dy = y - furo.cy;
        if (dx * dx + dy * dy < furo.r * furo.r) dentro = false;
      }
      if (dentro) { ivBase[j * cols + i] = [[0, espessura]]; celulasBase++; }
    }
    /* QR em relevo: corridas horizontais de módulos escuros */
    var qrX0 = borda, qrY0 = faixaTexto + borda; /* canto inferior da área (com silêncio) */
    var trisQr = [], escuros = 0;
    for (var linha = 0; linha < n; linha++) {
      var col = 0;
      while (col < n) {
        if (!qr.modulos[linha * n + col]) { col++; continue; }
        var colFim = col;
        while (colFim + 1 < n && qr.modulos[linha * n + colFim + 1]) colFim++;
        escuros += colFim - col + 1;
        var x0 = qrX0 + (col + 4) * modulo + RESPIRO_MODULO;
        var x1 = qrX0 + (colFim + 5) * modulo - RESPIRO_MODULO;
        var y1 = qrY0 + (n - linha + 4) * modulo - RESPIRO_MODULO;
        var y0 = qrY0 + (n - linha + 3) * modulo + RESPIRO_MODULO;
        trisQr = trisQr.concat(caixaTris(x0, y0, x1, y1, espessura, espessura + alturaQr));
        col = colFim + 1;
      }
    }
    /* texto em relevo na faixa inferior */
    var trisTexto = [], celulasTexto = 0, alturaTextoMm = 0;
    if (texto) {
      var tCols = cols, tRows = Math.round(faixaTexto / RES);
      var tela = novoCanvas(tCols, tRows), ctx = tela.getContext('2d');
      var familia = "'NV Forte', Arial, sans-serif";
      var fontePx = tRows * 0.62;
      if (fixacao === 'suporte')
        fontePx = Math.min(fontePx, Math.max(10, (faixaTexto - 9) / RES * 0.9));
      ctx.font = fontePx + 'px ' + familia;
      var larguraTxt = ctx.measureText(texto).width;
      var maxLargura = tCols * 0.92;
      if (larguraTxt > maxLargura) fontePx *= maxLargura / larguraTxt;
      ctx.font = fontePx + 'px ' + familia;
      ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      /* com suporte, os 9 mm de baixo entram no rasgo: texto sobe */
      var centroY = fixacao === 'suporte'
        ? tRows - ((faixaTexto + 9) / 2) / RES : tRows / 2;
      ctx.fillText(texto, tCols / 2, centroY);
      alturaTextoMm = fontePx * RES * 0.72;
      if (alturaTextoMm < 4)
        avisos.push('Texto abaixo do QR ficou com letra de ≈' +
          alturaTextoMm.toFixed(1).replace('.', ',') +
          ' mm de altura: encurte o texto ou aumente a placa p/ ler de longe.');
      var mascTexto = limparMascara(lerMascara(tela, tCols, tRows), tCols, tRows);
      var ivTexto = new Array(tCols * tRows);
      for (var k2 = 0; k2 < mascTexto.length; k2++)
        if (mascTexto[k2]) {
          ivTexto[k2] = [[espessura, espessura + alturaQr]]; celulasTexto++;
        }
      trisTexto = malhaIntervalos(ivTexto, tCols, tRows);
    }
    /* suporte de mesa: bloco com rasgo (folga 0,3/lado, encaixe 9 mm) */
    var suporte = null;
    if (fixacao === 'suporte') {
      var largSup = Math.round(W * 0.72), profSup = 40, altSup = 14;
      var rasgoLarg = largSup - 18, rasgoEsp = espessura + 0.6, rasgoProf = 9;
      var sCols = Math.round(largSup / RES), sRows = Math.round(profSup / RES);
      var ivSup = new Array(sCols * sRows), celulasSup = 0, celulasRasgo = 0;
      var rSup = 4;
      for (var sj = 0; sj < sRows; sj++) for (var si = 0; si < sCols; si++) {
        var sx = (si + 0.5) * RES, sy = (sj + 0.5) * RES;
        var sqx = Math.max(rSup - sx, sx - (largSup - rSup), 0);
        var sqy = Math.max(rSup - sy, sy - (profSup - rSup), 0);
        var sDentro = (sqx === 0 && sqy === 0) || (sqx * sqx + sqy * sqy <= rSup * rSup);
        if (!sDentro) continue;
        var noRasgo = Math.abs(sx - largSup / 2) < rasgoLarg / 2 &&
                      Math.abs(sy - profSup / 2) < rasgoEsp / 2;
        ivSup[sj * sCols + si] = [[0, noRasgo ? altSup - rasgoProf : altSup]];
        celulasSup++; if (noRasgo) celulasRasgo++;
      }
      suporte = { largura: largSup, profundidade: profSup, altura: altSup,
                  rasgoLargura: rasgoLarg, rasgoEspessura: rasgoEsp,
                  rasgoProfundidade: rasgoProf, folgaLado: 0.3,
                  iv: ivSup, cols: sCols, rows: sRows,
                  volume: (celulasSup * altSup - celulasRasgo * rasgoProf) * RES * RES };
    }
    var volume = celulasBase * RES * RES * espessura +
      escuros * modulo * modulo * alturaQr +
      celulasTexto * RES * RES * alturaQr +
      (suporte ? suporte.volume : 0);
    var bloqueio = null;
    if (W > MESA || H > MESA)
      bloqueio = 'Placa de ' + Math.round(W) + '×' + Math.round(H) +
        ' mm passa da mesa da A1 (256 mm): reduza o tamanho ou tire o texto/furo.';
    var junto = !suporte || (H + 8 + suporte.profundidade <= MESA);
    return {
      conteudo: cont.conteudo, rotulo: cont.rotulo, tipo: estado.tipo, ec: ec,
      qr: qr, bytes: bytes.length, avisos: avisos, bloqueio: bloqueio,
      larguraMm: W, alturaMm: H, espessuraMm: espessura, alturaQrMm: alturaQr,
      bordaMm: borda, qrAreaMm: qrArea, moduloMm: modulo,
      minimoRecomendadoMm: minimoRecomendado, contraste: contraste,
      invertido: lumQr > lumBase, fixacao: fixacao, furo: furo,
      faixaTextoMm: faixaTexto, faixaTopoMm: faixaTopo, texto: texto,
      alturaTextoMm: alturaTextoMm, suporte: suporte, junto: junto,
      mesas: junto ? 1 : 2, ivBase: ivBase, cols: cols, rows: rows,
      trisQr: trisQr, trisTexto: trisTexto, escuros: escuros,
      volumeSolidoMm3: volume,
      pix: estado.tipo === 'pix' ? cont : null
    };
  }
  function partesExportacao(geo) {
    var partes = {
      base: malhaIntervalos(geo.ivBase, geo.cols, geo.rows),
      qr: geo.trisQr.concat(geo.trisTexto)
    };
    if (geo.suporte)
      partes.suporte = malhaIntervalos(geo.suporte.iv, geo.suporte.cols, geo.suporte.rows);
    return partes;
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
  /* 3MF: base+suporte filamento 1, QR+texto filamento 2 (montados na
     placa). Suporte junto na mesa se couber abaixo da placa; senão
     mesa separada nomeada — o app declara qual. */
  function montar3mf(geo, partes, estado) {
    var cod = new TextEncoder();
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    var dx = (MESA - geo.larguraMm) / 2;
    var mesas;
    var partesPlaca = [
      { nome: 'Base', extruder: 1, tris: partes.base, dx: 0, dy: 0 },
      { nome: 'QR e texto', extruder: 2, tris: partes.qr, dx: 0, dy: 0 }
    ];
    if (!geo.suporte) {
      mesas = [{ nome: 'Placa QR ' + geo.rotulo, dx: dx,
                 dy: (MESA - geo.alturaMm) / 2, partes: partesPlaca,
                 largura: geo.larguraMm, altura: geo.alturaMm }];
    } else if (geo.junto) {
      var alturaTotal = geo.alturaMm + 8 + geo.suporte.profundidade;
      mesas = [{ nome: 'Placa QR ' + geo.rotulo, dx: dx,
                 dy: (MESA - alturaTotal) / 2,
                 partes: partesPlaca.concat([{
                   nome: 'Suporte', extruder: 1, tris: partes.suporte,
                   dx: (geo.larguraMm - geo.suporte.largura) / 2,
                   dy: geo.alturaMm + 8 }]),
                 largura: geo.larguraMm, altura: alturaTotal }];
    } else {
      mesas = [
        { nome: 'Placa QR ' + geo.rotulo, dx: dx,
          dy: (MESA - geo.alturaMm) / 2, partes: partesPlaca,
          largura: geo.larguraMm, altura: geo.alturaMm },
        { nome: 'Suporte — Placa QR', dx: (MESA - geo.suporte.largura) / 2,
          dy: (MESA - geo.suporte.profundidade) / 2,
          partes: [{ nome: 'Suporte', extruder: 1, tris: partes.suporte, dx: 0, dy: 0 }],
          largura: geo.suporte.largura, altura: geo.suporte.profundidade }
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
      ' <metadata name="Title">Placa QR — ' + escXml(geo.rotulo) + '</metadata>\n' +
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
    var cores = [estado.corBase, estado.corQr];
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
      arquivos.push({ nome: 'Metadata/plate_' + (i + 1) + '.json',
        dados: cod.encode(JSON.stringify({
          bbox_all: [mesa.dx, mesa.dy, mesa.dx + mesa.largura, mesa.dy + mesa.altura],
          bbox_objects: [{ area: mesa.largura * mesa.altura,
            bbox: [mesa.dx, mesa.dy, mesa.dx + mesa.largura, mesa.dy + mesa.altura],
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
    /* fração sólida declarada: placa fina (topo/fundo + 3 paredes
       ≈78% sólidos); o miolo segue o preenchimento */
    var fracao = 0.78 + 0.22 * (estado.preenchimento / 100);
    var volImpresso = geo.volumeSolidoMm3 * fracao;
    var pesoG = volImpresso / 1000 * mat.dens;
    var trocas = Math.round(geo.alturaQrMm / 0.2); /* camadas do QR em 2 cores */
    /* tempo: fluxo efetivo declarado 5 mm³/s + 36 s por troca + 2 min início */
    var tempoMin = volImpresso / 5 / 60 + trocas * 0.6 + 2;
    return { pesoG: pesoG, tempoMin: tempoMin, trocas: trocas,
             volImpressoMm3: volImpresso, fracaoSolida: fracao };
  }
  function preco(est, estado) {
    var mat = MATERIAIS[estado.material] || MATERIAIS.PLA;
    var filamento = est.pesoG / 1000 * mat.kg;
    var maquina = est.tempoMin / 60 * 1.50;
    var mao = (estado.maoMin || 0) / 60 * 20;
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
  var PADRAO = {
    tipo: 'instagram', instagram: 'nvprint3d.goiania', link: '',
    wifiSsid: '', wifiSenha: '', wifiTipo: 'WPA', wifiOculta: false,
    pixChave: '', pixNome: '', pixCidade: '', pixValor: '', pixTxid: '',
    ec: 'M', tamanho: 120, borda: 8, espessura: 3, alturaQr: 0.8,
    corBase: '#ffffff', corQr: '#111827', mostrarTexto: true,
    texto: 'Aponte a câmera', fixacao: 'suporte',
    furoDiam: 5, furoPos: 'centro', furoDx: 0, furoDy: 0,
    material: 'PLA', preenchimento: 15, maoMin: 8
  };
  var estado = Object.assign({}, PADRAO);
  var geoAtual = null, giro = -14, incl = 0.8, zoom = 1;
  var CHAVE = 'nvprint3d_personalizados_placa_qr_v1';
  function $(id) { return document.getElementById(id); }
  function fmt(n, casas) {
    return n.toFixed(casas == null ? 1 : casas).replace('.', ',');
  }
  function brl(n) { return 'R$ ' + n.toFixed(2).replace('.', ','); }
  function slug(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'placa-qr';
  }
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); }
    catch (e) { /* sem armazenamento: segue na sessão */ }
  }
  function restaurar() {
    try {
      var salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (salvo) Object.assign(estado, salvo);
    } catch (e) { /* padrão declarado */ }
  }
  function escurecer(cor, f) {
    var rgb = [1, 3, 5].map(function (o) {
      return Math.round(parseInt(cor.slice(o, o + 2), 16) * f);
    });
    return 'rgb(' + rgb.join(',') + ')';
  }
  /* Face plana da placa (mesma geometria do arquivo): base, QR exato
     com zona de silêncio, texto e furo. escala = px por mm. */
  function desenharFacePlana(geo, escala) {
    var W = geo.larguraMm, H = geo.alturaMm;
    var c = novoCanvas(Math.round(W * escala), Math.round(H * escala));
    var ctx = c.getContext('2d');
    var raio = Math.min(5, W / 4, H / 4) * escala;
    ctx.fillStyle = estado.corBase;
    ctx.beginPath();
    ctx.roundRect(0, 0, W * escala, H * escala, raio);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = Math.max(1, escala * 0.3);
    ctx.stroke();
    var n = geo.qr.tamanho, modulo = geo.moduloMm;
    ctx.fillStyle = estado.corQr;
    for (var linha = 0; linha < n; linha++)
      for (var col = 0; col < n; col++) {
        if (!geo.qr.modulos[linha * n + col]) continue;
        ctx.fillRect((geo.bordaMm + (col + 4) * modulo) * escala,
          (geo.faixaTopoMm + geo.bordaMm + (linha + 4) * modulo) * escala,
          modulo * escala + 0.5, modulo * escala + 0.5);
      }
    if (geo.texto) {
      var faixa = geo.faixaTextoMm;
      var fonteMm = faixa * 0.62;
      if (geo.fixacao === 'suporte')
        fonteMm = Math.min(fonteMm, Math.max(2, (faixa - 9) * 0.9));
      ctx.font = (fonteMm * escala) + "px 'NV Forte', Arial, sans-serif";
      var larg = ctx.measureText(geo.texto).width;
      var maxLarg = W * escala * 0.92;
      if (larg > maxLarg) {
        fonteMm *= maxLarg / larg;
        ctx.font = (fonteMm * escala) + "px 'NV Forte', Arial, sans-serif";
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var centroMm = geo.fixacao === 'suporte' ? (faixa + 9) / 2 : faixa / 2;
      ctx.fillText(geo.texto, W * escala / 2, (H - centroMm) * escala);
    }
    if (geo.furo) {
      ctx.beginPath();
      ctx.arc(geo.furo.cx * escala, (H - geo.furo.cy) * escala,
              geo.furo.r * escala, 0, Math.PI * 2);
      ctx.fillStyle = '#eef2f7'; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke();
    }
    return c;
  }
  function desenharPrevia() {
    var canvas = $('pqCanvas'); if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#eef2f7'; ctx.fillRect(0, 0, W, H);
    if (!geoAtual || geoAtual.erro) {
      ctx.fillStyle = '#6b7280'; ctx.font = '600 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Preencha o conteúdo p/ ver a placa', W / 2, H / 2);
      return;
    }
    var geo = geoAtual;
    var face = desenharFacePlana(geo, 4);
    var a = giro * Math.PI / 180;
    var ex = [Math.cos(a), Math.sin(a) * incl];
    var ey = [-Math.sin(a), -Math.cos(a) * incl];
    var larguraPx = Math.abs(ex[0]) * geo.larguraMm + Math.abs(ey[0]) * geo.alturaMm;
    var alturaPx = Math.abs(ex[1]) * geo.larguraMm + Math.abs(ey[1]) * geo.alturaMm;
    var extraSup = geo.suporte ? 26 : 0;
    var k = Math.min((W - 90) / Math.max(larguraPx, 1),
                     (H - 140) / Math.max(alturaPx + extraSup, 1)) * zoom;
    var cx = W / 2, cy = H / 2 - 26;
    function proj(xMm, yMm) {
      var dx = xMm - geo.larguraMm / 2, dy = yMm - geo.alturaMm / 2;
      return [cx + (dx * ex[0] + dy * ey[0]) * k,
              cy + (dx * ex[1] + dy * ey[1]) * k];
    }
    ctx.strokeStyle = '#d7dee8'; ctx.lineWidth = 1;
    var gx, gy, p1, p2;
    for (gx = -40; gx <= geo.larguraMm + 40; gx += 20) {
      p1 = proj(gx, -30); p2 = proj(gx, geo.alturaMm + 30);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }
    for (gy = -30; gy <= geo.alturaMm + 30; gy += 20) {
      p1 = proj(-40, gy); p2 = proj(geo.larguraMm + 40, gy);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }
    /* espessura: cópias deslocadas da face escurecida */
    var passos = 10, profPx = Math.max(3, geo.espessuraMm * k);
    for (var passo = passos; passo >= 1; passo--) {
      var origemE = proj(0, geo.alturaMm);
      ctx.save();
      ctx.globalAlpha = passo === passos ? 1 : 0.55;
      ctx.setTransform(ex[0] * k / 4, ex[1] * k / 4,
                       -ey[0] * k / 4, -ey[1] * k / 4,
                       origemE[0] + profPx * 0.45 * passo / passos,
                       origemE[1] + profPx * 0.3 * passo / passos);
      ctx.drawImage(face, 0, 0);
      ctx.restore();
    }
    var origem = proj(0, geo.alturaMm);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.setTransform(ex[0] * k / 4, ex[1] * k / 4,
                     -ey[0] * k / 4, -ey[1] * k / 4, origem[0], origem[1]);
    ctx.drawImage(face, 0, 0);
    ctx.restore();
    if (geo.suporte) {
      /* suporte desenhado sob a placa (frente + rasgo) */
      var baseY = proj(geo.larguraMm / 2, 0)[1];
      var supLargPx = geo.suporte.largura * k * Math.abs(ex[0]);
      var supAltPx = geo.suporte.altura * k * 0.9;
      ctx.fillStyle = escurecer(estado.corBase === '#ffffff' ? '#d7dee8' : estado.corBase, 0.82);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.roundRect(cx - supLargPx / 2, baseY - 4, supLargPx, supAltPx, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(cx - supLargPx * 0.36, baseY - 4,
                   supLargPx * 0.72, Math.max(3, supAltPx * 0.28));
    }
    ctx.fillStyle = '#374151';
    ctx.font = '600 21px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(fmt(geo.larguraMm, 0) + ' × ' + fmt(geo.alturaMm, 0) +
      ' × ' + fmt(geo.espessuraMm + geo.alturaQrMm) + ' mm', 16, H - 44);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('QR versão ' + geo.qr.versao + ' (' + geo.qr.tamanho + '×' +
      geo.qr.tamanho + '), módulo ' + fmt(geo.moduloMm, 2) + ' mm, correção ' +
      geo.ec, 16, H - 16);
    var sec = $('abaPlacaQr');
    if (sec) sec.setAttribute('data-giro', String(Math.round(giro)));
  }
  function baixar(blob, nome) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function leiaMe(geo) {
    var fixTxt = geo.fixacao === 'suporte'
      ? 'Suporte de mesa separado (' + geo.suporte.largura + ' x ' +
        geo.suporte.profundidade + ' x ' + geo.suporte.altura +
        ' mm) com rasgo de ' + fmt(geo.suporte.rasgoEspessura) +
        ' mm (folga nominal de 0,3 mm de cada lado da placa de ' +
        fmt(geo.espessuraMm) + ' mm), encaixe de ' +
        geo.suporte.rasgoProfundidade + ' mm. Teste o encaixe antes de vender lote.'
      : geo.fixacao === 'furo'
        ? 'Furo p/ pendurar Ø' + fmt(geo.furo.diam, 0) + ' mm, parede mínima ' +
          fmt(geo.furo.parede) + ' mm, fora da zona de silêncio do QR.'
        : 'Sem furo e sem suporte.';
    return 'Placa QR — NVPrint3d Personalizados\n' +
      'Tipo: ' + geo.tipo + ' (' + geo.rotulo + ')\n' +
      'Conteúdo exato do QR: ' + geo.conteudo + '\n' +
      'Placa: ' + fmt(geo.larguraMm, 0) + ' x ' + fmt(geo.alturaMm, 0) +
      ' mm, base de ' + fmt(geo.espessuraMm) + ' mm + QR/texto em relevo de ' +
      fmt(geo.alturaQrMm) + ' mm. QR versão ' + geo.qr.versao + ' (' +
      geo.qr.tamanho + 'x' + geo.qr.tamanho + ' módulos), correção de erro ' +
      geo.ec + ', módulo de ' + fmt(geo.moduloMm, 2) +
      ' mm, zona de silêncio de 4 módulos respeitada.\n' +
      fixTxt + '\n' +
      'Impressão: placa com a face do QR p/ cima (base na mesa), suporte ' +
      'com a base na mesa — sem suporte de impressão. No 3MF, base e ' +
      'suporte são o filamento 1 e QR+texto o filamento 2 (' +
      (geo.mesas === 1 ? 'tudo numa mesa' : 'suporte em mesa separada') + ').\n' +
      'ATENÇÃO: teste a leitura com o celular (mais de um aparelho, se ' +
      'puder) antes de vender. QR escuro em base clara lê melhor; ' +
      'invertido ou com pouco contraste pode não ler.' +
      (geo.tipo === 'pix'
        ? ' No Pix, confira recebedor e valor no app do banco antes de ' +
          'pagar ou colar a placa na feira.'
        : '') +
      ' Sem prova física/leitura em celular real deste gerador ainda.\n';
  }
  function atualizar() {
    geoAtual = gerar(estado);
    var sec = $('abaPlacaQr'), msg = $('pqMsg');
    var botoes = ['pqBaixar3mf', 'pqBaixarStl', 'pqBaixarPartes', 'pqPrecoBtn',
                  'pqBaixarPngPlaca', 'pqCopiarConteudo'];
    ['pqSecInstagram', 'pqSecLink', 'pqSecWifi', 'pqSecPix'].forEach(function (id) {
      if ($(id)) $(id).style.display = 'none';
    });
    var secTipo = { instagram: 'pqSecInstagram', link: 'pqSecLink',
                    wifi: 'pqSecWifi', pix: 'pqSecPix' }[estado.tipo];
    if (secTipo && $(secTipo)) $(secTipo).style.display = '';
    if ($('pqFuroControles'))
      $('pqFuroControles').style.display = estado.fixacao === 'furo' ? '' : 'none';
    if (geoAtual.erro) {
      if (msg) { msg.className = 'erro'; msg.textContent = geoAtual.erro; msg.style.display = ''; }
      botoes.forEach(function (id) { if ($(id)) $(id).disabled = true; });
      ['pqTamanho', 'pqPeso', 'pqTempo', 'pqMesas'].forEach(function (id) {
        if ($(id)) $(id).textContent = '—';
      });
      if ($('pqInfo')) $('pqInfo').textContent = '';
      if ($('pqConteudo')) $('pqConteudo').textContent = '';
      if (sec) { sec.setAttribute('data-erro', '1'); sec.removeAttribute('data-conteudo'); }
      desenharPrevia();
      salvar();
      return;
    }
    var travado = !!geoAtual.bloqueio;
    botoes.forEach(function (id) {
      if ($(id)) $(id).disabled = travado &&
        ['pqBaixar3mf', 'pqBaixarStl', 'pqBaixarPartes'].indexOf(id) >= 0;
    });
    var est = estimativas(geoAtual, estado);
    $('pqTamanho').textContent = fmt(geoAtual.larguraMm, 0) + ' × ' +
      fmt(geoAtual.alturaMm, 0) + ' × ' +
      fmt(geoAtual.espessuraMm + geoAtual.alturaQrMm) + ' mm';
    $('pqPeso').textContent = fmt(est.pesoG, 0) + ' g';
    $('pqTempo').textContent = Math.round(est.tempoMin) + ' min';
    $('pqMesas').textContent = geoAtual.mesas === 1
      ? (geoAtual.suporte ? '1 mesa (placa+suporte)' : '1 mesa')
      : '2 mesas (suporte separado)';
    if ($('pqInfo')) $('pqInfo').innerHTML =
      '<strong>QR versão ' + geoAtual.qr.versao + '</strong> (' +
      geoAtual.qr.tamanho + '×' + geoAtual.qr.tamanho + ' módulos + zona de ' +
      'silêncio de 4), módulo de <strong>' + fmt(geoAtual.moduloMm, 2) +
      ' mm</strong>, correção de erro ' + geoAtual.ec + ', conteúdo de ' +
      geoAtual.bytes + ' bytes.' +
      (geoAtual.suporte
        ? ' Suporte ' + geoAtual.suporte.largura + '×' +
          geoAtual.suporte.profundidade + '×' + geoAtual.suporte.altura +
          ' mm, rasgo ' + fmt(geoAtual.suporte.rasgoEspessura) +
          ' mm (folga nominal 0,3/lado, grade 0,2), encaixe ' +
          geoAtual.suporte.rasgoProfundidade + ' mm.'
        : '') +
      (geoAtual.furo
        ? ' Furo Ø' + fmt(geoAtual.furo.diam, 0) + ' mm, parede ' +
          fmt(geoAtual.furo.parede) + ' mm.'
        : '');
    if ($('pqConteudo')) $('pqConteudo').textContent = geoAtual.conteudo;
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
      sec.setAttribute('data-tipo', estado.tipo);
      sec.setAttribute('data-conteudo', geoAtual.conteudo);
      sec.setAttribute('data-rotulo', geoAtual.rotulo);
      sec.setAttribute('data-versao', String(geoAtual.qr.versao));
      sec.setAttribute('data-modulos', String(geoAtual.qr.tamanho));
      sec.setAttribute('data-mascara', String(geoAtual.qr.mascara));
      sec.setAttribute('data-ec', geoAtual.ec);
      sec.setAttribute('data-bytes', String(geoAtual.bytes));
      sec.setAttribute('data-tamanho', fmt(geoAtual.larguraMm) + 'x' +
        fmt(geoAtual.alturaMm) + 'x' + fmt(geoAtual.espessuraMm + geoAtual.alturaQrMm));
      sec.setAttribute('data-modulo-mm', fmt(geoAtual.moduloMm, 3));
      sec.setAttribute('data-minimo-mm', String(geoAtual.minimoRecomendadoMm));
      sec.setAttribute('data-borda', fmt(geoAtual.bordaMm, 1));
      sec.setAttribute('data-espessura', fmt(geoAtual.espessuraMm, 2));
      sec.setAttribute('data-altura-qr', fmt(geoAtual.alturaQrMm, 2));
      sec.setAttribute('data-fixacao', geoAtual.fixacao);
      sec.setAttribute('data-furo-diam', geoAtual.furo ? fmt(geoAtual.furo.diam, 1) : '');
      sec.setAttribute('data-furo-parede', geoAtual.furo ? fmt(geoAtual.furo.parede, 2) : '');
      sec.setAttribute('data-suporte', geoAtual.suporte
        ? geoAtual.suporte.largura + 'x' + geoAtual.suporte.profundidade + 'x' +
          geoAtual.suporte.altura : '');
      sec.setAttribute('data-cor-base', estado.corBase);
      sec.setAttribute('data-cor-qr', estado.corQr);
      sec.setAttribute('data-contraste', fmt(geoAtual.contraste, 2));
      sec.setAttribute('data-invertido', geoAtual.invertido ? '1' : '0');
      sec.setAttribute('data-texto', geoAtual.texto);
      sec.setAttribute('data-peso', fmt(est.pesoG, 1));
      sec.setAttribute('data-tempo', fmt(est.tempoMin, 1));
      sec.setAttribute('data-trocas', String(est.trocas));
      sec.setAttribute('data-mesas', String(geoAtual.mesas));
      sec.setAttribute('data-bloqueio', geoAtual.bloqueio ? '1' : '0');
      sec.setAttribute('data-material', estado.material);
      sec.setAttribute('data-preenchimento', String(estado.preenchimento));
      if (geoAtual.pix) {
        sec.setAttribute('data-pix-nome', geoAtual.pix.nome);
        sec.setAttribute('data-pix-cidade', geoAtual.pix.cidade);
        sec.setAttribute('data-pix-valor', geoAtual.pix.valor);
        sec.setAttribute('data-pix-txid', geoAtual.pix.txid);
        sec.setAttribute('data-pix-chave-tipo', geoAtual.pix.chaveTipo);
      }
    }
    desenharPrevia();
    if ($('pqPreco') && $('pqPreco').style.display !== 'none') mostrarPreco();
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
    $('pqPreco').innerHTML =
      '<p class="meta">Conta visível (padrão Marco): filamento ' + estado.material +
      ' ' + brl(p.kg) + '/kg × ' + fmt(est.pesoG, 0) + ' g = ' + brl(p.filamento) +
      ' · máquina ' + Math.round(est.tempoMin) + ' min × R$ 1,50/h (custo) = ' +
      brl(p.maquina) + ' · mão de obra ' + estado.maoMin + ' min × R$ 20/h = ' +
      brl(p.mao) + ' · sem embalagem · perda 10% (÷0,90). Peso/tempo são ' +
      'estimativas (fração sólida declarada ' + fmt(est.fracaoSolida, 2) +
      ', fluxo 5 mm³/s, ' + est.trocas + ' trocas de cor).</p>' +
      '<p><strong>Custo total: ' + brl(p.custo) + '</strong></p>' +
      '<div class="tabela-rolavel"><table><tr><th>Preço</th><th>Valor</th>' +
      '<th>Margem</th><th>No cartão (+5%)</th></tr>' +
      linha('Atacado ×1,7', p.atacado) + linha('Feira ×2,0', p.feira) +
      linha('Encomenda ×2,4', p.encomenda) + '</table></div>';
    $('pqPreco').style.display = '';
  }

  function preencher() {
    $('pqTipo').value = estado.tipo;
    $('pqInstagram').value = estado.instagram;
    $('pqLink').value = estado.link;
    $('pqWifiSsid').value = estado.wifiSsid;
    $('pqWifiSenha').value = estado.wifiSenha;
    $('pqWifiTipo').value = estado.wifiTipo;
    $('pqWifiOculta').checked = estado.wifiOculta;
    $('pqPixChave').value = estado.pixChave;
    $('pqPixNome').value = estado.pixNome;
    $('pqPixCidade').value = estado.pixCidade;
    $('pqPixValor').value = estado.pixValor;
    $('pqPixTxid').value = estado.pixTxid;
    $('pqEc').value = estado.ec;
    $('pqTamanhoPlaca').value = estado.tamanho;
    $('pqTexto').value = estado.texto;
    $('pqMostrarTexto').checked = estado.mostrarTexto;
    $('pqFixacao').value = estado.fixacao;
    $('pqFuroPos').value = estado.furoPos;
    $('pqCorBase').value = estado.corBase;
    $('pqCorQr').value = estado.corQr;
    $('pqMaterial').value = estado.material;
    $('pqPreenchimento').value = String(estado.preenchimento);
    $('pqMaoMin').value = estado.maoMin;
  }
  function ligar() {
    if (!$('abaPlacaQr')) return;
    restaurar();
    preencher();
    var sliders = [
      ['pqBorda', 'borda', function (v) { return fmt(v, 0) + ' mm'; }],
      ['pqEspessura', 'espessura', function (v) { return fmt(v) + ' mm'; }],
      ['pqAlturaQr', 'alturaQr', function (v) { return fmt(v) + ' mm'; }],
      ['pqFuroDiam', 'furoDiam', function (v) { return 'Ø' + fmt(v, 0) + ' mm'; }],
      ['pqFuroDx', 'furoDx', function (v) { return fmt(v, 0) + ' mm'; }],
      ['pqFuroDy', 'furoDy', function (v) { return fmt(v, 0) + ' mm'; }]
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
    var PALETA = ['#ffffff', '#111827', '#0d9488', '#16a34a', '#2563eb',
      '#db2777', '#dc2626', '#f59e0b', '#7c3aed', '#92400e'];
    [['pqPaletaBase', 'corBase', 'pqCorBase'],
     ['pqPaletaQr', 'corQr', 'pqCorQr']].forEach(function (cfg) {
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
    function campoTexto(id, chave) {
      $(id).addEventListener('input', function () {
        estado[chave] = this.value; atualizar();
      });
    }
    campoTexto('pqInstagram', 'instagram');
    campoTexto('pqLink', 'link');
    campoTexto('pqWifiSsid', 'wifiSsid');
    campoTexto('pqWifiSenha', 'wifiSenha');
    campoTexto('pqPixChave', 'pixChave');
    campoTexto('pqPixNome', 'pixNome');
    campoTexto('pqPixCidade', 'pixCidade');
    campoTexto('pqPixValor', 'pixValor');
    campoTexto('pqPixTxid', 'pixTxid');
    campoTexto('pqTexto', 'texto');
    function campoSelect(id, chave) {
      $(id).addEventListener('change', function () {
        estado[chave] = this.value; atualizar();
      });
    }
    campoSelect('pqTipo', 'tipo');
    campoSelect('pqWifiTipo', 'wifiTipo');
    campoSelect('pqEc', 'ec');
    campoSelect('pqFixacao', 'fixacao');
    campoSelect('pqFuroPos', 'furoPos');
    campoSelect('pqMaterial', 'material');
    $('pqWifiOculta').addEventListener('change', function () {
      estado.wifiOculta = this.checked; atualizar();
    });
    $('pqMostrarTexto').addEventListener('change', function () {
      estado.mostrarTexto = this.checked; atualizar();
    });
    $('pqPreenchimento').addEventListener('change', function () {
      estado.preenchimento = +this.value; atualizar();
    });
    $('pqMaoMin').addEventListener('input', function () {
      estado.maoMin = Math.max(0, +this.value || 0); atualizar();
    });
    function mudarTamanho(v) {
      estado.tamanho = Math.max(50, Math.min(240, Math.round(v) || 120));
      $('pqTamanhoPlaca').value = estado.tamanho;
      atualizar();
    }
    $('pqTamanhoPlaca').addEventListener('input', function () { mudarTamanho(+this.value); });
    $('pqMenos').addEventListener('click', function () { mudarTamanho(estado.tamanho - 10); });
    $('pqMais').addEventListener('click', function () { mudarTamanho(estado.tamanho + 10); });
    $('pqCorBase').addEventListener('input', function () {
      estado.corBase = this.value; atualizar();
    });
    $('pqCorQr').addEventListener('input', function () {
      estado.corQr = this.value; atualizar();
    });
    $('pqCopiarConteudo').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro) return;
      var btn = this;
      function feito() {
        btn.textContent = '✓ Conteúdo copiado';
        setTimeout(function () { btn.textContent = 'Copiar conteúdo do QR'; }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(geoAtual.conteudo).then(feito).catch(function () {});
    });
    $('pqLimpar').addEventListener('click', function () {
      estado = Object.assign({}, PADRAO);
      try { localStorage.removeItem(CHAVE); } catch (e) { /* ok */ }
      preencher();
      sliders.forEach(function (cfg) {
        var el = $(cfg[0]); if (el) el.value = estado[cfg[1]];
        var out = $(cfg[0] + 'Val');
        if (out) out.textContent = cfg[2](+estado[cfg[1]]);
      });
      atualizar();
    });
    var canvas = $('pqCanvas'), arrastando = null, ponteiros = new Map();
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
    $('pqExpandir').addEventListener('click', function () {
      var alvo = $('pqPreviaCaixa');
      if (alvo.requestFullscreen) alvo.requestFullscreen().catch(function () {});
    });
    function nomeArquivo(ext) {
      return 'placa-qr-' + slug(geoAtual ? geoAtual.rotulo : estado.tipo) + ext;
    }
    $('pqBaixarPng').addEventListener('click', function () {
      canvas.toBlob(function (blob) {
        if (blob) baixar(blob, nomeArquivo('-previa.png'));
      }, 'image/png');
    });
    $('pqBaixarPngPlaca').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro) return;
      desenharFacePlana(geoAtual, 6).toBlob(function (blob) {
        if (blob) baixar(blob, nomeArquivo('-placa.png'));
      }, 'image/png');
    });
    $('pqBaixar3mf').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro || geoAtual.bloqueio) return;
      montar3mf(geoAtual, partesExportacao(geoAtual), estado)
        .then(function (blob) { baixar(blob, nomeArquivo('.3mf')); });
    });
    $('pqBaixarStl').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro || geoAtual.bloqueio) return;
      var p = partesExportacao(geoAtual);
      var tris = p.base.concat(p.qr);
      if (p.suporte)
        tris = tris.concat(deslocarTris(p.suporte,
          (geoAtual.larguraMm - geoAtual.suporte.largura) / 2,
          geoAtual.alturaMm + 10));
      baixar(new Blob([stlBinario(tris)], { type: 'model/stl' }),
             nomeArquivo('.stl'));
    });
    $('pqBaixarPartes').addEventListener('click', function () {
      if (!geoAtual || geoAtual.erro || geoAtual.bloqueio) return;
      var p = partesExportacao(geoAtual);
      var arquivos = [
        { nome: 'base.stl', dados: stlBinario(p.base) },
        { nome: 'qr-texto.stl', dados: stlBinario(p.qr) }
      ];
      if (p.suporte)
        arquivos.push({ nome: 'suporte.stl', dados: stlBinario(p.suporte) });
      arquivos.push({ nome: 'LEIA-ME.txt',
        dados: new TextEncoder().encode(leiaMe(geoAtual)) });
      montarZipLocal(arquivos).then(function (blob) {
        baixar(blob, nomeArquivo('-partes.zip'));
      });
    });
    $('pqPrecoBtn').addEventListener('click', mostrarPreco);
    if (document.fonts && document.fonts.load) {
      document.fonts.load("40px 'NV Forte'").then(function () { atualizar(); })
        .catch(function () {});
    }
    atualizar();
  }

  window.PlacaQr = {
    gerar: gerar, conteudoDe: conteudoDe, brCodePix: brCodePix,
    crc16Ccitt: crc16Ccitt, codificarQr: codificarQr,
    capacidadeBytes: capacidadeBytes,
    partesExportacao: partesExportacao,
    estimativas: estimativas, preco: preco, atualizar: atualizar,
    leiaMe: leiaMe, desenharFacePlana: desenharFacePlana,
    estado: function () { return estado; },
    geo: function () { return geoAtual; }
  };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', ligar);
  else ligar();
})();
