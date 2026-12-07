const DISCORD_API = "https://discord.com/api/v10";

// Emotes personnalisées du serveur de Valky
const E = {
  choc: "<:valky_choc:1579479876665090111>",
  chocGif: "<a:valky_choc_gif:1579479933506420827>",
  coucou: "<:valky_coucou:1579479881690128394>",
  dodo: "<:valky_dodo:1579479887339855982>",
  hydrate: "<:valky_hydrate:1579479891613847617>",
  love: "<:valky_love:1579479897762701363>",
  loveGif: "<a:valky_love_gif:1579479939458269245>",
  mdr: "<:valky_mdr:1579479903701704755>",
  mdrGif: "<a:valky_mdr_gif:1579479944810209332>",
  mefiant: "<:valky_mefiant:1579479909028335749>",
  rage: "<:valky_rage:1579479918176116907>",
  rageGif: "<a:valky_rage_gif:1579479949906022430>",
  triste: "<:valky_triste:1579479928582316093>",
};

const ALLOWED_ROLE_IDS = new Set([
  "1579478210704318644", // 🔔 Ping Live
  "1579478203561410570", // 📢 Ping Annonces
]);

const MIAOU_ANSWERS = [
  `Oui, mille fois oui ! Les étoiles brillent fort là-dessus ${E.loveGif}`,
  `Hmm… mes moustaches frémissent. C'est un grand OUI ${E.coucou}`,
  `Oui, mais seulement si tu penses à boire de l'eau d'abord ${E.hydrate}`,
  `Ah ça… même ma queue dit non ${E.mefiant}`,
  `Pas du tout. *fait tomber un verre de la table pour appuyer son propos* ${E.rageGif}`,
  `Euh… t'es sûr·e de vouloir savoir ? Moi j'ai eu un choc rien qu'en y pensant ${E.chocGif}`,
  `Ptdrrr non mais t'y crois vraiment ?! ${E.mdrGif}`,
  `Zzz… demande-moi après ma sieste sur le croissant de lune… ${E.dodo}`,
  `Je sais pas trop… je vais réfléchir en buvant ma tisane ${E.hydrate}`,
  `C'est bien parti, je valide à 100% ${E.love}`,
  `Oula, ça sent le drama… méfie-toi quand même ${E.mefiant}`,
  `Oh non… j'aurais préféré te dire oui mais là c'est mal barré ${E.triste}`,
];

const CARESSER_OUTCOMES = [
  `*ronronne si fort que tout le Sanctuaire vibre* 🌙 ${E.loveGif}`,
  `*ferme les yeux et s'endort instantanément sur tes genoux* 💤 ${E.dodo}`,
  `*te regarde avec un air suspicieux… puis te laisse quand même gratter derrière les oreilles* ${E.mefiant}`,
  `*MORDILLE TON DOIGT* Hé ! J'avais pas fini ma tisane ! ${E.rageGif}`,
  `*fait un petit coucou de la patte et se frotte contre toi* ✨ ${E.coucou}`,
  `*se met sur le dos, les quatre pattes en l'air — c'est peut-être un piège…* ${E.mdrGif}`,
  `*sursaute parce que tu l'as prise par surprise !* Miaou ?! ${E.chocGif}`,
];

const TAMAO_MOODS = [
  `Tamao sirote tranquillement sa tisane lunaire. Pense à t'hydrater toi aussi ! ${E.hydrate}`,
  `Tamao fait la sieste sur son croissant de lune. Chut… ${E.dodo}`,
  `Tamao observe le chat en silence et juge très fort quelqu'un ici. ${E.mefiant}`,
  `Tamao vient de renverser une potion sur le grimoire de Valky… OUPS. ${E.chocGif}`,
  `Tamao court partout dans la Clairière à 3h du matin sans aucune raison ! ${E.mdrGif}`,
  `Tamao envoie plein d'amour à la commu ! 💜 ${E.loveGif}`,
  `Tamao est vexée parce que sa gamelle est à moitié vide (enfin… à moitié pleine). ${E.triste}`,
  `Tamao souffle sur un papillon imaginaire. Personne n'est en sécurité. ${E.rageGif}`,
];

