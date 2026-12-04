import asyncHandler from "@/shared/middlewares/asyncHandler";
import { ApiResponse } from "@/shared/utils/apiResponse";
import { RagService } from "@/services/rag/services/rag.service";
import {
    ingestSchema,
    querySchema,
} from "@/services/rag/validation/rag.validation";

export class RagController {
    constructor(private readonly ragService: RagService) {}

    readonly query = asyncHandler(async (req, res) => {
        const { question } = querySchema.parse(req.body);
        const result = await this.ragService.query(question);
        res.status(200).json(ApiResponse.success(result, 200, "rag answer"));
    });

    readonly ingest = asyncHandler(async (req, res) => {
        const { force } = ingestSchema.parse(req.body ?? {});
        const result = await this.ragService.ingest(force);
        res.status(200).json(ApiResponse.success(result, 200, "rag ingest"));
    });

    readonly streamQuery = asyncHandler(async (req, res, next) => {
        const { question } = querySchema.parse(req.body);

        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders();

        try {
            for await (const token of this.ragService.queryStream(question)) {
                res.write(`data: ${JSON.stringify({ token })}\n\n`);
            }

            res.write("data: [DONE]\n\n");
            res.end();
        } catch (error) {
            res.write(
                `data: ${JSON.stringify({ error: "stream failed" })}\n\n`,
            );
            res.end();
            next(error);
        }
    });
}
