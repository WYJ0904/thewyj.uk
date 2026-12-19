import { withLocalApp } from "../task40/browser-local.mjs";

export const lessonPath = "/curriculum?course=jp-starter-core&lesson=jp-starter-u1-l1";

export function withCourse(test) {
  return withLocalApp(test, {
    compareBaseline: false,
    requestEnv: (_, env) => ({ ...env, TASK49_CURRICULUM_ENABLED: "true" }),
  });
}

export async function signIn(page, {after, password}) {
  await page.goto(after + "/login");
  await page.fill("#usernameInput", "t40learner");
  await page.fill("#secretInput", password);
  await page.click("#loginSubmitBtn");
  await page.waitForSelector("#authHomeLauncher");
}

export async function openLesson(page, fixture) {
  await page.goto(fixture.after + lessonPath);
  await page.waitForSelector(".cur-vocab-item");
}