const LIVE_MESSAGES = [
  (roleId) =>
    `Miaouuu ! <@&${roleId}> Valky vient de lancer son live — ramenez les friandises, ma gamelle est vide ! ${E.loveGif}`,
  (roleId) =>
    `Psst ! <@&${roleId}> Mon humaine est en live ! Venez me donner des friandises (et regarder Valky, accessoirement) ${E.coucou}`,
  (roleId) =>
    `ALERTE FRIANDISES ! <@&${roleId}> Valky est en live sur Twitch — je vous attends sur mon croissant de lune ! ${E.loveGif}`,
  (roleId) =>
    `Miaou ! <@&${roleId}> J'ai réussi à faire lancer le live à Valky… ça mérite bien quelques friandises, non ? ${E.mefiant}`,
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function verifyDiscordRequest(request, publicKey) {
  const signature = request.headers.get("X-Signature-Ed25519");
  const timestamp = request.headers.get("X-Signature-Timestamp");
  const body = await request.text();

  if (!signature || !timestamp || !publicKey) {
    return { isValid: false, body };
  }

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      hexToBytes(publicKey),
      { name: "Ed25519" },
      false,
      ["verify"]
    );
    const encoder = new TextEncoder();
    const message = encoder.encode(timestamp + body);
    const isValid = await crypto.subtle.verify(
      "Ed25519",
      key,
      hexToBytes(signature),
      message
    );
    return { isValid, body };
  } catch (err) {
    console.error("Signature verification error:", err);
    return { isValid: false, body };
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function discordApi(env, method, path, body) {
  const res = await fetch(`${DISCORD_API}${path}`, {
    method,
    headers: {
      Authorization: `Bot ${env.DISCORD_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok && res.status !== 204) {
    const text = await res.text();
    throw new Error(`Discord API ${method} ${path} (${res.status}): ${text}`);
  }
  return res.status === 204 ? null : res.json();
}

async function handleButton(interaction, env) {
  const customId = interaction.data?.custom_id ?? "";
  if (!customId.startsWith("role:")) {
    return jsonResponse({
      type: 4,
      data: { content: "Bouton inconnu.", flags: 64 },
    });
  }

  const roleId = customId.slice(5);
  if (!ALLOWED_ROLE_IDS.has(roleId)) {
    return jsonResponse({
      type: 4,
      data: { content: "Ce rôle ne peut pas être modifié ici.", flags: 64 },
    });
  }

  const guildId = interaction.guild_id || env.DISCORD_GUILD_ID;
  const userId = interaction.member?.user?.id;
  const memberRoles = interaction.member?.roles ?? [];
  const hasRole = memberRoles.includes(roleId);

  try {
    if (hasRole) {
      await discordApi(env, "DELETE", `/guilds/${guildId}/members/${userId}/roles/${roleId}`);
      return jsonResponse({
        type: 4,
        data: {
          content: `✨ Rôle <@&${roleId}> **retiré** ! ${E.coucou}`,
          flags: 64,
        },
      });
    } else {
      await discordApi(env, "PUT", `/guilds/${guildId}/members/${userId}/roles/${roleId}`);
      return jsonResponse({
        type: 4,
        data: {
          content: `🌙 Rôle <@&${roleId}> **ajouté** ! ${E.loveGif}`,
          flags: 64,
        },
      });
    }
  } catch (err) {
    console.error("Role toggle failed:", err);
    return jsonResponse({
      type: 4,
      data: {
        content: `Oups, impossible de modifier ce rôle pour le moment ${E.triste}`,
        flags: 64,
      },
    });
  }
}

async function handleSlashCommand(interaction, env) {
  const name = interaction.data?.name;
  const options = interaction.data?.options ?? [];
  const getOpt = (optName) => options.find((o) => o.name === optName)?.value;

  if (name === "miaou") {
    const question = getOpt("question");
    const answer = pick(MIAOU_ANSWERS);
    return jsonResponse({
      type: 4,
      data: {
        embeds: [
          {
            color: 0x9b59b6,
            author: { name: "Tamao a parlé 🌙" },
            description: `> *${question}*\n\n**${answer}**`,
          },
        ],
      },
    });
  }

  if (name === "caresser") {
    const userId = interaction.member?.user?.id;
    const outcome = pick(CARESSER_OUTCOMES);
    return jsonResponse({
      type: 4,
      data: {
        content: `<@${userId}> caresse **Tamao**…\n${outcome}`,
      },
    });
  }

  if (name === "tamao") {
    return jsonResponse({
      type: 4,
      data: {
        content: pick(TAMAO_MOODS),
      },
    });
  }

  if (name === "dire") {
    const message = getOpt("message");
    const channelId = interaction.channel_id;
    try {
      await discordApi(env, "POST", `/channels/${channelId}/messages`, {
        content: message,
      });
      return jsonResponse({
        type: 4,
        data: { content: `✅ Message envoyé ! ${E.coucou}`, flags: 64 },
      });
    } catch (err) {
      console.error("Failed to send /dire:", err);
      return jsonResponse({
        type: 4,
        data: { content: `Impossible d'envoyer le message ${E.triste}`, flags: 64 },
      });
    }
  }

  return jsonResponse({
    type: 4,
    data: { content: "Commande inconnue !", flags: 64 },
  });
}

