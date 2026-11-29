import { expect, test, vi } from "vitest";
import { withSessionRetry } from "../src/lib/session-retry";

const session = (signedIn: boolean[]) => {
  const answers = [...signedIn];
  return { refresh: vi.fn(async () => {}), isSignedIn: vi.fn(async () => answers.shift() ?? false), signIn: vi.fn() };
};

test("withSessionRetry refreshes once then retries", async () => {
  const s = session([false, true]);
  let calls = 0;
  const run = async () => {
    calls++;
    if (calls === 1) throw new Error("An error occurred in the Server Components render.");
    return "ok";
  };
  expect(await withSessionRetry(run, s)).toBe("ok");
  expect(s.refresh).toHaveBeenCalledTimes(1);
  expect(calls).toBe(2);
  expect(s.signIn).not.toHaveBeenCalled();
});

test("gives up to /login after the second failure", async () => {
  const s = session([false, false]);
  const run = vi.fn(async () => { throw new Error("Not signed in"); });
  await expect(withSessionRetry(run, s)).rejects.toThrow();
  expect(s.refresh).toHaveBeenCalledTimes(1);
  expect(run).toHaveBeenCalledTimes(1);
  expect(s.signIn).toHaveBeenCalledTimes(1);
});

test("an ordinary failure of a signed-in user is passed through untouched", async () => {
  const s = session([true]);
  await expect(withSessionRetry(async () => { throw new Error("Circle members only"); }, s)).rejects.toThrow("Circle members only");
  expect(s.refresh).not.toHaveBeenCalled();
  expect(s.signIn).not.toHaveBeenCalled();
});
