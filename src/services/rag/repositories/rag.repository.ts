import type { Document } from "@langchain/core/documents";
import { QdrantVectorStore } from "@langchain/qdrant";
import { embeddings } from "@/shared/config/embeddings";
import { env } from "@/shared/config/env";

export interface RagRepositoryContract {
    collectionExists(): Promise<boolean>;
    addChunks(chunks: Document[]): Promise<void>;
    similaritySearch(query: string, k: number): Promise<Document[]>;
    count(): Promise<number>;
    reset(): Promise<void>;
}

export class RagRepository implements RagRepositoryContract {
    private storePromise: Promise<QdrantVectorStore> | null = null;

    private getStore(): Promise<QdrantVectorStore> {
        this.storePromise ??= QdrantVectorStore.fromExistingCollection(
            embeddings,
            {
                url: env.QDRANT_URL,
                collectionName: env.RAG_COLLECTION,
            },
        );

        return this.storePromise;
    }

    async collectionExists(): Promise<boolean> {
        const store = await this.getStore();
        const { exists } = await store.client.collectionExists(
            env.RAG_COLLECTION,
        );
        return exists;
    }

    async addChunks(chunks: Document[]): Promise<void> {
        if (chunks.length === 0) {
            return;
        }

        // ensureCollection() inside addDocuments creates the collection on demand.
        const store = await this.getStore();
        await store.addDocuments(chunks);
    }

    async similaritySearch(query: string, k: number): Promise<Document[]> {
        const store = await this.getStore();
        return store.similaritySearch(query, k);
    }

    async count(): Promise<number> {
        const store = await this.getStore();
        const { count } = await store.client.count(env.RAG_COLLECTION, {
            exact: true,
        });
        return count;
    }

    async reset(): Promise<void> {
        const store = await this.getStore();
        const { exists } = await store.client.collectionExists(
            env.RAG_COLLECTION,
        );

        if (exists) {
            await store.client.deleteCollection(env.RAG_COLLECTION);
        }
    }
}
