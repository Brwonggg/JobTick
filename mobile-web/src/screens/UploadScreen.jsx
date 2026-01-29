import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { resumeAPI } from '../services/api';

function UploadScreen() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (!title) {
        setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      if (!title) {
        setTitle(droppedFile.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await resumeAPI.upload(file, title, true);
      setSuccess(true);
      setTimeout(() => {
        navigate('/resumes');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen">
      <div className="header">
        <h1>Upload Resume</h1>
        <p>Upload your resume to get started</p>
      </div>

      {error && (
        <div className="alert alert-error">{error}</div>
      )}

      {success && (
        <div className="alert alert-success">
          ✓ Resume uploaded and parsed successfully! Redirecting...
        </div>
      )}

      <div className="card">
        <div className="card-title">Select Resume File</div>

        <div
          className={`upload-area ${dragOver ? 'dragover' : ''}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => document.getElementById('file-input').click()}
        >
          <div className="upload-icon"></div>
          <div className="upload-text">
            {file ? (
              <>
                <strong>{file.name}</strong>
                <br />
                <span style={{ fontSize: '12px' }}>Click to change</span>
              </>
            ) : (
              <>
                Drop your resume here or click to browse
                <br />
                <span style={{ fontSize: '12px' }}>PDF or DOCX (max 10MB)</span>
              </>
            )}
          </div>
        </div>

        <input
          id="file-input"
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        <form onSubmit={handleUpload} style={{ marginTop: '20px' }}>
          <div className="form-group">
            <label className="form-label">Resume Title</label>
            <input
              type="text"
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., My Master Resume"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !file}
          >
            {loading ? 'Uploading & Parsing with AI...' : 'Upload Resume'}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-title">What happens next?</div>
        <ol style={{ paddingLeft: '20px', color: '#64748B', lineHeight: '1.8' }}>
          <li>We'll extract text from your file</li>
          <li>AI will parse it into structured data</li>
          <li>You can view and edit the parsed information</li>
          <li>Use it to tailor resumes for specific jobs!</li>
        </ol>
      </div>
    </div>
  );
}

export default UploadScreen;
