import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'node:stream';

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
});

/**
 * Uploads an in-memory buffer to Cloudinary using an upload stream.
 *
 * @param {Buffer} buffer - File buffer
 * @param {Object} options - Cloudinary upload options
 * @returns {Promise<Object>} - Cloudinary upload response containing secure_url
 */
export function uploadBufferToCloudinary(buffer, options = {}) {
    return new Promise((resolve, reject) => {
        // If Cloudinary is not configured or in testing with placeholder
        if (
            !process.env.CLOUDINARY_CLOUD_NAME ||
            process.env.CLOUDINARY_CLOUD_NAME === 'your-cloudinary-name'
        ) {
            console.log('[CLOUDINARY MOCK] Cloudinary credentials not configured. Generating mock avatar URL.');
            const mockUrl = `https://api.dicebear.com/7.x/identicon/svg?seed=${Date.now()}`;
            return resolve({
                secure_url: mockUrl,
                public_id: `mock-${Date.now()}`
            });
        }

        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: 'kunaicode/avatars',
                resource_type: 'image',
                allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
                transformation: [
                    { width: 300, height: 300, crop: 'fill', gravity: 'face' }
                ],
                ...options
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }
                resolve(result);
            }
        );

        const readableStream = new Readable();
        readableStream.push(buffer);
        readableStream.push(null);
        readableStream.pipe(uploadStream);
    });
}

export default cloudinary;
