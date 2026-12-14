import { test, expect } from "@playwright/test";

test("举报链接首屏可用，拒绝空白", async ({ page }) => {
  const response = await page.goto("/report?slug=example");
  expect(response?.status()).toBe(200);
  await expect(page.getByLabel("礼物链接")).toHaveValue("example");
  await page.getByLabel("举报原因").fill("  ");
  await page.getByText("提交举报").click();
  await expect(page.getByText(/请填写举报原因/)).toBeVisible();
});

test("从银雪示例创建，上传时编辑并恢复草稿，口令纠错", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/demo/snow");
  await page.getByText("拆开礼物").click();
  await page.getByText(/我也要制作/).click();
  await page.getByPlaceholder("对方的名字或昵称").fill("冬日");
  await page.getByText("下一步").click();
  const field = page.locator("textarea");
  await field.fill("原祝福");
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    "**/assets",
    async (route) => {
      await pending;
      await route.continue();
    },
    { times: 1 },
  );
  const data = {
    name: "photo.png",
    mimeType: "image/png",
    buffer: await page.screenshot(),
  };
  const picker = page.locator("input[type=file]").last();
  await picker.setInputFiles(data);
  await expect(page.getByText(/上传中/)).toBeVisible();
  await field.fill("上传中的新祝福");
  release();
  const thumbs = page.getByAltText("正方形裁剪预览");
  await expect(thumbs).toHaveCount(1);
  await expect(field).toHaveValue("上传中的新祝福");
  for (const n of [2, 3]) {
    await picker.setInputFiles(data);
    await expect(thumbs).toHaveCount(n);
  }
  await page.getByText("前移").last().click();
  await expect(page.getByText(/草稿已保存/)).toBeVisible();
  await page.reload();
  await page.getByText("下一步").click();
  await expect(field).toHaveValue("上传中的新祝福");
  await expect(thumbs).toHaveCount(3);
  for (const width of [360, 375, 430]) {
    await page.setViewportSize({ width, height: 812 });
    for (const control of await page
      .locator(".photos button,.photos label")
      .all()) {
      const box = await control.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    expect(
      await page
        .locator("main")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBeTruthy();
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: testInfo.outputPath("photos.png") });
  page.once("dialog", (d) => d.dismiss());
  await page.getByText("删除", { exact: true }).first().click();
  await expect(thumbs).toHaveCount(3);
  page.once("dialog", (d) => d.accept());
  await page.getByText("删除", { exact: true }).first().click();
  await expect(thumbs).toHaveCount(2);
  await page.getByText("下一步").click();
  await expect(page.getByText("银雪星夜", { exact: true })).toHaveClass(
    /primary/,
  );
  for (const width of [360, 375, 430]) {
    await page.setViewportSize({ width, height: 812 });
    const letter = page.getByText("打开祝福信");
    await letter.scrollIntoViewIfNeeded();
    const rect = await letter.boundingBox();
    expect(rect!.y + rect!.height).toBeLessThanOrEqual(
      (await page.locator(".actions").boundingBox())!.y,
    );
  }
  await page.screenshot({ path: testInfo.outputPath("style.png") });
  await page.getByText("预览礼物").click();
  await page.getByRole("checkbox").check();
  const code = page.getByPlaceholder(/留空则公开/);
  await code.fill("12");
  await page.getByRole("button", { name: "免费发布" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("请输入");
  await code.fill("2026");
  await expect(page.locator("form").getByRole("alert")).toBeEmpty();
  await page.screenshot({ path: testInfo.outputPath("preview.png") });
});
