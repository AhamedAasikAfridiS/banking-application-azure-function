import React, { useState, useRef } from 'react';
import { kycAPI } from '../services/api';
import './FileUpload.css';

export default function FileUpload({ onUploadSuccess }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Invalid file type. Please upload JPEG, PNG, PDF, or WebP.');
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File is too large. Maximum size is 10MB.');
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const res = await kycAPI.uploadDocument(file);
      onUploadSuccess(res.data.kyc);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-container">
      <h2>📤 Upload KYC Document</h2>
      <p className="upload-description">
        Upload a clear photo of your ID document (Passport, Driver License, National ID, etc.)
      </p>

      <div className="upload-area">
        <div className="upload-icon">📄</div>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          disabled={uploading}
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          className="file-input"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="btn btn-primary btn-upload"
        >
          {uploading ? '⏳ Uploading...' : '🔍 Choose File'}
        </button>
        <p className="file-info">Supported formats: PDF, JPEG, PNG, WebP (Max 10MB)</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
    </div>
  );
}
