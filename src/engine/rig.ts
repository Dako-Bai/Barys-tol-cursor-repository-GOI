import {
  applySpeciesSignature,
  blendPoseValues,
  evaluatePose,
  lerp,
} from './poses';
import type { BonePoint, PetPose, PoseRigValues, RigState, SpeciesId } from './types';

export interface BuildRigOptions {
  blink?: number;
  pupilX?: number;
  pupilY?: number;
  tailLag?: number;
  tailChain?: number[];
  earLag?: number;
  earTwitchL?: number;
  earTwitchR?: number;
  rollSpin?: number;
  squash?: number;
  poseElapsed?: number;
  headLookX?: number;
  headLookY?: number;
  accessorySway?: number;
  accessoryLift?: number;
  shiverOffset?: number;
  transitionFromPose?: PetPose | null;
  transitionFromTime?: number;
  transitionProgress?: number;
  transitionEase?: 'back' | 'cubic';
  springPose?: PoseRigValues | null;
}

export function buildRig(
  species: SpeciesId,
  pose: PetPose,
  time: number,
  options: BuildRigOptions = {},
): RigState {
  const targetRaw = evaluatePose({
    pose,
    time,
    blink: options.blink ?? 0,
    pupilX: options.pupilX ?? 0,
    pupilY: options.pupilY ?? 0,
    tailLag: options.tailLag ?? 0,
    earLag: options.earLag ?? 0,
    earTwitchL: options.earTwitchL ?? 0,
    earTwitchR: options.earTwitchR ?? 0,
    rollSpin: options.rollSpin ?? 0,
    squash: options.squash ?? 0,
    poseElapsed: options.poseElapsed ?? time,
    headLookX: options.headLookX ?? 0,
    headLookY: options.headLookY ?? 0,
  });
  const target = applySpeciesSignature(targetRaw, species, pose, time);

  let base = options.springPose ?? target;
  if (
    !options.springPose &&
    options.transitionFromPose &&
    options.transitionFromPose !== pose &&
    typeof options.transitionProgress === 'number' &&
    options.transitionProgress < 1
  ) {
    const fromRaw = evaluatePose({
      pose: options.transitionFromPose,
      time: options.transitionFromTime ?? time,
      blink: options.blink ?? 0,
      pupilX: options.pupilX ?? 0,
      pupilY: options.pupilY ?? 0,
      tailLag: options.tailLag ?? 0,
      earLag: options.earLag ?? 0,
      earTwitchL: options.earTwitchL ?? 0,
      earTwitchR: options.earTwitchR ?? 0,
      rollSpin: options.rollSpin ?? 0,
      squash: options.squash ?? 0,
      headLookX: options.headLookX ?? 0,
      headLookY: options.headLookY ?? 0,
    });
    const from = applySpeciesSignature(
      fromRaw,
      species,
      options.transitionFromPose,
      options.transitionFromTime ?? time,
    );
    base = blendPoseValues(
      from,
      target,
      options.transitionProgress,
      options.transitionEase ?? 'cubic',
    );
  }

  // Subtle species-specific stance tuning so every baby animal moves with authentic charm
  let headYOffset = 0;
  let headXOffset = 0;
  let tailLength = 24;
  let earSpan = 10;

  switch (species) {
    case 'barys':
      tailLength = 36; // extra-long fluffy snow leopard tail
      earSpan = 10;
      break;
    case 'qulyn':
      headYOffset = -4.5;
      headXOffset = 2;
      tailLength = 22;
      earSpan = 9;
      break;
    case 'bota':
      headYOffset = -7;
      headXOffset = 3.5;
      tailLength = 15;
      earSpan = 9;
      break;
    case 'buzau':
      headYOffset = -1;
      headXOffset = 1;
      tailLength = 21;
      earSpan = 12;
      break;
    case 'qozy':
      headYOffset = -1.5;
      tailLength = 12;
      earSpan = 11;
      break;
    case 'laq':
      headYOffset = -3.2;
      tailLength = 13;
      earSpan = 10;
      break;
    case 'cat':
      tailLength = 30;
      earSpan = 10;
      break;
  }

  const headX = base.headX + (base.sleepAmount > 0.5 ? 0 : headXOffset * (1 - base.rollAmount));
  const headY = base.headY + (base.sleepAmount > 0.5 ? 0 : headYOffset * (1 - base.rollAmount));

  // Multi-segment spring-linked tail chain (4 segments -> 5 bone nodes)
  const tailChain =
    options.tailChain && options.tailChain.length === 4
      ? options.tailChain
      : [
          Math.sin(time * 2.2) * 0.08,
          Math.sin(time * 2.2 - 0.6) * 0.14,
          Math.sin(time * 2.2 - 1.2) * 0.2,
          Math.sin(time * 2.2 - 1.8) * 0.26,
        ];

  const shiverOffset =
    pose === 'shakeOff'
      ? Math.sin(time * 36) * 2.1
      : options.shiverOffset ?? 0;

  // Compute skeleton joints for optional debug overlay ("Қаңқаны көрсету")
  const hip: BonePoint = { x: base.bodyX - 13, y: base.bodyY + 2 };
  const chest: BonePoint = { x: base.bodyX + 10, y: base.bodyY - 1 };
  const neck: BonePoint = {
    x: lerp(chest.x, base.bodyX + headX, 0.58),
    y: lerp(chest.y, base.bodyY + headY, 0.58),
  };
  const head: BonePoint = { x: base.bodyX + headX, y: base.bodyY + headY };
  const earL: BonePoint = { x: head.x - earSpan * 0.72, y: head.y - 13 };
  const earR: BonePoint = { x: head.x + earSpan * 0.52, y: head.y - 13 };

  // Build 5-node articulated tail chain from base through tip
  const tailBase: BonePoint = { x: hip.x - 4.5, y: hip.y - 2 };
  const segLen = tailLength / 4;
  let curAngle = -2.28 + base.tailAngle;
  const tailNodes: BonePoint[] = [tailBase];
  let px = tailBase.x;
  let py = tailBase.y;
  for (let i = 0; i < 4; i++) {
    curAngle += tailChain[i] - base.tailCurl * 0.22;
    px += Math.cos(curAngle) * segLen;
    py += Math.sin(curAngle) * segLen;
    tailNodes.push({ x: px, y: py });
  }

  return {
    ...base,
    headX,
    headY,
    tailChain,
    accessorySway: options.accessorySway ?? base.maneSway * 0.14,
    accessoryLift: options.accessoryLift ?? 0,
    shiverOffset,
    bones: {
      hip,
      chest,
      neck,
      head,
      earL,
      earR,
      tailBase,
      tailMid: tailNodes[2],
      tailTip: tailNodes[4],
      tailNodes,
    },
  };
}
