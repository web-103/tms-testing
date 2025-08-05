export interface CreateWikiPageRequest {
  title: string;
  content: string;
  projectId: number;
  authorId: number;
}

export interface UpdateWikiPageRequest {
  title?: string;
  content?: string;
  projectId?: number;
  authorId?: number;
}

export interface ListWikiPageQuery {
  page?: number;
  size?: number;
  search?: string;
  sortby?: string;
  sortorder?: "asc" | "desc";
  projectId?: number;
}
