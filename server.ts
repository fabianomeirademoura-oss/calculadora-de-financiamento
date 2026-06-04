import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const PORT = 3000;

// Lazy initialized Gemini client helper
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined in environment variables");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // API: Health probe
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // API: Chatbot endpoint with simulation context
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, activeSimulation, history } = req.body;

      if (!messages || !Array.isArray(messages)) {
        res.status(400).json({ error: "Campo 'messages' é obrigatório e deve ser um array." });
        return;
      }

      const ai = getGeminiClient();

      // Build context strings
      let activeSimContext = "Nenhuma simulação ativa no momento.";
      if (activeSimulation) {
        const {
          clientName, assetValue, downPayment, financedAmount, interestRate, interestRateType, term, priceResult, sacResult
        } = activeSimulation;
        activeSimContext = `
SIMULAÇÃO ATIVA:
- Cliente: ${clientName}
- Valor do Bem: R$ ${assetValue.toFixed(2)}
- Entrada dada: R$ ${downPayment.toFixed(2)}
- Valor Financiado: R$ ${financedAmount.toFixed(2)}
- Taxa de Juros: ${interestRate}% (${interestRateType === 'annual' ? 'Anual' : 'Mensal'})
- Prazo: ${term} meses

RESULTADOS TABELA PRICE (Parcela Fixa):
- Prestação Única Mensal: R$ ${priceResult.firstPayment.toFixed(2)}
- Juros Totais: R$ ${priceResult.totalInterest.toFixed(2)}
- Custo Total de Saída (Total Pago): R$ ${priceResult.totalPaid.toFixed(2)}

RESULTADOS TABELA SAC (Parcela Decrescente):
- Primeira Prestação (Máxima): R$ ${sacResult.firstPayment.toFixed(2)}
- Última Prestação (Mínima): R$ ${sacResult.lastPayment.toFixed(2)}
- Juros Totais: R$ ${sacResult.totalInterest.toFixed(2)}
- Custo Total de Saída (Total Pago): R$ ${sacResult.totalPaid.toFixed(2)}
- Economia do SAC sobre a Price (em Juros): R$ ${(priceResult.totalInterest - sacResult.totalInterest).toFixed(2)}
`;
      }

      let historyContext = "Nenhuma outra simulação no histórico.";
      if (history && Array.isArray(history) && history.length > 0) {
        historyContext = history.slice(0, 5).map((sim: any, i: number) => {
          return `[Simulação #${i + 1}] Cliente: ${sim.clientName}, Valor: R$ ${sim.assetValue}, Entrada: R$ ${sim.downPayment}, Prazo: ${sim.term} meses. PRICE: R$ ${sim.priceResult.firstPayment}. SAC: R$ ${sim.sacResult.firstPayment} -> R$ ${sim.sacResult.lastPayment}`;
        }).join("\n");
      }

      const systemInstruction = `Você é o "Consultor de Financiamentos AI", especialista no mercado imobiliário e veicular brasileiro, especializado em analisar Tabelas Price (parcelas fixas) e SAC (amortização constante).
Seu objetivo é ajudar corretores, vendedores ou clientes finais a tirarem dúvidas comerciais e matemáticas sobre as simulações, dar orientações de vendas e responder comandos práticos.

DADOS DE CONTEXTO ATUAL DO SISTEMA:
======================================
${activeSimContext}

HISTÓRICO RECENTE:
======================================
${historyContext}

ORIENTAÇÕES DE MATEMÁTICA FINANCEIRA (Para novos cenários solicitados no chat):
-------------------------------------------------------------------------
Se o usuário der comandos como por exemplo: "Qual a menor parcela se eu tiver só 10% de entrada?", use o Valor do Bem da simulação atual (digamos que seja R$ V) e aplique juros mensais equivalentes atuais (suponha i) e o prazo atual (n) para calcular as estimativas:
1. Nova Entrada = 10% de R$ V = 0.10 * V
2. Novo Financiamento = 90% de R$ V = 0.90 * V
3. Amortização Mensal no SAC = Novo Financiamento / n
4. Primeira Parcela SAC = Amortização Mensal + (Novo Financiamento * i/100)
5. Última Parcela SAC = Amortização Mensal * (1 + i/100) -> QUE SERÁ A MENOR PARCELA DISPONÍVEL!
6. Parcela Fixa Price = Novo Financiamento * ( (i/100 * (1 + i/100)^n) / ((1 + i/100)^n - 1) )

Explique de forma objetiva, didática e use formatação de moeda brasileira (R$).
Importante: O usuário também pode pedir explicações sobre "Por que a Price é fixa?" ou "Como apresentar o SAC ao cliente?". Dê respostas ricas e persuasivas em português.`;

      const chatInput = {
        model: "gemini-3.5-flash",
        contents: messages.map(m => ({
          role: m.role,
          parts: [{ text: m.parts[0].text }]
        })),
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      };

      const response = await ai.models.generateContent(chatInput);
      const aiText = response.text || "Desculpe, tive dificuldades para formular uma resposta.";

      res.json({ reply: aiText });
    } catch (error) {
      console.error("Erro na rota de Chatbot:", error);
      res.status(500).json({ error: error instanceof Error ? error.message : "Erro desconhecido na IA" });
    }
  });

  // Configure Vite middleware or Static Server based on Node environment
  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running in ${isProduction ? 'production' : 'development'} on port ${PORT}`);
  });
}

startServer();
