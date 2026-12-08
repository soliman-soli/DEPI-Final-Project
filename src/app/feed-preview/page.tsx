
"use client";

import SocialFeed, {
  type FeedPost,
} from "@/components/social-feed/social-feed";

import { useI18n } from "@/lib/i18n/context";

// Temporary UI preview data.
// Not connected to real approval records.

const previewPosts: FeedPost[] = [
  {
    id: "preview-1",
    channel: "media-desk",
    author: "Media Desk Bot",
    title: "T1 takes the series",
    description:
      "Post-match content package prepared for social media.",
    teamA: "T1",
    teamB: "HLE",
    scoreA: 2,
    scoreB: 1,
    sponsor: "Vortex Energy",
    english:
      "T1 takes the Bo3 series 2-1 over Hanwha Life! Powered by Vortex Energy.",
    arabic:
      "فريق T1 يحسم المواجهة بنتيجة 2-1 أمام Hanwha Life!",
    platform: "X",
    status: "approved",
    simulated: true,
  },

  {
    id: "preview-2",
    channel: "media-desk",
    author: "Media Desk Bot",
    title: "Matchday content ready",
    description:
      "A bilingual content package prepared for the review team.",
    teamA: "GEN",
    teamB: "DK",
    scoreA: 2,
    scoreB: 0,
    sponsor: "Nexus Gaming",
    english:
      "GEN secures a clean 2-0 victory. What a performance!",
    arabic:
      "فريق GEN يحقق انتصارًا بنتيجة 2-0 بعد أداء مميز.",
    platform: "Instagram",
    status: "pending",
    simulated: true,
  },

  {
    id: "preview-3",
    channel: "sponsor-alerts",
    author: "Compliance Editor",
    title: "Sponsor compliance update",
    description:
      "Sponsor requirements have been checked. This is a simulated review notification.",
    status: "approved",
    simulated: true,
  },

  {
    id: "preview-4",
    channel: "media-desk",
    author: "Media Desk Bot",
    title: "Post-match recap",
    description:
      "The editorial team has requested changes to the content.",
    teamA: "G2",
    teamB: "FNC",
    scoreA: 2,
    scoreB: 1,
    platform: "LinkedIn",
    english:
      "G2 closes out the series with a 2-1 victory.",
    arabic:
      "فريق G2 ينهي المواجهة بالفوز بنتيجة 2-1.",
    status: "changes_requested",
    simulated: true,
  },
];

export default function FeedPreviewPage() {
  const { lang } = useI18n();

  return (
    <SocialFeed
      posts={previewPosts}
      language={lang === "ar" ? "ar" : "en"}
    />
  );
}
