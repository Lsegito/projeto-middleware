/**
 * XML Middleware (Express)
 * Endpoints:
 *  - POST /api/clientes  -> register client (JSON input)
 *  - GET  /api/clientes/:id -> get client
 *
 * Uses AES symmetric encryption for sensitive fields (CPF) before sending XML to legacy.
 * Legacy simulated service is available at /legacy on the same server (for demo).
 *
 * To run:
 * 1. npm install
 * 2. copy .env.example to .env and set LEGACY_URL (default uses local simulated legacy)
 * 3. npm start
 */
const express = require('express');
const bodyParser = require('body-parser');
const xml2js = require('xml2js');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const crypto = require('./crypto');
const xmlTemplates = require('./xmlTemplates');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;
const LEGACY_URL = process.env.LEGACY_URL || `http://localhost:${port}/legacy`;

app.use(bodyParser.json());

// Simple API token middleware (header: Authorization: ApiToken <token>)
const API_TOKEN = process.env.API_TOKEN || 'test-api-token';
app.use((req,res,next) => {
  if (req.path.startsWith('/api')) {
    const auth = req.headers['authorization'] || '';
    if (!auth.startsWith('ApiToken ' ) || auth.split(' ')[1] !== API_TOKEN) {
      return res.status(401).json({error: 'Unauthorized'});
    }
  }
  next();
});

// POST /api/clientes
app.post('/api/clientes', async (req,res) => {
  try {
    const { nome, email, cpf } = req.body;
    if (!nome || !email || !cpf) return res.status(400).json({error:'nome, email e cpf obrigatorios'});

    // Build XML
    const encryptedCpf = crypto.encryptAES(cpf);
    const xml = xmlTemplates.buildCadastroXML({nome, email, cpf: encryptedCpf});

    // Send to legacy
    const legacyResp = await axios.post(`${LEGACY_URL}/processCadastro`, xml, {
      headers: {'Content-Type':'application/xml'}
    });

    // legacy returns confirmation id inside xml
    const parsed = await xml2js.parseStringPromise(legacyResp.data, {explicitArray:false});
    const idConfirmacao = parsed?.resposta?.idConfirmacao || uuidv4();

    return res.json({status:'sucesso', idConfirmacao});
  } catch (err) {
    console.error(err.message || err);
    return res.status(500).json({error:'erro interno', detail: String(err.message || err)});
  }
});

// GET /api/clientes/:id
app.get('/api/clientes/:id', async (req,res) => {
  try {
    const id = req.params.id;
    const xmlRequest = xmlTemplates.buildConsultaXML({id});
    const legacyResp = await axios.post(`${LEGACY_URL}/processConsulta`, xmlRequest, {
      headers: {'Content-Type':'application/xml'}
    });

    const parsed = await xml2js.parseStringPromise(legacyResp.data, {explicitArray:false});
    // legacy returns encrypted cpf
    const cliente = parsed?.resposta?.cliente;
    if (!cliente) return res.status(404).json({error:'nao encontrado'});

    const cpfDecrypted = crypto.decryptAES(cliente.cpf);
    const result = {
      id: cliente.id,
      nome: cliente.nome,
      email: cliente.email,
      cpf: cpfDecrypted
    };
    return res.json(result);
  } catch (err) {
    console.error(err.message || err);
    return res.status(500).json({error:'erro interno', detail: String(err.message || err)});
  }
});

// ------------------
// Simulated Legacy endpoints (for local demo)
// In a real deployment the legacy system would be internal and not exposed to the internet.
// ------------------
const legacyStore = {}; // simple in-memory store

// processCadastro expects XML with encrypted cpf, saves and returns confirmation id
app.post('/legacy/processCadastro', bodyParser.text({type:'*/*'}), async (req,res) => {
  try {
    const xml = req.body;
    const parsed = await xml2js.parseStringPromise(xml, {explicitArray:false});
    const c = parsed.cliente;
    const id = uuidv4();
    legacyStore[id] = { id, nome: c.nome, email: c.email, cpf: c.cpf }; // keep encrypted cpf in storage
    const responseXml = `<resposta><status>ok</status><idConfirmacao>${id}</idConfirmacao></resposta>`;
    res.set('Content-Type','application/xml').send(responseXml);
  } catch(e) {
    res.status(400).send(`<resposta><status>error</status><message>${e.message}</message></resposta>`);
  }
});

// processConsulta expects XML with id, returns cliente with encrypted cpf
app.post('/legacy/processConsulta', bodyParser.text({type:'*/*'}), async (req,res) => {
  try {
    const xml = req.body;
    const parsed = await xml2js.parseStringPromise(xml, {explicitArray:false});
    const id = parsed.consulta?.id;
    const found = legacyStore[id];
    if (!found) {
      return res.set('Content-Type','application/xml').send(`<resposta><status>not_found</status></resposta>`);
    }
    const responseXml = `<resposta><cliente><id>${found.id}</id><nome>${found.nome}</nome><email>${found.email}</email><cpf>${found.cpf}</cpf></cliente></resposta>`;
    res.set('Content-Type','application/xml').send(responseXml);
  } catch(e) {
    res.status(400).send(`<resposta><status>error</status><message>${e.message}</message></resposta>`);
  }
});

app.listen(port, () => {
  console.log(`Middleware API running on port ${port}`);
  console.log(`Legacy simulated at ${LEGACY_URL}`);
});
