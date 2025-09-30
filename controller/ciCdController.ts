import { NextFunction, Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH, CONSTANT, GITHUBAPIURL } from "../utils/constant";
import { _statuscode } from "../utils/helper";
import passport from "passport";
import { Strategy as GitHubStrategy } from "passport-github2";
import axios from "axios";
import models from "../models/index";
import collection from "models/collection";
import jwt from "jsonwebtoken";
import { ConfidentialClientApplication } from "@azure/msal-node";

passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((obj: any, done) => {
  done(null, obj);
});

passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      callbackURL: `${process.env.URL}/api/v1/cicd/github/callback`,
    },
    (accessToken: string, refreshToken: string, profile: any, done) => {
      // 🔹 Here you get the GitHub access token
      return done(null, { profile, accessToken });
    }
  )
);

// Azure Configuration
const AZURE_CONFIG = {
  clientId: process.env.AZURE_CLIENT_ID!,
  tenantId: process.env.AZURE_TENANT_ID!,
  clientSecret: process.env.AZURE_CLIENT_SECRET!,
  authority: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}`,
  redirectUri: process.env.AZURE_REDIRECT_URI || `${process.env.URL}/api/v1/cicd/azure/callback`,
  scopes: process.env.AZURE_SCOPES?.split(',') || ["499b84ac-1321-427f-aa17-267ca6975798/.default"],
  devopsOrg: process.env.AZURE_DEVOPS_ORG!,
  apiVersion: process.env.AZURE_API_VERSION || "7.0",
  profileApiVersion: process.env.AZURE_PROFILE_API_VERSION || "7.1"
};

const cca = new ConfidentialClientApplication({
  auth: {
    clientId: AZURE_CONFIG.clientId,
    authority: AZURE_CONFIG.authority,
    clientSecret: AZURE_CONFIG.clientSecret,
  },
});

export const githubLogin = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { userId, redirectUrl } = req.query;
  const { id } = jwt.verify(userId, process.env.JWT_SECRET as string);
  const state = Buffer.from(JSON.stringify({ id, redirectUrl })).toString(
    "base64"
  );
  passport.authenticate("github", { scope: ["repo", "user"], state })(
    req,
    res,
    next
  );
};

export const azureCallback = async (req: Request, res: Response) => {
  try {
    const code = req.query.code as string;
    const state = req.query.state as string;

    if (!code) {
      return res.status(400).json({ error: "Authorization code missing" });
    }

    if (!state) {
      return res.status(400).json({ error: "State parameter missing" });
    }

    const decoded = JSON.parse(state);
    const { id } = jwt.verify(decoded.userId, process.env.JWT_SECRET as string);

    console.log("🚀 ~ azureCallback ~ user:", id);

    try {
      const tokenResponse: any = await cca.acquireTokenByCode({
        code,
        scopes: AZURE_CONFIG.scopes,
        redirectUri: AZURE_CONFIG.redirectUri,
      });

      if (!tokenResponse?.accessToken) {
        return res.status(400).json({ error: "No access token received" });
      }

      await models.Users.update(
        { azureToken: tokenResponse.accessToken },
        { where: { id: +id, deletedAt: null } }
      );

      // Redirect back to React with token
      return res.redirect(
        `${decoded.redirectUrl}?token=${tokenResponse.accessToken}`
      );
    } catch (err: any) {
      console.error("Azure token acquisition error:", err);
      return handleError(
        res,
        AUTH.INTERNAL_SERVER_ERROR,
        req.body,
        { error: err.message },
        _statuscode.SERVER_ERROR,
        "Azure Callback"
      );
    }
  } catch (error: any) {
    console.error("Azure callback error:", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      { error: error.message },
      _statuscode.SERVER_ERROR,
      "Azure Callback"
    );
  }
};

export const githubCallback = async (req: Request, res: Response) => {
  try {
    const { code, state }: any = req.query;
    const decoded = JSON.parse(
      Buffer.from(state as string, "base64").toString()
    );
    if (!code) {
      return res.status(400).json({ error: "Code not provided" });
    }
    try {
      const response = await axios.post(
        `https://github.com/login/oauth/access_token`,
        {
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
        },
        {
          headers: { Accept: "application/json" },
        }
      );
      const { access_token } = response.data;

      if (!access_token) {
        return res.status(400).json({ error: "No access token received" });
      }
      await models.Users.update(
        { githubToken: access_token },
        { where: { id: +decoded.id, deletedAt: null } }
      );
      // Redirect back to React with token
      return res.redirect(`${decoded.redirectUrl}?token=${access_token}`);
    } catch (err: any) {
      return handleError(
        res,
        AUTH.INTERNAL_SERVER_ERROR,
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Create CI CD"
      );
    }
  } catch (error) {
    console.log("error ", error);

    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create CI CD"
    );
  }
};

