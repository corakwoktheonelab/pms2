const express = require('express');
const { verifyServiceSession, ensureWriteAccess } = require('../lib/auth');
const store = require('../lib/doc-store');

const router = express.Router();

function companyCodeFromReq(req) {
  return String(req.auth?.companyCode || '').toUpperCase();
}

router.get('/:documentId', verifyServiceSession, async (req, res) => {
  try {
    const row = await store.getDocument(companyCodeFromReq(req), String(req.params.documentId || '').trim());
    return res.json({ success: true, data: row });
  } catch (error) {
    const status = /not found/i.test(error.message || '') ? 404 : 400;
    return res.status(status).json({ success: false, message: error.message || 'Failed to get document' });
  }
});

router.put('/:documentId/content', verifyServiceSession, ensureWriteAccess, async (req, res) => {
  try {
    const row = await store.putDocumentContent(
      companyCodeFromReq(req),
      req.auth || {},
      String(req.params.documentId || '').trim(),
      req.body || {},
    );
    return res.json({ success: true, data: row });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to save document content' });
  }
});

router.post('/:documentId/publish', verifyServiceSession, ensureWriteAccess, async (req, res) => {
  try {
    const row = await store.publishDocument(
      companyCodeFromReq(req),
      req.auth || {},
      String(req.params.documentId || '').trim(),
    );
    return res.json({ success: true, data: row });
  } catch (error) {
    const status = /not found/i.test(error.message || '') ? 404 : 400;
    return res.status(status).json({ success: false, message: error.message || 'Failed to publish document' });
  }
});

router.get('/:documentId/versions', verifyServiceSession, async (req, res) => {
  try {
    const rows = await store.listDocumentVersions(companyCodeFromReq(req), String(req.params.documentId || '').trim());
    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to list versions' });
  }
});

module.exports = router;
