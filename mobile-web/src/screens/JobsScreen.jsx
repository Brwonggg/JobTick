import { useState } from 'react';

function JobsScreen() {
  const [searchQuery, setSearchQuery] = useState('');

  // Sample jobs for demo
  const sampleJobs = [
    {
      id: 1,
      title: 'Software Engineer',
      company: 'TechCorp',
      location: 'Singapore',
      type: 'Full-time',
      salary: '$4,000 - $6,000',
      description: 'We are looking for a talented Software Engineer to join our team...'
    },
    {
      id: 2,
      title: 'Marketing Intern',
      company: 'StartupHub',
      location: 'Singapore',
      type: 'Internship',
      salary: '$1,000 - $1,500',
      description: 'Exciting opportunity for marketing students to gain hands-on experience...'
    },
    {
      id: 3,
      title: 'Data Analyst',
      company: 'FinanceCo',
      location: 'Singapore',
      type: 'Full-time',
      salary: '$3,500 - $5,000',
      description: 'Join our data team to help drive business insights...'
    },
  ];

  return (
    <div className="screen">
      <div className="header">
        <h1>Find Jobs</h1>
        <p>Discover opportunities</p>
      </div>

      <div className="card">
        <input
          type="text"
          className="form-input"
          placeholder="Search jobs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="alert alert-info">
        ℹ️ Job aggregation feature coming in Phase 2! These are sample jobs for demonstration.
      </div>

      <div className="resume-list">
        {sampleJobs.map((job) => (
          <div key={job.id} className="resume-item">
            <div className="resume-title">{job.title}</div>
            <div className="resume-meta">{job.company} • {job.location}</div>
            <div style={{ marginTop: '8px' }}>
              <span className="resume-badge badge-master">{job.type}</span>
              <span style={{ marginLeft: '8px', color: '#059669', fontWeight: 600 }}>
                {job.salary}
              </span>
            </div>
            <p style={{ marginTop: '12px', color: '#64748B', fontSize: '14px' }}>
              {job.description}
            </p>
            <button
              className="btn btn-primary"
              style={{ marginTop: '12px', padding: '10px 16px', fontSize: '14px' }}
              onClick={() => alert('In full version, this would navigate to tailoring with this job description pre-filled!')}
            >
              Apply with Tailored Resume
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-title">Job Aggregation</div>
        <p style={{ color: '#64748B', marginBottom: '12px' }}>
          In the full version, JobTailor will aggregate jobs from:
        </p>
        <ul style={{ paddingLeft: '20px', color: '#64748B', lineHeight: '1.8' }}>
          <li>JobStreet</li>
          <li>Indeed Singapore</li>
          <li>LinkedIn Jobs</li>
          <li>MyCareersFuture.gov.sg</li>
          <li>Direct employer postings</li>
        </ul>
      </div>
    </div>
  );
}

export default JobsScreen;
