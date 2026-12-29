import { expect, test } from "@playwright/test";

test("compare hub and switch, MAC table, and VLAN isolation",async({page})=>{
  await page.goto("/");
  await page.getByRole("link",{name:/Laboratoire/}).click();
  await expect(page).toHaveURL(/labs/);
  const panel=page.getByRole("region",{name:"Simulation active"});
  const next=panel.getByRole("button",{name:/Suivant/});
  await next.click();await next.click();
  await expect(panel).toContainText("Ports de sortie : C");
  await page.getByRole("combobox",{name:"Équipement",exact:true}).selectOption("hub");
  await next.click();await next.click();
  await expect(panel).toContainText("Ports de sortie : B, C, D");
  await page.getByRole("button",{name:/Apprentissage MAC/}).click();
  await next.click();
  await expect(panel).toContainText("Flooding : B, C, D");
  await expect(panel).toContainText("Table MAC · 1 entrée");
  await next.click();await next.click();
  await expect(panel).toContainText("Unicast connu : C");
  await expect(panel).toContainText("Table MAC · 2 entrées");
  await page.getByRole("button",{name:/Segmentation VLAN/}).click();
  await next.click();await next.click();
  await expect(panel).toContainText("B ne reçoit pas la trame");
  await page.getByLabel("VLAN du PC B").selectOption("10");
  await next.click();await next.click();
  await expect(panel).toContainText("B reçoit la trame");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
});

test("topology failure, OSI direction, TCP arithmetic and FCS control",async({page})=>{
  await page.goto("/labs?lab=topologies");
  const panel=page.getByRole("region",{name:"Simulation active"});
  const next=panel.getByRole("button",{name:/Suivant/});
  await page.getByLabel("Simuler une panne").check();
  await next.click();
  await expect(panel).toContainText("Aucun chemin physique");
  await page.getByLabel("Topologie").selectOption("mesh");
  await next.click();
  await expect(panel).toContainText("Chemin physique");
  await page.getByRole("button",{name:/OSI et encapsulation/}).click();
  await expect(panel.getByRole("heading",{name:"Couche 7 — Application"})).toBeVisible();
  await page.getByRole("combobox",{name:"Sens",exact:true}).selectOption("receive");
  await expect(panel.getByRole("heading",{name:"Couche 1 — Physique"})).toBeVisible();
  await page.getByRole("button",{name:"Darija",exact:true}).click();
  await expect(panel).toContainText("Récepteur kayrje3");
  await page.getByRole("button",{name:/TCP : three-way handshake/}).click();
  await page.getByLabel("Séquence initiale du client").selectOption("4294967295");
  await next.click();await next.click();
  await expect(panel).toContainText("ACK=0");
  await next.click();await expect(panel).toContainText("Connexion établie");
  await page.getByRole("button",{name:/Cut-through \/ Store-and-forward/}).click();
  await page.getByLabel("Mode de commutation").selectOption("store");
  await page.getByLabel("FCS valide").uncheck();
  await next.click();await next.click();
  await expect(panel).toContainText("Trame rejetée");
  await panel.getByRole("button",{name:"Recommencer",exact:true}).click();
  await expect(panel).toContainText("Étape 1 / 3");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
});

test("curriculum opens the matching interactive lab",async({page})=>{
  await page.goto("/curriculum");
  await page.getByLabel("Rechercher une notion").fill("cut-through");
  await page.getByRole("button",{name:/Cut-through et store-and-forward/}).click();
  await page.getByRole("link",{name:/Voir la simulation/}).click();
  await expect(page).toHaveURL(/lab=forwarding/);
  await expect(page.getByRole("region",{name:"Simulation active"}).getByRole("heading",{name:"Cut-through / Store-and-forward"})).toBeVisible();
});
