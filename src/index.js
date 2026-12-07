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

const LIVE_MESSAGE = (roleId) =>
  `Psst ! <@&${roleId}> Mon humaine est en live ! Venez me donner des friandises (et regarder Valky, accessoirement) ${E.coucou}`;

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

  // 1. Annonce Discord (une seule fois par live)
  const lastStreamId = env.TAMAO_KV ? await env.TAMAO_KV.get("last_stream_id") : null;
  if (lastStreamId !== stream.id) {
    if (env.TAMAO_KV) {
      await env.TAMAO_KV.put("last_stream_id", stream.id);
    }

    const twitchUrl = `https://www.twitch.tv/${username}`;
    const thumb =
      stream.thumbnail_url
        .replace("{width}", "1280")
        .replace("{height}", "720") + `?t=${Date.now()}`;

    await discordApi(env, "POST", `/channels/${env.LIVE_CHANNEL_ID}/messages`, {
      content: LIVE_MESSAGE(env.PING_LIVE_ROLE_ID),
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

  // 2. Rappel périodique du lien Discord dans le chat Twitch (uniquement en live)
  await maybeSendTwitchDiscordReminder(env, stream);
}

async function getTwitchUserToken(env) {
  if (!env.TAMAO_KV) return null;
  const raw = await env.TAMAO_KV.get("twitch_user_auth");
  if (!raw) return null;

  const auth = JSON.parse(raw);
  // Si encore valide (> 5 min), on le réutilise
  if (auth.access_token && auth.expires_at && Date.now() < auth.expires_at - 300_000) {
    return auth.access_token;
  }

  if (!auth.refresh_token) return null;

  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.TWITCH_CLIENT_ID,
      client_secret: env.TWITCH_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: auth.refresh_token,
    }),
  });

  if (!res.ok) {
    console.error("Twitch user token refresh failed:", res.status, await res.text());
    return null;
  }

  const refreshed = await res.json();
  const updated = {
    access_token: refreshed.access_token,
    refresh_token: refreshed.refresh_token || auth.refresh_token,
    expires_at: Date.now() + (refreshed.expires_in || 14400) * 1000,
  };
  await env.TAMAO_KV.put("twitch_user_auth", JSON.stringify(updated));
  return updated.access_token;
}

async function maybeSendTwitchDiscordReminder(env, stream) {
  if (!env.TAMAO_KV || !env.TWITCH_BROADCASTER_ID || !env.DISCORD_INVITE_URL) return;

  const userToken = await getTwitchUserToken(env);
  if (!userToken) return;

  const intervalMin = Number(env.CHAT_REMINDER_MINUTES || 35);
  const now = Date.now();
  const startedAt = new Date(stream.started_at).getTime();

  // Attend au moins 15 min après le début du live avant le 1er rappel
  if (now - startedAt < 15 * 60 * 1000) return;

  const lastSentRaw = await env.TAMAO_KV.get("last_chat_reminder_at");
  const lastSent = lastSentRaw ? Number(lastSentRaw) : 0;
  if (now - lastSent < intervalMin * 60 * 1000) return;

  const reminders = [
    `🌙 Rejoignez le Discord pour papoter hors-live, voir les annonces et ne rater aucun stream 👉 ${env.DISCORD_INVITE_URL}`,
    `✨ Pensez à vos points de chaîne ! 🐾 Nourri Tamao (50) • 💧 Hydrate toi ! (100) • 🃏 Tire moi une carte ! (300) • 🔮 Mauvais Karma : impose un mot en RP (500) • ✨ Triple tirage ! (800)`,
  ];

  const idxRaw = await env.TAMAO_KV.get("chat_reminder_index");
  const idx = idxRaw ? Number(idxRaw) % reminders.length : 0;
  const message = reminders[idx];
  const nextIdx = (idx + 1) % reminders.length;

  // Tente d'abord une annonce colorée (/announce violet)
  const annRes = await fetch(
    `https://api.twitch.tv/helix/chat/announcements?broadcaster_id=${env.TWITCH_BROADCASTER_ID}&moderator_id=${env.TWITCH_BROADCASTER_ID}`,
    {
      method: "POST",
      headers: {
        "Client-ID": env.TWITCH_CLIENT_ID,
        Authorization: `Bearer ${userToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message, color: "purple" }),
    }
  );

  if (annRes.ok || annRes.status === 204) {
    await env.TAMAO_KV.put("last_chat_reminder_at", String(now));
    await env.TAMAO_KV.put("chat_reminder_index", String(nextIdx));
    return;
  }

  // Fallback en message chat classique si besoin
  const chatRes = await fetch("https://api.twitch.tv/helix/chat/messages", {
    method: "POST",
    headers: {
      "Client-ID": env.TWITCH_CLIENT_ID,
      Authorization: `Bearer ${userToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      broadcaster_id: env.TWITCH_BROADCASTER_ID,
      sender_id: env.TWITCH_BROADCASTER_ID,
      message,
    }),
  });

  if (chatRes.ok) {
    await env.TAMAO_KV.put("last_chat_reminder_at", String(now));
    await env.TAMAO_KV.put("chat_reminder_index", String(nextIdx));
  } else {
    console.error("Twitch chat reminder failed:", chatRes.status, await chatRes.text());
  }
}

async function handleTwitchOAuthCallback(code, env) {
  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.TWITCH_CLIENT_ID,
      client_secret: env.TWITCH_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
      redirect_uri: env.WORKER_URL,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    return new Response(`Erreur d'autorisation Twitch (${res.status}) : ${errText}`, {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const data = await res.json();
  await env.TAMAO_KV.put(
    "twitch_user_auth",
    JSON.stringify({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + (data.expires_in || 14400) * 1000,
    })
  );

  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><body style="font-family:sans-serif;background:#0f1630;color:#fde68a;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px;"><div><h1>🌙 C'est connecté !</h1><p style="color:#e2e8f0;max-width:460px;">Tamao peut maintenant poster automatiquement le lien de ton Discord dans le chat Twitch toutes les ${env.CHAT_REMINDER_MINUTES || 35} minutes quand tu es en live 🐾<br><br>Tu peux fermer cet onglet !</p></div></body></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET") {
      if (url.pathname === "/twitch-auth") {
        const authUrl =
          "https://id.twitch.tv/oauth2/authorize?" +
          new URLSearchParams({
            client_id: env.TWITCH_CLIENT_ID,
            redirect_uri: env.WORKER_URL,
            response_type: "code",
            scope: "moderator:manage:announcements user:write:chat",
          }).toString();
        return Response.redirect(authUrl, 302);
      }

      const code = url.searchParams.get("code");
      if (code) {
        return handleTwitchOAuthCallback(code, env);
      }

      return new Response("Tamao est réveillée et prête ! 🌙", {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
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
