import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

/**
 * Hook that provides subscription status and usage data for the current user.
 *
 * Returns:
 * - isPremium: boolean
 * - tier: "free" | "premium"
 * - usage: object with remaining counts for each limited feature (null if premium)
 * - isLoading: true while data is being fetched
 *
 * Feature check helpers:
 * - canTailor: boolean
 * - canScore: boolean
 * - canInterviewPrep: boolean
 * - canAddApplication: boolean
 * - canUploadResume: boolean
 * - canUseUrlParsing: boolean (premium only)
 * - canUsePdfParsing: boolean (premium only)
 * - canUseCompanyBriefing: boolean (premium only)
 * - canUseCompanyResources: boolean (premium only)
 * - canUseAnalytics: boolean (premium only)
 */
export function useSubscription() {
  const status = useQuery(api.subscriptions.getSubscriptionStatus);

  if (status === undefined) {
    // Still loading
    return {
      isLoading: true,
      isPremium: false,
      tier: "free",
      usage: null,
      // Default to allowing nothing while loading to prevent flash of premium content
      canTailor: false,
      canScore: false,
      canInterviewPrep: false,
      canInterviewCoach: false,
      canAddApplication: false,
      canUploadResume: false,
      canUseUrlParsing: false,
      canUsePdfParsing: false,
      canUseCompanyBriefing: false,
      canUseCompanyResources: false,
      canUseAnalytics: false,
    };
  }

  if (!status) {
    // Not logged in
    return {
      isLoading: false,
      isPremium: false,
      tier: "free",
      usage: null,
      canTailor: false,
      canScore: false,
      canInterviewPrep: false,
      canInterviewCoach: false,
      canAddApplication: false,
      canUploadResume: false,
      canUseUrlParsing: false,
      canUsePdfParsing: false,
      canUseCompanyBriefing: false,
      canUseCompanyResources: false,
      canUseAnalytics: false,
    };
  }

  const { isPremium, tier, usage } = status;

  return {
    isLoading: false,
    isPremium,
    tier,
    usage,
    // Monthly limited features (free users have caps, premium unlimited)
    canTailor: isPremium || (usage?.resumeTailoring?.remaining > 0),
    canScore: isPremium || (usage?.atsScore?.remaining > 0),
    canInterviewPrep: isPremium || (usage?.interviewPrep?.remaining > 0),
    canInterviewCoach: isPremium || (usage?.interviewCoach?.remaining > 0),
    // Lifetime limited features
    canAddApplication: isPremium || (usage?.applications?.remaining > 0),
    canUploadResume: isPremium || (usage?.resumeUploads?.remaining > 0),
    // Premium-only features (boolean gate)
    canUseUrlParsing: isPremium,
    canUsePdfParsing: isPremium,
    canUseCompanyBriefing: isPremium,
    canUseCompanyResources: isPremium,
    canUseAnalytics: isPremium,
  };
}
