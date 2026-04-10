const express = require('express');
const { verifyServiceSession, ensureWriteAccess } = require('../lib/auth');
const store = require('../lib/doc-store');

const router = express.Router();

function companyCodeFromReq(req) {
  return String(req.auth?.companyCode || '').toUpperCase();
}

router.get('/:docCode/state', verifyServiceSession, async (req, res) => {
  try {
    const data = await store.getPageState(companyCodeFromReq(req), String(req.params.docCode || '').trim());
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to load page state' });
  }
});

router.put('/:docCode/state', verifyServiceSession, ensureWriteAccess, async (req, res) => {
  try {
    const saved = await store.savePageState(
      companyCodeFromReq(req),
      req.auth || {},
      String(req.params.docCode || '').trim(),
      req.body || {},
    );
    return res.json({ success: true, data: saved });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to save page state' });
  }
});

module.exports = router;