export const githubTokenStore = async (req: Request, res: Response) => {
  try {
    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });
    if (!user?.githubToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_GITHUB_EXPIRED_OR_INVALID_TOKEN,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Check Token"
      );
    }
    const token = user?.githubToken as string;
    await models.Users.update(
      { githubToken: token },
      {
        where: {
          id: +req.user.id,
          deletedAt: null,
        },
      }
    );
    return handleSuccess(
      res,
      CONSTANT.USER.USERS_UPDATE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Update User"
    );
  } catch (error) {
    console.log("error ", error);

    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create CI CD"
    );
  }
};

export const githubRepoList = async (req: Request, res: Response) => {
  try {
    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });

    if (!user?.githubToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_GITHUB_TOKEN_NOT_FOUND,
        req.body,
        {},
        _statuscode.UNAUTHORIZED,
        "Repo List"
      );
    }

    const response = await axios.get(`${GITHUBAPIURL}/user/repos`, {
      headers: { Authorization: `token ${user.githubToken}` },
      params: { per_page: 100, sort: "updated" },
    });

    return handleSuccess(
      res,
      CONSTANT.CI_CD.CI_CD_REPOSITORY_LIST_FETCH_SUCCESS,
      response.data,
      {},
      _statuscode.SUCCESS,
      "Repo List"
    );
  } catch (error: any) {
    console.error("Repo list error:", error.response?.data || error.message);

    return handleError(
      res,
      CONSTANT.CI_CD.CI_CD_REPOSITORY_LIST_FETCH_FAIL,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Repo List"
    );
  }
};

export const azureRepoList = async (req: Request, res: Response) => {
  try {
    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });

    if (!user?.azureToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_TOKEN_NOT_FOUND,
        req.body,
        {},
        _statuscode.UNAUTHORIZED,
        "Azure Repo List"
      );
    }

    const accessToken = user.azureToken;
    const apiUrl = `https://dev.azure.com/${AZURE_CONFIG.devopsOrg}/_apis/git/repositories?api-version=${AZURE_CONFIG.apiVersion}`;

    try {
      const response = await axios.get(apiUrl, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      return handleSuccess(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_DEVOPS_REPOSITORY_FETCH_SUCCESS,
        response.data.value,
        {},
        _statuscode.SUCCESS,
        "Azure Repo List"
      );
    } catch (error: any) {
      console.error("Azure repo list API error:", error.response?.data || error.message);
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_DEVOPS_REPOSITORY_FETCH_FAIL,
        req.body,
        { details: error.response?.data || error.message },
        error.response?.status || _statuscode.SERVER_ERROR,
        "Azure Repo List"
      );
    }
  } catch (error: any) {
    console.error("Azure repo list error:", error);
    return handleError(
      res,
      CONSTANT.CI_CD.CI_CD_AZURE_DEVOPS_REPOSITORY_FETCH_FAIL,
      req.body,
      { error: error.message },
      _statuscode.SERVER_ERROR,
      "Azure Repo List"
    );
  }
};

