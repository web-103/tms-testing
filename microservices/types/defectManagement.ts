export interface CreateDefectRequest {
  title: string;
  description: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  status: "Open" | "In Progress" | "Resolved" | "Closed";
  priority: "Low" | "Medium" | "High";
  projectId: number;
  assignUser?: number;
  reportedBy?: number;
  defectIdentifier?: string;
  environment?: string;
  attachments?: string[];
  indexing?: number;
  testCaseId?: number;
}

export interface UpdateDefectRequest {
  title?: string;
  description?: string;
  severity?: "Low" | "Medium" | "High" | "Critical";
  status?: "New" | "In Progress" | "Resolved" | "Closed" | "Fixed" | "Rejected";
  priority?: "Low" | "Medium" | "High";
  assignUser?: number;
  reportedBy?: number;
  defectIdentifier?: string;
  environment?: string;
  existingUrls?: string[];
  testCaseId?: number;
  isReopened?: boolean;
}

export interface ListDefectQuery {
  page?: number;
  size?: number;
  severity?: "Low" | "Medium" | "High" | "Critical";
  status?: "Open" | "In Progress" | "Resolved" | "Closed" | "Fixed";
  search?: string;
  sortby?: string;
  sortorder?: "ASC" | "DESC";
  projectId?: number;
  startDate?: string;
  endDate?: string;
}
