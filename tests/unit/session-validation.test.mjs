import assert from "node:assert/strict";
import test, { after } from "node:test";
import {
  createSessionToken,
  readSessionToken,
  SESSION_MAX_AGE_SECONDS
} from "../../lib/auth/session.ts";

const originalSecret = process.env.SESSION_SECRET;
process.env.SESSION_SECRET = "unit-test-secret-012345678901234567890123";

after(() => {
  if (originalSecret === undefined) {
    delete process.env.SESSION_SECRET;
  } else {
    process.env.SESSION_SECRET = originalSecret;
  }
});

const user = {
  id: "unit-test-user",
  name: "Prueba",
  email: "unit-test@example.com",
  role: "ADMIN"
};

test("U-03 rechaza una sesión expirada", () => {
  const realNow = Date.now;
  const initialTime = 1_800_000_000_000;

  try {
    Date.now = () => initialTime;
    const token = createSessionToken(user, 1);
    assert.ok(readSessionToken(token));

    Date.now = () => initialTime + (SESSION_MAX_AGE_SECONDS + 1) * 1000;
    assert.equal(readSessionToken(token), null);
  } finally {
    Date.now = realNow;
  }
});

test("U-03 rechaza una firma alterada", () => {
  const token = createSessionToken(user, 1);
  const [payload, signature] = token.split(".");
  const alteredToken = `${payload}.${signature[0] === "a" ? "b" : "a"}${signature.slice(1)}`;

  assert.equal(readSessionToken(alteredToken), null);
});