// --- Twitch Live Alert (Cron) ---
async function getTwitchAppToken(env) {
  const cached = env.TAMAO_KV ? await env.TAMAO_KV.get("twitch_token") : null;
  if (cached) return cached;

  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.TWITCH_CLIENT_ID,
      client_secret: env.TWITCH_CLIENT_SECRET,
      grant_type: "client_credentials",
    }),
  });
  if (!res.ok) {
    throw new Error(`Twitch token error (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  if (env.TAMAO_KV && data.expires_in) {
    await env.TAMAO_KV.put("twitch_token", data.access_token, {
      expirationTtl: Math.max(60, data.expires_in - 300),
    });
  }
  return data.access_token;
}

async function checkTwitchLive(env) {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET || !env.TWITCH_USERNAME) {
    return;
  }

  const token = await getTwitchAppToken(env);
  const username = env.TWITCH_USERNAME.toLowerCase();

  const res = await fetch(
    `https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(username)}`,
    {
      headers: {
        "Client-ID": env.TWITCH_CLIENT_ID,
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!res.ok) {
    console.error("Twitch API error:", res.status, await res.text());
    return;
  }

  const { data } = await res.json();
  const stream = data?.[0];

  if (!stream) {
    // Hors live : rien à poster
    return;
  }

  const lastStreamId = env.TAMAO_KV ? await env.TAMAO_KV.get("last_stream_id") : null;
  if (lastStreamId === stream.id) {
    // Déjà annoncé pour ce live
    return;
  }

  if (env.TAMAO_KV) {
    await env.TAMAO_KV.put("last_stream_id", stream.id);
  }

  const twitchUrl = `https://www.twitch.tv/${username}`;
  const thumb = stream.thumbnail_url
    .replace("{width}", "1280")
    .replace("{height}", "720") + `?t=${Date.now()}`;

  await discordApi(env, "POST", `/channels/${env.LIVE_CHANNEL_ID}/messages`, {
    content: pick(LIVE_MESSAGES)(env.PING_LIVE_ROLE_ID),
    embeds: [
      {
        title: stream.title || "Valky est en live sur Twitch !",
        url: twitchUrl,
        color: 0xe5b85b,
        fields: [
          {
            name: "🎮 Catégorie",
            value: stream.game_name || "Just Chatting",
            inline: true,
          },
          {
            name: "🌙 Chaîne",
            value: `[twitch.tv/${username}](${twitchUrl})`,
            inline: true,
          },
        ],
        image: { url: thumb },
        footer: { text: "🐾 Tamao attend ses friandises sur Twitch !" },
        timestamp: stream.started_at,
      },
    ],
    components: [
      {
        type: 1,
        components: [
          {
            type: 2,
            style: 5, // Link button
            label: "Rejoindre le live & donner des friandises",
            emoji: { name: "🐾" },
            url: twitchUrl,
          },
        ],
      },
    ],
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "GET") {
      return new Response("Tamao est réveillée et prête ! 🌙", { status: 200 });
    }
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const { isValid, body } = await verifyDiscordRequest(
      request,
      env.DISCORD_PUBLIC_KEY
    );
    if (!isValid) {
      return new Response("Invalid request signature", { status: 401 });
    }

    const interaction = JSON.parse(body);

    // 1 = PING (vérification Discord)
    if (interaction.type === 1) {
      return jsonResponse({ type: 1 });
    }

    // 2 = Slash command
    if (interaction.type === 2) {
      return handleSlashCommand(interaction, env);
    }

    // 3 = Message Component (boutons de rôles)
    if (interaction.type === 3) {
      return handleButton(interaction, env);
    }

    return jsonResponse({ error: "Unknown interaction type" }, 400);
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(checkTwitchLive(env));
  },
};
