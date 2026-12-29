// The card of the skip's call: which shot, which handle, and how many of a hundred of your own throws make it.
export const CALLS = ['guard', 'draw', 'freeze', 'tap', 'hit', 'peel'];

export function callAndOddsPanel(place, onPick) {
  place.innerHTML = `<div class="calls">${CALLS.map((c, i) => `<button data-call="${c}"><small>${i + 1}</small>${c.toUpperCase()}</button>`).join('')}<button data-call="handle"></button></div><div class="odds"></div>`;
  place.addEventListener('click', (event) => {
    const call = event.target.closest('button')?.dataset.call;
    if (call) onPick(call);
  });
  place.addEventListener('pointerdown', (event) => event.stopPropagation());
  const odds = place.querySelector('.odds');
  const handle = place.querySelector('[data-call=handle]');
  return {
    show({ kind, turn, text }) {
      for (const button of place.querySelectorAll('[data-call]')) button.classList.toggle('on', button.dataset.call === kind);
      const word = turn > 0 ? 'Q  \u2190 CURL' : 'Q  CURL \u2192';
      if (handle.textContent !== word) handle.textContent = word;
      if (odds.innerHTML !== text) odds.innerHTML = text;
    },
  };
}

export function oddsText(odds) {
  if (!odds) return 'Point at the ice and click to call the shot.';
  const better = odds.swept > odds.made ? `, <b>${odds.swept}</b> with the brushes` : '';
  return `<b>${odds.made}</b> of ${odds.trials} of your throws ${odds.says}${better}${worth(odds)}`;
}

// What the shot wins: the most points that lie there in at least one throw of five, and how often.
function worth({ lies, trials }) {
  const points = lies.findLastIndex((often) => often >= trials / 5);
  return points > 0 ? `. <span class="worth">For <b>${points}</b>: <b>${lies[points]}</b> in ${trials}</span>` : '';
}
