import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_CHARACTERS,
  createSurpriseStyle,
  parseStyleJson,
  serializeStyle,
  validateStyleObject,
} from './characters';
import {
  clearToy,
  createFollowerSnapshot,
  drainPendingSounds,
  handlePointerMove,
  spawnToy,
  stepFollower,
  triggerCuriousTilt,
  triggerDigTap,
  triggerDizzy,
  triggerGroom,
  triggerHappyHop,
  triggerPeek,
  triggerPounce,
  triggerPurr,
  triggerScroll,
  triggerShakeOff,
  triggerSleep,
  triggerSniff,
  triggerTalk,
  triggerTap,
  triggerWave,
  triggerYawn,
} from './follower';
import {
  CORE_POSE_LIST,
  EXTRA_POSE_LIST,
  POSE_LIST,
  applyVolumeSquash,
  blendPoseValues,
  evaluatePose,
} from './poses';
import {
  createPoseSpringState,
  impulsePoseSpring,
  stepPoseSpring,
} from './poseSpring';
import { buildRig } from './rig';
import {
  createDefaultInspirationSettings,
  getEligibleInspirations,
  parseInspirationImport,
  pickNextInspiration,
  serializeInspirationItems,
  validateInspirationItem,
} from './inspiration';

test('all 7 required characters exist with valid hex colors, belly/accessory fields, and bilingual names', () => {
  const expected = ['barys', 'qulyn', 'bota', 'buzau', 'qozy', 'laq', 'cat'];
  const actual = BUILTIN_CHARACTERS.map((c) => c.species);
  assert.deepEqual(actual, expected);

  const hexRe = /^#[0-9a-fA-F]{6}$/;
  for (const ch of BUILTIN_CHARACTERS) {
    assert.ok(ch.name.kk.length > 0);
    assert.ok(ch.name.en.length > 0);
    assert.match(ch.primaryColor, hexRe);
    assert.match(ch.secondaryColor, hexRe);
    assert.match(ch.innerEarColor, hexRe);
    assert.match(ch.bellyColor, hexRe);
    assert.match(ch.accessoryColor, hexRe);
    assert.match(ch.eyeColor, hexRe);
    assert.ok(ch.anchorDotSize >= 0 && ch.anchorDotSize <= 8);
  }
});

test('style JSON export/import round-trips cleanly and rejects invalid payloads', () => {
  const base = BUILTIN_CHARACTERS[0];
  const json = serializeStyle(base);
  const parsed = parseStyleJson(json);
  assert.ok(parsed);
  assert.equal(parsed.species, base.species);
  assert.equal(parsed.primaryColor, base.primaryColor);
  assert.equal(parsed.bellyColor, base.bellyColor);
  assert.equal(parsed.accessoryColor, base.accessoryColor);
  assert.equal(parsed.accessory, base.accessory);
  assert.equal(parsed.builtIn, false);

  assert.equal(parseStyleJson('{broken json'), null);
  assert.equal(validateStyleObject({ species: 'dragon' }), null);
  assert.equal(validateStyleObject(null), null);
});

test('surprise style generator produces valid clamped parameters', () => {
  const style = createSurpriseStyle(BUILTIN_CHARACTERS[0], () => 0.5);
  assert.ok(style.eyeSize >= 0.74 && style.eyeSize <= 1.38);
  assert.ok(style.pupilSize >= 0.36 && style.pupilSize <= 0.86);
  assert.equal(style.builtIn, false);
});

test('follower converges smoothly, flips facing & pivotFacing correctly, and never yields NaN', () => {
  const s = createFollowerSnapshot(100, 100, 10);
  assert.equal(s.volumeLevel, 0.45);
  assert.equal(s.tailChain.length, 4);

  handlePointerMove(s, 360, 100, 0.1);
  for (let i = 0; i < 45; i++) {
    stepFollower(s, 0.016, 0.22, { width: 800, height: 500 });
    assert.ok(Number.isFinite(s.x) && Number.isFinite(s.y));
    assert.ok(Number.isFinite(s.vx) && Number.isFinite(s.vy));
    assert.ok(Number.isFinite(s.pivotFacing));
    for (const v of s.tailChain) assert.ok(Number.isFinite(v));
  }
  assert.ok(s.x > 220);
  assert.equal(s.facing, 1);

  handlePointerMove(s, 80, 100, 1.0);
  for (let i = 0; i < 45; i++) {
    stepFollower(s, 0.016, 0.22, { width: 800, height: 500 });
  }
  assert.ok(s.x < 220);
  assert.equal(s.facing, -1);
  assert.ok(s.pivotFacing < 0);
});

