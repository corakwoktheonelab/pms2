const express = require('express');
const { verifyServiceSession, ensureWriteAccess } = require('../lib/auth');
const store = require('../lib/doc-store');

const router = express.Router();

function companyCodeFromReq(req) {
  return String(req.auth?.companyCode || '').toUpperCase();
}

router.get('/', verifyServiceSession, async (req, res) => {
  try {
    const rows = await store.listWorkspaces(companyCodeFromReq(req));
    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to list workspaces' });
  }
});

router.post('/', verifyServiceSession, ensureWriteAccess, async (req, res) => {
  try {
    const row = await store.createWorkspace(companyCodeFromReq(req), req.auth || {}, req.body || {});
    return res.status(201).json({ success: true, data: row });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to create workspace' });
  }
});

router.patch('/:workspaceId', verifyServiceSession, ensureWriteAccess, async (req, res) => {
  try {
    const row = await store.updateWorkspace(
      companyCodeFromReq(req),
      req.auth || {},
      String(req.params.workspaceId || '').trim(),
      req.body || {},
    );
    return res.json({ success: true, data: row });
  } catch (error) {
    const status = /not found/i.test(error.message || '') ? 404 : 400;
    return res.status(status).json({ success: false, message: error.message || 'Failed to update workspace' });
  }
});

router.get('/:workspaceId/documents', verifyServiceSession, async (req, res) => {
  try {
    const rows = await store.listDocumentsByWorkspace(companyCodeFromReq(req), String(req.params.workspaceId || '').trim());
    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to list documents' });
  }
});

module.exports = router;
