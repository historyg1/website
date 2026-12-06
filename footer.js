const footer = document.createElement("footer");
footer.className = "site-footer";
footer.innerHTML = `
  <div class="footer-inner">
    <div class="footer-columns">
      <div class="footer-brand">
        <a class="footer-logo" href="index.html"><img src="photos/logo.svg" alt="На главную — расписание игр" width="72" height="44"></a>
        <strong>Исторические<br>настольные игры</strong>
      </div>
      <section aria-label="Реквизиты">
        <h2>ОБЩЕСТВО С ОГРАНИЧЕННОЙ ОТВЕТСТВЕННОСТЬЮ «ИСТОРИЧЕСКИЕ ОБРАЗОВАТЕЛЬНЫЕ ИГРЫ»</h2>
        <p>ИНН 9719090313 · КПП 771901001</p>
        <p>Юр. адрес: г. Москва, переулок Барабанный, д. 4, стр. 6, помещ. 5Н/2</p>
      </section>
      <section aria-label="Контакты">
        <h2>Контакты</h2>
        <p>Тел.: <a href="tel:+79773747818">+7 977 374 7818</a><br>
        E-mail: <a href="mailto:historical.board.game@gmail.com">historical.board.game@gmail.com</a></p>
        <p>Игры проходят в Москве и СПб<br><a class="footer-schedule" href="index.html">Смотреть расписание</a></p>
      </section>
    </div>
    <nav class="footer-docs" aria-label="Документы">
      <a href="privacy.html">Политика конфиденциальности</a>
      <a href="payment-info.html">Оплата и возврат</a>
      <a href="offer.html">Публичная оферта</a>
      <a href="consent.html">Согласие на обработку ПД</a>
    </nav>
    <div class="footer-bottom"><span>© 2026 ООО «Исторические образовательные игры»</span><a id="admin" href="index.html#admin">Администраторам</a><span class="age">12+</span></div>
  </div>`;
document.currentScript.before(footer);
