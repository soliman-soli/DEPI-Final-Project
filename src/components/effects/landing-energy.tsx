"use client";

import {
  type CSSProperties,
  useEffect,
  useRef,
} from "react";

import "./landing-energy.css";

const SHARDS = Array.from(
  { length: 32 },
  (_, index) => ({
    id: index,
    x: (index * 37) % 100,
    y: (index * 23) % 100,
    size: 4 + (index % 13),
    duration: 9 + (index % 12),
    delay: -(index * 0.73),
    rotation: (index * 47) % 360,
    drift: index % 2 === 0 ? -90 : 90,
    green: index % 3 === 0,
  })
);

export default function LandingEnergy() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;

    if (!layer) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        layer.classList.toggle(
          "energy-paused",
          !entry.isIntersecting
        );
      },
      { threshold: 0 }
    );

    observer.observe(layer);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={layerRef}
      className="nexus-landing-energy"
      aria-hidden="true"
    >
      {/* Ambient lighting */}

      <div className="energy-ambient energy-ambient-blue" />

      <div className="energy-ambient energy-ambient-green" />

      {/* Floating shards */}

      <div className="energy-shards">
        {SHARDS.map((shard) => (
          <div
            key={shard.id}
            className={`energy-shard ${
              shard.green
                ? "energy-shard-green"
                : "energy-shard-blue"
            }`}
            style={
              {
                "--x": `${shard.x}%`,
                "--y": `${shard.y}%`,
                "--size": `${shard.size}px`,
                "--duration": `${shard.duration}s`,
                "--delay": `${shard.delay}s`,
                "--rotation": `${shard.rotation}deg`,
                "--drift": `${shard.drift}px`,
              } as CSSProperties
            }
          >
            <span />
          </div>
        ))}
      </div>

      {/* Shooting energy trails */}

      <div className="energy-trail energy-trail-one" />

      <div className="energy-trail energy-trail-two" />

      <div className="energy-trail energy-trail-three" />

      {/* Stadium light beams */}

      <div className="energy-beam energy-beam-one" />

      <div className="energy-beam energy-beam-two" />

      {/* Moving ground mist */}

      <div className="energy-mist" />

      {/* Cinematic scan */}

      <div className="energy-scanner" />
    </div>
  );
}