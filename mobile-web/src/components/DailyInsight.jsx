function DailyInsight({ tips }) {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now - start) / 86400000);
  const tip = tips[dayOfYear % tips.length];

  return (
    <div className="daily-insight-note">
      <div className="daily-insight-pin"></div>
      <p className="daily-insight-text">{tip}</p>
      <div className="daily-insight-label">Daily Insight</div>
    </div>
  );
}

export default DailyInsight;
