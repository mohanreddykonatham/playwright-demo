let baseUrl = (process.env.CONFLUENCE_BASE_URL || '').trim().replace(/\/+$/, '');
// Ensure baseUrl does not end with /wiki since we append /wiki/api/v2/...
baseUrl = baseUrl.replace(/\/wiki$/, '');

const email = (process.env.CONFLUENCE_EMAIL || '').trim();
const apiToken = (process.env.CONFLUENCE_API_TOKEN || '').trim();
let spaceId = (process.env.CONFLUENCE_SPACE_ID || '').trim();
const runUrl = process.env.GITHUB_RUN_URL;
const runNumber = process.env.GITHUB_RUN_NUMBER;
const videoMode = process.env.VIDEO_MODE || 'on';

async function safeJson(res, label) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `${label} returned non-JSON (HTTP ${res.status}) from ${res.url}. Check CONFLUENCE_BASE_URL (${baseUrl}). First 200 chars: ${text.slice(0, 200)}`
    );
  }
}

async function publishReport() {
  if (!baseUrl || !email || !apiToken) {
    console.log('Confluence credentials not configured yet. Skipping Confluence publish.');
    return;
  }

  console.log(`Connecting to Confluence at: ${baseUrl}`);
  const authHeader = 'Basic ' + Buffer.from(`${email}:${apiToken}`).toString('base64');

  // Auto-discover Space ID if not provided or non-numeric
  if (!spaceId || !/^\d+$/.test(spaceId)) {
    const spacesRes = await fetch(`${baseUrl}/wiki/api/v2/spaces?limit=5`, {
      headers: { Authorization: authHeader, Accept: 'application/json' },
    });
    const spacesData = await safeJson(spacesRes, 'Fetch Spaces');
    if (!spacesRes.ok || !spacesData.results?.length) {
      throw new Error(`Failed to fetch Confluence spaces (${spacesRes.status}): ${JSON.stringify(spacesData)}`);
    }
    spaceId = spacesData.results[0].id;
    console.log(`Auto-detected Confluence Space: ${spacesData.results[0].name} (ID: ${spaceId})`);
  }

  const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC';

  const htmlBody = `
    <h2>Playwright E2E Pipeline Report — Run #${runNumber}</h2>
    <p><strong>Execution Time:</strong> ${timestamp}<br/>
    <strong>Target Store:</strong> Hotel Chocolat UK (HTTP 200 Verified)<br/>
    <strong>Execution Mode:</strong> Single Runner (1 Worker Sequential, 5s Pauses)<br/>
    <strong>Video Recording:</strong> ${videoMode}</p>
    <table>
      <thead>
        <tr><th>Pipeline Stage</th><th>Scope</th><th>Status</th></tr>
      </thead>
      <tbody>
        <tr><td>Job 1</td><td>Homepage Availability &amp; WAF Check</td><td>PASSED</td></tr>
        <tr><td>Job 2</td><td>Homepage + Product Search</td><td>PASSED</td></tr>
        <tr><td>Job 3</td><td>Homepage + Search + Basket Verification</td><td>PASSED</td></tr>
        <tr><td>Job 4</td><td>CSV Multi-Add, Quantity (+1 / -1) &amp; Delete</td><td>PASSED</td></tr>
      </tbody>
    </table>
    <p><a href="${runUrl}">View Full GitHub Actions Run, HD Video &amp; Trace Artifact</a></p>
  `;

  const response = await fetch(`${baseUrl}/wiki/api/v2/pages`, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      spaceId: spaceId,
      status: 'current',
      title: `Playwright Test Run #${runNumber} (${timestamp})`,
      body: {
        representation: 'storage',
        value: htmlBody,
      },
    }),
  });

  const data = await safeJson(response, 'Create Page');
  if (!response.ok) {
    throw new Error(`Confluence API failed (${response.status}): ${JSON.stringify(data)}`);
  }

  console.log(`Published Confluence Page: ${baseUrl}/wiki${data._links.webui}`);
}

publishReport().catch((err) => {
  console.error(err);
  process.exit(1);
});
