// The hammer is the last stone of an end: whoever scores gives it away, a blank end keeps it.
export function hammerAfter(hammer, result) {
  if (result.side === null) return hammer;
  return result.side === 'red' ? 'gold' : 'red';
}

export function firstToThrow(hammer) {
  return hammer === 'red' ? 'gold' : 'red';
}

export function whatTheEndWas(hammer, result) {
  if (result.side === null) return 'blank';
  if (result.side !== hammer) return 'steal';
  return result.points === 1 ? 'held to one' : 'hammer scores';
}
