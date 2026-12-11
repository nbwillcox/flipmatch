/* FlipMatch - deck registry. Each js/decks/<id>.js file calls FM.decks.register({...}); see DESIGN.md "Deck API". */
window.FM = window.FM || {};
(function () {
  'use strict';
  const list = [], byId = {}, cache = {};
  FM.decks = {
    list,
    byId,
    register(deck) {
      if (!deck || !deck.id || typeof deck.build !== 'function' || byId[deck.id]) return;
      list.push(deck); byId[deck.id] = deck;
    },
    /* cached build() result; [] if the deck is missing or its build throws */
    faces(id) {
      if (cache[id]) return cache[id];
      const d = byId[id]; let f = [];
      try { f = d ? d.build() || [] : []; } catch (e) { console.error('[FlipMatch] deck build failed:', id, e); f = []; }
      cache[id] = f;
      return f;
    },
  };
})();
