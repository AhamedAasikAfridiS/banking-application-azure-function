import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../services/authStore';
import { kycAPI } from '../services/api';
import FileUpload from '../components/FileUpload';
import KycStatus from '../components/KycStatus';
import './Dashboard.css';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [kycRecords, setKycRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchKycRecords();
  }, [user, navigate]);

  const fetchKycRecords = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await kycAPI.getMyRecords();
      setKycRecords(res.data.records);
    } catch (err) {
      setError('Failed to fetch KYC records');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSuccess = (newRecord) => {
    setUploadSuccess(true);
    setTimeout(() => setUploadSuccess(false), 3000);
    setKycRecords([newRecord, ...kycRecords]);
  };

  const handleDeleteRecord = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;

    try {
      await kycAPI.deleteRecord(id);
      setKycRecords(kycRecords.filter(r => r.id !== id));
    } catch (err) {
      setError('Failed to delete record');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div>
            <h1>🏦 Apex Banking KYC</h1>
            <p>Welcome, {user?.first_name || user?.firstName} {user?.last_name || user?.lastName}</p>
          </div>
          <button onClick={handleLogout} className="btn btn-logout">
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="container">
          {uploadSuccess && (
            <div className="alert alert-success">
              ✅ Document uploaded successfully! Processing has started.
            </div>
          )}

          {error && (
            <div className="alert alert-error">
              ❌ {error}
            </div>
          )}

          <section className="upload-section">
            <FileUpload onUploadSuccess={handleUploadSuccess} />
          </section>

          <section className="kyc-section">
            <h2>📋 Your KYC Verifications</h2>

            {loading ? (
              <div className="loading">Loading KYC records...</div>
            ) : kycRecords.length === 0 ? (
              <div className="empty-state">
                <p>No KYC records yet. Upload a document to get started.</p>
              </div>
            ) : (
              <div className="records-grid">
                {kycRecords.map((record) => (
                  <KycStatus
                    key={record.id}
                    record={record}
                    onDelete={() => handleDeleteRecord(record.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
