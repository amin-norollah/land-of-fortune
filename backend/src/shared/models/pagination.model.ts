export class Pagination {
  page: number;
  limit: number;

  constructor(data?: { page?: number; limit?: number }) {
    this.page = data && data.page && data.page >= 1 ? data.page : 1;
    this.limit = data && data.limit && data.limit >= 1 ? data.limit : 20;
  }
}
