import { BlobServiceClient } = require("@azure/storage-blob");
import { config } from '../config/config.js';

class AzureStorageService {
  constructor() {
    this.blobServiceClient = BlobServiceClient.fromConnectionString(
      config.azure.storageConnectionString
    );
    this.containerClient = this.blobServiceClient.getContainerClient(
      config.azure.storageContainer
    );
  }

  async uploadFile(userId, file) {
    try {
      // Naming convention: "<userId>_<timestamp>_<originalName>"
      const blobName = `${userId}_${Date.now()}_${file.originalname}`;
      const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);

      await blockBlobClient.uploadData(file.buffer, {
        blobHTTPHeaders: {
          blobContentType: file.mimetype,
          blobCacheControl: 'public, max-age=31536000',
        },
      });

      const blobUrl = blockBlobClient.url;

      console.log(`✅ File uploaded: ${blobName}`);
      return { blobName, blobUrl };
    } catch (error) {
      console.error('❌ Storage upload failed:', error.message);
      throw error;
    }
  }

  async deleteFile(blobName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);
      await blockBlobClient.delete();
      console.log(`✅ File deleted: ${blobName}`);
      return true;
    } catch (error) {
      console.error('❌ Storage delete failed:', error.message);
      throw error;
    }
  }

  async getBlobUrl(blobName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);
      return blockBlobClient.url;
    } catch (error) {
      console.error('❌ Get blob URL failed:', error.message);
      throw error;
    }
  }

  async listBlobs(userPrefix) {
    try {
      const blobs = [];
      for await (const blob of this.containerClient.listBlobsFlat({ prefix: userPrefix })) {
        blobs.push({
          name: blob.name,
          size: blob.properties.contentLength,
          createdAt: blob.properties.createdOn,
        });
      }
      return blobs;
    } catch (error) {
      console.error('❌ List blobs failed:', error.message);
      throw error;
    }
  }
}

export default new AzureStorageService();
