import * as THREE from 'three';
import type { Inset, Rect, Stage } from '../render/stage';
import { FACE_MOOD, Person } from '../render/people';
import { toyMaterial, type ToyMaterial } from '../render/toy';
import type { Feeling, Who } from '../content/story';

interface Actor { person: Person; mat: ToyMaterial; inset: Inset; rect: Rect; k: number; want: number; side: number; lit: number; litTo: number; feel: number }
/** The people drawn over the page. They slide in from below and are kept once built. */
export class Cast {
  private all = new Map<Who, Actor>();
  constructor(private stage: Stage) {}
  private get(who: Who): Actor {
    let a = this.all.get(who);
    if (!a) {
      const mat = toyMaterial(FACE_MOOD), person = new Person(who, mat), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 1, 30); scene.add(person.group); camera.position.set(0, 0.24, 6.75);
      a = { person, mat, inset: { scene, camera, rect: { x: 0, y: 0, w: 0, h: 0 }, visible: false }, rect: { x: 0, y: 0, w: 1, h: 1 }, k: 0, want: 0, side: 0, lit: 1, litTo: 1, feel: 0 };
      this.all.set(who, a); this.stage.insets.push(a.inset);
    }
    return a;
  }
  show(who: Who, rect: Rect, side = 0): Person { const a = this.get(who); a.rect = rect; if (!a.want) a.side = side; a.want = 1; a.litTo = 1; return a.person; }
  hide(who?: Who) { for (const [w, a] of this.all) if (!who || w === who) a.want = 0; }
  /** Everybody out, without the walk. */
  cut() { for (const a of this.all.values()) { a.want = a.k = 0; a.inset.visible = false; } }
  light(who: Who | null) { for (const [w, a] of this.all) a.litTo = !who || w === who ? 1 : 0.5; }
  feel(who: Who, f: Feeling, sec = 2.4, hop = false) { const a = this.get(who); a.person.feel = f; a.feel = sec; if (hop) a.person.hop(); }
  person(who: Who) { return this.get(who).person; }
  update(dt: number) {
    for (const a of this.all.values()) {
      a.k += (a.want - a.k) * Math.min(1, dt * (a.want ? 9 : 14)); if (!a.want && a.k < 0.02) { a.k = 0; a.inset.visible = false; continue; }
      a.inset.visible = a.k > 0.02;
      const e = 1 - a.k, r = a.rect; a.inset.rect = { x: r.x + a.side * e * r.w, y: r.y + (a.side ? 0 : e * r.h), w: r.w, h: r.h };
      a.lit += (a.litTo - a.lit) * Math.min(1, dt * 10); a.mat.uniforms.uDim!.value = a.lit;
      if (a.feel > 0 && (a.feel -= dt) <= 0) a.person.feel = 'idle';
      a.person.update(dt);
    }
  }
}
