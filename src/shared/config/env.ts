import "dotenv/config";
import { z } from "zod";

/**
 * Keep every environment variable used by the application in this schema.
 * Variables without a default are required and will fail fast at startup.
 */
const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "test", "production"])
        .default("development"),
    PORT: z.coerce
        .number()
        .int("PORT must be a whole number")
        .min(1, "PORT must be between 1 and 65535")
        .max(65535, "PORT must be between 1 and 65535"),
    MONGODB_URI: z.string().trim().min(1, "MONGODB_URI is required"),
    INNGEST_DEV: z.coerce.number().int().default(1),
    CMD_API_KEY: z.string().trim().min(1, "CMD_API_KEY is required"),
    CMD_BASE_URL: z
        .string()
        .trim()
        .url("CMD_BASE_URL must be a valid URL")
        .default("https://api.commandcode.ai/provider/v1"),
    CMD_CHAT_MODEL: z.string().trim().default("deepseek/deepseek-v4-flash"),
    EMBEDDING_MODEL: z.string().trim().default("Xenova/all-MiniLM-L6-v2"),
    QDRANT_URL: z.string().trim().url("QDRANT_URL must be a valid URL"),
    RAG_COLLECTION: z.string().trim().default("llm_evals_transcripts"),
    RAG_DATA_DIR: z.string().trim().default("data/rag"),
    RAG_FETCH_K: z.coerce.number().int().positive().default(10),
    RAG_TOP_K: z.coerce.number().int().positive().default(5),
    RAG_CHUNK_SIZE: z.coerce.number().int().positive().default(1000),
    RAG_CHUNK_OVERLAP: z.coerce.number().int().nonnegative().default(150),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error("\n❌ Invalid environment variables:\n");

    for (const issue of parsedEnv.error.issues) {
        const variable = issue.path.join(".") || "environment";
        const message = process.env[variable] === undefined
            ? "is required"
            : issue.message;

        console.error(`  ${variable}: ${message}`);
    }

    console.error(
        "\nAdd the missing values to your environment (or your .env file) and try again.\n",
    );
    process.exit(1);
}

export const env = parsedEnv.data;

export type Env = typeof env;
