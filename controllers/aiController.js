require('dotenv').config();

const callAI = async (prompt, systemPrompt = '') => {
  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 500,
      temperature: 0.7,
      messages,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq API error: ${err}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
};

// POST /api/ai/fare
const getFareEstimate = async (req, res) => {
  try {
    const { from, to, seats } = req.body;

    if (!from || !to) {
      return res.status(400).json({ message: 'Origin and destination are required.' });
    }

    const systemPrompt = `You are a carpooling fare estimator for university students in Pakistan (Lahore).
Respond ONLY with a valid JSON object — no markdown, no extra text, no explanation outside the JSON.`;

    const prompt = `A student wants to carpool from "${from}" to "${to}" with ${seats || 3} seats available.

Based on typical distances and fuel costs in Lahore, suggest a fair price per seat in Pakistani Rupees (PKR).

Respond ONLY with this exact JSON format:
{"suggested_price": 150, "reasoning": "Short explanation here"}

Keep reasoning under 20 words. Price should be realistic for students (usually between 50-500 PKR).`;

    const text = await callAI(prompt, systemPrompt);
    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    res.json(parsed);

  } catch (err) {
    console.error('AI Fare error:', err.message || err);
    res.status(500).json({ message: 'AI fare estimation failed. Please set price manually.' });
  }
};

// POST /api/ai/description
const getRideDescription = async (req, res) => {
  try {
    const { details } = req.body;

    if (!details) {
      return res.status(400).json({ message: 'Ride details are required.' });
    }

    const systemPrompt = `You are helping university students write friendly ride descriptions for a carpooling app in Pakistan.
Respond ONLY with a valid JSON object — no markdown, no extra text.`;

    const prompt = `Ride details: ${details}

Write a short, friendly 1-2 sentence description that:
- Sounds natural and welcoming
- Mentions key details (route, time if available)
- Is suitable for university students in Lahore

Respond ONLY with this exact JSON format:
{"description": "Your friendly description here"}`;

    const text = await callAI(prompt, systemPrompt);
    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    res.json(parsed);

  } catch (err) {
    console.error('AI Description error:', err.message || err);
    res.status(500).json({ message: err.message || 'AI description failed. Please write your own notes.' });
  }
};

module.exports = { getFareEstimate, getRideDescription };