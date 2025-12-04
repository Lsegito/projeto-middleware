const builder = require('xml2js').Builder;
const xmlBuilder = new builder({ headless: true });

function buildCadastroXML({nome, email, cpf}) {
  const obj = { cliente: { nome, email, cpf } };
  return xmlBuilder.buildObject(obj);
}

function buildConsultaXML({id}) {
  const obj = { consulta: { id } };
  return xmlBuilder.buildObject(obj);
}

module.exports = { buildCadastroXML, buildConsultaXML };
