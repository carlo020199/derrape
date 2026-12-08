import { describe, expect, it } from "vitest";
import type { NetKartState } from "@derrape/shared";
import { SnapshotBuffer } from "../net/interpolation";
import { bodySlip } from "./driftVisual";

const net = (extra: Partial<NetKartState>): NetKartState => ({
  x: 0, z: 0, heading: 0, speed: 20, driftDir: 1, driftLevel: 0, hop: 0, boosting: false, spinning: false, shield: false, respawns: 0,
  ...extra,
});

describe("ángulo de carrocería al dibujar", () => {
  it("con slip se usa el ángulo real (también el del contravolante)", () => {
    expect(bodySlip({ driftDir: 1, slip: 0.3 })).toBe(0.3);
    expect(bodySlip({ driftDir: -1, slip: -0.7 })).toBe(-0.7);
    expect(bodySlip({ driftDir: 0, slip: 0.1 })).toBe(0.1); // recuperándose tras soltar
  });

  it("sin slip (mensaje de un cliente antiguo) se dibuja el ángulo fijo de siempre: 25° y con el signo del derrape", () => {
    const b = new SnapshotBuffer();
    b.push(1000, net({ driftDir: 1 }));
    b.push(1050, net({ driftDir: 1, x: 1 }));
    const s = b.sample(1025)!;
    expect(s.slip).toBeUndefined();
    expect(bodySlip({ driftDir: s.driftDir, slip: s.slip })).toBeCloseTo(0.44, 5);
    expect(bodySlip({ driftDir: -1 })).toBeCloseTo(-0.44, 5);
    expect(bodySlip({ driftDir: 0 })).toBe(0);
  });
});
