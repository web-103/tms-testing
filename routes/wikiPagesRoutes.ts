import { Router } from "express";
import {
  createWikiPage,
  listAllWikiPages,
  getWikiPageById,
  updateWikiPage,
  deleteWikiPage,
} from "../controller/wikiPagesController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

router.post("/create-wiki", authenticate(), createWikiPage);

router.get("/", authenticate(), listAllWikiPages);

router.get("/:id", authenticate(), getWikiPageById);

router.put("/update-wiki/:id", authenticate(), updateWikiPage);

router.delete("/delete-wiki/:id", authenticate(), deleteWikiPage);

export default router;
