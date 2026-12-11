import { describe, expect, it } from "vitest";
import {
    ABSOLUTE_ZERO_MESSAGE,
    TOO_LARGE_MESSAGE,
    kelvinFrom,
    readValue,
    temperatureProblem,
    valueProblem,
} from "./converterValues";

describe("readValue", () => {
    it("reads a number from typed text", () => {
        expect(readValue("25")).toBe(25);
        expect(readValue("-300.5")).toBe(-300.5);
        expect(readValue("0.4004")).toBeCloseTo(0.4004, 10);
    });

    it("returns null for text that is not a number", () => {
        expect(readValue("")).toBeNull();
        expect(readValue("   ")).toBeNull();
        expect(readValue("abc")).toBeNull();
        expect(readValue(".")).toBeNull();
    });

    it("keeps an overflowing number so the caller can refuse it", () => {
        expect(readValue("1e400")).toBe(Number.POSITIVE_INFINITY);
    });
});

describe("valueProblem", () => {
    it("accepts an amount or a pressure of zero or more", () => {
        expect(valueProblem(0, "amount")).toBeNull();
        expect(valueProblem(2, "amount")).toBeNull();
        expect(valueProblem(0, "pressure")).toBeNull();
        expect(valueProblem(1, "pressure")).toBeNull();
    });

    it("refuses a negative amount or pressure", () => {
        expect(valueProblem(-5, "amount")).toBe("Enter an amount of 0 or more.");
        expect(valueProblem(-1, "pressure")).toBe(
            "Enter a pressure of 0 or more."
        );
    });

    it("refuses a volume of zero or less", () => {
        expect(valueProblem(0.25, "volume")).toBeNull();
        expect(valueProblem(0, "volume")).toBe("Enter a volume greater than 0.");
        expect(valueProblem(-2, "volume")).toBe("Enter a volume greater than 0.");
    });

    it("refuses a value too large to use", () => {
        for (const kind of ["amount", "pressure", "volume"] as const) {
            expect(valueProblem(Number.POSITIVE_INFINITY, kind)).toBe(
                TOO_LARGE_MESSAGE
            );
        }
    });
});

describe("kelvinFrom", () => {
    it("adds 273.15 to Celsius", () => {
        expect(kelvinFrom(0, "celsius")).toBeCloseTo(273.15, 10);
        expect(kelvinFrom(25, "celsius")).toBeCloseTo(298.15, 10);
        expect(kelvinFrom(-273.15, "celsius")).toBe(0);
    });

    it("converts Fahrenheit through Celsius", () => {
        expect(kelvinFrom(32, "fahrenheit")).toBeCloseTo(273.15, 10);
        expect(kelvinFrom(212, "fahrenheit")).toBeCloseTo(373.15, 10);
        expect(kelvinFrom(-459.67, "fahrenheit")).toBe(0);
    });

    it("leaves Kelvin as it is", () => {
        expect(kelvinFrom(298.15, "kelvin")).toBe(298.15);
        expect(kelvinFrom(0, "kelvin")).toBe(0);
    });
});

describe("temperatureProblem", () => {
    it("accepts absolute zero in each unit", () => {
        expect(temperatureProblem(-273.15, "celsius")).toBeNull();
        expect(temperatureProblem(-459.67, "fahrenheit")).toBeNull();
        expect(temperatureProblem(0, "kelvin")).toBeNull();
    });

    it("accepts a normal temperature in each unit", () => {
        expect(temperatureProblem(25, "celsius")).toBeNull();
        expect(temperatureProblem(77, "fahrenheit")).toBeNull();
        expect(temperatureProblem(298.15, "kelvin")).toBeNull();
    });

    it("refuses a temperature below absolute zero in each unit", () => {
        expect(temperatureProblem(-300, "celsius")).toBe(ABSOLUTE_ZERO_MESSAGE);
        expect(temperatureProblem(-500, "fahrenheit")).toBe(ABSOLUTE_ZERO_MESSAGE);
        expect(temperatureProblem(-1, "kelvin")).toBe(ABSOLUTE_ZERO_MESSAGE);
    });

    it("refuses a temperature too large to use", () => {
        for (const unit of ["celsius", "fahrenheit", "kelvin"] as const) {
            expect(temperatureProblem(Number.POSITIVE_INFINITY, unit)).toBe(
                TOO_LARGE_MESSAGE
            );
        }
    });
});
