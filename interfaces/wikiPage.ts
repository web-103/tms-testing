import { Model } from "sequelize";

export class WikiPageModel extends Model {
  id!: number;
  title!: string;
  content!: string | null;
  createdBy!: number;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date | null;
}

export interface WikiPage {
  id: number;
  title: string;
  content: string;
  projectId: number;
  authorId: number;
  createdAt: string;
  deletedAt?: string | null;
}

export interface CreateWikiPageResponse {
  message: string;
  data: WikiPage;
}

export interface GetWikiPageByIdResponse {
  message: string;
  data: WikiPage;
}

export interface UpdateWikiPageResponse {
  message: string;
  data: WikiPage;
}

export interface DeleteWikiPageResponse {
  message: string;
  data: { id: number };
}

export interface ListWikiPagesResponse {
  message: string;
  data: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    wikiPages: WikiPage[];
  };
}
