// Shows a match as it stands: ice, sun, stones, crews, posts, and the four boards at the edges of the screen.
import * as THREE from 'three';
import { hourNow, shadeNow } from '../match/whole-match.js';
import { shadeAtEnd } from '../rules/where-the-shade-will-be-next-end.js';
import { twoCrews } from '../people/two-crews-on-the-ice.js';
import { shadePostsOnTheBank } from '../bank/shade-posts-on-the-bank.js';
import { edgesAcrossTheSheet } from '../sun-and-shade/edge-of-the-next-shade.js';
import { linesOnTheIce } from '../ice/lines-on-the-ice.js';
import { clubScoreboardPanel } from '../board/club-scoreboard-panel.js';
import { weightGaugePanel } from '../board/weight-gauge-panel.js';
import { shadeMapPanel } from '../board/shade-map-panel.js';
import { bankLife } from '../bank/life-on-the-bank.js';

export function showTheMatch(stage) {
  const byId = (id) => document.getElementById(id);
  const places = { board: byId('club-scoreboard'), gauge: byId('weight-gauge-and-brushes'), map: byId('shade-map-next-end'), call: byId('call-and-true-odds') };
  const panels = { board: clubScoreboardPanel(places.board), gauge: weightGaugePanel(places.gauge), map: shadeMapPanel(places.map) };
  const lines = linesOnTheIce(stage.scene);
  const crewsOf = new Map();
  let crews = null;
  let posts = null;
  let life = null;
  let match = null;
  let names = { red: 'OTTERS', gold: 'RIVALS' };
  let polishShown = -1;
  const window_ = new THREE.Frustum();
  const throughTheLens = new THREE.Matrix4();

  const show = {
    lines, panels, places,
    get crews() { return crews; },
    get life() { return life; },
    get posts() { return posts; },
    // Which bank the watchers and the board stand on: the one across from the trees.
    get far() { return -(Math.sign(match.loch.casters.reduce((sum, c) => sum + c.x, 0)) || 1); },
    begin(next, rival) {
      match = next;
      names = { red: 'OTTERS', gold: rival.name.toUpperCase() };
      if (crews) for (const crew of Object.values(crews.crews)) for (const one of Object.values(crew)) one.root.visible = false;
      if (!crewsOf.has(rival.animal)) crewsOf.set(rival.animal, twoCrews(stage.scene, rival.animal));
      crews = crewsOf.get(rival.animal);
      for (const crew of Object.values(crews.crews)) for (const one of Object.values(crew)) one.root.visible = true;
      stage.surface.watch(match.ice);
      stage.setLoch(match.loch);
      if (posts) stage.scene.remove(posts);
      posts = shadePostsOnTheBank(match.day);
      stage.scene.add(posts);
      if (life) stage.scene.remove(life.group);
      life = bankLife(match.loch, rival.animal);
      stage.scene.add(life.group);
      polishShown = -1;
      lines.liftAll();
    },
    nextShade() {
      for (let i = 0; i < 6; i++) lines.lift(`next-${i}`);
      if (match.end >= match.ends) return;
      edgesAcrossTheSheet(shadeAtEnd(match.day, match.end + 1)).slice(0, 6).forEach((edge, i) => {
        lines.lay(`next-${i}`, edge, { color: '#c8461b', wide: 0.045, dash: [0.09, 0.11], strength: 0.85 });
      });
    },
    // view: what the crews are doing; hour: overrides the clock while the quiet minute passes
    frame(view, hour = hourNow(match), newest = 0) {
      stage.setSun(match.day.sunAt(hour));
      const stamp = Math.floor(view.time * 20);
      if (stamp !== polishShown) { polishShown = stamp; stage.surface.showPolish(); }
      stage.showStones(match.stones);
      // The posts of the ends that are over have been pulled out: only the shade to come is of use.
      for (const post of posts.children) post.visible = post.userData.end >= match.end;
      crews.stand({ far: show.far, winner: match.cheer, ...view });
      life.breathe(view.time, match, newest);
      const { camera } = stage;
      camera.updateMatrixWorld();
      window_.setFromProjectionMatrix(throughTheLens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const crew of Object.values(crews.crews)) for (const one of Object.values(crew)) one.seenFrom(camera.position, window_);
      for (const { one } of life.watchers) one.seenFrom(camera.position, window_);
      stage.footprints.push(...crews.feet, ...life.feet);
      panels.board.show(match, names, newest);
      panels.map.show(match, shadeNow(match), hour);
    },
    panelsVisible(on) {
      for (const [name, place] of Object.entries(places)) place.hidden = typeof on === 'object' ? !on[name] : !on;
    },
  };
  return show;
}
