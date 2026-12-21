// Issues short-lived client tokens so the intake form can upload files straight to Vercel Blob.
import { handleUpload } from '@vercel/blob/client';
import { keyOk } from './_lib.js';

const ALLOWED = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/tiff', 'image/heic', 'image/vnd.adobe.photoshop',
  'application/pdf', 'application/zip', 'application/x-zip-compressed', 'application/postscript', 'application/illustrator',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream'
];

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const result = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!keyOk(clientPayload, process.env.INTAKE_KEY)) throw new Error('This form link is not valid.');
        if (!/^intake-files\/[A-Za-z0-9_-]{6,40}\/[^/]{1,180}$/.test(pathname)) throw new Error('Invalid file path.');
        return { allowedContentTypes: ALLOWED, maximumSizeInBytes: 100 * 1024 * 1024, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {}
    });
    res.status(200).json(result);
  } catch (e) {
    res.status(400).json({ error: e.message || 'Upload failed' });
  }
}
