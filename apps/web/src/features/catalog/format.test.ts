import { describe, expect, it } from "vitest";

import { courseDuration, lessonClock } from "./format";

describe("course page format", () => {
  it("CAT-04 shows the total duration like the mockup", () => {
    expect(courseDuration(0)).toBe("0 min");
    expect(courseDuration(2700)).toBe("45 min");
    expect(courseDuration(3600)).toBe("1 h");
    expect(courseDuration(16_200)).toBe("4 h 30");
  });

  it("CAT-04 shows each video's length as a clock", () => {
    expect(lessonClock(580)).toBe("09:40");
    expect(lessonClock(3725)).toBe("1:02:05");
  });
});
