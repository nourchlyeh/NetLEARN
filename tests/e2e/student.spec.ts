import {test,expect} from "@playwright/test";
import {emptyMemory,type VersionedMemory,type StudentMemory} from "../../src/lib/student/model";
import {createStudentMemoryService,type StudentMemoryStore} from "../../src/lib/student/service";
import {createStudentHandlers} from "../../src/lib/student/http";

test("accounts disabled without credentials, anonymous study remains available",async({page})=>{
 await page.goto("/account");
 await expect(page.getByRole("heading",{name:"Comptes non configurés"})).toBeVisible();
 await page.getByRole("link",{name:"Revenir au tuteur"}).click();
 await expect(page.getByRole("heading",{name:/Comprends les réseaux/})).toBeVisible();
});
test("mock authenticated flow saves and resumes chats, records scores and erases history",async({page})=>{
 const rows=new Map<string,VersionedMemory>();let signedIn=false;
 const identity={subject:"mock-identity"},account={id:identity.subject,email:"student@example.test"};
 const store:StudentMemoryStore={
  async read(id){return structuredClone(rows.get(id.subject)??{revision:0,memory:emptyMemory()});},
  async compareAndSet(id,rev,memory:StudentMemory){if((rows.get(id.subject)?.revision??0)!==rev)return false;rows.set(id.subject,structuredClone({revision:rev+1,memory}));return true;}
 };
 const service=createStudentMemoryService(store);
 const handlers=createStudentHandlers({origin:"http://127.0.0.1:3000",getAccount:async()=>signedIn?{identity,email:account.email}:null,service});
 await page.route("**/api/account",async route=>{
  if(route.request().method()==="GET")return route.fulfill({json:{configured:true,account:signedIn?account:null}});
  const body=route.request().postDataJSON();signedIn=body.type!=="signOut";return route.fulfill({json:{ok:true}});
 });
 await page.route("**/api/student",async route=>{
  const req=route.request(),res=req.method()==="GET"?await handlers.GET():await handlers.POST(new Request(req.url(),{method:"POST",headers:{Origin:"http://127.0.0.1:3000","Content-Type":"application/json"},body:req.postData()!}));
  await route.fulfill({status:res.status,contentType:"application/json",body:await res.text()});
 });
 await page.goto("/account");
 await page.getByLabel("Adresse e-mail").fill(account.email);
 await page.getByLabel("Mot de passe").fill("not-a-real-password");
 await page.getByRole("button",{name:"Se connecter"}).click();
 await expect(page.getByRole("heading",{name:"Préférences et consentement"})).toBeVisible();
 await page.getByLabel("Langue préférée").selectOption("darija");
 await page.getByLabel("Autoriser la sauvegarde manuelle de mes conversations").check();
 await page.getByLabel("Autoriser la sauvegarde de mes exercices et visites de cours").check();
 await page.getByRole("button",{name:"Enregistrer les préférences"}).click();
 await expect(page.getByText("Préférences enregistrées.",{exact:true})).toBeVisible();
 await page.getByRole("link",{name:"← Tuteur"}).click();
 await expect(page.getByRole("button",{name:"Darija",exact:true})).toHaveAttribute("aria-pressed","true");
 await page.getByRole("button",{name:/TCP et UDP/}).last().click();
 await page.getByRole("button",{name:"Sauvegarder la conversation"}).click();
 await expect(page.getByText("Conversation sauvegardée.",{exact:true})).toBeVisible();
 await page.getByRole("link",{name:"Mon espace"}).click();
 await expect(page.getByRole("heading",{name:"Conversations (1)"})).toBeVisible();
 await page.getByRole("link",{name:"Reprendre"}).click();
 await expect(page.getByRole("log")).toContainText("kay3ti transport fiable");
 await page.goto("/assessment?concept=ethernet-mac");
 await page.getByLabel("Longueur en octets").fill("6");
 await page.getByLabel("Longueur en bits").fill("48");
 await page.getByRole("button",{name:"Corriger sur 10"}).click();
 await page.getByRole("button",{name:"Sauvegarder le résultat"}).click();
 await expect(page.getByText("Résultat sauvegardé.",{exact:true})).toBeVisible();
 await page.getByRole("link",{name:"Mon espace"}).click();
 await expect(page.getByRole("heading",{name:"Résultats d’entraînement (1)"})).toBeVisible();
 await expect(page.getByText("10 / 10 · Quiz",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Tout effacer"}).click();
 await page.getByRole("button",{name:"Confirmer l’effacement"}).click();
 await expect(page.getByRole("heading",{name:"Conversations (0)"})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Résultats d’entraînement (0)"})).toBeVisible();
 await expect(page.getByText("Mémoire effacée.",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Se déconnecter"}).click();
 await expect(page.getByRole("heading",{name:"Connexion ou inscription"})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
