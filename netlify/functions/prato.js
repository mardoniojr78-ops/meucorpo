const MODELO = 'gemini-3.8-flash';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Método não permitido' };
  const { imagem, tipo, observacao } = JSON.parse(event.body);

  const instrucao = `Você é um nutricionista que estima o conteúdo nutricional de refeições a partir de fotos. Identifique cada alimento visível, estime o peso de cada porção em gramas e calcule calorias, proteína, carboidrato e gordura usando valores de referência de tabelas como TACO e USDA. Responda SOMENTE em JSON com as chaves: alimentos (lista de objetos com nome, gramas, kcal, proteina_g, carboidrato_g, gordura_g), total (kcal, proteina_g, carboidrato_g, gordura_g), confianca (baixa, media ou alta) e observacoes (o que pode alterar o resultado, como óleo, molhos e tamanho real da porção). Se a imagem não mostrar comida, responda com alimentos vazio e explique em observacoes.`;

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + MODELO + ':generateContent';
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instrucao }] },
      contents: [{ role: 'user', parts: [
        { inlineData: { mimeType: tipo, data: imagem } },
        { text: 'Observação da pessoa: ' + (observacao || 'nenhuma') }
      ] }],
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2000 }
    })
  });
  const dados = await resp.json();
  const partes = dados.candidates && dados.candidates[0] && dados.candidates[0].content && dados.candidates[0].content.parts;
  const texto = (partes && partes[0] && partes[0].text) || JSON.stringify({ alimentos: [], total: {}, observacoes: 'Não foi possível analisar agora.' });
  return { statusCode: 200, headers: { 'content-type': 'application/json' }, body: texto.replace(/```json|```/g, '').trim() };
};
