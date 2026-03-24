import { useState } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';

const TASK_POOL = [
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

function getDailyTasks(pool, count = 3) {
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

function DailyActionsScreen() {
  const todayKey = new Date().toLocaleDateString('en-CA');

  const [tasks] = useState(() => getDailyTasks(TASK_POOL, 3));
  const todayTaskIds = tasks.map(t => t.id);

  const dailyCompletion = useQuery(api.dailyActions.getDailyCompletion, { date: todayKey });
  const streakStats = useQuery(api.dailyActions.getStreakStats, { today: todayKey });
  const toggleMutation = useMutation(api.dailyActions.toggleTaskCompletion);

  const completedTaskIds = dailyCompletion?.completedTaskIds ?? [];
  const completedCount = tasks.filter(t => completedTaskIds.includes(t.id)).length;
  const allDone = completedCount === 3;

  const toggleTask = (taskId) => {
    toggleMutation({ date: todayKey, taskId, todayTaskIds });
  };

  return (
    <div className="screen">
      <h1 className="page-title">Daily Actions</h1>
      <p className="page-subtitle daily-subtitle">
        3 high-impact tasks to move your job search forward today.
      </p>

      {/* Streak Stats */}
      <div className="daily-stats">
        <div className="daily-stat">
          <span className="daily-stat-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2c1 3 4 6 4 10a6 6 0 0 1-12 0c0-4 3-7 4-10 1 2 3 4 4 4s3-2 4-4z" fill="var(--accent)" stroke="var(--accent)" />
            </svg>
          </span>
          <span className="daily-stat-value">{streakStats?.currentStreak ?? 0}</span>
          <span className="daily-stat-label">day streak</span>
        </div>
        <div className="daily-stat-divider" />
        <div className="daily-stat">
          <span className="daily-stat-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </span>
          <span className="daily-stat-value">{streakStats?.totalPerfectDays ?? 0}</span>
          <span className="daily-stat-label">perfect days</span>
        </div>
      </div>

      <div className="daily-progress">
        <div className="daily-progress-bar">
          <div
            className="daily-progress-fill"
            style={{ width: `${(completedCount / 3) * 100}%` }}
          />
        </div>
        <span className="daily-progress-label">{completedCount}/3</span>
      </div>

      <div className="daily-tasks">
        {tasks.map((task, i) => {
          const done = completedTaskIds.includes(task.id);
          return (
            <div
              key={task.id}
              className={`daily-task-card${done ? ' daily-task-done' : ''}`}
              onClick={() => toggleTask(task.id)}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="daily-task-check">
                {done ? (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <rect x="2" y="2" width="20" height="20" rx="6" fill="var(--accent)" />
                    <path d="M7.5 12.5L10.5 15.5L16.5 9.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke="var(--silver)" strokeWidth="1.5" />
                  </svg>
                )}
              </div>
              <span className="daily-task-emoji">{task.emoji}</span>
              <div className="daily-task-body">
                <span className={`daily-task-title${done ? ' struck' : ''}`}>{task.title}</span>
                <span className="daily-task-desc">{task.description}</span>
              </div>
            </div>
          );
        })}
      </div>

      {allDone && (
        <div className="daily-done-banner">
          <span className="daily-done-icon">✓</span>
          You crushed it today — come back tomorrow for 3 new actions.
        </div>
      )}
    </div>
  );
}

export default DailyActionsScreen;
