import { Router } from "express";
import {
  commitAndPush,
  githubBranchList,
  githubCallback,
  githubCheckToken,
  githubCreateBranch,
  githubLogin,
  githubRepoList,
  githubTokenStore,
  disconnectCollection,
  triggerWorkflow,
  azureCallback,
  azureRepoList,
  azureBranchList,
  azureCheckToken,
  azureCreateBranch,
} from "../controller/ciCdController";
import { authenticate } from "./../middlewares/authMiddleware";

const router = Router();

router.get("/githubLogin", githubLogin);
router.get("/github/callback", githubCallback);
router.post("/github/saveToken", authenticate(), githubTokenStore);
router.get("/github/repos", authenticate(), githubRepoList);
router.get(
  "/github/repos/:owner/:repo/branches",
  authenticate(),
  githubBranchList
);
router.post(
  "/github/repos/:owner/:repo/branches",
  authenticate(),
  githubCreateBranch
);
router.post("/github/checkToken", authenticate(), githubCheckToken);
router.post("/github/commitAndPush", authenticate(), commitAndPush);
router.post(
  "/github/disconnectCollection",
  authenticate(),
  disconnectCollection
);

router.post("/github/triggerWorkflow", authenticate(), triggerWorkflow);

router.get("/azure/callback", azureCallback);
router.post("/azure/checkToken", authenticate(), azureCheckToken);
router.get("/azure/repos", authenticate(), azureRepoList);
router.get(
  "/azure/repos/:azureProjectId/:azureRepoId/branches",
  authenticate(),
  azureBranchList
);
router.post(
  "/azure/create-branch",
  authenticate(),
  azureCreateBranch
);

export default router;
