/** One page of a list the server pages, with the number of rows of the whole list. */
export interface Paged<T> {
  rows: T[]
  total: number
  page: number
  page_size: number
}
