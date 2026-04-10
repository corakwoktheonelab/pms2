const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const workspaceRoutes = require('./routes/workspaces');
const documentRoutes = require('./routes/documents');
const formsRoutes = require('./routes/forms');
const auditRoutes = require('./routes/audit');
const progressRoutes = require('./routes/progress');

const app = express();
const PORT = Number(process.env.PORT || 31006);

app.use(express.json({ limit: '4mb' }));
app.use(cors({ origin: true, credentials: true }));

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'consultancy-portal-backend',
    version: '0.1.0',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/session', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/forms', formsRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/progress', progressRoutes);

app.use((err, req, res, next) => {
  console.error('[consultancy-backend] unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`[consultancy-backend] listening on :${PORT}`);
});
