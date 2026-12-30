/* Funding: filter cards by career stage. */
(function () {
  "use strict";
  const FC = window.FC, $ = FC.$, $$ = FC.$$;
  $$("[data-chip-filter]").forEach((bar) => {
    const target = $(bar.dataset.chipFilter);
    const attr = bar.dataset.attr;
    bar.addEventListener("click", (e) => {
      const chip = e.target.closest("button.chip");
      if (!chip) return;
      $$("button.chip", bar).forEach((b) => b.classList.toggle("is-active", b === chip));
      const v = chip.dataset.value;
      $$("[data-" + attr + "]", target).forEach((card) => {
        card.hidden = v && !card.dataset[attr].split(" ").includes(v);
      });
      // Hide section headings with no visible cards
      $$(".funding-group", target).forEach((g) => {
        g.hidden = !$$(".card", g).some((c) => !c.hidden);
      });
    });
  });
})();
