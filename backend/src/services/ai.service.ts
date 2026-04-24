import { GoogleGenAI } from '@google/genai';
import prisma from '../config/db';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Helper function to extract and anonymize historical store data
 */
const getStoreContext = async (storeId: number) => {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: { products: true }
  });

  if (!store) throw new Error('Store not found');

  const orders = await prisma.order.findMany({
    where: { storeId },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100 // Limit to recent 100 orders for context size
  });

  // Aggregate data to save tokens and strip PII
  const productSales: Record<string, number> = {};
  const hourlySales: Record<string, number> = {};
  
  orders.forEach(order => {
    // Track hour of day
    const hour = order.createdAt.getHours();
    const timeSlot = `${hour}:00 - ${hour + 1}:00`;
    hourlySales[timeSlot] = (hourlySales[timeSlot] || 0) + 1;

    // Track product sales
    order.items.forEach(item => {
      productSales[item.product.name] = (productSales[item.product.name] || 0) + item.quantity;
    });
  });

  return `
    Store Name: ${store.name}
    Description: ${store.description}
    Current Products: ${store.products.map(p => p.name).join(', ')}
    
    Recent Sales Data Summary:
    Product Sales Volume: ${JSON.stringify(productSales)}
    Sales by Hour of Day: ${JSON.stringify(hourlySales)}
  `;
};

/**
 * Analyzes store data and returns structured JSON insights
 */
export const getDemandInsights = async (storeId: number) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in the backend environment.');
  }

  const storeContext = await getStoreContext(storeId);

  const prompt = `
    You are an expert AI Supply Chain and Logistics Analyst.
    Analyze the following recent sales data for a storefront and provide actionable demand insights.
    
    STORE CONTEXT:
    ${storeContext}
    
    You must respond ONLY with a valid JSON object matching this exact structure:
    {
      "highDemandProducts": ["product1", "product2"],
      "peakTimeSlots": ["14:00 - 15:00", "18:00 - 19:00"],
      "regionTrends": "A short 1-sentence summary of overall sales velocity.",
      "suggestedInventory": [
        { "product": "Product Name", "suggestedStockAction": "Increase/Decrease/Maintain", "reasoning": "Short reason" }
      ]
    }
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.2, // Low temperature for consistent JSON
    }
  });

  const text = response.text;
  if (!text) throw new Error('AI returned an empty response');

  return JSON.parse(text);
};

/**
 * Free-form Q&A with the AI regarding the store's data
 */
export const askAI = async (storeId: number, question: string) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in the backend environment.');
  }

  const storeContext = await getStoreContext(storeId);

  const prompt = `
    You are a helpful AI Business Assistant for a local storefront owner.
    Use the following store context to accurately answer the owner's question. Be concise and professional.
    
    STORE CONTEXT:
    ${storeContext}
    
    OWNER QUESTION: ${question}
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      temperature: 0.7,
    }
  });

  return response.text;
};
