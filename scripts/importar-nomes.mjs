// Grava nomes de clientes na Central. O app da Central nao pode ler nomes no
// Shopify (plano Basic), entao eles vem do conector Shopify do Claude: uma
// tarefa agendada consulta os pedidos, salva um JSON temporario e chama este
// script. So acrescenta: nome ja cadastrado (digitado a mao) nunca muda.
//
// Uso: node scripts/importar-nomes.mjs <arquivo.json>
// JSON: [[idDoCliente, firstName, lastName, nomeDoEndereco], ...]
import fs from "node:fs";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: new URL("../.env.local", import.meta.url), quiet: true });

const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();

// "TATIANA ADAS GALLO" / "thais" -> "Tatiana Adas Gallo" / "Thais"; nomes que
// ja vem com maiuscula e minuscula ficam como estao.
function capitalize(name) {
  if (name !== name.toUpperCase() && name !== name.toLowerCase()) return name;
  return name
    .toLowerCase()
    .split(" ")
    .map((w, i) =>
      i > 0 && /^(da|de|do|das|dos|e)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)
    )
    .join(" ");
}

function fullName(firstName, lastName, shipName) {
  const first = clean(firstName);
  const last = clean(lastName);
  // Tem cliente com o sobrenome repetido no campo do nome.
  let name = first.toLowerCase().endsWith(last.toLowerCase()) ? first : clean(`${first} ${last}`);
  // So o primeiro nome no cadastro: usa o do endereco, se for a mesma pessoa.
  const ship = clean(shipName);
  const firstWord = (s) => s.split(" ")[0].toLowerCase();
  if (!name) name = ship;
  else if (!name.includes(" ") && ship.includes(" ") && firstWord(ship) === firstWord(name)) name = ship;
  return capitalize(name).slice(0, 120);
}

const rows = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
let novos = 0;
for (const [id, firstName, lastName, shipName] of rows) {
  const nome = fullName(firstName, lastName, shipName);
  if (!/^\d+$/.test(String(id)) || !nome) continue;
  const res = await client.query(
    `insert into "Customer" ("id", "nome", "updatedAt") values ($1, $2, now()) on conflict ("id") do nothing`,
    [`gid://shopify/Customer/${id}`, nome]
  );
  novos += res.rowCount;
}
await client.end();
console.log(`nomes novos gravados: ${novos} (de ${rows.length} recebidos)`);
