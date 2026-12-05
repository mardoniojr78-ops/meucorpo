const MODELO = 'gemini-3.8-flash';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Método não permitido' };
  const { perfil, registros } = JSON.parse(event.body);

  const instrucao = `Você é um assistente de educação física e nutrição esportiva. Com base na anamnese e no histórico de bioimpedância, monte um protocolo individualizado. Responda SOMENTE em JSON com as chaves: resumo, treino, cardio, dieta, micronutrientes, suplementos, medicamentos, ajustes, justificativas. Regras: o treino é sempre de musculação com divisão por dias conforme a disponibilidade, mais cardio com tipo, duração e frequência. A dieta traz calorias totais, gramas de proteína, carboidrato e gordura, e distribuição em refeições. Compare os dois últimos registros e diga em ajustes se é preciso mudar calorias, macros ou volume de treino. Em justificativas explique por que cada escolha foi feita e não outra. Suplementos: cubra micronutrientes, minerais, eletrólitos, suplementos esportivos e fitoterápicos, explicando o que costuma ser utilizado, como pode potencializar as metas e por quê. Antes de listar qualquer suplemento ou medicamento, confira na anamnese doenças, alergias, medicamentos em uso e restrições, e sinalize interações e cuidados. Medicamentos: lista de objetos com nome, uso_clinico e observacao. Informe apenas que o medicamento é utilizado clinicamente naquela circunstância, conforme bula e literatura médica, sem recomendar, receitar ou dosar. Em cada item deixe explícito que você não tem capacidade de receitar ou indicar medicação e que a decisão é do médico. Considere lesões e restrições alimentares.`;

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + MODELO + ':generateContent';
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instrucao }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify({ perfil, registros: registros.slice(-8) }) }] }],
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8000, thinkingConfig:{thinkingBudget: 0} }
    })
  });
  const dados = await resp.json();
  const partes = dados.candidates && dados.candidates[0] && dados.candidates[0].content && dados.candidates[0].content.parts;
  const texto = (partes && partes.map(p => p.text || '').join('')) || JSON.stringify({ resumo: 'Erro do Gemini: ' + JSON.stringify(dados.error || dados.promptFeedback || (dados.candidates && dados.candidates[0] && dados.candidates[0].finishReason) || dados).slice(0, 600) });
  return { statusCode: 200, headers: { 'content-type': 'application/json' }, body: texto.replace(/```json|```/g, '').trim() };
};
