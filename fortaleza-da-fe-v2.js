/* Fortaleza da Fé — scripts otimizados v2
   Corrige as datas nas páginas individuais e mantém os três cards dinâmicos da página inicial.
*/
(function () {
  'use strict';

  var SITE_ID = 'AE0obrXEWLuD4kLl';
  var CACHE_HORAS = 5 / 60; // 5 minutos
  var COR_TEXTO = '#ffffff';
  var ALINHAR = 'center';
  var TAM_ROTULO = 'clamp(15px, 1.35vw, 20px)';
  var TAM_TEXTO = 'clamp(14px, 1.2vw, 17px)';
  var MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];

  function limpar(valor) {
    return (valor || '').replace(/\s+/g, ' ').trim();
  }

  function dataFormatada(valor) {
    var texto = limpar(String(valor || ''));
    var ano, mes, dia, partes;

    // O Hostinger pode exibir a data do post individual como M/D/YYYY.
    // Interpretamos esse formato explicitamente, sem depender do idioma do navegador.
    partes = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (partes) {
      var primeiro = Number(partes[1]);
      var segundo = Number(partes[2]);
      ano = Number(partes[3]);

      // Se o primeiro número não pode ser mês, a entrada já está em D/M/YYYY.
      // Nos casos ambíguos (ex.: 08/09/2026), assumimos M/D/YYYY, padrão
      // observado na página individual do Fortaleza da Fé.
      if (primeiro > 12) {
        dia = primeiro;
        mes = segundo;
      } else {
        mes = primeiro;
        dia = segundo;
      }

      if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
      return String(dia).padStart(2, '0') + '/' + String(mes).padStart(2, '0') + '/' + ano + ' ';
    }

    // Datas ISO são lidas como componentes locais para evitar recuo de um dia
    // causado pela interpretação UTC de strings no formato YYYY-MM-DD.
    partes = texto.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/);
    if (partes) {
      ano = Number(partes[1]);
      mes = Number(partes[2]);
      dia = Number(partes[3]);
      if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
      return String(dia).padStart(2, '0') + '/' + String(mes).padStart(2, '0') + '/' + ano + ' ';
    }

    var data = new Date(texto);
    if (isNaN(data.getTime())) return null;
    dia = String(data.getDate()).padStart(2, '0');
    mes = String(data.getMonth() + 1).padStart(2, '0');
    return dia + '/' + mes + '/' + data.getFullYear() + ' ';
  }

  // Formata datas das listas e dos posts individuais.
  function iniciarFormatacaoDeDatas() {
    var seletorLista = '.block-blog-list-item .blog-list-item-meta__subtitle span:first-of-type';
    var seletorData = '.blog-list-item-meta__subtitle span:first-of-type';

    function formatarDatas() {
      var elementos = new Set(document.querySelectorAll(seletorLista));

      // No modelo de post individual da Hostinger, o metadado da data pode
      // ficar fora de .block-blog-header. Por isso, detectamos o cabeçalho
      // e buscamos o primeiro metadado pelo seletor global, como no exemplo oficial.
      if (document.querySelector('.block-blog-header')) {
        var dataDoPost = document.querySelector(seletorData);
        if (dataDoPost) elementos.add(dataDoPost);
      }

      elementos.forEach(function (elemento) {
        if (elemento.dataset.fdfDataFormatada === '1') return;
        var resultado = dataFormatada(elemento.textContent);
        if (!resultado) return;
        elemento.textContent = resultado;
        elemento.dataset.fdfDataFormatada = '1';
      });
    }

    formatarDatas();
    if (document.body && window.MutationObserver) {
      var observador = new MutationObserver(formatarDatas);
      observador.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  function decodificarString(valor) {
    try { return JSON.parse('"' + valor + '"'); }
    catch (erro) { return valor; }
  }

  function decodificarHtml(html) {
    return html.replace(/&quot;|&#34;/g, '"').replace(/&amp;/g, '&');
  }

  function semEmoji(texto) {
    try { return texto.replace(/^[^\p{L}\p{N}]+/u, ''); }
    catch (erro) { return texto; }
  }

  function urlDaImagem(origem, caminho) {
    if (!caminho) return '';
    if (/^https?:\/\//i.test(caminho)) return caminho;
    if (origem && origem !== 'assets') return '';
    return 'https://assets.zyrosite.com/cdn-cgi/image/format=auto,w=768,h=415,fit=crop/' + SITE_ID + '/' + caminho;
  }

  function lerCache(chave) {
    try {
      var cache = JSON.parse(localStorage.getItem(chave));
      if (cache && Date.now() - cache.t < CACHE_HORAS * 36e5 && cache.d && cache.d.link) return cache.d;
    } catch (erro) {}
    return null;
  }

  function gravarCache(chave, dados) {
    try { localStorage.setItem(chave, JSON.stringify({ t: Date.now(), d: dados })); }
    catch (erro) {}
  }

  function buscar(url) {
    if (typeof AbortController !== 'function') {
      return fetch(url, { credentials: 'omit' });
    }
    var controle = new AbortController();
    var temporizador = setTimeout(function () { controle.abort(); }, 8000);
    return fetch(url, { credentials: 'omit', signal: controle.signal }).then(
      function (resposta) { clearTimeout(temporizador); return resposta; },
      function (erro) { clearTimeout(temporizador); throw erro; }
    );
  }

  // Extrai os dados dos posts do HTML público das páginas do blog da Hostinger.
  function lerPosts(texto) {
    var padrao = /"name":\[0,"((?:[^"\\]|\\.)*)"\],"slug":\[0,"((?:[^"\\]|\\.)*)"\],"date":\[0,"([^"]*)"\],"isDraft":\[0,(true|false)\],"isScheduled":\[0,(true|false)\],"categories":\[1,\[((?:\[0,"[^"]*"\],?)*)\]\]/g;
    var encontrados = [];
    var correspondencia;

    while ((correspondencia = padrao.exec(texto))) {
      encontrados.push({ inicio: correspondencia.index, fim: padrao.lastIndex, dados: correspondencia });
    }

    return encontrados.map(function (item, indice) {
      var limite = indice + 1 < encontrados.length ? encontrados[indice + 1].inicio : item.fim + 3000;
      var trecho = texto.slice(item.fim, Math.min(limite, item.fim + 3000));
      var capa = trecho.match(/"coverImagePath":\[0,"([^"]*)"\]/);
      var origem = trecho.match(/"coverImageOrigin":\[0,"([^"]*)"\]/);
      var tituloMeta = trecho.match(/"meta":\[0,\{"title":\[0,"((?:[^"\\]|\\.)*)"\]/);
      var titulo = limpar(decodificarString(tituloMeta ? tituloMeta[1] : '')) || limpar(decodificarString(item.dados[1]));
      titulo = titulo.replace(/\s*[|–—-]\s*Fortaleza da Fé.*$/i, '');
      var categorias = item.dados[6].match(/"([^"]+)"/g) || [];

      return {
        slug: decodificarString(item.dados[2]),
        link: '/' + decodificarString(item.dados[2]),
        data: Date.parse(item.dados[3]),
        rascunho: item.dados[4] === 'true',
        categorias: categorias.map(function (categoria) { return categoria.slice(1, -1); }),
        titulo: titulo,
        imagem: urlDaImagem(origem ? origem[1] : '', capa ? capa[1] : '')
      };
    });
  }

  function idCategoria(texto, nome) {
    var padrao = /"(z[^"]+)":\[0,\{"name":\[0,"((?:[^"\\]|\\.)*)"\]/g;
    var item;
    while ((item = padrao.exec(texto))) {
      if (limpar(decodificarString(item[2])) === nome) return item[1];
    }
    return null;
  }

  function publicados(posts, idsCategoria) {
    var ids = [].concat(idsCategoria);
    var agora = Date.now();
    return posts.filter(function (post) {
      return post.categorias.some(function (categoria) { return ids.indexOf(categoria) !== -1; }) &&
        !post.rascunho && post.data && post.data <= agora && !/-copy$/.test(post.slug);
    }).sort(function (a, b) { return b.data - a.data; });
  }

  var DEVOCIONAL = {
    marcador: 'Carregando o devocional mais recente',
    categoria: 'Devocionais',
    categoriaId: 'z0qPBr',
    rotulo: '📖 Devocional mais recente',
    rotuloAcervo: '📖 Para ler hoje',
    fonte: '/devocionais-diarios-cristaos',
    diasAtual: 10,
    usarAcervo: true,
    reserva: {
      link: '/o-generoso-amor-de-deus-perdao-e-compaixao',
      titulo: 'O generoso amor de Deus — Perdão e Compaixão',
      imagem: 'https://assets.zyrosite.com/cdn-cgi/image/format=auto,w=768,h=415,fit=crop/AE0obrXEWLuD4kLl/o-generoso-amor-de-deus-d7Pi6tZU9OgfXlV8.webp',
      acervo: false
    }
  };

  var NOTICIA = {
    marcador: 'Carregando a notícia mais recente',
    rotulo: '📰 Notícia mais recente',
    fonte: '/noticias-do-mundo-cristao',
    categorias: ['Notícias Internacionais', 'Notícias Nacionais'],
    categoriaIds: ['z5-eRJ', ''],
    reserva: { link: '/noticias-do-mundo-cristao', titulo: 'Notícias do mundo cristão', imagem: '', acervo: false }
  };

  var DESAFIO = {
    marcador: 'Carregando o desafio bíblico',
    rotulo: '✨ Desafio Bíblico mais recente',
    tituloPadrao: 'Teste o seu conhecimento',
    link: '/desafios-biblicos',
    fonte: '/desafios-biblicos',
    categoria: 'Desafios Bíblicos',
    imagemReserva: 'https://assets.zyrosite.com/cdn-cgi/image/format=auto,w=768,h=415,fit=crop/AE0obrXEWLuD4kLl/boneco-interrogaassapso-A1aBqwgJQ8uL86E6.webp'
  };

  function escolherDevocional(posts, categoriaId) {
    var lista = publicados(posts, categoriaId);
    if (!lista.length) return null;
    var post = lista[0];
    var acervo = false;
    var dias = (Date.now() - post.data) / 864e5;

    if (DEVOCIONAL.usarAcervo && dias > DEVOCIONAL.diasAtual && lista.length > 1) {
      var hoje = new Date();
      var numeroDia = Math.floor(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime() / 864e5);
      post = lista[numeroDia % lista.length];
      acervo = true;
    }

    return { link: post.link, titulo: post.titulo, imagem: post.imagem, acervo: acervo };
  }

  function carregarDevocional() {
    var chave = 'fdf-bloco-v3:' + DEVOCIONAL.categoria;
    var cache = lerCache(chave);
    if (cache) return Promise.resolve(cache);

    return buscar(DEVOCIONAL.fonte)
      .then(function (resposta) {
        if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
        return resposta.text();
      })
      .then(function (html) {
        var texto = decodificarHtml(html);
        var posts = lerPosts(texto);
        if (!posts.length) throw new Error('Não foi possível localizar os posts.');
        var id = idCategoria(texto, DEVOCIONAL.categoria) || DEVOCIONAL.categoriaId;
        var dados = escolherDevocional(posts, id);
        if (!dados) throw new Error('Nenhum devocional publicado foi localizado.');
        gravarCache(chave, dados);
        return dados;
      });
  }

  function carregarNoticia() {
    var chave = 'fdf-noticia-v1';
    var cache = lerCache(chave);
    if (cache) return Promise.resolve(cache);

    return buscar(NOTICIA.fonte)
      .then(function (resposta) {
        if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
        return resposta.text();
      })
      .then(function (html) {
        var texto = decodificarHtml(html);
        var posts = lerPosts(texto);
        var ids = [];
        NOTICIA.categorias.forEach(function (nome, indice) {
          var id = idCategoria(texto, nome) || NOTICIA.categoriaIds[indice];
          if (id) ids.push(id);
        });
        if (!ids.length) throw new Error('Nenhuma categoria de notícia foi localizada.');
        var lista = publicados(posts, ids);
        if (!lista.length) throw new Error('Nenhuma notícia publicada foi localizada.');
        var post = lista[0];
        var dados = { link: post.link, titulo: semEmoji(post.titulo), imagem: post.imagem, acervo: false };
        gravarCache(chave, dados);
        return dados;
      });
  }

  function carregarDesafio() {
    var chave = 'fdf-desafio-v4';
    var cache = lerCache(chave);
    if (cache) return Promise.resolve(cache);

    return buscar(DESAFIO.fonte)
      .then(function (resposta) {
        if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
        return resposta.text();
      })
      .then(function (html) {
        var texto = decodificarHtml(html);
        var posts = lerPosts(texto);
        var id = idCategoria(texto, DESAFIO.categoria);
        if (!id) throw new Error('Categoria de desafios não localizada.');
        var lista = publicados(posts, id);
        if (!lista.length) throw new Error('Nenhum desafio publicado foi localizado.');
        var post = lista[0];
        var dados = {
          link: post.link,
          titulo: semEmoji(post.titulo) || DESAFIO.tituloPadrao,
          imagem: post.imagem || DESAFIO.imagemReserva,
          acervo: false
        };
        gravarCache(chave, dados);
        return dados;
      });
  }

  function desenharCard(host, configuracao, dados) {
    var raiz = host.shadowRoot || (host.attachShadow ? host.attachShadow({ mode: 'open' }) : host);
    raiz.textContent = '';

    var estilo = document.createElement('style');
    estilo.textContent =
      ':host{display:block;text-align:' + ALINHAR + '}' +
      'a{display:block;color:' + COR_TEXTO + ';text-decoration:none}' +
      'img{display:block;width:100%;height:auto;aspect-ratio:400/216;object-fit:cover;border-radius:12px;background:rgba(255,255,255,.12)}' +
      '.f{aspect-ratio:400/216;border-radius:12px;background:linear-gradient(135deg,#1e3a5f,#4a7ba6)}' +
      '.r{margin:14px 0 8px;font-size:' + TAM_ROTULO + ';line-height:1.35;font-weight:700;text-decoration:underline}' +
      '.t{margin:0;font-size:' + TAM_TEXTO + ';line-height:1.5;font-weight:400;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      'a:hover .r,a:focus .r{text-decoration:none}';
    raiz.appendChild(estilo);

    var link = document.createElement('a');
    link.href = dados.link || configuracao.link || '#';
    link.setAttribute('aria-label', dados.titulo || configuracao.rotulo);

    if (dados.imagem) {
      var imagem = new Image();
      imagem.alt = dados.titulo || configuracao.rotulo;
      imagem.width = 400;
      imagem.height = 216;
      imagem.loading = 'lazy';
      imagem.decoding = 'async';
      imagem.onerror = function () {
        var fallback = document.createElement('div');
        fallback.className = 'f';
        if (imagem.parentNode) imagem.parentNode.replaceChild(fallback, imagem);
      };
      imagem.src = dados.imagem;
      link.appendChild(imagem);
    } else {
      var fundo = document.createElement('div');
      fundo.className = 'f';
      link.appendChild(fundo);
    }

    var rotulo = document.createElement('div');
    rotulo.className = 'r';
    rotulo.textContent = dados.acervo ? (configuracao.rotuloAcervo || configuracao.rotulo) : configuracao.rotulo;
    link.appendChild(rotulo);

    var titulo = document.createElement('div');
    titulo.className = 't';
    titulo.textContent = dados.titulo || '';
    link.appendChild(titulo);
    raiz.appendChild(link);
  }

  function iniciarCardsDaHome() {
    if (location.pathname.replace(/\/+$/, '') !== '') return;

    var cards = [
      { cfg: DEVOCIONAL, dados: null, host: null, renderizado: null, reserva: DEVOCIONAL.reserva },
      { cfg: NOTICIA, dados: null, host: null, renderizado: null, reserva: NOTICIA.reserva },
      {
        cfg: DESAFIO,
        dados: null,
        host: null,
        renderizado: null,
        reserva: {
          link: DESAFIO.link,
          titulo: DESAFIO.tituloPadrao,
          imagem: DESAFIO.imagemReserva,
          acervo: false
        }
      }
    ];

    function encontrarMarcadores(pendentes) {
      var alvos = pendentes.map(function (card) {
        return { card: card, elemento: null, texto: card.cfg.marcador.toLowerCase() };
      });
      var faltando = alvos.length;
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      var no;

      while (faltando && (no = walker.nextNode())) {
        var texto = limpar(no.nodeValue).toLowerCase();
        if (!texto) continue;
        alvos.forEach(function (alvo) {
          if (!alvo.elemento && texto.indexOf(alvo.texto) !== -1) {
            alvo.elemento = no.parentElement;
            faltando--;
          }
        });
      }
      return alvos;
    }

    function todosRenderizados() {
      return cards.every(function (card) {
        return card.dados && card.host && card.host.isConnected && card.renderizado === card.dados;
      });
    }

    function pintar() {
      var pendentes = cards.filter(function (card) {
        return card.dados && (!card.host || !card.host.isConnected);
      });
      var encontrados = pendentes.length ? encontrarMarcadores(pendentes) : [];
      var mapa = new Map();
      encontrados.forEach(function (item) { if (item.elemento) mapa.set(item.card, item.elemento); });

      cards.forEach(function (card) {
        if (!card.dados) return;
        if (!card.host || !card.host.isConnected) {
          var elemento = mapa.get(card);
          if (!elemento) return;
          elemento.textContent = '';
          card.host = document.createElement('div');
          elemento.appendChild(card.host);
          card.renderizado = null;
        }
        if (card.renderizado !== card.dados) {
          desenharCard(card.host, card.cfg, card.dados);
          card.renderizado = card.dados;
        }
      });

      if (todosRenderizados() && observadorCards) {
        observadorCards.disconnect();
        observadorCards = null;
      }
    }

    var observadorCards = null;
    var pinturaAgendada = false;
    function agendarPintura() {
      if (pinturaAgendada) return;
      pinturaAgendada = true;
      requestAnimationFrame(function () {
        pinturaAgendada = false;
        pintar();
      });
    }

    pintar();
    if (document.body && window.MutationObserver) {
      observadorCards = new MutationObserver(agendarPintura);
      observadorCards.observe(document.body, { childList: true, subtree: true });
      setTimeout(function () {
        if (observadorCards) {
          observadorCards.disconnect();
          observadorCards = null;
        }
      }, 30000);
    }

    carregarDevocional().then(function (dados) {
      cards[0].dados = dados;
      pintar();
    }).catch(function () {
      if (!cards[0].dados) cards[0].dados = cards[0].reserva;
      pintar();
    });

    carregarNoticia().then(function (dados) {
      cards[1].dados = dados;
      pintar();
    }).catch(function () {
      if (!cards[1].dados) cards[1].dados = cards[1].reserva;
      pintar();
    });

    carregarDesafio().then(function (dados) {
      cards[2].dados = dados;
      pintar();
    }).catch(function () {
      if (!cards[2].dados) cards[2].dados = cards[2].reserva;
      pintar();
    });

    setTimeout(function () {
      cards.forEach(function (card) {
        if (!card.dados) card.dados = card.reserva;
      });
      pintar();
    }, 4000);
  }

  function iniciar() {
    iniciarFormatacaoDeDatas();
    iniciarCardsDaHome();
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    iniciar();
  } else {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  }
})();
