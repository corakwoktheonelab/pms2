const express = require('express');
const { verifyServiceSession, ensureWriteAccess } = require('../lib/auth');
const store = require('../lib/doc-store');

const router = express.Router();

function companyCodeFromReq(req) {
  return String(req.auth?.companyCode || '').toUpperCase();
}

router.get('/client-view', verifyServiceSession, async (req, res) => {
  try {
    const data = await store.getClientProgressView(companyCodeFromReq(req));
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to load progress view' });
  }
});

router.get('/project-profile', verifyServiceSession, async (req, res) => {
  try {
    const data = await store.getProjectProfile(companyCodeFromReq(req));
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to load project profile' });
  }
});

router.put('/project-profile', verifyServiceSession, ensureWriteAccess, async (req, res) => {
  try {
    const data = await store.updateProjectProfile(companyCodeFromReq(req), req.auth || {}, req.body || {});
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to update project profile' });
  }
});

router.get('/deliverable-plans', verifyServiceSession, async (req, res) => {
  try {
    const data = await store.listDeliverablePlans(companyCodeFromReq(req));
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to load deliverable plans' });
  }
});

router.put('/deliverable-plans', verifyServiceSession, ensureWriteAccess, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const data = await store.updateDeliverablePlans(companyCodeFromReq(req), req.auth || {}, items);
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || 'Failed to update deliverable plans' });
  }
});

module.exports = router;
