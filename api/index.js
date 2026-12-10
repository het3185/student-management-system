const { URL } = require('url');
const store = require('../lib/store');

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(payload));
}

function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function handleApiRequest(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  const parsedUrl = new URL(req.url, 'http://localhost');
  const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';

  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, timestamp: new Date().toISOString() });
  }

  if (pathname === '/api/stats' && req.method === 'GET') {
    return sendJson(res, 200, store.getStats());
  }

  if (pathname === '/api/students/reset' && req.method === 'POST') {
    const students = store.resetStudents();
    return sendJson(res, 200, { students, stats: store.getStats() });
  }

  if (pathname === '/api/students') {
    if (req.method === 'GET') {
      const filters = {
        q: parsedUrl.searchParams.get('q') || '',
        department: parsedUrl.searchParams.get('department') || '',
        year: parsedUrl.searchParams.get('year') || '',
        status: parsedUrl.searchParams.get('status') || ''
      };
      return sendJson(res, 200, {
        students: store.listStudents(filters),
        stats: store.getStats()
      });
    }

    if (req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        const result = store.createStudent(body);
        if (result.error) return sendJson(res, result.status, { error: result.error });
        return sendJson(res, 201, { student: result.data, stats: store.getStats() });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }
  }

  const studentIdMatch = /^\/api\/students\/([^/]+)$/.exec(pathname);
  if (studentIdMatch) {
    const id = decodeURIComponent(studentIdMatch[1]);

    if (req.method === 'PUT' || req.method === 'PATCH') {
      try {
        const body = await parseJsonBody(req);
        const result = store.updateStudent(id, body);
        if (result.error) return sendJson(res, result.status, { error: result.error });
        return sendJson(res, 200, { student: result.data, stats: store.getStats() });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (req.method === 'DELETE') {
      const result = store.deleteStudent(id);
      if (result.error) return sendJson(res, result.status, { error: result.error });
      return sendJson(res, 200, { deleted: result.data, stats: store.getStats() });
    }
  }

  return sendJson(res, 404, { error: 'API route not found.' });
}

module.exports = handleApiRequest;
