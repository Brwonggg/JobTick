import { useState, useEffect } from 'react';

const tips = [
  "Your interview rate is above average! Keep tailoring resumes for each application.",
  "Consider following up on applications after 1 week of no response.",
  "Tech companies have the highest response rate for your profile.",
  "Customize your resume keywords to match each job description.",
  "LinkedIn applications have a 40% higher response rate.",
  "Morning applications (9-11 AM) tend to get faster responses.",
  "Adding a cover letter increases your chances by 50%.",
  "Keep your resume to 1-2 pages for optimal readability.",
];

function LoadingScreen({ message = "Loading..." }) {
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    // Rotate tips every 3 seconds
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % tips.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="loading-screen">
      <div className="loading-content">
        <div className="loading-spinner"></div>
        <p className="loading-message">{message}</p>
        <div className="loading-tip">
          <span className="tip-icon">💡</span>
          <span className="tip-text">{tips[tipIndex]}</span>
        </div>
      </div>
    </div>
  );
}

export default LoadingScreen;
