import * as THREE from "three";

// Cámara de persecución suave que se abre un poco a alta velocidad.
export const CAMERA = {
  distance: 6.5,
  height: 2.8,
  lookAhead: 4,
  baseFov: 62,
  fastFov: 76,
  /** Rapidez con la que la cámara alcanza su objetivo (1/s). */
  follow: 6,
  /**
   * En vertical el kart tiene que ocupar cerca de un tercio del ancho.
   * Más cerca y más baja que antes; el campo de visión apenas crece.
   */
  portraitExtraFov: 4,
  portraitHeight: 2.45,
  portraitDistance: 4.2,
  /**
   * Circuitos con relieve (Ánimas): más baja y más cerca. En vertical el kart queda en el tercio
   * inferior y el horizonte en el superior, con la calzada delante.
   */
  reliefDistance: 5.2,
  reliefHeight: 2.2,
  /** Más campo de visión en vertical: se ven árboles, farolillos y vallas a los lados, como en la referencia. */
  reliefPortraitExtraFov: 14,
  reliefPortraitDistance: 8.6,
  reliefPortraitHeight: 4.7,
  reliefPortraitLookAhead: 10,
  reliefPortraitLookLift: 0.9,
  /**
   * Rapidez (1/s) con la que la guiñada de la cámara alcanza el rumbo del kart. La cámara va siempre
   * en el plano vertical del kart y su rumbo suavizado: el kart queda en el centro horizontal y en las
   * curvas solo se ve girar un poco sobre sí mismo (sin mareo).
   */
  yawFollow: 7,
  /** C9 (T3): en derrape la cámara se abre hacia el EXTERIOR de la curva (rad, 13°) para ver la cara del piloto; el kart sigue centrado. */
  driftOrbit: (13 * Math.PI) / 180,
  /** Rapidez (1/s) con la que entra y sale ese desfase: suave, sin mareo. */
  driftOrbitFollow: 4,
};

/** Salto vertical máximo de la cámara por fotograma a 60 fps (m). */
export const CAM_Y_STEP_MAX = 0.15;
/** Anchura (m) de la transición del suelo: dentro de ella la cámara se apoya sin quiebro. */
const FLOOR_BLEND = 0.4;

/**
 * Máximo suave entre `y` y el suelo: igual a `max(y, floor)` fuera de la banda de `FLOOR_BLEND` m
 * y con transición cuadrática dentro, así el suelo no empuja la cámara de golpe.
 */
export function softFloor(y: number, floor: number): number {
  const d = y - floor;
  if (d >= FLOOR_BLEND) return y;
  if (d <= -FLOOR_BLEND) return floor;
  const t = (d + FLOOR_BLEND) / (2 * FLOOR_BLEND);
  return floor + (d + FLOOR_BLEND) * t * 0.5;
}

/** Distancia, altura, mirada adelante y altura del punto de mira de la cámara de carrera. */
export function chaseRig(relief: boolean, portrait: boolean, speedRatio: number) {
  if (relief) {
    return {
      dist: (portrait ? CAMERA.reliefPortraitDistance : CAMERA.reliefDistance) + speedRatio * (portrait ? 0.35 : 1.2),
      height: portrait ? CAMERA.reliefPortraitHeight : CAMERA.reliefHeight,
      lookAhead: portrait ? CAMERA.reliefPortraitLookAhead : CAMERA.lookAhead,
      lookLift: portrait ? CAMERA.reliefPortraitLookLift : 0.8,
    };
  }
  return {
    dist: (portrait ? CAMERA.portraitDistance : CAMERA.distance) + speedRatio * (portrait ? 0.35 : 1.2),
    height: portrait ? CAMERA.portraitHeight : CAMERA.height,
    lookAhead: CAMERA.lookAhead,
    lookLift: portrait ? 0.28 : 0.8,
  };
}

/**
 * Cámara centrada detrás del kart: posición y punto de mira en el plano vertical que pasa por el kart
 * con rumbo `yaw`. Es la de la carrera, la de las capturas y la de `medir-escena`.
 */
export function placeChase(camera: THREE.PerspectiveCamera, x: number, y: number, z: number, yaw: number, relief: boolean, speedRatio = 0) {
  const r = chaseRig(relief, camera.aspect < 1, speedRatio);
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  camera.position.set(x - fx * r.dist, y + r.height, z - fz * r.dist);
  camera.up.set(0, 1, 0);
  camera.lookAt(x + fx * r.lookAhead, y + r.lookLift, z + fz * r.lookAhead);
}

export interface CameraCue {
  /** Circuito con peralte y saltos. Sin esto, la cámara es la de siempre. */
  relief: boolean;
  airborne: boolean;
  /** Altura de la calzada bajo el kart. */
  groundY: number;
  /** Salto L en el aire: el campo de visión suma 4°. */
  bigJump: boolean;
  /** Altura de la calzada en un punto del mundo. */
  floorAt: (x: number, z: number) => number;
}

