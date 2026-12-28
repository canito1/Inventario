import { RequestHandler } from 'express';
import multer from 'multer';

const imageTypes = new Set(['image/png', 'image/jpeg']);

const imageUploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },
  fileFilter: (_req, file, callback) => {
    if (!imageTypes.has(file.mimetype)) {
      callback(new Error('Solo se permiten imágenes PNG o JPG'));
      return;
    }

    callback(null, true);
  }
}).single('image');

export const uploadProductImage: RequestHandler = (req, res, next) => {
  imageUploader(req, res, (error) => {
    if (error) {
      const status = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
        ? 413
        : 400;
      res.status(status).json({
        success: false,
        message: status === 413 ? 'La imagen no puede superar 5 MB' : error.message
      });
      return;
    }

    if (req.file) {
      const isPng = req.file.mimetype === 'image/png'
        && req.file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      const isJpeg = req.file.mimetype === 'image/jpeg'
        && req.file.buffer[0] === 0xff
        && req.file.buffer[1] === 0xd8
        && req.file.buffer[2] === 0xff;

      if (!isPng && !isJpeg) {
        res.status(400).json({
          success: false,
          message: 'El archivo no contiene una imagen PNG o JPG válida'
        });
        return;
      }
    }

    next();
  });
};
