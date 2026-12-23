const axios = require('axios');
const FormData = require('form-data');
const Paper = require('../models/Paper');

const aiUrl = () => (process.env.AI_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');

exports.handleUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    const form = new FormData();
    form.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: 'application/pdf'
    });

    const response = await axios.post(`${aiUrl()}/extract`, form, {
      headers: form.getHeaders(),
      timeout: 60000,
      maxBodyLength: Infinity
    });

    const extractedText = response.data.text || '';
    const pageCount = response.data.page_count ?? response.data.pages ?? 0;

    if (!extractedText.trim()) {
      return res.status(400).json({ error: 'No readable text found in this PDF' });
    }

    const paper = await Paper.create({
      filename: req.file.originalname,
      extractedText,
      pageCount,
      status: 'done'
    });

    return res.status(201).json({
      paper_id: paper._id,
      filename: paper.filename,
      page_count: paper.pageCount,
      text_preview: extractedText.substring(0, 300),
      status: paper.status,
      uploaded_at: paper.uploadedAt
    });
  } catch (err) {
    console.error('Upload failed:', err.response?.data || err.message);
    return res.status(err.response?.status || 500).json({
      error: 'Upload or PDF extraction failed',
      details: err.response?.data?.detail || err.message
    });
  }
};

exports.getPaper = async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.id);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });
    return res.status(200).json(paper);
  } catch (err) {
    return res.status(400).json({ error: 'Invalid paper ID' });
  }
};

exports.getAllPapers = async (req, res) => {
  try {
    const papers = await Paper.find({}, 'filename uploadedAt pageCount status')
      .sort({ uploadedAt: -1 });
    return res.status(200).json(papers);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch papers' });
  }
};

exports.getSummary = async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.id);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });
    if (!paper.extractedText) {
      return res.status(400).json({ error: 'Paper has no extracted text' });
    }

    const response = await axios.post(
      `${aiUrl()}/summarize`,
      { text: paper.extractedText },
      { timeout: 120000 }
    );
    return res.status(200).json(response.data);
  } catch (err) {
    console.error('Summary generation failed:', err.response?.data || err.message);
    return res.status(err.response?.status || 500).json({
      error: 'Failed to generate summary',
      details: err.response?.data?.detail || err.message
    });
  }
};

exports.getScore = async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.id);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });
    if (!paper.extractedText) {
      return res.status(400).json({ error: 'Paper has no extracted text' });
    }

    const response = await axios.post(
      `${aiUrl()}/score`,
      { text: paper.extractedText },
      { timeout: 120000 }
    );
    return res.status(200).json(response.data);
  } catch (err) {
    console.error('Score generation failed:', err.response?.data || err.message);
    return res.status(err.response?.status || 500).json({
      error: 'Failed to generate paper score',
      details: err.response?.data?.detail || err.message
    });
  }
};

exports.chatWithPaper = async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.id);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });
    if (!paper.extractedText) {
      return res.status(400).json({ error: 'Paper has no extracted text' });
    }

    const question = typeof req.body.question === 'string'
      ? req.body.question.trim()
      : '';
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const response = await axios.post(
      `${aiUrl()}/chat`,
      {
        paper_id: String(paper._id),
        text: paper.extractedText,
        question,
        history: Array.isArray(req.body.history) ? req.body.history.slice(-8) : []
      },
      { timeout: 180000 }
    );

    return res.status(200).json(response.data);
  } catch (err) {
    console.error('Chat request failed:', err.response?.data || err.message);
    return res.status(err.response?.status || 500).json({
      error: 'Failed to get an answer from the paper',
      details: err.response?.data?.detail || err.message
    });
  }
};
