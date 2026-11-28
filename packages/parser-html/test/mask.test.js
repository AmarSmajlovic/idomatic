import { describe, it, expect } from "vitest";
import { maskPattern, maskBalanced, blank } from "../utils/mask.js";

describe("masking keeps every index in place", () => {
  it("blanks a pattern but keeps newlines and length", () => {
    const src = "a<?php if ($x > 1) {\n} ?>b";
    const out = maskPattern(src, /<\?php[\s\S]*?\?>/g);
    expect(out.length).toBe(src.length);
    expect(out).toBe("a" + blank("<?php if ($x > 1) {") + "\n" + blank("} ?>") + "b");
  });

  it("blanks a balanced block, ignoring braces inside strings", () => {
    const src = '@{ var s = "}"; if (a) { b(); } }<p>';
    const out = maskBalanced(src, /@/);
    expect(out.trim()).toBe("<p>");
    expect(out.length).toBe(src.length);
  });

  it("leaves a start marker alone when no bracket follows", () => {
    expect(maskBalanced("@name <p>", /@/)).toBe("@name <p>");
  });
});