/** Diferencia de ángulos en (-π, π]. */
function angleDelta(to: number, from: number) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Cámara de persecución centrada: va siempre detrás del kart, en el plano vertical de su rumbo suavizado.
 * Solo se suavizan la guiñada (el kart gira un poco sobre sí mismo en las curvas y la cámara lo alcanza
 * al salir) y la altura; solo en derrape (pilotos del release) se abre ~13° hacia fuera de la curva, siempre apuntando al kart; nunca hay alabeo, así que el kart queda
 * en el centro horizontal de la pantalla y el horizonte, nivelado.
 */
export class ChaseCamera {
  private yaw = 0;
  private initialized = false;
  private camY = 0;
  private lookY = 0;
  private dip = 0;
  private orbit = 0;
  private wasAir = false;

  constructor(readonly camera: THREE.PerspectiveCamera) {}

  /** Coloca la cámara de golpe la próxima vez (al reaparecer o empezar). */
  snap() {
    this.initialized = false;
    this.dip = 0;
    this.orbit = 0;
    this.wasAir = false;
  }

  /** `speedRatio` = velocidad / velocidad punta (puede pasar de 1 con turbo). */
  update(x: number, y: number, z: number, heading: number, speedRatio: number, dt: number, cue?: CameraCue, driftDir = 0) {
    const portrait = this.camera.aspect < 1;
    const relief = cue?.relief ?? false;
    const r = chaseRig(relief, portrait, speedRatio);
    if (!this.initialized) this.yaw = heading;
    this.yaw += angleDelta(heading, this.yaw) * (1 - Math.exp(-CAMERA.yawFollow * dt));
    // Desfase hacia fuera de la curva: cámara y punto de mira giran juntos, así el kart no sale del centro.
    this.orbit += (Math.sign(driftDir) * CAMERA.driftOrbit - this.orbit) * (1 - Math.exp(-CAMERA.driftOrbitFollow * dt));
    const fx = Math.sin(this.yaw + this.orbit);
    const fz = Math.cos(this.yaw + this.orbit);
    const camX = x - fx * r.dist;
    const camZ = z - fz * r.dist;
    const lookX = x + fx * r.lookAhead;
    const lookZ = z + fz * r.lookAhead;
    const kPos = 1 - Math.exp(-CAMERA.follow * dt);

    let desiredCamY = y + r.height;
    let desiredLookY = y + r.lookLift;
    if (cue?.relief) {
      // Suelo que no se puede atravesar y, en el aire, la cámara no sube con el kart más de la cuenta.
      const underCam = cue.floorAt(camX, camZ);
      const underLook = cue.floorAt(lookX, lookZ);
      if (cue.airborne) {
        desiredCamY = Math.min(desiredCamY, underCam + r.height + 0.6);
        desiredLookY = Math.min(y + 0.35, underLook + 0.8 + 0.6);
      } else desiredCamY = softFloor(desiredCamY, underCam + 0.15);
    }
    if (!this.initialized) {
      this.camY = desiredCamY;
      this.lookY = desiredLookY;
      this.initialized = true;
    }
    let camY: number;
    if (cue?.relief) {
      if (this.wasAir && !cue.airborne) this.dip = -0.2;
      this.wasAir = cue.airborne;
      if (this.dip < 0) this.dip = Math.min(0, this.dip + (0.2 / 0.25) * dt);
      const kY = cue.airborne ? 1 - Math.pow(0.85, dt * 60) : kPos;
      // Salto vertical limitado por fotograma (a 60 fps), también al subir o bajar de golpe.
      const yStep = CAM_Y_STEP_MAX * Math.max(1, dt * 60);
      this.camY += THREE.MathUtils.clamp((desiredCamY - this.camY) * kY, -yStep, yStep);
      this.lookY += (desiredLookY - this.lookY) * kY;
      camY = softFloor(this.camY + this.dip, cue.floorAt(camX, camZ) + 0.15);
    } else {
      this.camY += (desiredCamY - this.camY) * kPos;
      this.lookY += (desiredLookY - this.lookY) * Math.min(1, kPos * 2);
      camY = this.camY;
    }

    // Posición y mirada en el plano vertical del kart: sin desplazamiento lateral ni alabeo.
    this.camera.position.set(camX, camY, camZ);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(lookX, this.lookY, lookZ);

    const fov =
      CAMERA.baseFov +
      (portrait ? (relief ? CAMERA.reliefPortraitExtraFov : CAMERA.portraitExtraFov) : 0) +
      (CAMERA.fastFov - CAMERA.baseFov) * Math.min(1.4, Math.max(0, speedRatio)) +
      (cue?.bigJump ? 4 : 0);
    if (Math.abs(this.camera.fov - fov) > 0.05) {
      this.camera.fov += (fov - this.camera.fov) * kPos;
      this.camera.updateProjectionMatrix();
    }
  }
}
