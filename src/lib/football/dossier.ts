import type { FootballTeamEntry, MatchPayload } from "@/lib/supabase/types";

export interface NormalizedTeams {
  home: FootballTeamEntry;
  away: FootballTeamEntry;
}

function makeTag(name: string, fallback: string): string {
  const letters = name.replace(/[^A-Za-z0-9\s]/g, "").trim().split(/\s+/).filter(Boolean);
  if (letters.length === 0) return fallback;
  if (letters.length === 1) return letters[0].slice(0, 3).toUpperCase();
  return letters.slice(0, 3).map((w) => w[0]).join("").toUpperCase();
}

export function getMatchTeams(payload: MatchPayload): NormalizedTeams {
  if (Array.isArray(payload.teams)) {
    const h = payload.teams[0];
    const a = payload.teams[1];
    return {
      home: {
        id: h?.id,
        name: h?.name ?? "Home",
        tag: h?.tag ?? makeTag(h?.name ?? "Home", "HOM"),
        score: h?.score ?? payload.score?.ft?.home ?? 0,
        logo: h?.logo,
      },
      away: {
        id: a?.id,
        name: a?.name ?? "Away",
        tag: a?.tag ?? makeTag(a?.name ?? "Away", "AWY"),
        score: a?.score ?? payload.score?.ft?.away ?? 0,
        logo: a?.logo,
      },
    };
  }
  const obj = payload.teams as { home?: FootballTeamEntry; away?: FootballTeamEntry } | undefined;
  return {
    home: {
      name: obj?.home?.name ?? "Home",
      tag: obj?.home?.tag ?? makeTag(obj?.home?.name ?? "Home", "HOM"),
      score: obj?.home?.score ?? payload.score?.ft?.home ?? 0,
    },
    away: {
      name: obj?.away?.name ?? "Away",
      tag: obj?.away?.tag ?? makeTag(obj?.away?.name ?? "Away", "AWY"),
      score: obj?.away?.score ?? payload.score?.ft?.away ?? 0,
    },
  };
}

export function getMatchScore(payload: MatchPayload): { home: number; away: number } {
  if (payload.score?.ft) {
    return {
      home: Number(payload.score.ft.home ?? 0),
      away: Number(payload.score.ft.away ?? 0),
    };
  }
  const { home, away } = getMatchTeams(payload);
  return {
    home: Number(home.score ?? 0),
    away: Number(away.score ?? 0),
  };
}

export function extractGroundingTokens(payload: MatchPayload): Array<{ path: string; value: string }> {
  const tokens: Array<{ path: string; value: string }> = [];
  const score = getMatchScore(payload);
  tokens.push({ path: "score.ft", value: `${score.home}-${score.away}` });
  tokens.push({ path: "score.ft", value: `${score.home} - ${score.away}` });
  if (payload.score?.ht) {
    tokens.push({ path: "score.ht", value: `${payload.score.ht.home}-${payload.score.ht.away}` });
  }
  if (payload.mvp?.player) {
    tokens.push({ path: "mvp.player", value: payload.mvp.player });
  }
  if (payload.statistics?.possession) {
    tokens.push({ path: "statistics.possession.home", value: String(payload.statistics.possession.home) });
    tokens.push({ path: "statistics.possession.away", value: String(payload.statistics.possession.away) });
  }
  if (payload.statistics?.shots) {
    tokens.push({ path: "statistics.shots.home", value: String(payload.statistics.shots.home) });
    tokens.push({ path: "statistics.shots.away", value: String(payload.statistics.shots.away) });
  }
  if (payload.key_stats) {
    for (const [k, v] of Object.entries(payload.key_stats)) {
      if (v !== undefined && v !== null && String(v).trim().length > 0) {
        tokens.push({ path: `key_stats.${k}`, value: String(v) });
      }
    }
  }
  if (Array.isArray(payload.top_players)) {
    for (let i = 0; i < payload.top_players.length; i += 1) {
      const tp = payload.top_players[i];
      if (tp?.name) tokens.push({ path: `top_players[${i}].name`, value: tp.name });
      if (tp?.rating) tokens.push({ path: `top_players[${i}].rating`, value: String(tp.rating) });
    }
  }
  if (Array.isArray(payload.events)) {
    for (let i = 0; i < payload.events.length; i += 1) {
      const ev = payload.events[i];
      if (ev?.player) tokens.push({ path: `events[${i}].player`, value: ev.player });
      if (ev?.minute !== undefined) tokens.push({ path: `events[${i}].minute`, value: `${ev.minute}'` });
    }
  }
  return tokens;
}
