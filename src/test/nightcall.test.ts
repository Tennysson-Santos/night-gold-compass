import { describe, expect, it } from "vitest";
import { classicPivots, goldDirection, riskRegime } from "../lib/nightcall";

describe("classicPivots", () => {
  it("computes classic floor pivots", () => {
    const p = classicPivots(110, 90, 100);
    expect(p).toEqual({ p: 100, r1: 110, s1: 90, r2: 120, s2: 80, r3: 130, s3: 70 });
  });
});

describe("riskRegime", () => {
  it("is Risk Off when VIX rises, yen strengthens and AUD falls", () => {
    expect(riskRegime(5, -0.5, -0.6).regime).toBe("RISK OFF");
  });
  it("is Risk On in the opposite case", () => {
    expect(riskRegime(-5, 0.5, 0.6).regime).toBe("RISK ON");
  });
  it("is Neutro when signals split", () => {
    expect(riskRegime(5, 0.5, 0).regime).toBe("NEUTRO");
  });
});

describe("goldDirection", () => {
  it("signals strong COMPRA when dollar and yields fall in Risk Off above pivot", () => {
    const r = goldDirection({ dxyPct: -0.4, tnxPct: -1, regime: "RISK OFF", close: 2010, pivot: 2000 });
    expect(r.direction).toBe("COMPRA");
    expect(r.confidence).toBe("forte");
  });
  it("signals VENDA when dollar and yields rise below pivot", () => {
    const r = goldDirection({ dxyPct: 0.4, tnxPct: 1, regime: "NEUTRO", close: 1990, pivot: 2000 });
    expect(r.direction).toBe("VENDA");
    expect(r.confidence).toBe("moderada");
  });
  it("is NEUTRO when factors cancel out", () => {
    const r = goldDirection({ dxyPct: 0.4, tnxPct: -1, regime: "NEUTRO", close: 2000, pivot: 2000 });
    expect(r.direction).toBe("NEUTRO");
  });
});
