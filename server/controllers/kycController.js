import kycService from '../services/kycService.js';
import azureStorageService from '../services/azureStorageService.js';

export const uploadKycDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const userId = req.user.id;

    // Upload to Azure Blob Storage
    const { blobName, blobUrl } = await azureStorageService.uploadFile(userId, req.file);

    // Create KYC record in database
    const kycRecord = await kycService.createKycRecord(
      userId,
      req.file.originalname,
      blobName,
      blobUrl
    );

    res.status(201).json({
      message: 'Document uploaded successfully. Processing started.',
      kyc: kycRecord,
    });
  } catch (error) {
    console.error('❌ Upload error:', error.message);
    res.status(500).json({ error: 'Failed to upload document' });
  }
};

export const getMyKycRecords = async (req, res) => {
  try {
    const userId = req.user.id;
    const records = await kycService.getKycByUserId(userId);

    res.json({
      count: records.length,
      records,
    });
  } catch (error) {
    console.error('❌ Get KYC records error:', error.message);
    res.status(500).json({ error: 'Failed to fetch KYC records' });
  }
};

export const getKycRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await kycService.getKycById(id);

    if (!record) {
      return res.status(404).json({ error: 'KYC record not found' });
    }

    // Verify ownership
    if (record.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json(record);
  } catch (error) {
    console.error('❌ Get KYC record error:', error.message);
    res.status(500).json({ error: 'Failed to fetch KYC record' });
  }
};

export const deleteKycRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await kycService.getKycById(id);

    if (!record) {
      return res.status(404).json({ error: 'KYC record not found' });
    }

    // Verify ownership
    if (record.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Delete from blob storage
    if (record.blob_url) {
      try {
        await azureStorageService.deleteFile(record.document_name);
      } catch (err) {
        console.warn('⚠️ Could not delete blob:', err.message);
      }
    }

    // Delete from database
    await kycService.deleteKycRecord(id);

    res.json({ message: 'KYC record deleted successfully' });
  } catch (error) {
    console.error('❌ Delete KYC record error:', error.message);
    res.status(500).json({ error: 'Failed to delete KYC record' });
  }
};

export const getAllKycRecords = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const offset = parseInt(req.query.offset) || 0;

    const records = await kycService.getAllKycRecords(limit, offset);

    res.json({
      limit,
      offset,
      count: records.length,
      records,
    });
  } catch (error) {
    console.error('❌ Get all KYC records error:', error.message);
    res.status(500).json({ error: 'Failed to fetch KYC records' });
  }
};

export default {
  uploadKycDocument,
  getMyKycRecords,
  getKycRecord,
  deleteKycRecord,
  getAllKycRecords,
};
