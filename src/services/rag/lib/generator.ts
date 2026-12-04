import { llm } from "@/shared/config/llm";
import { renderPrompt } from "@/services/rag/lib/prompt";

const toStringContent = (content: unknown): string => {
    if (typeof content === "string") {
        return content;
    }

    if (Array.isArray(content)) {
        return content
            .map((part) => {
                if (typeof part === "string") {
                    return part;
                }
                if (part && typeof part === "object" && "text" in part) {
                    return String((part as { text: unknown }).text);
                }
                return "";
            })
            .join("");
    }

    return String(content ?? "");
};

/**
 * Generate a grounded answer from the query and retrieved context chunks.
 */
export class Generator {
    async generate(query: string, context: string[]): Promise<string> {
        const contextText = context.join("\n\n");
        const response = await llm.invoke(renderPrompt(contextText, query));
        return toStringContent(response.content);
    }

    /**
     * Stream the grounded answer chunk-by-chunk as it is generated.
     */
    async *generateStream(
        query: string,
        context: string[],
    ): AsyncGenerator<string> {
        const contextText = context.join("\n\n");
        const stream = await llm.stream(renderPrompt(contextText, query));

        for await (const chunk of stream) {
            const text = toStringContent(chunk.content);
            if (text) {
                yield text;
            }
        }
    }
}
