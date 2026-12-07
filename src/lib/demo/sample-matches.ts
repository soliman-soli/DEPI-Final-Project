import type { MatchPayload } from "@/lib/supabase/types";

export interface SampleMatchPreset {
  id: string;
  label: string;
  summary: string;
  payload: MatchPayload;
}

export const SAMPLE_MATCHES: SampleMatchPreset[] = [
  {
    id: "t1-hle",
    label: "T1 vs Hanwha Life (LCK Bo3)",
    summary: "T1 2-1 HLE · MVP Gumayusi (15/2/12) · Vortex Energy",
    payload: {
      league: "LCK Spring",
      format: "Bo3",
      teams: {
        home: { name: "T1", tag: "T1", score: 2 },
        away: { name: "Hanwha Life", tag: "HLE", score: 1 },
      },
      winner: "T1",
      mvp: {
        player: "Gumayusi",
        role: "ADC",
        kda: "15/2/12",
        damage_share: "35.8%",
      },
      key_stats: {
        game3_duration: "29:54",
        gold_diff_at_25: "+6.1k",
        barons_secured: 3,
      },
      sponsor: "Vortex Energy",
      verified_source: "LCK Official Feed v2.4 (Demo)",
    },
  },
  {
    id: "gen-dk",
    label: "Gen.G vs Dplus KIA (LCK Bo3)",
    summary: "GEN 2-0 DK · MVP Chovy (11/1/14) · HyperPulse Gear",
    payload: {
      league: "LCK Spring",
      format: "Bo3",
      teams: {
        home: { name: "Gen.G", tag: "GEN", score: 2 },
        away: { name: "Dplus KIA", tag: "DK", score: 0 },
      },
      winner: "Gen.G",
      mvp: {
        player: "Chovy",
        role: "Mid",
        kda: "11/1/14",
        damage_share: "33.2%",
      },
      key_stats: {
        game2_duration: "27:40",
        gold_diff_at_25: "+7.4k",
        barons_secured: 2,
      },
      sponsor: "HyperPulse Gear",
      verified_source: "LCK Official Feed v2.4 (Demo)",
    },
  },
  {
    id: "g2-kc",
    label: "G2 vs Karmine Corp (LEC Bo3)",
    summary: "G2 2-1 KC · MVP Caps (13/3/9) · Aegis Peripherals",
    payload: {
      league: "LEC Spring",
      format: "Bo3",
      teams: {
        home: { name: "G2 Esports", tag: "G2", score: 2 },
        away: { name: "Karmine Corp", tag: "KC", score: 1 },
      },
      winner: "G2 Esports",
      mvp: {
        player: "Caps",
        role: "Mid",
        kda: "13/3/9",
        damage_share: "32.1%",
      },
      key_stats: {
        game3_duration: "32:18",
        gold_diff_at_25: "+4.3k",
        barons_secured: 2,
      },
      sponsor: "Aegis Peripherals",
      verified_source: "LEC Official Telemetry v3.1 (Demo)",
    },
  },
];
