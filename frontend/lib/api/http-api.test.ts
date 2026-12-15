import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { endSession, getSession } from "@/lib/auth/session";
import { signInAs } from "@/test/session";
import { ApiError } from "./api-error";
import { httpApi } from "./http-api";

const claim = {
  id: "3",
  customerId: "1",
  contactName: "Sam Tan",
  incidentType: "Windscreen damage",
  incidentDate: "2026-12-10T02:30:13.716Z",
  location: "North-South Expressway, km 312",
  description: "A stone hit the windscreen.",
  anyoneInjured: false,
  carDrivable: true,
  damageSeverity: "MODERATE",
  priority: "LOW",
  status: "INFO_REQUESTED",
  assignedOfficerId: "2",
  createdAt: "2026-12-10T02:30:13.716Z",
  updatedAt: "2026-12-12T02:30:13.716Z",
};

function respond(status: number, body: unknown) {
  return vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

describe("httpApi (real backend contract)", () => {
  beforeEach(() => signInAs("sam"));
  afterEach(() => {
    vi.unstubAllGlobals();
    endSession();
  });

  it("sends the signed-in username in X-Username and parses claims", async () => {
    const fetchMock = respond(200, [claim]);
    vi.stubGlobal("fetch", fetchMock);

    const claims = await httpApi.listMyClaims();
    expect(claims[0]?.incidentType).toBe("Windscreen damage");
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://localhost:8000/me/claims");
    expect(init.headers).toMatchObject({ "X-Username": "sam" });
  });

  it("posts a reply as { message }", async () => {
    const fetchMock = respond(201, {
      ...claim,
      status: "IN_REVIEW",
      photoUrls: [],
      history: [],
      replies: [],
    });
    vi.stubGlobal("fetch", fetchMock);

    await httpApi.replyToClaim("3", "Here is the photo.");
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://localhost:8000/claims/3/replies");
    expect(JSON.parse(init.body)).toEqual({ message: "Here is the photo." });
  });

  it("turns error codes into friendly messages", async () => {
    vi.stubGlobal(
      "fetch",
      respond(409, {
        error: "You can only reply when more information is requested (claim is SUBMITTED)",
      }),
    );
    const error = (await httpApi.replyToClaim("1", "Hi").catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(409);
    expect(error.message).toMatch(/Refresh the page/);
  });

  it("signs in with POST /auth/login and returns the session token", async () => {
    const fetchMock = respond(200, {
      token: "tok-123",
      expiresAt: "2026-12-15T10:00:00.000Z",
      user: { id: "2", username: "officer1", role: "OFFICER", fullName: "Officer Lee" },
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await httpApi.signIn("officer1", "password")).toEqual({
      identity: { id: "2", role: "OFFICER", fullName: "Officer Lee" },
      token: "tok-123",
    });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://localhost:8000/auth/login");
    expect(JSON.parse(init.body)).toEqual({ username: "officer1", password: "password" });

    vi.stubGlobal("fetch", respond(401, { error: "That username and password don't match." }));
    expect(await httpApi.signIn("sam", "wrong")).toBeNull();
  });

  it("sends the session token as a Bearer header, and signs out when it has expired", async () => {
    signInAs("sam", "tok-123");
    const fetchMock = respond(401, { error: "Your session has expired. Please sign in again." });
    vi.stubGlobal("fetch", fetchMock);

    await expect(httpApi.listMyClaims()).rejects.toMatchObject({ status: 401 });
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.headers).toMatchObject({ Authorization: "Bearer tok-123" });
    expect(init.headers).not.toHaveProperty("X-Username");
    expect(getSession()).toBeNull();
  });

  it("accepts WITHDRAWN claims in lists", async () => {
    vi.stubGlobal("fetch", respond(200, [{ ...claim, status: "WITHDRAWN" }]));
    const [withdrawn] = await httpApi.listMyClaims();
    expect(withdrawn?.status).toBe("WITHDRAWN");
  });

  it("says clearly when the server can't be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(httpApi.getClaim("3")).rejects.toThrow(/can't reach the server/);
  });

  it("makes backend photo URLs absolute so the browser loads them from the API", async () => {
    vi.stubGlobal(
      "fetch",
      respond(200, { ...claim, photoUrls: ["/uploads/a.jpg"], history: [], replies: [] }),
    );
    const detail = await httpApi.getClaim("3");
    expect(detail.photoUrls).toEqual(["http://localhost:8000/uploads/a.jpg"]);
  });

  it("creates the claim, then sends its photos as multipart to /claims/:id/photos", async () => {
    // jsdom has no blob URLs
    URL.createObjectURL = vi.fn(() => "blob:dent");
    URL.revokeObjectURL = vi.fn();
    const photo = new File(["x"], "dent.jpg", { type: "image/jpeg" });
    const staged = await httpApi.uploadFile(photo);
    expect(staged).toMatchObject({ url: "blob:dent", name: "dent.jpg" });

    const detail = { ...claim, id: "7", photoUrls: [], history: [], replies: [] };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(detail), { status: 201 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ...detail, photoUrls: ["/uploads/x.jpg"] }), { status: 201 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const created = await httpApi.createClaim({
      incidentType: "Scratch",
      incidentDate: "2026-12-10T02:30:13.716Z",
      location: "Home",
      description: "A long scratch on the door.",
      anyoneInjured: false,
      carDrivable: true,
      damageSeverity: "MINOR",
      photoUrls: [staged.url],
    });

    const [createUrl, createInit] = fetchMock.mock.calls[0]!;
    expect(createUrl).toBe("http://localhost:8000/claims");
    expect(JSON.parse(createInit.body)).not.toHaveProperty("photoUrls");
    const [photoUrl, photoInit] = fetchMock.mock.calls[1]!;
    expect(photoUrl).toBe("http://localhost:8000/claims/7/photos");
    expect(photoInit.body).toBeInstanceOf(FormData);
    expect((photoInit.body as FormData).getAll("photos")).toHaveLength(1);
    expect(photoInit.headers).not.toHaveProperty("Content-Type");
    expect(created.photoUrls).toEqual(["http://localhost:8000/uploads/x.jpg"]);
  });

  it("refuses files the backend won't take, before anything is sent", async () => {
    const pdf = new File(["%PDF"], "report.pdf", { type: "application/pdf" });
    await expect(httpApi.uploadFile(pdf)).rejects.toMatchObject({ status: 400 });
  });

  it("asks for photos again if they were lost on a page reload", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const error = await httpApi
      .createClaim({
        incidentType: "Scratch",
        incidentDate: "2026-12-10T02:30:13.716Z",
        location: "Home",
        description: "A long scratch on the door.",
        anyoneInjured: false,
        carDrivable: true,
        damageSeverity: "MINOR",
        photoUrls: ["blob:gone"],
      })
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 400 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loads the officer queue, filtered and most urgent first", async () => {
    signInAs("officer1", "tok-officer");
    const fetchMock = respond(200, [
      { ...claim, id: "1", status: "SUBMITTED", priority: "LOW" },
      { ...claim, id: "2", status: "SUBMITTED", priority: "HIGH" },
      { ...claim, id: "4", status: "APPROVED", priority: "HIGH" },
    ]);
    vi.stubGlobal("fetch", fetchMock);

    const queue = await httpApi.listClaims({ statuses: ["SUBMITTED"] });
    expect(fetchMock.mock.calls[0]![0]).toBe("http://localhost:8000/claims");
    expect(queue.map((c) => c.id)).toEqual(["2", "1"]);
  });

  it("takes a claim on with /assign and decides with /transition", async () => {
    signInAs("officer1", "tok-officer");
    const detail = { ...claim, photoUrls: [], history: [], replies: [] };
    const fetchMock = vi
      .fn()
      .mockImplementation(async () => new Response(JSON.stringify(detail), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await httpApi.performAction("3", { action: "TAKE_ON" });
    await httpApi.performAction("3", { action: "APPROVE", reason: " Repair approved. " });

    const [assignUrl, assignInit] = fetchMock.mock.calls[0]!;
    expect([assignUrl, assignInit.method]).toEqual([
      "http://localhost:8000/claims/3/assign",
      "POST",
    ]);
    const [decideUrl, decideInit] = fetchMock.mock.calls[1]!;
    expect(decideUrl).toBe("http://localhost:8000/claims/3/transition");
    expect(JSON.parse(decideInit.body)).toEqual({ to: "APPROVED", reason: "Repair approved." });
  });

  it("answers 501 for endpoints the backend hasn't built yet", async () => {
    const error = (await httpApi
      .updateProfile({ fullName: "Sam Tan", email: "sam@example.com", phone: "" })
      .catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(501);
  });
});
