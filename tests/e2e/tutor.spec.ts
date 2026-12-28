import { expect, test } from "@playwright/test";

test("student can select Darija, explore a lesson, simplify it and reset", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Démonstration Phase 0", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Darija", exact: true }).click();
  await page.getByRole("button", { name: /TCP et UDP/ }).last().click();
  await expect(page.getByRole("log")).toContainText("kay3ti transport fiable");
  await page.getByRole("button", { name: "Simplifier" }).click();
  await expect(page.getByRole("log")).toContainText("TCP b7al colis");
  await page.getByLabel("Ta question").fill("Quelle est la différence entre switch et hub ?");
  await page.getByRole("button", { name: "Envoyer la question" }).click();
  await expect(page.getByRole("log")).toContainText("Switch kayt3ellem");
  await page.getByRole("button", { name: /Nouvelle conversation/ }).click();
  await expect(page.getByRole("heading", { name: /Comprends les réseaux/ })).toBeVisible();
  await expect(page.getByRole("log")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});

test("live mode handles streaming, context and a failed response without claiming success", async ({ page }) => {
  const calls: unknown[] = [];
  await page.route("**/api/tutor", async route => {
    calls.push(route.request().postDataJSON());
    expect(route.request().headers()["x-netlearn-access"]).toBe("test-private-access-code");
    if (calls.length === 3) {
      await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ message: "Mode IA indisponible." }) });
      return;
    }
    const text = calls.length === 1 ? "**TCP** est fiable." : "B7al colis avec confirmation.";
    await route.fulfill({ status: 200, contentType: "application/x-ndjson", body: JSON.stringify({type:"references",ids:["rfc9293"]}) + "\n" + JSON.stringify({type:"delta",text}) + "\n" + JSON.stringify({type:"done"}) + "\n" });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Tuteur IA", exact: true }).click();
  await page.getByLabel("Code d’accès privé").fill("test-private-access-code");
  await page.getByLabel("Ta question").fill("Explique TCP");
  await page.getByRole("button", { name: "Envoyer la question" }).click();
  await expect(page.getByRole("log").getByText("TCP", { exact: true })).toBeVisible();
  await page.getByText("Références du cours (1)", {exact:true}).click();
  await expect(page.getByRole("link",{name:"RFC 9293 — TCP"})).toBeVisible();
  await page.getByRole("button", { name: "Darija", exact: true }).click();
  await page.getByRole("button", { name: "Simplifier" }).click();
  await expect(page.getByRole("log")).toContainText("B7al colis");
  expect(calls[1]).toEqual({ language: "darija", messages: [{role:"student",text:"Explique TCP"},{role:"tutor",text:"**TCP** est fiable."},{role:"student",text:"Mfhmtch"}] });
  await page.getByLabel("Ta question").fill("Autre exemple");
  await page.getByRole("button", { name: "Envoyer la question" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Mode IA indisponible" })).toBeVisible();
  await expect(page.getByLabel("Ta question")).toHaveValue("Autre exemple");
  await page.getByRole("button", { name: "Aperçu local", exact: true }).click();
  await expect(page.getByRole("log")).toHaveCount(0);
  await expect(page.getByText("Démonstration Phase 0", { exact: false })).toBeVisible();
});

test("curriculum reader can search, explain in Darija, follow prerequisites and prefill tutor", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link",{name:"Cours",exact:true}).click();
  await expect(page).toHaveURL(/curriculum/);
  await expect(page.getByText("25 notions dans 16 modules", {exact:false})).toBeVisible();
  await page.getByLabel("Rechercher une notion").fill("cut through");
  await page.getByRole("button",{name:/Cut-through et store-and-forward/}).click();
  const reader=page.getByRole("region",{name:"Leçon sélectionnée"});
  await expect(reader.getByRole("heading",{name:"Cut-through et store-and-forward"})).toBeVisible();
  await page.getByRole("button",{name:"Darija", exact:true}).click();
  await expect(reader).toContainText("kaybda ysift");
  await expect(reader).toContainText("Définition pour l’examen");
  await expect(reader.getByRole("link",{name:/Store-and-forward vs cut-through/})).toHaveAttribute("href", /cisco.com/);
  await reader.getByRole("button",{name:/Table MAC et flooding/}).click();
  await expect(reader.getByRole("heading",{name:"Table MAC et flooding"})).toBeVisible();
  await reader.getByRole("link",{name:"Poser une question au tuteur IA"}).click();
  await expect(page).toHaveURL(/concept=mac-learning/);
  await expect(page.getByLabel("Ta question")).toHaveValue("Explique-moi : Table MAC et flooding");
  await expect(page.getByRole("button",{name:"Tuteur IA",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("log")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});
