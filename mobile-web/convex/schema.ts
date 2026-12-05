import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Typed validator for interview coach assessment (AI-generated, known shape)
const assessmentValidator = v.object({
  overall_score: v.number(),
  word_count: v.optional(v.number()),
  estimated_duration_seconds: v.optional(v.number()),
  framework_detected: v.optional(v.string()),
  criteria_scores: v.optional(v.record(v.string(), v.object({
    score: v.number(),
    feedback: v.string(),
  }))),
  red_flags: v.optional(v.array(v.string())),
  suggestions: v.optional(v.array(v.object({
    section: v.string(),
    original: v.string(),
    suggested: v.string(),
    explanation: v.string(),
    impact: v.optional(v.string()),
  }))),
  improved_full_response: v.optional(v.string()),
});

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    dateOfBirth: v.optional(v.string()),
    userType: v.union(
      v.literal("teenager"),
      v.literal("student"),
      v.literal("graduate")
    ),
    // Unused since the paywall was removed. Delete after users:clearPlanFields has run on production.
    subscriptionTier: v.optional(v.union(v.literal("free"), v.literal("premium"))),
    preferences: v.optional(v.record(v.string(), v.union(v.string(), v.boolean(), v.number()))),
    bannedAt: v.optional(v.number()),
    devTestingFree: v.optional(v.boolean()),
    rateLimitViolations: v.optional(v.number()),
    violationsSince: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_email", ["email"]),

  resumes: defineTable({
    userId: v.id("users"),
    isMaster: v.boolean(),
    title: v.string(),
    rawFileId: v.optional(v.string()),
    // AI-generated resume structure — shape varies by parser; validated at runtime by assertMaxJsonSize
    parsedData: v.optional(v.record(v.string(), v.any())),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_userId", ["userId"]),

  jobs: defineTable({
    externalId: v.optional(v.string()),
    source: v.string(),
    ownerId: v.optional(v.id("users")), // set on manual jobs, which only the owner may see
    title: v.string(),
    company: v.string(),
    location: v.optional(v.string()),
    description: v.string(),
    requirements: v.optional(v.string()),
    salaryRange: v.optional(v.string()),
    jobType: v.string(),
    minAge: v.optional(v.number()),
    postedAt: v.number(),
    expiresAt: v.optional(v.number()),
    isActive: v.boolean(),
    companyWebsite: v.optional(v.string()),
    recruiterEmail: v.optional(v.string()),
    skills: v.optional(v.array(v.string())),
    applyUrl: v.optional(v.string()),
    sourceUrl: v.optional(v.string()),
    brief: v.optional(v.string()),
    aiDescription: v.optional(v.string()),
    applicants: v.optional(v.number()),
    companyBriefing: v.optional(v.object({
      companyValues: v.string(),
      teamPriorities: v.string(),
      roleFit: v.string(),
      recentNews: v.string(),
      generatedAt: v.number(),
      dataFreshness: v.optional(v.union(v.literal("live"), v.literal("ai_knowledge_only"))),
    })),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_externalId_source", ["externalId", "source"])
    .index("by_isActive", ["isActive"])
    .index("by_ownerId", ["ownerId"])
    .searchIndex("search_title", { searchField: "title" })
    .searchIndex("search_company", { searchField: "company" }),

  bookmarks: defineTable({
    userId: v.id("users"),
    jobId: v.id("jobs"),
    createdAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_jobId", ["userId", "jobId"]),

  applications: defineTable({
    userId: v.id("users"),
    jobId: v.id("jobs"),
    tailoredResumeId: v.optional(v.id("resumes")),
    // SECURITY: Enum validation prevents arbitrary status values
    status: v.union(
      v.literal("not_started"),
      v.literal("applied"),
      v.literal("interview_scheduled"),
      v.literal("interviewed"),
      v.literal("accepted"),
      v.literal("rejected"),
      v.literal("no_reply")
    ),
    appliedAt: v.optional(v.number()),
    notes: v.optional(v.string()),
    followUpDate: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_jobId", ["userId", "jobId"]),

  outcomeTracking: defineTable({
    applicationId: v.id("applications"),
    userId: v.id("users"),
    resumeVersionId: v.optional(v.id("resumes")),
    // SECURITY: Enum validation prevents arbitrary outcome values
    outcome: v.union(
      v.literal("callback"),
      v.literal("interview"),
      v.literal("no_response"),
      v.literal("rejection"),
      v.literal("offer")
    ),
    scoreAtSubmission: v.optional(v.number()),
    daysSinceApplied: v.optional(v.number()),
    reportedAt: v.number(),
    createdAt: v.number(),
  }).index("by_userId", ["userId"]),

  resumeFeedback: defineTable({
    userId: v.id("users"),
    resumeId: v.id("resumes"),
    suggestionSection: v.string(),
    suggestionText: v.string(),
    originalText: v.optional(v.string()),
    // SECURITY: Enum validation prevents arbitrary action values
    action: v.union(v.literal("accepted"), v.literal("rejected")),
    createdAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_resumeId", ["resumeId"]),

  scoreAuditLog: defineTable({
    resumeId: v.optional(v.id("resumes")),
    combinedScore: v.number(),
    atsScore: v.number(),
    readabilityScore: v.number(),
    universityTier: v.optional(v.string()),
    graduationDecade: v.optional(v.string()),
    region: v.optional(v.string()),
    createdAt: v.number(),
  }),

  // AI credits each user has spent today
  aiCredits: defineTable({
    userId: v.id("users"),
    dayStart: v.number(),
    used: v.number(),
  }).index("by_userId", ["userId"]),

  dailyCompletions: defineTable({
    userId: v.id("users"),
    date: v.string(), // "2026-03-01" (en-CA format)
    completedTaskIds: v.array(v.number()),
    allCompleted: v.boolean(),
  })
    .index("by_userId_date", ["userId", "date"]),

  interviewScripts: defineTable({
    userId: v.id("users"),
    question: v.string(),
    category: v.string(),
    originalResponse: v.string(),
    improvedResponse: v.optional(v.string()),
    assessment: v.optional(assessmentValidator),
    jobId: v.optional(v.id("jobs")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_createdAt", ["userId", "createdAt"]),

  interviewPrepSessions: defineTable({
    userId: v.id("users"),
    resumeId: v.optional(v.id("resumes")),
    jobId: v.optional(v.id("jobs")),
    prepData: v.any(),
    createdAt: v.number(),
  }).index("by_userId", ["userId"]),

  systemSettings: defineTable({
    killswitch: v.boolean(),
    killswitchReason: v.optional(v.string()),
    monthlyBudgetCap: v.number(), // max monthly spend in USD
    currentMonthSpend: v.number(), // accumulated estimated cost this month
    currentMonthStart: v.number(), // epoch ms of month start (for auto-reset)
    dailyBudgetCap: v.optional(v.number()),
    currentDaySpend: v.optional(v.number()),
    currentDayStart: v.optional(v.number()),
  }),

  companyResources: defineTable({
    companyKey: v.string(),
    companyName: v.string(),
    source: v.union(v.literal("curated"), v.literal("ai")),
    engineeringBlog: v.optional(
      v.object({ url: v.string(), description: v.string() })
    ),
    githubOrg: v.optional(
      v.object({ url: v.string(), description: v.string() })
    ),
    openSourceRepos: v.optional(
      v.array(
        v.object({
          name: v.string(),
          url: v.string(),
          description: v.string(),
        })
      )
    ),
    whyItHelps: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_companyKey", ["companyKey"]),
});
