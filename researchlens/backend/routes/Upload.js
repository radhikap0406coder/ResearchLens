const express = require('express');
const router = express.Router();
const multer = require('multer');
const {
  handleUpload,
  getPaper,
  getAllPapers,
  getSummary,
  getScore,
  chatWithPaper
} = require('../controllers/UploadController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') return cb(null, true);
    return cb(new Error('Only PDF files are allowed'));
  }
});

router.post('/upload', upload.single('file'), handleUpload);
router.get('/papers', getAllPapers);
router.get('/papers/:id', getPaper);
router.get('/summary/:id', getSummary);
router.get('/score/:id', getScore);
router.post('/papers/:id/chat', chatWithPaper);

module.exports = router;
