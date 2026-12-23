import { describe, expect, it } from "vitest";
import { anosDisponiveis, lerPeriodo } from "./periodo";

describe("lerPeriodo", () => {
  it("sem filtro", () => expect(lerPeriodo({}, 2026)).toMatchObject({ rotulo: "Todo o período" }));
  it("só ano", () => expect(lerPeriodo({ ano: "2019" }, 2026)).toMatchObject({ de: "2019-01-01", ate: "2019-12-31" }));
  it("ano e mês", () => expect(lerPeriodo({ ano: "2024", mes: "2" }, 2026)).toMatchObject({ de: "2024-02-01", ate: "2024-02-29", rotulo: "Fevereiro de 2024" }));
  it("dia exato", () => expect(lerPeriodo({ ano: "2025", mes: "06", dia: "15" }, 2026)).toMatchObject({ de: "2025-06-15", ate: "2025-06-15" }));
  it("dia além do fim do mês vira o último dia", () => expect(lerPeriodo({ ano: "2025", mes: "2", dia: "31" }, 2026)).toMatchObject({ de: "2025-02-28" }));
  it("mês sem ano usa o ano atual", () => expect(lerPeriodo({ mes: "3" }, 2026)).toMatchObject({ de: "2026-03-01" }));
  it("dia sem mês é ignorado", () => expect(lerPeriodo({ ano: "2025", dia: "10" }, 2026)).toMatchObject({ de: "2025-01-01", ate: "2025-12-31", diaIgnorado: true }));
  it("formato antigo AAAA-MM", () => expect(lerPeriodo({ mes: "2025-06" }, 2026)).toMatchObject({ de: "2025-06-01", ate: "2025-06-30" }));
  it("valores inválidos são ignorados", () => expect(lerPeriodo({ ano: "abc", mes: "13", dia: "0" }, 2026)).toMatchObject({ rotulo: "Todo o período", diaIgnorado: false }));
});

it("anos vão do próximo ano até 2015", () => {
  const a = anosDisponiveis(2026);
  expect(a[0]).toBe(2027);
  expect(a.at(-1)).toBe(2015);
});
