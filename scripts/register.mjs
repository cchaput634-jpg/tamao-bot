import fs from "node:fs";

const APP_ID = "1579476725962899599";
const GUILD_ID = "1579476629615288431";
const ROLES_CHANNEL_ID = "1579478234343669771";
const TOKEN_FILE = process.env.DISCORD_TOKEN_FILE;

if (!TOKEN_FILE) {
  console.error("Missing DISCORD_TOKEN_FILE");
  process.exit(1);
}

const TOKEN = fs.readFileSync(TOKEN_FILE, "utf8").trim();
const API = "https://discord.com/api/v10";

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bot ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Discord ${method} ${path} (${res.status}): ${text}`);
  }
  return text ? JSON.parse(text) : null;
}

const commands = [
  {
    name: "miaou",
    description: "Pose une question fermée à Tamao (oracle chat sorcier 🌙)",
    options: [
      {
        name: "question",
        description: "Ta question pour Tamao",
        type: 3, // STRING
        required: true,
      },
    ],
  },
  {
    name: "caresser",
    description: "Caresser Tamao (ronronnements, sieste ou coup de patte !)",
  },
  {
    name: "tamao",
    description: "Voir ce que fait Tamao en ce moment",
  },
  {
    name: "dire",
    description: "Faire parler Tamao dans ce salon (Staff uniquement)",
    default_member_permissions: "8192", // MANAGE_MESSAGES
    options: [
      {
        name: "message",
        description: "Le message que Tamao doit envoyer",
        type: 3, // STRING
        required: true,
      },
    ],
  },
];

async function main() {
  // 1. Register guild slash commands
  const registered = await api(
    "PUT",
    `/applications/${APP_ID}/guilds/${GUILD_ID}/commands`,
    commands
  );
  console.log(
    "Registered commands:",
    registered.map((c) => `/${c.name}`).join(", ")
  );

  // 2. Replace old roles message with clean embed + real clickable buttons
  const messages = await api("GET", `/channels/${ROLES_CHANNEL_ID}/messages?limit=10`);
  for (const m of messages) {
    if (m.author?.id === APP_ID) {
      await api("DELETE", `/channels/${ROLES_CHANNEL_ID}/messages/${m.id}`);
    }
  }

  await api("POST", `/channels/${ROLES_CHANNEL_ID}/messages`, {
    embeds: [
      {
        title: "🃏 Rôles & Notifications",
        description:
          "Clique sur les boutons ci-dessous pour **ajouter ou retirer** tes rôles de notifications :\n\n" +
          "🔔 <@&1579478210704318644> — Être prévenu·e dès que Valky lance un live Twitch\n" +
          "📢 <@&1579478203561410570> — Annonces importantes & événements de la commu",
        color: 0x9b59b6,
        footer: { text: "✦ V A L K Y ✦ • Clique à nouveau sur un bouton pour retirer le rôle" },
      },
    ],
    components: [
      {
        type: 1, // ActionRow
        components: [
          {
            type: 2,
            style: 1, // Primary (Blurple)
            custom_id: "role:1579478210704318644",
            label: "Ping Live",
            emoji: { name: "🔔" },
          },
          {
            type: 2,
            style: 2, // Secondary
            custom_id: "role:1579478203561410570",
            label: "Ping Annonces",
            emoji: { name: "📢" },
          },
        ],
      },
    ],
  });
  console.log("Updated #🃏・rôles with clickable buttons!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
