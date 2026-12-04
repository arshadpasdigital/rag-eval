import { Embeddings } from "@langchain/core/embeddings";
import {
    pipeline,
    type FeatureExtractionPipeline,
} from "@huggingface/transformers";
import { env } from "@/shared/config/env";

/**
 * Local sentence-transformer embeddings. The model is downloaded once and run
 * in-process (no server, no API key), then cached for the lifetime of the app.
 */
class HuggingFaceEmbeddings extends Embeddings {
    private extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

    constructor(private readonly model: string) {
        super({});
    }

    private getExtractor(): Promise<FeatureExtractionPipeline> {
        this.extractorPromise ??= pipeline("feature-extraction", this.model, {
            dtype: "fp32",
        });

        return this.extractorPromise;
    }

    private async embed(texts: string[]): Promise<number[][]> {
        const extractor = await this.getExtractor();
        const output = await extractor(texts, {
            pooling: "mean",
            normalize: true,
        });

        return output.tolist() as number[][];
    }

    async embedDocuments(texts: string[]): Promise<number[][]> {
        return this.embed(texts);
    }

    async embedQuery(text: string): Promise<number[]> {
        const [vector] = await this.embed([text]);
        return vector ?? [];
    }
}

export const embeddings = new HuggingFaceEmbeddings(env.EMBEDDING_MODEL);
