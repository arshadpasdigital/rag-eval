import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { env } from "@/shared/config/env";

const SESSION_PATTERN = /Session[ _]*(\d+)/;

/**
 * Parse a WebVTT transcript into flat text by dropping cue timings,
 * blank lines and the header, then joining the remaining lines with a space.
 */
const parseVtt = (raw: string): string => {
    const lines: string[] = [];

    for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed === "WEBVTT" || trimmed.includes("-->")) {
            continue;
        }
        lines.push(trimmed);
    }

    return lines.join(" ");
};

/** Load every `.vtt` transcript in the data directory as a source Document. */
export const loadTranscripts = async (dataDir: string): Promise<Document[]> => {
    const entries = await readdir(dataDir);
    const files = entries.filter((name) => name.endsWith(".vtt")).sort();

    const docs: Document[] = [];

    for (const file of files) {
        const filePath = path.join(dataDir, file);
        const raw = await readFile(filePath, "utf8");
        const session = file.match(SESSION_PATTERN)?.[1] ?? "unknown";

        docs.push(
            new Document({
                pageContent: parseVtt(raw),
                metadata: { session },
            }),
        );
    }

    return docs;
};

/** Split source Documents into overlapping chunks, preserving metadata. */
export const splitChunks = async (docs: Document[]): Promise<Document[]> => {
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: env.RAG_CHUNK_SIZE,
        chunkOverlap: env.RAG_CHUNK_OVERLAP,
    });

    return splitter.splitDocuments(docs);
};
