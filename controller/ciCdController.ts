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
import { ConfidentialClientApplication } from '@azure/msal-node';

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

const cca = new ConfidentialClientApplication({
  auth: {
    clientId: process.env.AZURE_CLIENT_ID!,
    authority: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}`,
    clientSecret: process.env.AZURE_CLIENT_SECRET!,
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
    const decoded = JSON.parse(req.query.state as string);
    console.log("🚀 ~ azureCallback ~ decoded:", decoded)
    const { id } = jwt.verify(decoded.userId, process.env.JWT_SECRET as string);
    console.log("🚀 ~ azureCallback ~ user:", id)
    console.log("🚀 ~ req.query:", req.query)
    if (!code) return res.status(400).send('Authorization code missing');

    try {
      const tokenResponse: any = await cca.acquireTokenByCode({
        code,
        scopes: ['499b84ac-1321-427f-aa17-267ca6975798/.default'],
        redirectUri: 'http://localhost:5001/api/v1/cicd/azure/callback',
      });

      // accessToken: tokenResponse?.accessToken,
      //   expiresOn: tokenResponse?.expiresOn
      if (!tokenResponse?.accessToken) {
        return res.status(400).json({ error: "No access token received" });
      }
      await models.Users.update(
        { azureToken: tokenResponse?.accessToken },
        { where: { id: +id, deletedAt: null } }
      );
      // Redirect back to React with token
      return res.redirect(`${decoded.redirectUrl}?token=${tokenResponse?.accessToken}`);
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
        "Invalid or expired GitHub token",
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
        "GitHub token not found",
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
      "Repository list fetched successfully",
      response.data,
      {},
      _statuscode.SUCCESS,
      "Repo List"
    );
  } catch (error: any) {
    console.error("Repo list error:", error.response?.data || error.message);

    return handleError(
      res,
      "Failed to fetch repositories",
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Repo List"
    );
  }
};

export const azureRepoList = async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const accessToken = authHeader.split(' ')[1];

    try {
      const response = await axios.get(
        `https://dev.azure.com/${process.env.AZURE_DEVOPS_ORG}/_apis/git/repositories?api-version=7.0`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      res.json(response.data.value);
    } catch (error: any) {
      console.error(error.response ? error.response.data : error.message);
      res.status(error.response ? error.response.status : 500).json({ error: 'Error fetching Azure DevOps repos' });
    }

  } catch (error: any) {
    console.error("Repo list error:", error.response?.data || error.message);

    return handleError(
      res,
      "Failed to fetch repositories",
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Repo List"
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
        "GitHub token not found",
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
      "Branch list fetched successfully",
      response.data,
      {},
      _statuscode.SUCCESS,
      "Branch List"
    );
  } catch (error: any) {
    console.error("Branch list error:", error.response?.data || error.message);

    return handleError(
      res,
      "Failed to fetch branches",
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Branch List"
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
        "GitHub token not found",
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
      "Failed to create branch",
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Branch"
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
        "Invalid or expired GitHub token",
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
      "GitHub token is valid",
      { user: response.data },
      {},
      _statuscode.SUCCESS,
      "Check Token"
    );
  } catch (error: any) {
    return handleError(
      res,
      "Invalid or expired GitHub token",
      req.body,
      { details: error.response?.data || error.message },
      _statuscode.UNAUTHORIZED,
      "Check Token"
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
export async function commitAndPush(req: Request, res: Response) {
  try {
    const {
      jsonFile,
      owner,
      repo,
      branch,
      token,
      collectionId,
      message,
      projectId,
      connectionType,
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
      });
    } else {
      await models.ApiRunnerConnection.update(
        {
          githubRepo: repo,
          githubSourceBranch: branch,
          githubBranch: branch,
          connectionType,
        },
        {
          where: { id: checkExits.id, deletedAt: null },
        }
      );
    }
    await pushFiles(jsonFile, owner, repo, branch, token, message).catch(
      console.error
    );

    return handleSuccess(
      res,
      "Repository list fetched successfully",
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
      "Collection disconnected successfully",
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
      const { owner, repo, branch, workflow_id } = req.body;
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
    } catch (err: any) {
      console.error(
        "❌ Error triggering workflow:",
        err.response?.data || err.message
      );
    }

    return handleSuccess(
      res,
      "Repository list fetched successfully",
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