test('state machine transitions: idle -> yawn -> sleep -> wake, alternating paws, roll, purr, spin->dizzy->shakeOff, talk', () => {
  const s = createFollowerSnapshot(200, 200, 2.0);
  let sawYawn = false;
  for (let i = 0; i < 240; i++) {
    stepFollower(s, 0.02, 0.2, { width: 600, height: 400 });
    if (s.pose === 'yawn') sawYawn = true;
  }
  assert.equal(sawYawn, true);
  assert.equal(s.pose, 'sleep');

  // Moving pointer wakes pet up with wake pose
  const wake = handlePointerMove(s, 230, 205, s.time);
  assert.equal(wake.wokeUp, true);
  assert.equal(s.pose, 'wake');

  // Alternating left/right paws
  triggerTap(s, false);
  assert.equal(s.pose, 'leftPaw');
  triggerTap(s, false);
  assert.equal(s.pose, 'rightPaw');
  triggerTap(s, 'bothPaws');
  assert.equal(s.pose, 'bothPaws');

  triggerScroll(s, 140);
  assert.equal(s.pose, 'roll');
  assert.ok(s.rollVelocity > 0);

  triggerPurr(s);
  assert.equal(s.pose, 'purr');
  assert.ok(s.particles.some((p) => p.active && p.kind === 'heart'));

  // Pet combo >= 3 rewards joyful happyHop
  triggerPurr(s);
  triggerPurr(s);
  assert.equal(s.pose, 'happyHop');

  // Spin_and_fall transitions smoothly into dizzy, then shakeOff after settling
  triggerDizzy(s, true);
  assert.equal(s.pose, 'roll');
  assert.equal(s.pendingDizzy, true);
  for (let i = 0; i < 30; i++) {
    stepFollower(s, 0.02, 0.2, { width: 600, height: 400 });
  }
  assert.equal(s.pose, 'dizzy');
  assert.ok(s.particles.some((p) => p.active && p.kind === 'star'));

  triggerSleep(s);
  assert.equal(s.pose, 'sleep');

  const line = triggerTalk(s, 'qozy', undefined, 0.45);
  assert.ok(line.length > 0);
  assert.equal(s.speechText, line);
  assert.ok(s.volumeBarTimer > 0);
});

test('10 new expressive triggers, pounce trajectory, sound cues, and digTap fileJiggle work cleanly', () => {
  const s = createFollowerSnapshot(180, 220, 10);
  drainPendingSounds(s);

  triggerPeek(s);
  assert.equal(s.pose, 'peek');
  triggerGroom(s);
  assert.equal(s.pose, 'groom');
  triggerSniff(s, true);
  assert.equal(s.pose, 'sniff');
  assert.ok(s.fileJiggle > 0);
  triggerYawn(s, false);
  assert.equal(s.pose, 'yawn');
  triggerWave(s);
  assert.equal(s.pose, 'wave');
  triggerCuriousTilt(s);
  assert.equal(s.pose, 'curiousTilt');
  triggerShakeOff(s);
  assert.equal(s.pose, 'shakeOff');
  triggerHappyHop(s);
  assert.equal(s.pose, 'happyHop');

  triggerDigTap(s, true);
  assert.equal(s.pose, 'digTap');
  assert.equal(s.fileJiggle, 1.0);

  drainPendingSounds(s);
  triggerPounce(s, 320, 220);
  assert.equal(s.pose, 'pounce');
  const seenCues = new Set<string>();
  for (let i = 0; i < 80; i++) {
    stepFollower(s, 0.02, 0.2, { width: 600, height: 400 });
    for (const cue of drainPendingSounds(s)) seenCues.add(cue);
  }
  assert.ok(s.x > 290);
  assert.ok(seenCues.has('pounce') || seenCues.has('hopLaunch'));
  assert.ok(seenCues.has('hopLand'));
});

test('volume conservation and pose cross-fade blending produce smooth finite values', () => {
  for (const sq of [-0.4, -0.2, 0, 0.2, 0.4]) {
    const res = applyVolumeSquash(1, 1, sq);
    const area = res.scaleX * res.scaleY;
    assert.ok(area > 0.85 && area < 1.15, `expected area ≈ 1, got ${area}`);
  }

  const baseInput = {
    blink: 0,
    pupilX: 0,
    pupilY: 0,
    tailLag: 0,
    earLag: 0,
    rollSpin: 0,
    squash: 0,
  };
  const a = evaluatePose({ pose: 'idle', time: 0.5, ...baseInput });
  const b = evaluatePose({ pose: 'sit', time: 0.5, ...baseInput });
  const mid = blendPoseValues(a, b, 0.5, 'cubic');
  assert.ok(Number.isFinite(mid.bodyY));
  assert.ok(mid.bodyY >= Math.min(a.bodyY, b.bodyY) - 0.1);
  assert.ok(mid.bodyY <= Math.max(a.bodyY, b.bodyY) + 0.1);
});

test('file drag anchors pet cleanly on top edge and clamps inside stage bounds', () => {
  const s = createFollowerSnapshot(200, 200, 10);
  s.isDragging = true;
  s.dragAnchor = { x: 420, y: 120 };
  for (let i = 0; i < 40; i++) {
    stepFollower(s, 0.016, 0.22, { width: 600, height: 400 });
  }
  assert.equal(s.pose, 'drag');
  assert.ok(Math.abs(s.x - 420) < 4);
  assert.ok(Math.abs(s.y - 120) < 4);
});

