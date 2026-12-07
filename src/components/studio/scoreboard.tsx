"use client";

import { motion, useReducedMotion } from "framer-motion";

import {
  Trophy,
  Target,
  Activity,
  ShieldCheck,
} from "lucide-react";

import { StatusBadge } from "@/components/status-badge";

import type {
  ContentPackageRecord,
  MatchRecord,
} from "@/lib/supabase/types";


interface ScoreboardProps {
  match: MatchRecord;
  pkg?: ContentPackageRecord | null;
}


export function Scoreboard({
  match,
  pkg,
}: ScoreboardProps) {

  const reducedMotion = useReducedMotion();

  const payload = match.payload;

  const { home, away } = payload.teams;

  const formatGames = Number(
    payload.format.match(/bo\s*(\d+)/i)?.[1]
  );

  const totalGames = Math.min(
    20,
    Math.max(
      home.score + away.score,
      Number.isFinite(formatGames)
        ? formatGames
        : 3
    )
  );

  const teams = [
    {
      ...home,
      side: "home",
      winner: home.score > away.score,
    },
    {
      ...away,
      side: "away",
      winner: away.score > home.score,
    },
  ];

  function renderTeam(
    team: (typeof teams)[number]
  ) {
    return (
      <div className="nexus-score-team">

        <motion.div
          className={`nexus-score-crest nexus-score-${team.side}`}
          whileHover={
            reducedMotion
              ? undefined
              : { scale: 1.06 }
          }
        >

          {team.tag}

          {team.winner && (

            <span className="nexus-score-winner">
              <Trophy size={12} />
            </span>

          )}

        </motion.div>

        <strong>{team.name}</strong>

        <div
          className="nexus-score-game-pips"
          aria-hidden="true"
        >

          {Array.from({
            length: totalGames,
          }).map((_, index) => (

            <span
              key={index}
              className={
                index < team.score
                  ? `won ${team.side}`
                  : ""
              }
            />

          ))}

        </div>

      </div>
    );
  }

  return (
    <section className="nexus-premium-scoreboard">

      <div className="nexus-scoreboard-header">

        <div>

          <p className="nexus-match-league">
            {payload.league} · {payload.format}
          </p>

          <p className="nexus-match-reference">
            {match.external_id}
          </p>

        </div>

        <StatusBadge
          status={pkg?.status ?? match.status}
        />

      </div>


      <div
        className="nexus-scoreboard-arena"
        dir="ltr"
      >

        {renderTeam(teams[0])}

        <motion.div
          key={`${match.id}-${home.score}-${away.score}`}
          className="nexus-scoreboard-result"
          initial={
            reducedMotion
              ? false
              : {
                  opacity: 0,
                  scale: 0.94,
                  y: 6,
                }
          }
          animate={{
            opacity: 1,
            scale: 1,
            y: 0,
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.6,
            ease: "easeOut",
          }}
        >

          <div>

            {home.score}

            <span>:</span>

            {away.score}

          </div>

          <small>MATCH RESULT</small>

        </motion.div>

        {renderTeam(teams[1])}

      </div>


      <div className="nexus-scoreboard-stats">

        <div>

          <Trophy
            size={18}
            className="text-[#EAC574]"
          />

          <span>MVP · {payload.mvp.role}</span>

          <strong>{payload.mvp.player}</strong>

        </div>

        <div>

          <Target
            size={18}
            className="text-[#38D9F5]"
          />

          <span>KDA</span>

          <strong>{payload.mvp.kda}</strong>

        </div>

        <div>

          <Activity
            size={18}
            className="text-[#37E6B0]"
          />

          <span>Damage share</span>

          <strong>{payload.mvp.damage_share}</strong>

        </div>

      </div>


      <div className="nexus-scoreboard-footer">

        <ShieldCheck size={16} />

        <span>Sponsor</span>

        <strong>{payload.sponsor}</strong>

      </div>

    </section>
  );
}