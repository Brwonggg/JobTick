import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { TASK_POOL, getDailyTasks } from '../lib/dailyTasks';

function DailyActionsScreen() {
  const navigate = useNavigate();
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
      <div className="daily-header">
        <button className="daily-back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <h1 className="page-title">Daily Actions</h1>
      </div>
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
