// Tag domain types — mirror backend contracts/tag-api.md §4

export interface TagTreeNode {
  name: string;
  painCount: number;
  children: TagTreeNode[];
}

export interface CreateTagRequest {
  name: string;
}

export interface CreateTagResponse {
  name: string;
  createdAt: string;
}

export interface RenameTagRequest {
  newName: string;
}

export interface RenameTagResponse {
  oldName: string;
  newName: string;
  affectedPains: number;
}

export interface MergeTagRequest {
  target: string;
}

export interface MergeTagResponse {
  source: string;
  target: string;
  affectedPains: number;
  sourceDeleted: boolean;
}

export interface DeleteTagResponse {
  name: string;
  deleted: boolean;
  affectedPains: number;
}

export interface TagsResponse {
  tags: TagTreeNode[];
}
