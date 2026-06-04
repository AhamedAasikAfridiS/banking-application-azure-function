import React from 'react';
import './KycStatus.css';

export default function KycStatus({ record, onDelete }) {
  const getStatusBadge = (status) => {
    const badges = {
      pending: { label: '⏳ Pending', color: '#f59e0b' },
      verified: { label: '✅ Verified', color: '#10b981' },
      review_needed: { label: '👁️ Review Needed', color: '#f97316' },
      rejected: { label: '❌ Rejected', color: '#ef4444' },
    };
    return badges[status] || { label: status, color: '#6b7280' };
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const badge = getStatusBadge(record.status);

  return (
    <div className="kyc-card">
      <div className="card-header">
        <h3>{record.document_name}</h3>
        <span
          className="status-badge"
          style={{ backgroundColor: badge.color }}
        >
          {badge.label}
        </span>
      </div>

      <div className="card-body">
        <div className="info-grid">
          <div className="info-item">
            <label>Document ID</label>
            <p>#{record.id}</p>
          </div>

          {record.first_name && (
            <div className="info-item">
              <label>First Name</label>
              <p>{record.first_name}</p>
            </div>
          )}

          {record.last_name && (
            <div className="info-item">
              <label>Last Name</label>
              <p>{record.last_name}</p>
            </div>
          )}

          {record.date_of_birth && (
            <div className="info-item">
              <label>Date of Birth</label>
              <p>{record.date_of_birth}</p>
            </div>
          )}

          {record.document_number && (
            <div className="info-item">
              <label>Document Number</label>
              <p>{record.document_number}</p>
            </div>
          )}

          {record.country && (
            <div className="info-item">
              <label>Country</label>
              <p>{record.country}</p>
            </div>
          )}

          {record.confidence && (
            <div className="info-item">
              <label>Confidence</label>
              <p>{(record.confidence * 100).toFixed(1)}%</p>
            </div>
          )}

          <div className="info-item">
            <label>Uploaded</label>
            <p>{formatDate(record.created_at)}</p>
          </div>

          {record.processed_at && (
            <div className="info-item">
              <label>Processed</label>
              <p>{formatDate(record.processed_at)}</p>
            </div>
          )}
        </div>

        {record.blob_url && (
          <a
            href={record.blob_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-small"
          >
            🔗 View Document
          </a>
        )}
      </div>

      <div className="card-footer">
        <button onClick={onDelete} className="btn btn-danger btn-small">
          🗑️ Delete
        </button>
      </div>
    </div>
  );
}
