const express = require('express');
const { verifyServiceSession } = require('../lib/auth');
const store = require('../lib/doc-store');

const router = express.Router();

function companyCodeFromReq(req) {
  return String(req.auth?.companyCode || '').toUpperCase();
}

router.get('/logs', verifyServiceSession, async (req, res) => {
  try {
    const data = await store.listAuditLogs(companyCodeFromReq(req), {
      page: req.query.page,
      pageSize: req.query.pageSize,
      docCode: req.query.docCode,
      actor: req.query.actor,
      action: req.query.action,
    });
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to list audit logs' });
  }
});

module.exports = router;
