import {
    AutoModelForSequenceClassification,
    AutoTokenizer,
} from "@huggingface/transformers";
import type { Document } from "@langchain/core/documents";

const CROSS_ENCODER = "Xenova/ms-marco-MiniLM-L-6-v2";

/**
 * Cross-encoder reranker. Scores each (query, chunk) pair together and keeps
 * the best `topK`. The model is downloaded once on first use and cached.
 */
export class Reranker {
    private tokenizerPromise: ReturnType<
        typeof AutoTokenizer.from_pretrained
    > | null = null;

    private modelPromise: ReturnType<
        typeof AutoModelForSequenceClassification.from_pretrained
    > | null = null;

    private getTokenizer() {
        this.tokenizerPromise ??= AutoTokenizer.from_pretrained(CROSS_ENCODER);
        return this.tokenizerPromise;
    }

    private getModel() {
        this.modelPromise ??=
            AutoModelForSequenceClassification.from_pretrained(CROSS_ENCODER);
        return this.modelPromise;
    }

    private async score(query: string, passages: string[]): Promise<number[]> {
        const [tokenizer, model] = await Promise.all([
            this.getTokenizer(),
            this.getModel(),
        ]);

        const features = tokenizer(Array(passages.length).fill(query), {
            text_pair: passages,
            padding: true,
            truncation: true,
        });

        const output = await model(features);
        const rows = output.logits.tolist() as number[][];

        return rows.map((row) => row[0] ?? 0);
    }

    async rerank(
        query: string,
        docs: Document[],
        topK: number,
    ): Promise<Document[]> {
        if (docs.length === 0) {
            return [];
        }

        const scores = await this.score(
            query,
            docs.map((doc) => doc.pageContent),
        );

        return docs
            .map((doc, index) => ({ doc, score: scores[index] ?? 0 }))
            .sort((a, b) => b.score - a.score)
            .slice(0, topK)
            .map((ranked) => ranked.doc);
    }
}
