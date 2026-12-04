import { ChatOpenAI } from "@langchain/openai";
import { env } from "@/shared/config/env";

export const llm = new ChatOpenAI({
    apiKey: env.CMD_API_KEY,
    model: env.CMD_CHAT_MODEL,
    temperature: 0,
    configuration: {
        baseURL: env.CMD_BASE_URL,
    },
});
