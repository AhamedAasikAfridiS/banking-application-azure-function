import { query } from '../config/database.js';

class KycService {
  async createKycRecord(userId, documentName, blobName, blobUrl) {
    try {
      const result = await query(
        `INSERT INTO kyc_verifications 
         (user_id, document_name, blob_url, status, created_at)
         VALUES ($1, $2, $3, $4, NOW())
         RETURNING *`,
        [userId, documentName, blobUrl, 'pending']
      );
      return result.rows[0];
    } catch (error) {
      console.error('❌ Create KYC record failed:', error.message);
      throw error;
    }
  }

  async getKycByUserId(userId) {
    try {
      const result = await query(
        `SELECT * FROM kyc_verifications 
         WHERE user_id = $1 
         ORDER BY created_at DESC`,
        [userId]
      );
      return result.rows;
    } catch (error) {
      console.error('❌ Get KYC records failed:', error.message);
      throw error;
    }
  }

  async getKycById(id) {
    try {
      const result = await query(
        `SELECT * FROM kyc_verifications WHERE id = $1`,
        [id]
      );
      return result.rows[0];
    } catch (error) {
      console.error('❌ Get KYC by ID failed:', error.message);
      throw error;
    }
  }

  async updateKycStatus(id, status, extractedData = {}) {
    try {
      const result = await query(
        `UPDATE kyc_verifications 
         SET status = $1, 
             first_name = COALESCE($2, first_name),
             last_name = COALESCE($3, last_name),
             date_of_birth = COALESCE($4, date_of_birth),
             document_number = COALESCE($5, document_number),
             country = COALESCE($6, country),
             confidence = COALESCE($7, confidence),
             processed_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [
          id,
          status,
          extractedData.firstName || null,
          extractedData.lastName || null,
          extractedData.dateOfBirth || null,
          extractedData.documentNumber || null,
          extractedData.country || null,
          extractedData.confidence || null,
        ]
      );
      return result.rows[0];
    } catch (error) {
      console.error('❌ Update KYC status failed:', error.message);
      throw error;
    }
  }

  async deleteKycRecord(id) {
    try {
      await query('DELETE FROM kyc_verifications WHERE id = $1', [id]);
      return true;
    } catch (error) {
      console.error('❌ Delete KYC record failed:', error.message);
      throw error;
    }
  }

  async getAllKycRecords(limit = 50, offset = 0) {
    try {
      const result = await query(
        `SELECT * FROM kyc_verifications 
         ORDER BY created_at DESC 
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );
      return result.rows;
    } catch (error) {
      console.error('❌ Get all KYC records failed:', error.message);
      throw error;
    }
  }
}

export default new KycService();
