import { RagController } from "@/services/rag/controllers/rag.controller";
import { Generator } from "@/services/rag/lib/generator";
import { Reranker } from "@/services/rag/lib/reranker";
import { RagRepository } from "@/services/rag/repositories/rag.repository";
import { RagService } from "@/services/rag/services/rag.service";

/**
 * Dependency Injection Container for the RAG module.
 */
class Container {
    static init() {
        const repositories = {
            ragRepository: new RagRepository(),
        };

        const services = {
            ragService: new RagService(
                repositories.ragRepository,
                new Reranker(),
                new Generator(),
            ),
        };

        const controller = {
            ragController: new RagController(services.ragService),
        };

        return {
            repositories,
            services,
            controller,
        };
    }
}

const initialized = Container.init();
const { ragController } = initialized.controller;

export { Container };
export { ragController };
export default initialized;
