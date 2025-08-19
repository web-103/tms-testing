import axios from "axios";
import { CONSTANT } from "./constant";
import { decrypt } from "../config/decrypt";
import FormData from "form-data";



export const createJiraTicket = async (
    jiraConfig,
    defect
) => {
    const decryptedToken = decrypt(jiraConfig.jiraApiToken).data;
    const body = {
        project: {
            id: jiraConfig.jiraProjectId, // replace with your Jira project key
        },
        summary: defect.title,
        description: {
            type: "doc",
            version: 1,
            content: [
                {
                    type: "paragraph",
                    content: [
                        {
                            type: "text",
                            text: `${defect.description || "N/A"}`
                        }
                    ]
                }
            ]
        },
        issuetype: {
            name: "Task", // or Task, Story, etc.
        }
    };
    const authHeader = {
        headers: {
            Authorization:
                "Basic " +
                Buffer.from(`${jiraConfig.jiraEmail}:${decryptedToken}`).toString(
                    "base64"
                ),
            "Content-Type": "application/json",
        },
    };
    const response = await axios.post(
        `${jiraConfig.jiraBaseUrl}/rest/api/${CONSTANT.JIRA.JIRA_REST_API_VERSION}/issue`,
        { fields: body },
        authHeader
    );
    return response;
};

export const attachFileJiraTicket = async (
    jiraConfig,
    s3Url,
    issueKey
) => {
    const decryptedToken = decrypt(jiraConfig.jiraApiToken).data;
    const fileResponse: any = await axios.get(s3Url, { responseType: "arraybuffer" });
    const fileName = s3Url.split("/").pop() || "attachment.bin";
    // 2. Create form-data
    const form = new FormData();
    form.append("file", Buffer.from(fileResponse.data), {
        filename: fileName,
        contentType: fileResponse.headers["content-type"] || "application/octet-stream",
    });

    const authHeader = {
        headers: {
            Authorization:
                "Basic " +
                Buffer.from(`${jiraConfig.jiraEmail}:${decryptedToken}`).toString(
                    "base64"
                ),
            ...form.getHeaders(),          // ✅ sets multipart/form-data boundary correctly
            "X-Atlassian-Token": "no-check",
        },
    };
    // 3. Upload to Jira attachments
    const response = await axios.post(
        `${jiraConfig.jiraBaseUrl}/rest/api/${CONSTANT.JIRA.JIRA_REST_API_VERSION}/issue/${issueKey}/attachments`,
        form,
        authHeader
    );
    return response.data;
};