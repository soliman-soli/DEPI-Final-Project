
"use client";

import { useMemo, useState } from "react";

import {
  Activity,
  ArrowUpRight,
  Bell,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileText,
  Globe2,
  Hash,
  LayoutGrid,
  MessageSquare,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import Link from "next/link";

import "./social-feed.css";

// ========================================
// TYPES
// ========================================

export type FeedChannel =
  | "media-desk"
  | "sponsor-alerts";

export type FeedStatus =
  | "approved"
  | "pending"
  | "rejected"
  | "changes_requested"
  | "published";

export interface FeedPost {
  id: string;
  channel: FeedChannel;
  author: string;
  title: string;
  description?: string;
  createdAt?: string;
  teamA?: string;
  teamB?: string;
  scoreA?: number;
  scoreB?: number;
  sponsor?: string;
  english?: string;
  arabic?: string;
  platform?: string;
  status?: FeedStatus;
  reviewer?: string;
  href?: string;
  simulated?: boolean;
}

interface SocialFeedProps {
  posts: FeedPost[];
  language?: "en" | "ar";
}

// ========================================
// STATUS CONFIGURATION
// ========================================

const STATUS_CONFIG = {
  approved: {
    label: "Approved",
    arabic: "تمت الموافقة",
    icon: CheckCircle2,
  },

  pending: {
    label: "Pending review",
    arabic: "قيد المراجعة",
    icon: Clock3,
  },

  rejected: {
    label: "Rejected",
    arabic: "مرفوض",
    icon: XCircle,
  },

  changes_requested: {
    label: "Changes requested",
    arabic: "تعديلات مطلوبة",
    icon: FileText,
  },

  published: {
    label: "Published",
    arabic: "تم النشر",
    icon: CheckCircle2,
  },
};

// ========================================
// POST CARD
// ========================================

function PostCard({
  post,
  language,
}: {
  post: FeedPost;
  language: "en" | "ar";
}) {
  const [expanded, setExpanded] = useState(false);

  const [contentLanguage, setContentLanguage] =
    useState<"en" | "ar">(
      post.english ? "en" : "ar"
    );

  const ar = language === "ar";

  const status = post.status
    ? STATUS_CONFIG[post.status]
    : undefined;

  const StatusIcon = status?.icon;

  const isAlert =
    post.channel === "sponsor-alerts";

  const hasContent =
    Boolean(post.english || post.arabic);

  const hasScore =
    typeof post.scoreA === "number" &&
    typeof post.scoreB === "number";

  const formattedDate = useMemo(() => {
    if (!post.createdAt) return "";

    const date = new Date(post.createdAt);

    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat(
      ar ? "ar-EG" : "en-GB",
      {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    ).format(date);
  }, [post.createdAt, ar]);

  return (
    <article
      className={`nsf-card ${
        isAlert ? "nsf-card-alert" : ""
      }`}
    >
      {/* AUTHOR */}

      <header className="nsf-card-header">
        <div
          className={`nsf-avatar ${
            isAlert ? "nsf-avatar-alert" : ""
          }`}
        >
          {isAlert ? (
            <ShieldCheck size={22} />
          ) : (
            <Bot size={22} />
          )}
        </div>

        <div className="nsf-author">
          <strong>{post.author}</strong>

          <span>
            {formattedDate}

            {formattedDate && post.simulated
              ? " · "
              : ""}

            {post.simulated
              ? ar
                ? "محاكاة"
                : "Simulated"
              : ""}
          </span>
        </div>

        <span className="nsf-channel-icon">
          {isAlert ? (
            <Bell size={17} />
          ) : (
            <Hash size={17} />
          )}
        </span>
      </header>

      {/* MATCH VISUAL */}

      {post.teamA && post.teamB && (
        <div className="nsf-match-visual">
          <div className="nsf-match-decoration" />

          <span className="nsf-match-kicker">
            {ar ? "محتوى المباراة" : "MATCHDAY CONTENT"}
          </span>

          <div
            className="nsf-scoreboard"
            dir="ltr"
          >
            <div className="nsf-team">
              <div className="nsf-team-logo">
                {post.teamA.slice(0, 3)}
              </div>

              <strong>{post.teamA}</strong>
            </div>

            <div className="nsf-score">
              {hasScore ? (
                <>
                  <span>{post.scoreA}</span>
                  <i>:</i>
                  <span>{post.scoreB}</span>
                </>
              ) : (
                <span className="nsf-versus">
                  VS
                </span>
              )}
            </div>

            <div className="nsf-team">
              <div className="nsf-team-logo nsf-team-logo-away">
                {post.teamB.slice(0, 3)}
              </div>

              <strong>{post.teamB}</strong>
            </div>
          </div>

          {post.sponsor && (
            <div className="nsf-sponsor">
              <ShieldCheck size={13} />

              {ar
                ? `الراعي: ${post.sponsor}`
                : `Sponsored by ${post.sponsor}`}
            </div>
          )}
        </div>
      )}

      {/* POST BODY */}

      <div className="nsf-card-body">
        <div className="nsf-post-category">
          {isAlert ? (
            <ShieldCheck size={14} />
          ) : (
            <Activity size={14} />
          )}

          {isAlert
            ? ar
              ? "تنبيهات الرعاة"
              : "Sponsor alert"
            : ar
              ? "محتوى إعلامي"
              : "Media update"}
        </div>

        <h2>{post.title}</h2>

        {post.description && (
          <p className="nsf-description">
            {post.description}
          </p>
        )}

        <div className="nsf-meta">
          {post.platform && (
            <span>
              <Globe2 size={13} />
              {post.platform}
            </span>
          )}

          {hasContent && (
            <span>
              <MessageSquare size={13} />

              {post.english && post.arabic
                ? "EN / AR"
                : post.english
                  ? "EN"
                  : "AR"}
            </span>
          )}
        </div>

        {/* STATUS */}

        {status && StatusIcon && (
          <div
            className={`nsf-status-row nsf-status-${post.status}`}
          >
            <StatusIcon size={18} />

            <div>
              <strong>
                {ar
                  ? status.arabic
                  : status.label}
              </strong>

              {post.reviewer && (
                <span>
                  {ar
                    ? `المراجع: ${post.reviewer}`
                    : `Reviewed by ${post.reviewer}`}
                </span>
              )}
            </div>
          </div>
        )}

        {/* EXPANDABLE CONTENT */}

        {hasContent && (
          <div className="nsf-preview">
            <button
              type="button"
              className="nsf-preview-trigger"
              aria-expanded={expanded}
              onClick={() =>
                setExpanded((value) => !value)
              }
            >
              <FileText size={17} />

              <span>
                {ar
                  ? "معاينة المحتوى"
                  : "Content preview"}
              </span>

              <ChevronDown
                size={17}
                className={
                  expanded
                    ? "nsf-chevron nsf-chevron-open"
                    : "nsf-chevron"
                }
              />
            </button>

            {expanded && (
              <div className="nsf-preview-body">
                <div className="nsf-language-tabs">
                  {post.english && (
                    <button
                      type="button"
                      aria-pressed={
                        contentLanguage === "en"
                      }
                      className={
                        contentLanguage === "en"
                          ? "nsf-language-active"
                          : ""
                      }
                      onClick={() =>
                        setContentLanguage("en")
                      }
                    >
                      English
                    </button>
                  )}

                  {post.arabic && (
                    <button
                      type="button"
                      aria-pressed={
                        contentLanguage === "ar"
                      }
                      className={
                        contentLanguage === "ar"
                          ? "nsf-language-active"
                          : ""
                      }
                      onClick={() =>
                        setContentLanguage("ar")
                      }
                    >
                      العربية
                    </button>
                  )}
                </div>

                <p
                  dir={
                    contentLanguage === "ar"
                      ? "rtl"
                      : "ltr"
                  }
                  className="nsf-post-copy"
                >
                  {contentLanguage === "ar"
                    ? post.arabic
                    : post.english}
                </p>
              </div>
            )}
          </div>
        )}

        {/* ACTION */}

        {post.href && (
          <Link
            href={post.href}
            className="nsf-open-package"
          >
            <span>
              {ar
                ? "عرض تفاصيل المحتوى"
                : "View content package"}
            </span>

            <ArrowUpRight size={17} />
          </Link>
        )}
      </div>
    </article>
  );
}

// ========================================
// MAIN SOCIAL FEED
// ========================================

export default function SocialFeed({
  posts,
  language = "en",
}: SocialFeedProps) {
  const ar = language === "ar";

  const [channel, setChannel] = useState<
    "all" | FeedChannel
  >("all");

  const [search, setSearch] = useState("");

  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return posts.filter((post) => {
      const matchesChannel =
        channel === "all" ||
        post.channel === channel;

      const searchable = [
        post.title,
        post.description,
        post.author,
        post.teamA,
        post.teamB,
        post.sponsor,
        post.english,
        post.arabic,
        post.platform,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query || searchable.includes(query);

      return matchesChannel && matchesSearch;
    });
  }, [posts, channel, search]);

  const filters = [
    {
      id: "all" as const,
      label: ar ? "كل النشاطات" : "All activity",
      icon: LayoutGrid,
      count: posts.length,
    },

    {
      id: "media-desk" as const,
      label: ar ? "المكتب الإعلامي" : "Media Desk",
      icon: MessageSquare,
      count: posts.filter(
        (post) => post.channel === "media-desk"
      ).length,
    },

    {
      id: "sponsor-alerts" as const,
      label: ar ? "تنبيهات الرعاة" : "Sponsor Alerts",
      icon: ShieldCheck,
      count: posts.filter(
        (post) => post.channel === "sponsor-alerts"
      ).length,
    },
  ];

  return (
    <section
      className="nsf-page"
      dir={ar ? "rtl" : "ltr"}
    >
      {/* PAGE HEADER */}

      <header className="nsf-page-header">
        <div>
          <div className="nsf-eyebrow">
            <Activity size={16} />

            NEXUS SOCIAL WORKSPACE
          </div>

          <h1>
            {ar ? "نشاط الفريق" : "Team Activity"}
          </h1>

          <p>
            {ar
              ? "المحتوى الإعلامي وتحديثات الفريق وتنبيهات الرعاة في مكان واحد."
              : "Media content, team updates and sponsor alerts in one connected workspace."}
          </p>
        </div>

        <div className="nsf-total">
          <Activity size={20} />

          <div>
            <strong>{posts.length}</strong>

            <span>
              {ar ? "نشاط" : "Activity items"}
            </span>
          </div>
        </div>
      </header>

      {/* FILTER TOOLBAR */}

      <div className="nsf-toolbar">
        <div
          className="nsf-filters"
          aria-label={
            ar ? "تصفية النشاط" : "Filter activity"
          }
        >
          {filters.map((filter) => {
            const Icon = filter.icon;

            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={
                  channel === filter.id
                }
                className={`nsf-filter ${
                  channel === filter.id
                    ? "nsf-filter-active"
                    : ""
                }`}
                onClick={() =>
                  setChannel(filter.id)
                }
              >
                <Icon size={16} />

                <span>{filter.label}</span>

                <small>{filter.count}</small>
              </button>
            );
          })}
        </div>

        <div className="nsf-search">
          <Search size={17} />

          <input
            type="search"
            aria-label={
              ar ? "البحث" : "Search activity"
            }
            placeholder={
              ar
                ? "ابحث في النشاطات..."
                : "Search activity..."
            }
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>
      </div>

      {/* RESULTS */}

      <div className="nsf-results">
        {filteredPosts.length}{" "}
        {ar ? "نتيجة" : "activity items"}
      </div>

      {/* SOCIAL GRID */}

      {filteredPosts.length > 0 ? (
        <div className="nsf-grid">
          {filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              language={language}
            />
          ))}
        </div>
      ) : (
        <div className="nsf-empty">
          <MessageSquare size={36} />

          <h2>
            {ar
              ? "لا توجد نشاطات"
              : "No activity found"}
          </h2>

          <p>
            {ar
              ? "جرب تغيير البحث أو الفلاتر."
              : "Try changing your search or filters."}
          </p>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setChannel("all");
            }}
          >
            {ar
              ? "عرض كل النشاطات"
              : "Show all activity"}
          </button>
        </div>
      )}
    </section>
  );
}
