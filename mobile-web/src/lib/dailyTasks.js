export const TASK_POOL = [
  { id: 1, title: 'Ask for a referral', description: 'Reach out to a connection at a target company. Referrals make you 4x more likely to get hired.', emoji: '🤝' },
  { id: 2, title: 'Cold email 3 hiring managers', description: '70% of jobs are never posted. A well-crafted cold email gets a 15–25% reply rate.', emoji: '📧' },
  { id: 3, title: 'Follow up on a pending application', description: "Most candidates never follow up. A polite nudge after 5–7 days dramatically boosts your response rate.", emoji: '📬' },
  { id: 4, title: 'Message a recruiter on LinkedIn', description: 'Find a recruiter at a target company and send a short, specific message about a role. Direct outreach gets noticed.', emoji: '📝' },
  { id: 5, title: 'Engage on LinkedIn', description: 'Comment thoughtfully on 3 posts in your industry. Builds visibility with recruiters and hiring managers.', emoji: '💬' },
  { id: 6, title: 'Send a thank-you note', description: 'Only 57% of candidates send post-interview thank-yous. Stand out by sending one within 24 hours.', emoji: '🙏' },
  { id: 7, title: 'Research a target company deeply', description: 'Reference specific company achievements in your outreach. Shows genuine interest and stands out.', emoji: '🔍' },
  { id: 8, title: 'Practice a behavioral interview question', description: 'Pick one STAR-format question and answer it out loud. Consistent practice compounds over time.', emoji: '🎤' },
  { id: 9, title: 'Reach out to an alumni', description: 'Shared educational background doubles your response rate on cold outreach.', emoji: '🎓' },
  { id: 10, title: 'Update your LinkedIn headline', description: "Recruiters search by keywords. Make sure your headline reflects the roles you're targeting.", emoji: '✏️' },
  { id: 11, title: 'Attend a virtual networking event', description: 'Join a webinar or meetup in your industry. One new connection can change your entire search.', emoji: '🌐' },
  { id: 12, title: "Send a 'keep warm' message", description: "Message a connection you haven't spoken to recently. Maintaining your network pays dividends.", emoji: '👋' },
  { id: 13, title: 'Post something on LinkedIn', description: 'Share a project, insight, or lesson learned. Original posts get 3x more profile views than passive browsing.', emoji: '📊' },
  { id: 14, title: 'Apply to 2–3 targeted jobs', description: 'Quality over quantity. Tailored applications to fewer roles consistently outperform mass applying.', emoji: '🎯' },
  { id: 15, title: 'Do a mock interview', description: 'Practice with a friend or AI tool. Even 15 minutes of practice significantly reduces interview anxiety.', emoji: '🗣️' },
  { id: 16, title: 'Message a technical recruiter', description: "Find a technical recruiter at a target company on LinkedIn and send a brief, specific note about a role you're excited about. Technical recruiters have direct pull with engineering teams.", emoji: '💼' },
  { id: 17, title: 'Reach out to an engineering manager', description: "Engineering managers often have real hiring influence. A concise message about your background and genuine curiosity about their team can get you further than a cold application.", emoji: '⚙️' },
  { id: 18, title: 'Connect with an alumnus at a target company', description: "Find someone from your school who works where you want to apply. Shared background makes them twice as likely to respond — and they can offer a referral or inside perspective.", emoji: '🏫' },
  { id: 19, title: 'Follow up on an unanswered outreach', description: "If it's been 7+ days and you haven't heard back, send a short, friendly follow-up. One sentence is enough — most people simply miss messages, and a single nudge dramatically improves reply rates.", emoji: '🔔' },
  { id: 20, title: 'Check in with an active contact', description: "Already in conversation with someone? A brief, warm check-in every 2–3 weeks keeps the relationship alive. Share a quick update, a win, or something relevant to them — stay top of mind without being pushy.", emoji: '💌' },
  { id: 21, title: 'Solve a LeetCode problem', description: 'Practice one DSA problem today. Consistency beats cramming — even one problem a day builds the pattern recognition you need to ace technical interviews.', emoji: '🧩' },
  { id: 22, title: 'Study a NeetCode roadmap topic', description: 'Pick a topic from the NeetCode 150 or Blind 75 and work through it. Following a structured roadmap ensures you systematically cover the most common interview patterns.', emoji: '🗺️' },
  { id: 23, title: 'Find a GitHub project to build', description: "Browse GitHub trending repos or 'awesome' lists for project inspiration. Building real projects is the fastest way to stand out — recruiters love seeing shipped work.", emoji: '🔧' },
  { id: 24, title: 'Contribute to an open-source project', description: "Find a 'good first issue' on GitHub and submit a PR. Open-source contributions show collaboration skills and real-world coding ability that no resume bullet can match.", emoji: '🌍' },
  { id: 25, title: 'Build or push to a personal project', description: 'Spend 30 minutes coding on a side project and push your changes. A visible GitHub commit history signals consistency and passion to recruiters scanning your profile.', emoji: '🛠️' },
  { id: 26, title: 'Review a system design concept', description: 'Study one system design topic — caching, load balancing, DB sharding, or message queues. Mid-level and senior roles almost always include a system design round.', emoji: '📐' },
];

export function getDailyTasks(pool, count = 3) {
  const dateStr = new Date().toLocaleDateString('en-CA');
  let seed = 0;
  for (let i = 0; i < dateStr.length; i++) {
    seed = ((seed << 5) - seed) + dateStr.charCodeAt(i);
    seed = seed & seed;
  }
  const indices = pool.map((_, i) => i);
  let m = indices.length;
  while (m > 0) {
    seed = (seed * 1664525 + 1013904223) & 0x7fffffff;
    const i = seed % m;
    m--;
    [indices[m], indices[i]] = [indices[i], indices[m]];
  }
  return indices.slice(0, count).map(i => pool[i]);
}