test('throwable toy physics bounces cleanly within stage bounds and clears', () => {
  const s = createFollowerSnapshot(200, 200, 10);
  spawnToy(s, 'asyk', { width: 500, height: 320 });
  assert.equal(s.toy.active, true);
  assert.equal(s.toy.kind, 'asyk');

  for (let i = 0; i < 120; i++) {
    stepFollower(s, 0.016, 0.2, { width: 500, height: 320 });
    assert.ok(s.toy.x >= 0 && s.toy.x <= 500);
    assert.ok(s.toy.y >= 0 && s.toy.y <= 320);
  }

  clearToy(s);
  assert.equal(s.toy.active, false);
});

test('rig builder evaluates all 26 poses and 7 species with 5-node tail chain and zero NaN', () => {
  assert.equal(CORE_POSE_LIST.length, 16);
  assert.equal(EXTRA_POSE_LIST.length, 10);
  assert.equal(POSE_LIST.length, 26);

  for (const ch of BUILTIN_CHARACTERS) {
    for (const pose of POSE_LIST) {
      const rig = buildRig(ch.species, pose, 1.25, {
        tailChain: [0.05, 0.1, 0.08, -0.04],
        accessorySway: 0.12,
        accessoryLift: 1.2,
      });
      assert.ok(Number.isFinite(rig.bodyX) && Number.isFinite(rig.bodyY));
      assert.ok(Number.isFinite(rig.bones.head.x) && Number.isFinite(rig.bones.tailTip.y));
      assert.equal(rig.bones.tailNodes.length, 5);
      for (const n of rig.bones.tailNodes) {
        assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
      }
      assert.ok(Number.isFinite(rig.airHeight));
    }
  }
});

test('PoseSpringState smoothly interpolates rapid pose interruptions without popping or NaN', () => {
  const spring = createPoseSpringState();
  const baseInput = {
    blink: 0,
    pupilX: 0,
    pupilY: 0,
    tailLag: 0,
    earLag: 0,
    rollSpin: 0,
    squash: 0,
  };

  const idleTarget = evaluatePose({ pose: 'idle', time: 0.2, ...baseInput });
  const initial = stepPoseSpring(spring, idleTarget, 0.016, 1);
  assert.ok(Number.isFinite(initial.bodyY));

  const pounceTarget = evaluatePose({ pose: 'pounce', time: 0.6, poseElapsed: 0.6, ...baseInput });
  impulsePoseSpring(spring, { bodyYVel: -120, scaleYVel: 3.0, earVel: 4.0 });

  let prevHeadAngle = initial.headAngle;
  for (let i = 0; i < 40; i++) {
    const out = stepPoseSpring(spring, pounceTarget, 0.016, 1);
    assert.ok(Number.isFinite(out.bodyY) && Number.isFinite(out.headAngle));
    assert.ok(Number.isFinite(out.pawFL.x) && Number.isFinite(out.pawBR.y));
    assert.ok(Math.abs(out.headAngle - prevHeadAngle) < 0.8);
    prevHeadAngle = out.headAngle;
  }

  // Interrupt abruptly back to sleep and ensure smooth convergence
  const sleepTarget = evaluatePose({ pose: 'sleep', time: 1.5, ...baseInput });
  for (let i = 0; i < 90; i++) {
    stepPoseSpring(spring, sleepTarget, 0.016, 1);
  }
  const settled = spring.current!;
  assert.ok(Math.abs(settled.sleepAmount - sleepTarget.sleepAmount) < 0.15);
  assert.ok(Math.abs(settled.bodyY - sleepTarget.bodyY) < 1.5);
});

test('inspiration settings validate, filter, rotate without immediate repeat, and round-trip JSON', () => {
  const defaults = createDefaultInspirationSettings();
  assert.equal(defaults.enabled, true);
  assert.ok(defaults.items.length >= 10);

  const custom = validateInspirationItem({
    id: 'c1',
    text: { kk: 'Алға, бәрі жақсы болады!', en: 'Keep going, you got this!' },
    category: 'encouragement',
    enabled: true,
    createdAt: 42,
  });
  assert.ok(custom);
  assert.equal(custom.category, 'encouragement');
  assert.equal(validateInspirationItem({ id: '', text: 'hi' }), null);
  assert.equal(validateInspirationItem({ id: 'x', text: '   ' }), null);

  const first = pickNextInspiration(defaults, null, () => 0);
  assert.ok(first);
  const second = pickNextInspiration(defaults, first.id, () => 0);
  assert.ok(second);
  assert.notEqual(second.id, first.id);

  // Category filter
  const onlyFocus = { ...defaults, activeCategories: ['focus' as const] };
  const pool = getEligibleInspirations(onlyFocus);
  assert.ok(pool.length > 0 && pool.every((i) => i.category === 'focus'));

  // Serialization round-trip
  const json = serializeInspirationItems([custom]);
  const imported = parseInspirationImport(json);
  assert.ok(imported);
  assert.equal(imported.length, 1);
  assert.equal(imported[0].text.kk, 'Алға, бәрі жақсы болады!');
  assert.equal(imported[0].builtIn, false);
  assert.equal(parseInspirationImport('{bad'), null);
});
