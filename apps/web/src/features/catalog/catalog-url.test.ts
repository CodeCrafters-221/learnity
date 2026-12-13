import { describe, expect, it } from "vitest";

import { catalogQueryFromParams, catalogSearch } from "./catalog-url";

describe("catalog URL", () => {
  it("CAT-02 reads French filters from the URL and ignores unknown values", () => {
    expect(
      catalogQueryFromParams({
        techno: ["react", "flutter"],
        niveau: ["debutant", "expert"],
        format: "texte",
        apercu: "1",
        nouveau: "0",
        q: ["hooks", "autre"],
      }),
    ).toEqual({
      technologies: ["react", "flutter"],
      levels: ["beginner"],
      formats: ["text"],
      preview: true,
      recent: false,
      q: "hooks",
    });
  });

  it("CAT-02 writes filters back in a stable order", () => {
    expect(
      catalogSearch({
        technologies: ["react"],
        levels: ["advanced", "beginner"],
        formats: ["video"],
        preview: false,
        recent: true,
        q: "état",
      }),
    ).toBe("?q=%C3%A9tat&techno=react&niveau=debutant&niveau=avance&format=video&nouveau=1");
    expect(
      catalogSearch({
        technologies: [],
        levels: [],
        formats: [],
        preview: false,
        recent: false,
        q: "",
      }),
    ).toBe("");
  });
});
