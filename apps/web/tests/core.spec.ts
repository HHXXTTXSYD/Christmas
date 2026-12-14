import { test, expect } from "@playwright/test";
test("首页与示例", async ({ page }) => {
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto("/");
  await page.waitForTimeout(2500);
  await page.screenshot({ path: "test-results/home.png" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: "test-results/small.png" });
  for (let i = 1; i <= 3; i++) {
    const photo = page.getByAltText("回忆 " + i);
    await photo.click({ timeout: 5000, force: true });
    await page.getByLabel("关闭").click({ timeout: 3000 });
  }
  await page.getByText("体验示例").click();
  await page.getByText("拆开礼物").click();
  await page.getByText("打开祝福信").click();
  await expect(page.getByRole("dialog")).toContainText("圣诞快乐");
});
test("创建发布及撤回", async ({ page, browser }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  await page.getByRole("link", { name: "免费制作" }).click();
  await page.getByPlaceholder("对方的名字或昵称").fill("测试小鹿");
  await page.getByText("下一步").click();
  await page.getByText("填入示例祝福").click();
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: await page.screenshot(),
    });
  await expect(page.getByAltText("正方形裁剪预览")).toBeVisible();
  await page.getByText("下一步").click();
  await page.reload();
  await expect(page.getByPlaceholder("对方的名字或昵称")).toHaveValue(
    "测试小鹿",
  );
  await page.getByText("下一步").click();
  await expect(page.getByAltText("正方形裁剪预览")).toBeVisible();
  await page.getByText("下一步").click();
  await page.getByText("预览礼物").click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "免费发布" }).click();
  const url = await page
    .locator("input[readonly]")
    .inputValue({ timeout: 6000 });
  const other = await browser.newPage();
  await other.goto(url);
  await other.getByText("拆开礼物").click();
  await other.getByText("打开祝福信").click();
  await expect(other.getByRole("dialog")).toContainText("测试小鹿");
  page.on("dialog", (d) => d.accept());
  await page.getByText("撤回", { exact: true }).click();
  await page.waitForURL("**/mine");
  await other.reload();
  await expect(other.getByText(/礼物已过期/)).toBeVisible();
  await other.close();
  await page.getByText(/测试小鹿/).click();
  await page.getByText("删除礼物").click();
  await page.waitForURL("**/mine");
});

test("无 WebGL 且减少动画时能浏览示例", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type.startsWith("webgl")
          ? null
          : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto("/demo");
  await page.getByText("拆开礼物").click();
  await expect(page.getByAltText("圣诞树")).toBeVisible();
  await page.getByAltText("回忆 1").click();
  await page.getByLabel("关闭").click();
  await page.getByText("打开祝福信").click();
  await expect(page.getByRole("dialog")).toContainText("圣诞快乐");
});
