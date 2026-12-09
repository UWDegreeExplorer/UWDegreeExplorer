/** Props every list view receives from the page. */
export interface ListViewProps {
  selectedId: number | null;
  onSelect: (id: number, commentId?: number) => void;
  search: string;
  onSearchChange: (val: string) => void;
}
