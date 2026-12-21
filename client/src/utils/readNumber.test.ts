import { describe, expect, it } from "vitest";
import { readNumber } from "./readNumber";

describe("readNumber", () => {
    it("reads plain decimals", () => {
        expect(readNumber("0.1")).toBe(0.1);
        expect(readNumber("250")).toBe(250);
        expect(readNumber("  2.5  ")).toBe(2.5);
        expect(readNumber(".5")).toBe(0.5);
        expect(readNumber("1e-3")).toBe(0.001);
    });

    it("accepts a comma as the decimal mark", () => {
        expect(readNumber("0,1")).toBe(0.1);
        expect(readNumber("12,5")).toBe(12.5);
        expect(readNumber("-0,25")).toBe(-0.25);
    });

    it("gives null for blank input", () => {
        expect(readNumber("")).toBeNull();
        expect(readNumber("   ")).toBeNull();
    });

    it("gives null for text that is not a plain number", () => {
        for (const text of [
            "12abc",
            "1,2,3",
            "1,5.2",
            "1.000,5",
            "0x10",
            "Infinity",
            "-",
            "--1",
        ]) {
            expect(readNumber(text)).toBeNull();
        }
    });
});
