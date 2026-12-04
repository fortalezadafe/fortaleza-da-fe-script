/* Correção complementar de datas individuais do Fortaleza da Fé */
(function () {
  'use strict';

  function converterData(texto) {
    var partes = (texto || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!partes) return null;

    var primeiro = Number(partes[1]);
    var segundo = Number(partes[2]);
    var ano = Number(partes[3]);
    var dia;
    var mes;

    // Nas páginas individuais da Hostinger, o valor original é M/D/YYYY.
    // Se o primeiro número for maior que 12, ele já está em D/M/YYYY.
    if (primeiro > 12) {
      dia = primeiro;
      mes = segundo;
    } else {
      mes = primeiro;
      dia = segundo;
    }

    var data = new Date(ano, mes - 1, dia);
    if (mes < 1 || mes > 12 || dia < 1 ||
        data.getFullYear() !== ano ||
        data.getMonth() !== mes - 1 ||
        data.getDate() !== dia) return null;

    return String(dia).padStart(2, '0') + '/' +
           String(mes).padStart(2, '0') + '/' + ano;
  }

  function corrigirDatasIndividuais() {
    if (!document.body || !document.querySelector('.block-blog-header')) return;

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var no;
    var alteracoes = [];

    while ((no = walker.nextNode())) {
      var pai = no.parentElement;
      if (!pai || pai.closest('script,style,noscript,textarea,pre,code')) continue;
      // Não altera datas dos cartões de listagem: elas já são tratadas pelo script principal.
      if (pai.closest('.block-blog-list-item')) continue;
      if (pai.dataset && pai.dataset.fdfDataFormatada === '1') continue;

      var original = no.nodeValue;
      var texto = original.trim();
      var convertido = converterData(texto);
      if (!convertido || convertido === texto) continue;

      var inicio = original.match(/^\s*/)[0];
      var fim = original.match(/\s*$/)[0];
      alteracoes.push({ no: no, pai: pai, valor: inicio + convertido + fim });
    }

    alteracoes.forEach(function (item) {
      item.no.nodeValue = item.valor;
      if (item.pai.dataset) item.pai.dataset.fdfDataFormatada = '1';
    });
  }

  function iniciar() {
    if (!document.body) return;
    corrigirDatasIndividuais();

    if (!window.MutationObserver) return;
    var agendado = false;
    var observador = new MutationObserver(function () {
      if (agendado) return;
      agendado = true;
      requestAnimationFrame(function () {
        agendado = false;
        corrigirDatasIndividuais();
      });
    });
    observador.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