export const githubBranchList = async (req: Request, res: Response) => {
  try {
    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });

    if (!user?.githubToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_GITHUB_TOKEN_NOT_FOUND,
        req.body,
        {},
        _statuscode.UNAUTHORIZED,
        "Branch List"
      );
    }

    const { owner, repo } = req.params;

    const response = await axios.get(
      `${GITHUBAPIURL}/repos/${owner}/${repo}/branches`,
      {
        headers: { Authorization: `token ${user.githubToken}` },
      }
    );

    return handleSuccess(
      res,
      CONSTANT.CI_CD.CI_CD_GITHUB_BRANCH_LIST_FETCH_SUCCESS,
      response.data,
      {},
      _statuscode.SUCCESS,
      "Branch List"
    );
  } catch (error: any) {
    console.error("Branch list error:", error.response?.data || error.message);

    return handleError(
      res,
      CONSTANT.CI_CD.CI_CD_GITHUB_BRANCH_LIST_FETCH_FAIL,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Branch List"
    );
  }
};

export const azureBranchList = async (req: Request, res: Response) => {
  try {
    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });

    if (!user?.azureToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_TOKEN_NOT_FOUND,
        req.body,
        {},
        _statuscode.UNAUTHORIZED,
        "Azure Branch List"
      );
    }

    const accessToken = user.azureToken;
    const { azureProjectId, azureRepoId } = req.params;

    if (!azureProjectId || !azureRepoId) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_PROJECT_ID_AND_REPOSITORY_ID_REQUIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Azure Branch List"
      );
    }

    const apiUrl = `https://dev.azure.com/${AZURE_CONFIG.devopsOrg}/${azureProjectId}/_apis/git/repositories/${azureRepoId}/refs?filter=heads/&api-version=${AZURE_CONFIG.apiVersion}`;

    const response = await axios.get(apiUrl, {
      headers: {
        Authorization: `Basic ${Buffer.from(":" + accessToken).toString("base64")}`,
        Accept: "application/json",
      },
    });

    return handleSuccess(
      res,
      CONSTANT.CI_CD.CI_CD_AZURE_BRANCH_LIST_FETCH_SUCCESS,
      response.data.value,
      {},
      _statuscode.SUCCESS,
      "Azure Branch List"
    );
  } catch (error: any) {
    console.error("Azure branch list error:", error.response?.data || error.message);

    return handleError(
      res,
      CONSTANT.CI_CD.CI_CD_AZURE_BRANCH_LIST_FETCH_FAIL,
      req.body,
      { details: error.response?.data || error.message },
      error.response?.status || _statuscode.SERVER_ERROR,
      "Azure Branch List"
    );
  }
};

export const githubCreateBranch = async (req: Request, res: Response) => {
  try {
    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });
    const { collectionId, name, newBranch, baseBranch } = req.body;
    console.log("🚀 ~ githubCreateBranch ~ req.body:", req.body);
    if (!user?.githubToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_GITHUB_TOKEN_NOT_FOUND,
        req.body,
        {},
        _statuscode.UNAUTHORIZED,
        "Create Branch"
      );
    }
    const { owner, repo } = req.params;

    // Get latest commit SHA from base branch
    const branchResponse = await axios.get(
      `${GITHUBAPIURL}/repos/${owner}/${repo}/git/ref/heads/${baseBranch}`,
      {
        headers: { Authorization: `token ${user.githubToken}` },
      }
    );

    const sha = branchResponse.data.object.sha;

    // Create new branch
    const createResponse = await axios.post(
      `${GITHUBAPIURL}/repos/${owner}/${repo}/git/refs`,
      {
        ref: `refs/heads/${newBranch}`,
        sha,
      },
      {
        headers: { Authorization: `token ${user.githubToken}` },
      }
    );

    return handleSuccess(
      res,
      `Branch '${newBranch}' created successfully from '${baseBranch}'`,
      createResponse.data,
      {},
      _statuscode.SUCCESS,
      "Create Branch"
    );
  } catch (error: any) {
    console.error(
      "Create branch error:",
      error.response?.data || error.message
    );

    return handleError(
      res,
      CONSTANT.CI_CD.CI_CD_GITHUB_CREATE_BRANCH_FAIL,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Branch"
    );
  }
};

