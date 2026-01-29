import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { resumeAPI } from '../services/api';

function ResumesScreen() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadResumes();
  }, []);

  const loadResumes = async () => {
    try {
      const data = await resumeAPI.list();
      setResumes(data);
    } catch (err) {
      console.error('Failed to load resumes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (resumeId, format) => {
    try {
      const blob = await resumeAPI.export(resumeId, format);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `resume.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Export failed: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleDelete = async (resumeId) => {
    if (!confirm('Are you sure you want to delete this resume?')) {
      return;
    }

    try {
      await resumeAPI.delete(resumeId);
      loadResumes();
    } catch (err) {
      alert('Delete failed: ' + (err.response?.data?.detail || err.message));
    }
  };

  if (loading) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading resumes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="header">
        <h1>My Resumes</h1>
        <p>{resumes.length} resume{resumes.length !== 1 ? 's' : ''} saved</p>
      </div>

      <button
        className="btn btn-primary"
        onClick={() => navigate('/upload')}
        style={{ marginBottom: '20px' }}
      >
        + Upload New Resume
      </button>

      {resumes.length === 0 ? (
        <div className="card">
          <div className="card-title">No Resumes Yet</div>
          <p style={{ color: '#64748B', marginBottom: '20px' }}>
            Upload your first resume to get started with AI-powered tailoring.
          </p>
        </div>
      ) : (
        <div className="resume-list">
          {resumes.map((resume) => (
            <div key={resume.id} className="resume-item">
              <div>
                <div className="resume-title">{resume.title}</div>
                <div className="resume-meta">
                  {new Date(resume.created_at).toLocaleDateString()}
                </div>
                {resume.is_master && (
                  <span className="resume-badge badge-master">Master</span>
                )}
                {!resume.is_master && (
                  <span className="resume-badge badge-tailored">Tailored</span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                {resume.parsed_data && (
                  <>
                    <button
                      className="btn btn-outline"
                      style={{ flex: '1', minWidth: '80px', padding: '8px 12px', fontSize: '14px' }}
                      onClick={() => handleExport(resume.id, 'pdf')}
                    >
                      PDF
                    </button>
                    <button
                      className="btn btn-outline"
                      style={{ flex: '1', minWidth: '80px', padding: '8px 12px', fontSize: '14px' }}
                      onClick={() => handleExport(resume.id, 'docx')}
                    >
                      DOCX
                    </button>
                  </>
                )}
                <button
                  className="btn btn-outline"
                  style={{
                    flex: '1',
                    minWidth: '80px',
                    padding: '8px 12px',
                    fontSize: '14px',
                    color: '#EF4444',
                    borderColor: '#EF4444'
                  }}
                  onClick={() => handleDelete(resume.id)}
                >
                  Delete
                </button>
              </div>

              {resume.parsed_data && (
                <div style={{
                  background: '#F8FAFC',
                  padding: '12px',
                  borderRadius: '8px',
                  marginTop: '12px',
                  fontSize: '14px'
                }}>
                  <strong>Parsed Data:</strong>
                  {resume.parsed_data.personal_info && (
                    <div style={{ marginTop: '8px' }}>
                      <div>{resume.parsed_data.personal_info.name}</div>
                      <div style={{ color: '#64748B', fontSize: '13px' }}>
                        {resume.parsed_data.personal_info.email}
                      </div>
                    </div>
                  )}
                  {resume.parsed_data.experience && (
                    <div style={{ marginTop: '8px', color: '#64748B' }}>
                      {resume.parsed_data.experience.length} work experience(s)
                    </div>
                  )}
                  {resume.parsed_data.education && (
                    <div style={{ color: '#64748B' }}>
                      {resume.parsed_data.education.length} education(s)
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ResumesScreen;
