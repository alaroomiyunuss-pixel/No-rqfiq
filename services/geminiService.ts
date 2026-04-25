import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';

// Initialize the client
// Note: In a real production app, you might proxy this through a backend to hide the key, 
// but for this client-side demo, we use the env var directly as per instructions.
let ai: GoogleGenAI | null = null;

try {
  if (apiKey) {
    ai = new GoogleGenAI({ apiKey });
  }
} catch (error) {
  console.error("Failed to initialize Gemini client", error);
}

export const getGeminiTravelAdvice = async (query: string): Promise<string> => {
  if (!ai) {
    return "عذراً، خدمة المساعد الذكي غير متوفرة حالياً (مفتاح API مفقود).";
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: query,
      config: {
        systemInstruction: `أنت مساعد ذكي في تطبيق "رفيق" للسفر البري بين السعودية واليمن.
        دورك هو مساعدة المسافرين والسائقين بمعلومات عن:
        1. حالة الطرق والمنافذ الحدودية (منفذ الوديعة).
        2. إجراءات السلامة والأوراق المطلوبة للسفر.
        3. تقدير المسافات والأوقات.
        4. نصائح عامة للسفر البري في المنطقة.
        
        تحدث باللغة العربية بلهجة ودودة ومهنية. اجعل إجاباتك مختصرة ومفيدة.`,
        thinkingConfig: { thinkingBudget: 0 } // Disable thinking for faster response
      },
    });

    return response.text || "لم أتمكن من الحصول على إجابة، يرجى المحاولة لاحقاً.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "حدث خطأ أثناء الاتصال بالمساعد الذكي.";
  }
};