const express = require('express');
const app = express();
app.use(express.json());

// Deterministic "risk seed" so the same account_id always returns the same
// simulated outcome - makes demos repeatable instead of random every time.
// seed 0 = clean path (auto-approve eligible)
// seed 1 = borderline path (escalate for review)
// seed 2 = high-risk path (fails checks, needs liveness/branch)
function seedFromId(id) {
  const digits = ((id || '0').match(/\d+/g) || ['0']).join('');
  const n = parseInt(digits.slice(-2), 10) || 0;
  return n % 3;
}

app.post('/api/ckycr-lookup', (req, res) => {
  const { account_id } = req.body;
  const seed = seedFromId(account_id);
  if (seed === 0) {
    return res.json({
      found: true,
      kyc_record_id: `CKYCR-${account_id}`,
      last_updated: "2023-11-02",
      status: "VALID"
    });
  }
  return res.json({ found: false, kyc_record_id: null, status: "NOT_FOUND" });
});

app.post('/api/digilocker-pull', (req, res) => {
  const { account_id } = req.body;
  const seed = seedFromId(account_id);
  res.json({
    status: seed === 2 ? "FAILED" : "SUCCESS",
    documents_retrieved: seed === 2 ? [] : ["aadhaar", "pan"],
    name_on_doc: seed === 2 ? null : `Demo Customer ${account_id}`
  });
});

app.post('/api/ekyc-otp', (req, res) => {
  const { account_id, otp } = req.body;
  const seed = seedFromId(account_id);
  const score = seed === 0 ? 94 : seed === 1 ? 68 : 31;
  res.json({
    match_score: score,
    demographic_match: score > 60,
    status: score > 60 ? "VERIFIED" : "MISMATCH",
    otp_received: otp || null
  });
});

app.post('/api/pan-verify', (req, res) => {
  const { account_id } = req.body;
  const seed = seedFromId(account_id);
  res.json({
    valid: seed !== 2,
    name_match_score: seed === 0 ? 96 : seed === 1 ? 70 : 40,
    status: seed !== 2 ? "ACTIVE" : "INOPERATIVE"
  });
});

app.post('/api/sanctions-screen', (req, res) => {
  const { account_id } = req.body;
  const seed = seedFromId(account_id);
  res.json({
    hit: seed === 2,
    watchlist_matches: seed === 2 ? ["RBI Caution List - partial name match"] : [],
    screened_lists: ["UN", "OFAC", "RBI-Caution", "SEBI-Debarred"]
  });
});

app.post('/api/liveness-check', (req, res) => {
  const { account_id } = req.body;
  const seed = seedFromId(account_id);
  res.json({
    liveness_passed: seed !== 2,
    face_match_score: seed === 0 ? 91 : seed === 1 ? 75 : 38
  });
});

app.post('/api/penny-drop', (req, res) => {
  const { account_id } = req.body;
  const seed = seedFromId(account_id);
  res.json({ account_active: seed !== 2, name_match: seed !== 2 });
});

app.get('/', (req, res) => res.send('Dummy Re-KYC API is running. POST to /api/* endpoints.'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Dummy Re-KYC API listening on port ${PORT}`));
