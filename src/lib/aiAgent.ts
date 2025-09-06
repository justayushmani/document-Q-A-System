import axios from 'axios';

export async function askAI(question: string, context?: string): Promise<string> {
  // Replace with your AI API endpoint and key
  const apiKey = process.env.VITE_OPENAI_API_KEY;
  const endpoint = 'https://api.openai.com/v1/chat/completions';

  interface OpenAIResponse {
    choices: { message: { content: string } }[];
  }

  const response = await axios.post<OpenAIResponse>(endpoint, {
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: context || 'You are a helpful assistant.' },
      { role: 'user', content: question }
    ]
  }, {
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }
  });

  return response.data.choices[0].message.content;
}