// Azure: Create branch from base branch
export const azureCreateBranch = async (req: Request, res: Response) => {
  try {
    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });

    if (!user?.azureToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_TOKEN_NOT_FOUND,
        req.body,
        {},
        _statuscode.UNAUTHORIZED,
        "Azure Create Branch"
      );
    }

    const accessToken = user.azureToken;
    const { newBranch, baseBranch, azureProjectId, repo } = req.body;

    if (!azureProjectId || !repo) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_PROJECT_ID_AND_REPOSITORY_ID_REQUIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Azure Create Branch"
      );
    }

    if (!newBranch || !baseBranch) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_NEW_BRANCH_AND_BASE_BRANCH_REQUIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Azure Create Branch"
      );
    }

    // 1) Resolve the latest commit (objectId) of the base branch
    const refsUrl = `https://dev.azure.com/${AZURE_CONFIG.devopsOrg}/${azureProjectId}/_apis/git/repositories/${repo}/refs?filter=heads/${encodeURIComponent(
      baseBranch
    )}&api-version=${AZURE_CONFIG.apiVersion}`;

    const refsRes = await axios.get(refsUrl, {
      headers: {
        Authorization: `Basic ${Buffer.from(":" + accessToken).toString(
          "base64"
        )}`,
        Accept: "application/json",
      },
    });

    if (!refsRes.data?.value?.length) {
      return handleError(
        res,
        `Base branch '${baseBranch}' not found`,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Azure Create Branch"
      );
    }

    const baseCommitId = refsRes.data.value[0].objectId;

    const zeroSha = "0000000000000000000000000000000000000000";
    const createRefUrl = `https://dev.azure.com/${AZURE_CONFIG.devopsOrg}/${azureProjectId}/_apis/git/repositories/${repo}/refs?api-version=${AZURE_CONFIG.apiVersion}`;

    const createRes = await axios.post(
      createRefUrl,
      [
        {
          name: `refs/heads/${newBranch}`,
          oldObjectId: zeroSha,
          newObjectId: baseCommitId,
        },
      ],
      {
        headers: {
          Authorization: `Basic ${Buffer.from(":" + accessToken).toString(
            "base64"
          )}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      }
    );

    return handleSuccess(
      res,
      `Azure branch '${newBranch}' created successfully from '${baseBranch}'`,
      createRes.data,
      {},
      _statuscode.SUCCESS,
      "Azure Create Branch"
    );
  } catch (error: any) {
    console.error(
      "Azure create branch error:",
      error.response?.data || error.message
    );

    return handleError(
      res,
      CONSTANT.CI_CD.CI_CD_AZURE_BRANCH_CREATE_FAIL,
      req.body,
      { details: error.response?.data || error.message },
      error.response?.status || _statuscode.SERVER_ERROR,
      "Azure Create Branch"
    );
  }
};

export const githubCheckToken = async (req: Request, res: Response) => {
  try {
    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });
    if (!user?.githubToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_GITHUB_EXPIRED_OR_INVALID_TOKEN,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Check Token"
      );
    }
    const token = user?.githubToken as string;

    if (!token) {
      return res.status(400).json({ error: "Token is required" });
    }

    const response = await axios.get(`${GITHUBAPIURL}/user`, {
      headers: {
        Authorization: `token ${token}`,
        Accept: "application/vnd.github+json",
      },
    });

    return handleSuccess(
      res,
      CONSTANT.CI_CD.CI_CD_GITHUB_TOKEN_VALID,
      { user: response.data },
      {},
      _statuscode.SUCCESS,
      "Check Token"
    );
  } catch (error: any) {
    return handleError(
      res,
      CONSTANT.CI_CD.CI_CD_GITHUB_EXPIRED_OR_INVALID_TOKEN,
      req.body,
      { details: error.response?.data || error.message },
      _statuscode.SERVER_ERROR,
      "Check Token"
    );
  }
};

export const azureCheckToken = async (req: Request, res: Response) => {
  try {
    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });

    if (!user?.azureToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_TOKEN_INAVALID_OR_EXPIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Azure Check Token"
      );
    }

    const accessToken = user.azureToken;

    if (!accessToken) {
      return handleError(
        res,
        CONSTANT.CI_CD.CI_CD_AZURE_TOKEN_REQUIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Azure Check Token"
      );
    }

    const apiUrl = `https://app.vssps.visualstudio.com/_apis/profile/profiles/me?api-version=${AZURE_CONFIG.profileApiVersion}`;

    const response = await axios.get(apiUrl, {
      headers: {
        Authorization: `Basic ${Buffer.from(":" + accessToken).toString("base64")}`,
        Accept: "application/json",
      },
    });

    return handleSuccess(
      res,
      CONSTANT.CI_CD.CI_CD_AZURE_TOKEN_VALID,
      { user: response.data },
      {},
      _statuscode.SUCCESS,
      "Azure Check Token"
    );
  } catch (error: any) {
    console.error("Azure token check error:", error.response?.data || error.message);
    return handleError(
      res,
      CONSTANT.CI_CD.CI_CD_AZURE_TOKEN_INAVALID_OR_EXPIRED,
      req.body,
      { details: error.response?.data || error.message },
      _statuscode.SERVER_ERROR,
      "Azure Check Token"
    );
  }
};

async function createBlob(owner, repo, token, content) {
  const res = await axios.post(
    `${GITHUBAPIURL}/repos/${owner}/${repo}/git/blobs`,
    {
      content: content,
      encoding: "utf-8",
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    }
  );
  return res.data.sha;
}

async function createTree(owner, repo, token, baseTreeSha, files, content) {
  const res = await axios.post(
    `${GITHUBAPIURL}/repos/${owner}/${repo}/git/trees`,
    {
      base_tree: baseTreeSha,
      tree: files.map((f) => ({
        path: f.path,
        mode: "100644",
        type: "blob",
        content: content,
      })),
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    }
  );
  return res.data.sha;
}

async function createCommit(message, parentSha, treeSha, owner, repo, token) {
  const res = await axios.post(
    `${GITHUBAPIURL}/repos/${owner}/${repo}/git/commits`,
    {
      message,
      parents: [parentSha],
      tree: treeSha,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    }
  );
  return res.data.sha;
}

async function updateRef(owner, repo, branch, commitSha, token) {
  await axios.patch(
    `${GITHUBAPIURL}/repos/${owner}/${repo}/git/refs/heads/${branch}`,
    { sha: commitSha, force: true },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    }
  );
}

