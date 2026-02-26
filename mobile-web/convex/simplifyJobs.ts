import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";

const REPOS = [
  "https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json",
  "https://raw.githubusercontent.com/SimplifyJobs/Summer2025-Internships/dev/.github/scripts/listings.json",
];

interface SimplifyListing {
  id: string;
  title: string;
  company_name: string;
  company_url?: string;
  url: string;
  locations: string[];
  category?: string;
  date_posted: number;
  date_updated: number;
  active: boolean;
  is_visible: boolean;
  sponsorship?: string;
  source?: string;
}

export const fetchSimplifyListings = internalAction({
  args: {},
  handler: async (ctx) => {
    let totalUpserted = 0;

    for (const repoUrl of REPOS) {
      let listings: SimplifyListing[];
      try {
        const response = await fetch(repoUrl);
        if (!response.ok) {
          console.error(`Failed to fetch ${repoUrl}: ${response.status}`);
          continue;
        }
        listings = await response.json();
      } catch (err) {
        console.error(`Error fetching ${repoUrl}:`, err);
        continue;
      }

      // Filter to active, visible listings only
      const active = listings.filter((l) => l.active && l.is_visible);

      for (const entry of active) {
        const location = entry.locations?.[0] || "Not specified";

        // Determine job type from category
        const cat = (entry.category || "").toLowerCase();
        let jobType = "Full-time";
        if (cat.includes("intern")) jobType = "Internship";
        if (/intern/i.test(entry.title || "")) jobType = "Internship";

        try {
          await ctx.runMutation(internal.jobs.upsertJob, {
            externalId: entry.id,
            source: "simplify",
            title: entry.title,
            company: entry.company_name,
            location,
            description: `${entry.category || "Tech"} role at ${entry.company_name}`,
            jobType,
            postedAt: entry.date_posted * 1000,
            isActive: true,
            applyUrl: entry.url,
            sourceUrl: entry.url,
            companyWebsite: entry.company_url,
          });
          totalUpserted++;
        } catch (err) {
          console.error(`Failed to upsert ${entry.title} at ${entry.company_name}:`, err);
        }
      }
    }

    console.log(`SimplifyJobs: upserted ${totalUpserted} listings`);
  },
});
