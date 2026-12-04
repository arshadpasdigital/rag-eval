import { env } from "@/shared/config/env";
import AppError from "@/shared/utils/appError";
import type { RagRepositoryContract } from "@/services/rag/repositories/rag.repository";
import type { Generator } from "@/services/rag/lib/generator";
import type { Reranker } from "@/services/rag/lib/reranker";
import { loadTranscripts, splitChunks } from "@/services/rag/lib/loader";

export type RagAnswer = {
    query: string;
    context: string[];
    answer: string;
};

export type IngestResult = {
    skipped: boolean;
    documents: number;
    chunks: number;
};

export class RagService {
    constructor(
        private readonly ragRepository: RagRepositoryContract,
        private readonly reranker: Reranker,
        private readonly generator: Generator,
    ) {}

    async query(question: string): Promise<RagAnswer> {
        const context = await this.retrieve(question);
        const answer = await this.generator.generate(question, context);

        return { query: question, context, answer };
    }

    async *queryStream(question: string): AsyncGenerator<string> {
        const context = await this.retrieve(question);
        yield* this.generator.generateStream(question, context);
    }

    async ingest(force: boolean = false): Promise<IngestResult> {
        if (await this.ragRepository.collectionExists()) {
            if (!force) {
                return {
                    skipped: true,
                    documents: 0,
                    chunks: await this.ragRepository.count(),
                };
            }

            await this.ragRepository.reset();
        }

        const docs = await loadTranscripts(env.RAG_DATA_DIR);
        const chunks = await splitChunks(docs);
        await this.ragRepository.addChunks(chunks);

        return { skipped: false, documents: docs.length, chunks: chunks.length };
    }

    private async retrieve(question: string): Promise<string[]> {
        if (!(await this.ragRepository.collectionExists())) {
            throw new AppError(
                "RAG index not built. POST /api/v1/rag/ingest first",
                404,
            );
        }

        const candidates = await this.ragRepository.similaritySearch(
            question,
            env.RAG_FETCH_K,
        );
        const docs = await this.reranker.rerank(
            question,
            candidates,
            env.RAG_TOP_K,
        );

        return docs.map((doc) => doc.pageContent);
    }
}
