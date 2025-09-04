import { NextFunction, Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH, CONSTANT } from "../utils/constant";
import { _statuscode } from "../utils/helper";
import passport from "passport";
import { Strategy as GitHubStrategy } from "passport-github2";
import axios from "axios";
import models from "../models/index";
import collection from "models/collection";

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
      callbackURL: "http://192.168.2.131:5001/api/v1/cicd/github/callback",
    },
    (accessToken: string, refreshToken: string, profile: any, done) => {
      console.log("🚀 ~ profile:", profile)
      console.log("🚀 ~ accessToken:", accessToken)
      // 🔹 Here you get the GitHub access token
      return done(null, { profile, accessToken });
    }
  )
);


export const githubLogin = (req: Request, res: Response, next: NextFunction) => {
  passport.authenticate("github", { scope: ["repo", "user"] })(req, res, next);
};

export const githubCallback = async (req: Request, res: Response) => {
  try {
    const code = req.query.code as string;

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

      // Redirect back to React with token
      return res.redirect(
        `http://192.168.2.131:5173/tms-one/MjY=/runner?token=${access_token}`
      );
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
    const token = req.body.token as string;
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

    const response = await axios.get("https://api.github.com/user/repos", {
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
      `https://api.github.com/repos/${owner}/${repo}/branches`,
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
    console.log("🚀 ~ githubCreateBranch ~ req.body:", req.body)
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
    console.log(req.params, "req.params===>");
    const { owner, repo } = req.params;

    // Get latest commit SHA from base branch
    const branchResponse = await axios.get(
      `https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${baseBranch}`,
      {
        headers: { Authorization: `token ${user.githubToken}` },
      }
    );

    const sha = branchResponse.data.object.sha;

    // Create new branch
    const createResponse = await axios.post(
      `https://api.github.com/repos/${owner}/${repo}/git/refs`,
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
    console.error("Create branch error:", error.response?.data || error.message);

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
    const token = req.body.token as string;

    if (!token) {
      return res.status(400).json({ error: "Token is required" });
    }

    const response = await axios.get("https://api.github.com/user", {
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

// const createInitialStructure = (repoPath: string, jsonFile: string, environment: string) => {
//   const folders = [
//     "cicd/.github/workflows",
//     "cicd/postman/collections",
//     "cicd/.postman/api",
//     "cicd/.postman/api_random_name",
//   ];

//   folders.forEach((folder) => {
//     const folderPath = path.join(repoPath, folder);
//     if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath, { recursive: true });
//   });

//   // Create empty files
//   console.log(JSON.parse(jsonFile), "jsonFile===>");

//   const files = [
//     ["cicd/.github/workflows/blank.yml", ""],
//     ["cicd/postman/collections/api_collection.json", jsonFile || "{}"],
//     ["cicd/.postman/api/environment.json", environment || "{}"],
//   ];

//   files.forEach(([filePath, content]) => {
//     const fullPath = path.join(repoPath, filePath);
//     if (!fs.existsSync(fullPath)) fs.writeFileSync(fullPath, content, "utf8");
//   });
// };

// const commitAndPushInitialStructure = async (branch: string, commitMsg: string, jsonFile: string, envirement: string) => {
//   const repoPath = path.resolve(__dirname, "../"); // adjust to repo root
//   createInitialStructure(repoPath, jsonFile, envirement);

//   try {
//     await git.cwd(repoPath);
//     await git.add(".");
//     await git.commit(commitMsg || "Initial structure setup");
//     await git.push("origin", branch);
//     console.log("Initial structure committed and pushed!");
//   } catch (err) {
//     console.error("Git error:", err);
//   }
// };



// 1. Get the latest commit SHA on branch
// async function getBaseCommit(owner, repo, branch, token) {
//   try {
//     const res = await axios.get(
//       `https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${branch}`,
//       {
//         headers: {
//           Authorization: `Bearer ${token}`,
//           Accept: "application/vnd.github.v3+json",
//         },
//       }
//     );
//     console.log("Base Commit Response:", res.data);
//     return res.data.object.sha; // Commit SHA
//   } catch (error: any) {
//     console.error("Error in getBaseCommit:", error.response?.data || error.message);
//     throw error;
//   }
// }

// // 2. Create blob for each file
// async function createBlob(content: string, OWNER, REPO, headers) {
//   const res = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/git/blobs`, {
//     method: "POST",
//     headers,
//     body: JSON.stringify({
//       content,
//       encoding: "utf-8"
//     })
//   });
//   const data = await res.json();
//   return data.sha;
// }

// // 3. Walk local folder and build tree
// async function createTree(baseTreeSha, tree, owner, repo, token) {
//   try {
//     const res = await axios.post(
//       `https://api.github.com/repos/${owner}/${repo}/git/trees`,
//       {
//         base_tree: baseTreeSha,
//         tree: tree, // Use the tree array directly
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${token}`,
//           Accept: "application/vnd.github.v3+json",
//         },
//       }
//     );
//     console.log("Create Tree Response:", res.data);
//     return res.data.sha;
//   } catch (error: any) {
//     console.error("Error in createTree:", error.response?.data || error.message);
//     throw error;
//   }
// }

// // 4. Create a commit

async function createBlob(owner, repo, token, content) {
  const res = await axios.post(
    `https://api.github.com/repos/${owner}/${repo}/git/blobs`,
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
    `https://api.github.com/repos/${owner}/${repo}/git/trees`,
    {
      base_tree: baseTreeSha,
      tree: files.map((f) => ({
        path: f.path,
        mode: "100644",
        type: "blob",
        content: content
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
    `https://api.github.com/repos/${owner}/${repo}/git/commits`,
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
    `https://api.github.com/repos/${owner}/${repo}/git/refs/heads/${branch}`,
    { sha: commitSha, force: true },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    }
  );
}

async function pushFiles(jsonFile, owner, repo, branch, token) {

  // 1. Get branch ref
  const refRes = await axios.get(
    `https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${branch}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const parentSha = refRes.data.object.sha;

  // 2. Get commit to retrieve base tree
  const commitRes = await axios.get(
    `https://api.github.com/repos/${owner}/${repo}/git/commits/${parentSha}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const baseTreeSha = commitRes.data.tree.sha;

  // 3. Create blobs for files
  const appBlob = await createBlob(owner, repo, token, JSON.stringify(jsonFile, null, 2));
  // 4. Create new tree
  const treeSha = await createTree(owner, repo, token, baseTreeSha, [
    { path: "application.json", sha: appBlob },
  ], jsonFile);

  // 5. Create commit
  const newCommitSha = await createCommit("Initial commit", parentSha, treeSha, owner, repo, token);

  // 6. Update ref
  await updateRef(owner, repo, branch, newCommitSha, token);

  console.log("✅ Files pushed with commit:", newCommitSha);
}
export async function commitAndPush(req: Request, res: Response) {
  try {
    const { jsonFile, owner, repo, branch, token, collectionId } = req.body;
    const [affectedRows, [updatedCollection]] = await models.Collections.update(
      { githubRepo: repo, githubSourceBranch: branch, githubBranch: branch },
      {
        where: {
          id: +collectionId,
          deletedAt: null,
        },
        returning: true,
      }
    );
    await pushFiles(jsonFile, owner, repo, branch, token).catch(console.error);

    return handleSuccess(
      res,
      "Repository list fetched successfully",
      {},
      {},
      _statuscode.SUCCESS,
      "Repo List"
    );
  } catch (error: any) {
    console.error("Error in createCommit:", error.response?.data || error.message);
    throw error;
  }
}

// // 5. Update branch reference
// async function updateRef(commitSha: string, OWNER, REPO, BRANCH, TOKEN) {
//   console.log("🚀 ~ updateRef ~ commitSha, OWNER, REPO, BRANCH, TOKEN:");

//   await axios.patch(
//     `https://api.github.com/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`,
//     {
//       sha: commitSha,
//       force: true,
//     },
//     {
//       headers: {
//         Authorization: `Bearer ${TOKEN}`,
//         Accept: "application/vnd.github.v3+json",
//       },
//     }
//   );

// }

// async function pushFullStructure(tree, message, owner, repo, token, branch) {
//   try {
//     // Step 1: Get the base commit SHA
//     const parentSha = await getBaseCommit(owner, repo, branch, token);

//     // Step 2: Get the base tree SHA from the parent commit
//     const baseTreeRes = await axios.get(
//       `https://api.github.com/repos/${owner}/${repo}/git/commits/${parentSha}`,
//       {
//         headers: {
//           Authorization: `Bearer ${token}`,
//           Accept: "application/vnd.github.v3+json",
//         },
//       }
//     );
//     const baseTreeSha = baseTreeRes.data.tree.sha;
//     console.log("Base Tree SHA:", baseTreeSha);

//     // Step 3: Create a new tree
//     const newTreeSha = await createTree(baseTreeSha, tree, owner, repo, token);

//     // Step 4: Create a new commit
//     const newCommitSha = await createCommit(message, parentSha, newTreeSha, owner, repo, token);

//     // Step 5: Update the branch to point to the new commit
//     await axios.patch(
//       `https://api.github.com/repos/${owner}/${repo}/git/refs/heads/${branch}`,
//       {
//         sha: newCommitSha,
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${token}`,
//           Accept: "application/vnd.github.v3+json",
//         },
//       }
//     );

//     console.log(`Successfully pushed commit ${newCommitSha} to branch ${branch}`);
//     return newCommitSha;
//   } catch (error: any) {
//     console.error("Error in pushFullStructure:", error.response?.data || error.message);
//     throw error;
//   }
// }





