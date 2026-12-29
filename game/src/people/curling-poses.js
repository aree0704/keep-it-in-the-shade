// How curlers stand: leaning over the brush, sliding out of the hack, holding the broom for the line, cheering, groaning.
export const POSES = {
  // The brush head is at [reachX, 0.03, reachZ] in the sweeper's own space; the hands run up the handle.
  sweep(t, { reachX = 0, reachZ = 0.62, effort = 1, stride = 0, gaze = 0 } = {}) {
    const rub = Math.sin(t * 19) * 0.055 * effort;
    const bob = Math.abs(Math.sin(t * 9.5)) * 0.02 * effort;
    // The lower hand holds the handle where it passes 42 cm in front of the hips, however far the brush head is away.
    const lowAt = Math.min(0.42, reachZ - 0.2);
    const low = [reachX + rub * 0.5, 0.03 + 0.68 * (reachZ - lowAt) / (reachZ - 0.2) + bob, lowAt + rub];
    const high = [reachX * 0.35 - 0.05 + rub * 0.3, 0.71 + bob, 0.2 + rub * 0.6];
    const step = Math.sin(stride) * 0.12;
    return {
      hips: [0, 0.39 - bob, -0.14], hipsTurn: [0.5, 0, 0], chestTurn: [0.36, reachX * 0.35, 0], headTurn: [-1.2, gaze, 0],
      hands: [low, high], feet: [[0.17, 0.045, 0.06 + step], [-0.17, 0.045, -0.24 - step]], tail: [0.7, 0, Math.sin(t * 9) * 0.2],
      brush: { head: [reachX + rub * 0.6, 0.03, reachZ + rub], through: high },
    };
  },
  holdBroom(t, { shout = 0, reach = 0.5 } = {}) {
    const breathe = Math.sin(t * 2.2) * 0.008;
    return {
      hips: [0, 0.33 + breathe, -0.05], hipsTurn: [0.32, 0, 0], chestTurn: [0.18, 0, 0], headTurn: [-0.62 - shout * 0.42, 0, 0],
      hands: [[0.13, 0.62, 0.36], [-0.3 - shout * 0.16, 0.82 + shout * 0.42, 0.26 - shout * 0.1]],
      feet: [[0.19, 0.045, 0.07], [-0.2, 0.045, -0.02]], tail: [0.4, 0, 0],
      brush: { head: [0.05, 0.03, reach], through: [0.13, 0.62, 0.36] },
    };
  },
  slide(t, { spread = 1 } = {}) {
    return {
      hips: [0.02, 0.2, -0.12 * spread], hipsTurn: [0.95, 0, 0], chestTurn: [0.28, 0, 0], headTurn: [-1.22, 0, 0],
      hands: [[0.34, 0.3, 0.3], [-0.05, 0.2, 0.62]], feet: [[0.1, 0.045, 0.12], [-0.2, 0.06, -0.34 - 0.2 * spread]], tail: [0.5, 0, 0],
      brush: { head: [0.62, 0.03, 0.34], through: [0.34, 0.3, 0.3] },
    };
  },
  crouch() {
    return {
      hips: [0, 0.24, -0.1], hipsTurn: [0.62, 0, 0], chestTurn: [0.3, 0, 0], headTurn: [-0.95, 0, 0],
      hands: [[0.24, 0.3, 0.3], [-0.04, 0.2, 0.42]], feet: [[0.17, 0.045, 0.06], [-0.18, 0.05, -0.2]], tail: [0.3, 0, 0],
      brush: { head: [0.5, 0.03, 0.4], through: [0.24, 0.3, 0.3] },
    };
  },
  cheer(t) {
    const up = Math.abs(Math.sin(t * 6)) * 0.07;
    return {
      hips: [0, 0.4 + up, 0], chestTurn: [-0.1, 0, Math.sin(t * 6) * 0.08], headTurn: [-0.22, 0, 0],
      hands: [[0.36, 1.16 + up, 0.08], [-0.36, 1.2 + up, 0.06]], feet: [[0.14, 0.045 + up * 0.8, 0.03], [-0.14, 0.045 + up * 0.6, 0.0]],
      tail: [0.7, 0.75 + Math.sin(t * 12) * 0.25, 0],
    };
  },
  watch(t, { lean = 0 } = {}) {
    const breathe = Math.sin(t * 1.9 + lean * 9) * 0.006;
    return {
      hips: [0, 0.4 + breathe, 0], chestTurn: [0.06 + lean * 0.2, 0, 0], headTurn: [-0.1, lean * 0.4, 0],
      hands: [[0.12, 0.6, 0.2], [-0.12, 0.6, 0.2]], tail: [0.6, 0.7 + Math.sin(t * 1.3 + lean * 5) * 0.12, 0],
    };
  },
  point(t) {
    return {
      hips: [0, 0.37, 0], hipsTurn: [0.18, 0, 0], chestTurn: [0.16, 0, 0], headTurn: [-0.3, 0, 0],
      hands: [[0.24, 0.52, 0.2], [-0.2, 0.74 + Math.sin(t * 3) * 0.02, 0.42]], feet: [[0.15, 0.045, 0.06], [-0.15, 0.045, -0.05]], tail: [0.6, 0.7, 0],
    };
  },
  measure() {
    return {
      hips: [0, 0.23, -0.12], hipsTurn: [0.7, 0, 0], chestTurn: [0.35, 0, 0], headTurn: [-0.85, 0, 0],
      hands: [[0.16, 0.13, 0.42], [-0.16, 0.13, 0.42]], feet: [[0.18, 0.045, 0.04], [-0.18, 0.05, -0.2]],
    };
  },
  hangCard() {
    return {
      hips: [0, 0.41, 0], chestTurn: [-0.12, 0, 0], headTurn: [-0.35, 0, 0],
      hands: [[0.1, 1.12, 0.3], [-0.14, 1.06, 0.28]], feet: [[0.12, 0.06, 0.04], [-0.12, 0.05, -0.02]], tail: [0.6, -0.7, 0],
    };
  },
  groan() {
    return {
      hips: [0, 0.37, -0.02], hipsTurn: [0.16, 0, 0], chestTurn: [0.3, 0, 0], headTurn: [0.12, 0, 0],
      hands: [[0.13, 1.02, 0.14], [-0.13, 1.02, 0.14]], tail: [0.45, 0.6, 0],
    };
  },
};