async function pushFiles(
  jsonFile,
  owner,
  repo,
  branch,
  token,
  message = "Initial commit"
) {
  // 1. Get branch ref
  const refRes = await axios.get(
    `${GITHUBAPIURL}/repos/${owner}/${repo}/git/ref/heads/${branch}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const parentSha = refRes.data.object.sha;

  // 2. Get commit to retrieve base tree
  const commitRes = await axios.get(
    `${GITHUBAPIURL}/repos/${owner}/${repo}/git/commits/${parentSha}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const baseTreeSha = commitRes.data.tree.sha;

  // 3. Create blobs for files
  const appBlob = await createBlob(
    owner,
    repo,
    token,
    JSON.stringify(jsonFile, null, 2)
  );
  // 4. Create new tree
  const treeSha = await createTree(
    owner,
    repo,
    token,
    baseTreeSha,
    [{ path: "application.json", sha: appBlob }],
    jsonFile
  );

  // 5. Create commit
  const newCommitSha = await createCommit(
    message,
    parentSha,
    treeSha,
    owner,
    repo,
    token
  );

  // 6. Update ref
  await updateRef(owner, repo, branch, newCommitSha, token);

  console.log("✅ Files pushed with commit:", newCommitSha);
}

async function pushFilesToAzure(
  project: string,
  repoId: string,
  branch: string,
  jsonFile: object,
  token: string,
  commitMessage = "Initial commit"
) {
  try {
    const organization = AZURE_CONFIG.devopsOrg;
    const apiVersion = AZURE_CONFIG.apiVersion;

    // Get latest commit ID for the branch
    const refsUrl = `https://dev.azure.com/${organization}/${project}/_apis/git/repositories/${repoId}/refs?filter=heads/${branch}&api-version=${apiVersion}`;

    const refRes = await axios.get(refsUrl, {
      headers: {
        Authorization: `Basic ${Buffer.from(":" + token).toString("base64")}`,
        Accept: "application/json",
      },
    });

    if (!refRes.data.value || !refRes.data.value.length) {
      throw new Error(`Branch '${branch}' not found`);
    }

    const latestCommitId = refRes.data.value[0].objectId;

    // Check if file exists
    let changeType = "add";
    try {
      const fileCheckUrl = `https://dev.azure.com/${organization}/${project}/_apis/git/repositories/${repoId}/items?scopePath=/application.json&versionDescriptor.version=${branch}&api-version=${apiVersion}`;

      await axios.get(fileCheckUrl, {
        headers: {
          Authorization: `Basic ${Buffer.from(":" + token).toString("base64")}`,
          Accept: "application/json",
        },
      });

      // File exists, so we need to use 'edit'
      changeType = "edit";
    } catch (err: any) {
      // If a 404 occurs, assume file doesn't exist, so use 'add'
      if (err.response?.status === 404) {
        changeType = "add";
      } else {
        throw err;
      }
    }

    const pushUrl = `https://dev.azure.com/${organization}/${project}/_apis/git/repositories/${repoId}/pushes?api-version=${apiVersion}`;

    const pushRes = await axios.post(pushUrl, {
      refUpdates: [
        {
          name: `refs/heads/${branch}`,
          oldObjectId: latestCommitId,
        },
      ],
      commits: [
        {
          comment: commitMessage,
          changes: [
            {
              changeType: changeType,
              item: { path: "/application.json" },
              newContent: {
                content:
                  typeof jsonFile === "string"
                    ? jsonFile
                    : JSON.stringify(jsonFile, null, 2),
                contentType: "rawtext",
              },
            },
          ],
        },
      ],
    }, {
      headers: {
        Authorization: `Basic ${Buffer.from(":" + token).toString("base64")}`,
        Accept: "application/json",
      },
    });

    console.log(
      "✅ File pushed to Azure successfully, commitId:",
      pushRes.data.commits[0].commitId
    );

    return pushRes.data;
  } catch (error: any) {
    console.error("Azure push file error:", error.response?.data || error.message);
    throw error;
  }
}

export async function commitAndPush(req: Request, res: Response) {
  try {
    let {
      jsonFile,
      owner,
      repo,
      branch,
      token,
      collectionId,
      message,
      projectId,
      connectionType,
      azureRepoName,
      azureProjectId,
    } = req.body;
    const userId = req.user.id;
    const checkExits = await models.ApiRunnerConnection.findOne({
      where: { collectionId: +collectionId, userId, deletedAt: null },
    });

    if (!checkExits) {
      await models.ApiRunnerConnection.create({
        userId,
        collectionId: collectionId,
        projectId: atob(projectId),
        githubRepo: repo,
        githubSourceBranch: branch,
        githubBranch: branch,
        connectionType,
        azureProjectId,
        azureRepoName,
      });
    } else {
      await models.ApiRunnerConnection.update(
        {
          githubRepo: repo,
          githubSourceBranch: branch,
          githubBranch: branch,
          connectionType,
          azureProjectId,
          azureRepoName,
        },
        {
          where: { id: checkExits.id, deletedAt: null },
        }
      );
    }

    const user = await models.Users.findByPk(req.user.id, {
      where: { deletedAt: null },
    });

    if (connectionType === "GITHUB") {
      token = user?.githubToken;
      await pushFiles(jsonFile, owner, repo, branch, token, message).catch(
        console.error
      );
    } else if (connectionType === "AZURE") {
      token = user?.azureToken;
      await pushFilesToAzure(azureProjectId, repo, branch, jsonFile, token, message);
    }

    return handleSuccess(
      res,
      CONSTANT.CI_CD.CI_CD_REPOSITORY_LIST_FETCH_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Repo List"
    );
  } catch (error: any) {
    console.error(
      "Error in createCommit:",
      error.response?.data || error.message
    );
    throw error;
  }
}

export const disconnectCollection = async (req: Request, res: Response) => {
  try {
    const { collectionId, connectionType } = req.body;

    await models.ApiRunnerConnection.update(
      { deletedAt: new Date() },
      {
        where: {
          collectionId: +collectionId,
          deletedAt: null,
          connectionType,
        },
      }
    );

    return handleSuccess(
      res,
      CONSTANT.CI_CD.CI_CD_COLLECTION_DISCONNECT_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Disconnect Collection"
    );
  } catch (error: any) {
    console.error(
      "Error in disconnectCollection:",
      error.response?.data || error.message
    );
    throw error;
  }
};

export async function triggerWorkflow(req: Request, res: Response) {
  try {
    try {
      const { owner, repo, branch, workflow_id, connectionType, projectId } = req.body;
      if (connectionType == "AZURE") {
        const token = req.user.azureToken; // Personal Access Token (PAT)

        if (!token) {
          return res.status(400).json({ error: "No Azure access token received" });
        }

        try {
          const url = `https://dev.azure.com/${process.env.AZURE_DEVOPS_ORG}/${projectId}/_apis/pipelines/${workflow_id}/runs?api-version=7.1-preview.1`;
          const response = await axios.post(
            url,
            {
              resources: {
                repositories: {
                  self: {
                    refName: `refs/heads/${branch}`, // 👈 branch
                  },
                },
              },
            },
            {
              headers: {
                Authorization: `Bearer ${token}`, // 👈 Use Bearer with OAuth token
                "Content-Type": "application/json",
              },
            }
          );

          return res.status(200).json({
            message: "✅ Azure pipeline triggered successfully",
            run: response.data,
          });
        } catch (err: any) {
          console.error("❌ Azure trigger error:", err.response?.data || err.message);
          return res.status(500).json({
            error: "Failed to trigger Azure pipeline",
            details: err.response?.data || err.message,
          });
        }
      } else {
        const token = req.user.githubToken;
        if (token) {
          const res = await axios.post(
            `${GITHUBAPIURL}/repos/${owner}/${repo}/actions/workflows/${workflow_id}/dispatches`,
            {
              ref: branch, // branch name to run workflow on
            },
            {
              headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/vnd.github+json",
              },
            }
          );
        } else {
          return res.status(400).json({ error: "No access token received" });
        }
      }
    } catch (err: any) {
      console.error(
        "❌ Error triggering workflow:",
        err.response?.data || err.message
      );
    }

    return handleSuccess(
      res,
      CONSTANT.CI_CD.CI_CD_REPOSITORY_LIST_FETCH_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Repo List"
    );
  } catch (error: any) {
    console.error(
      "Error in createCommit:",
      error.response?.data || error.message
    );
    throw error;
  }
}
