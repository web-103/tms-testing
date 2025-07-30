export interface CreateDefectRequest {
  title: string;
  description: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  status: "Open" | "In Progress" | "Resolved" | "Closed";
  priority: "Low" | "Medium" | "High";
  projectId: number;
  assigneeId?: number;
}

export interface UpdateDefectRequest {
  title?: string;
  description?: string;
  severity?: "Low" | "Medium" | "High" | "Critical";
  status?: "Open" | "In Progress" | "Resolved" | "Closed";
  priority?: "Low" | "Medium" | "High";
  assigneeId?: number;
}

export interface ListDefectQuery {
  page?: number;
  size?: number;
  severity?: "Low" | "Medium" | "High" | "Critical";
  status?: "Open" | "In Progress" | "Resolved" | "Closed";
  search?: string;
  sortby?: string;
  sortorder?: "ASC" | "DESC";
}
