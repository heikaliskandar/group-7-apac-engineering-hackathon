import { describe, expect, it } from "vitest";
import { describeFileUrl, fileProblem, MAX_FILE_BYTES, MAX_FILES } from "./documents";

const file = (name: string, type: string, size = 1024) =>
  new File([new Uint8Array(size)], name, { type });

describe("fileProblem", () => {
  it("accepts photos but not PDFs (the backend only takes JPG, PNG and WebP)", () => {
    expect(fileProblem(file("a.jpg", "image/jpeg"), 0)).toBeNull();
    expect(fileProblem(file("a.pdf", "application/pdf"), 0)).toMatch(/JPG, PNG or WebP/);
  });

  it("explains what to do for the wrong type, a big file, or too many files", () => {
    expect(fileProblem(file("a.exe", "application/x-msdownload"), 0)).toMatch(/choose a photo/);
    expect(fileProblem(file("big.png", "image/png", MAX_FILE_BYTES + 1), 0)).toMatch(
      /smaller file/,
    );
    expect(fileProblem(file("a.png", "image/png"), MAX_FILES)).toMatch(/up to 5 files/);
  });
});

describe("describeFileUrl", () => {
  it("names backend URLs by their last part", () => {
    expect(describeFileUrl("/uploads/sample-bumper.jpg")).toEqual({
      name: "sample-bumper.jpg",
      kind: "image",
    });
    expect(describeFileUrl("/uploads/police%20report.pdf")).toEqual({
      name: "police report.pdf",
      kind: "pdf",
    });
  });

  it("reads the name kept after # on mock photo data URLs", () => {
    expect(describeFileUrl("data:image/jpeg;base64,AAAA#dent.jpg")).toEqual({
      name: "dent.jpg",
      kind: "image",
    });
    expect(describeFileUrl("data:image/jpeg;base64,AAAA", 1)).toEqual({
      name: "Photo 2",
      kind: "image",
    });
  });
});
