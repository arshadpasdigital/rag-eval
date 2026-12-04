import { Router } from "express";
import asyncHandler from "@/shared/middlewares/asyncHandler";
import dependencies from "@/services/rag/dependencies/rag.dependencies";

const router = Router();

const { controller } = dependencies;
const ragController = controller.ragController;

router.post("/query", asyncHandler((req, res, next) => ragController.query(req, res, next)));
router.post("/query/stream", asyncHandler((req, res, next) => ragController.streamQuery(req, res, next)));
router.post("/ingest", asyncHandler((req, res, next) => ragController.ingest(req, res, next)));

export default router;
